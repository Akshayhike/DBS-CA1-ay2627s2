-- Run after create_comment_table.sql. The app supplies the signed-in member ID.
CREATE OR REPLACE FUNCTION public.create_comment(
    p_member_id INTEGER,
    p_review_id INTEGER,
    p_comment_text TEXT,
    p_parent_comment_id INTEGER DEFAULT NULL
)
RETURNS public.comment
LANGUAGE plpgsql
AS $function$
DECLARE
    review_author_id INTEGER;
    parent_author_id INTEGER;
    saved_comment public.comment;
BEGIN
    IF p_comment_text IS NULL OR p_comment_text !~ '[^[:space:]]' THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Enter some comment text.';
    END IF;

    SELECT member_id INTO review_author_id
    FROM public.review
    WHERE id = p_review_id;

    IF NOT FOUND THEN
        RAISE NO_DATA_FOUND USING MESSAGE = 'Review not found.';
    END IF;

    IF p_parent_comment_id IS NOT NULL THEN
        -- Checking both IDs keeps replies in the discussion the customer is viewing.
        SELECT member_id INTO parent_author_id
        FROM public.comment
        WHERE review_id = p_review_id AND id = p_parent_comment_id;

        IF NOT FOUND THEN
            RAISE NO_DATA_FOUND USING MESSAGE = 'Parent comment not found on this review.';
        END IF;
    END IF;

    -- On their own review, the author may only respond to another member.
    IF p_member_id = review_author_id
       AND (p_parent_comment_id IS NULL OR parent_author_id = p_member_id) THEN
        RAISE EXCEPTION 'You can only reply to another member on your own review.';
    END IF;

    INSERT INTO public.comment (review_id, member_id, parent_comment_id, comment_text)
    VALUES (p_review_id, p_member_id, p_parent_comment_id, p_comment_text)
    RETURNING * INTO saved_comment;

    RETURN saved_comment;
END;
$function$;

-- Each row includes its parent's ID so the product page can group nested replies.
CREATE OR REPLACE FUNCTION public.get_comments(p_review_id INTEGER)
RETURNS TABLE (
    id INTEGER,
    review_id INTEGER,
    member_id INTEGER,
    username VARCHAR,
    parent_comment_id INTEGER,
    comment_text TEXT,
    created_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
AS $function$
    SELECT c.id, c.review_id, c.member_id, m.username,
           c.parent_comment_id, c.comment_text, c.created_at
    FROM public.comment AS c
    JOIN public.member AS m ON m.id = c.member_id
    WHERE c.review_id = p_review_id
    ORDER BY c.created_at, c.id;
$function$;

CREATE OR REPLACE FUNCTION public.delete_comment(
    p_member_id INTEGER,
    p_comment_id INTEGER
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $function$
DECLARE
    deleted_id INTEGER;
BEGIN
    -- Match the author in the DELETE itself so only the owner can remove the row.
    DELETE FROM public.comment
    WHERE id = p_comment_id AND member_id = p_member_id
    RETURNING id INTO deleted_id;

    IF NOT FOUND THEN
        RAISE NO_DATA_FOUND USING MESSAGE = 'Comment not found.';
    END IF;

    RETURN deleted_id;
EXCEPTION WHEN foreign_key_violation THEN
    -- Preserve replies from other members when removing a single comment.
    RAISE EXCEPTION 'This comment still has replies and cannot be deleted.';
END;
$function$;
