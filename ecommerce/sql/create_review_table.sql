-- Run after restoring the starter database, which provides member and product.
CREATE TABLE public.review (
    id SERIAL PRIMARY KEY,
    member_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    rating SMALLINT NOT NULL,
    review_text TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- A review must refer to an existing author and product.
    CONSTRAINT fk_review_member FOREIGN KEY (member_id) REFERENCES public.member (id),
    CONSTRAINT fk_review_product FOREIGN KEY (product_id) REFERENCES public.product (id),
    CONSTRAINT chk_review_rating CHECK (rating BETWEEN 1 AND 5),
    CONSTRAINT chk_review_text CHECK (review_text ~ '[^[:space:]]')
);

-- create_review will check for a completed purchase before inserting.
-- The update operation will set updated_at when a member edits a review.
