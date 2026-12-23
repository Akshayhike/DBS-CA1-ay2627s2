-- Run after create_review_table.sql. The app supplies the signed-in member ID.
CREATE OR REPLACE FUNCTION public.create_review(
    p_member_id INTEGER,
    p_product_id INTEGER,
    p_rating INTEGER,
    p_review_text TEXT
)
RETURNS public.review
LANGUAGE plpgsql
AS $function$
DECLARE
    saved_review public.review;
BEGIN
    -- Match the product to an order placed by this member and marked completed.
    IF NOT EXISTS (
        SELECT 1
        FROM public.sale_order AS orders
        JOIN public.sale_order_item AS items ON items.sale_order_id = orders.id
        WHERE orders.member_id = p_member_id
          AND items.product_id = p_product_id
          AND orders.status = 'COMPLETED'
    ) THEN
        RAISE EXCEPTION USING
            ERRCODE = 'P0001',
            MESSAGE = 'You can only review a product from a completed purchase.';
    END IF;

    INSERT INTO public.review (member_id, product_id, rating, review_text)
    VALUES (p_member_id, p_product_id, p_rating, p_review_text)
    RETURNING * INTO saved_review;

    RETURN saved_review;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_reviews(p_member_id INTEGER)
RETURNS SETOF public.review
LANGUAGE sql
STABLE
AS $function$
    SELECT review.*
    FROM public.review AS review
    WHERE review.member_id = p_member_id
    ORDER BY review.updated_at DESC, review.id DESC;
$function$;

CREATE OR REPLACE FUNCTION public.update_review(
    p_member_id INTEGER,
    p_review_id INTEGER,
    p_rating INTEGER,
    p_review_text TEXT
)
RETURNS public.review
LANGUAGE plpgsql
AS $function$
DECLARE
    saved_review public.review;
BEGIN
    -- Check ownership in the same statement that changes the row.
    UPDATE public.review
    SET rating = p_rating,
        review_text = p_review_text,
        updated_at = statement_timestamp()
    WHERE id = p_review_id AND member_id = p_member_id
    RETURNING * INTO saved_review;

    IF NOT FOUND THEN
        RAISE NO_DATA_FOUND USING MESSAGE = 'Review not found.';
    END IF;

    RETURN saved_review;
END;
$function$;

CREATE OR REPLACE FUNCTION public.delete_review(
    p_member_id INTEGER,
    p_review_id INTEGER
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $function$
DECLARE
    deleted_id INTEGER;
BEGIN
    -- The comment table's ON DELETE CASCADE removes the whole discussion.
    DELETE FROM public.review
    WHERE id = p_review_id AND member_id = p_member_id
    RETURNING id INTO deleted_id;

    IF NOT FOUND THEN
        RAISE NO_DATA_FOUND USING MESSAGE = 'Review not found.';
    END IF;

    RETURN deleted_id;
END;
$function$;
