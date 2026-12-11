-- Run after create_review_table.sql.
CREATE TABLE public.comment (
    id SERIAL PRIMARY KEY,
    review_id INTEGER NOT NULL,
    member_id INTEGER NOT NULL,
    parent_comment_id INTEGER,
    comment_text TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- Deleting a review removes its whole discussion.
    CONSTRAINT fk_comment_review FOREIGN KEY (review_id)
        REFERENCES public.review (id) ON DELETE CASCADE,
    CONSTRAINT fk_comment_member FOREIGN KEY (member_id)
        REFERENCES public.member (id),
    CONSTRAINT chk_comment_text CHECK (comment_text ~ '[^[:space:]]'),
    CONSTRAINT chk_comment_not_own_parent CHECK (parent_comment_id <> id),

    -- NULL means a top-level comment. A reply must point to a parent in the same review.
    -- PostgreSQL needs a unique key on both referenced columns for this foreign key.
    CONSTRAINT uq_comment_review_id UNIQUE (review_id, id),
    CONSTRAINT fk_comment_parent FOREIGN KEY (review_id, parent_comment_id)
        REFERENCES public.comment (review_id, id)
);
