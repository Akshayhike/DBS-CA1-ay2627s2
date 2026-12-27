-- Run after restoring the starter database. All six arguments are optional.
CREATE OR REPLACE FUNCTION public.get_sale_order_summary(
    p_start_date DATE DEFAULT NULL,
    p_end_date DATE DEFAULT NULL,
    p_product_type TEXT DEFAULT NULL,
    p_gender TEXT DEFAULT NULL,
    p_status TEXT DEFAULT NULL,
    p_sort_by TEXT DEFAULT 'order_date'
)
RETURNS JSON
LANGUAGE plpgsql
STABLE
AS $function$
BEGIN
    IF p_start_date > p_end_date THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Start date cannot be after end date.';
    END IF;
    IF p_sort_by IS NULL OR p_sort_by NOT IN ('order_date', 'total_amount', 'customer_name', 'status') THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Invalid sort option.';
    END IF;
    IF p_gender NOT IN ('M', 'F') OR p_status NOT IN ('COMPLETED', 'PACKING', 'CANCELLED') THEN
        RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'Invalid gender or order status.';
    END IF;

    RETURN (
        -- Only orders with matching items contribute. Combine repeated lines for the same product.
        WITH lines AS (
            SELECT orders.id AS order_id, orders.order_datetime, orders.status,
                   orders.member_id, member.username AS customer_name, member.gender,
                   product.id AS product_id, product.name AS product_name, product.product_type,
                   SUM(item.quantity) AS quantity, product.unit_price,
                   SUM(item.quantity * product.unit_price) AS total_amount
            FROM public.sale_order AS orders
            JOIN public.sale_order_item AS item ON item.sale_order_id = orders.id
            JOIN public.product AS product ON product.id = item.product_id
            LEFT JOIN public.member AS member ON member.id = orders.member_id
            WHERE (p_start_date IS NULL OR orders.order_datetime >= p_start_date)
              -- Use the next midnight to include the entire end date.
              AND (p_end_date IS NULL OR orders.order_datetime < p_end_date + 1)
              AND (p_product_type IS NULL OR product.product_type = p_product_type)
              AND (p_gender IS NULL OR member.gender = p_gender)
              AND (p_status IS NULL OR orders.status = p_status)
            GROUP BY orders.id, member.id, product.id
        ),
        -- Count an order once, even when it contains several different bottles.
        -- With a category filter, only the matching products contribute to the order amount.
        order_totals AS (
            SELECT order_id, member_id, status, SUM(total_amount) AS amount
            FROM lines
            GROUP BY order_id, member_id, status
        )
        SELECT json_build_object(
            'rows', COALESCE((
                SELECT json_agg(lines ORDER BY
                    CASE WHEN p_sort_by = 'total_amount' THEN total_amount END DESC,
                    CASE WHEN p_sort_by = 'customer_name' THEN customer_name END ASC,
                    CASE WHEN p_sort_by = 'status' THEN status END ASC,
                    order_datetime DESC, order_id DESC, product_id ASC)
                FROM lines
            ), '[]'::json),
            'stats', json_build_object(
                'total_orders', COUNT(*),
                'total_customers', COUNT(DISTINCT member_id),
                'total_revenue', COALESCE(SUM(amount) FILTER (WHERE status = 'COMPLETED'), 0),
                'avg_order', COALESCE(ROUND(AVG(amount) FILTER (WHERE status = 'COMPLETED'), 2), 0)
            )
        )
        FROM order_totals
    );
END;
$function$;
