-- Run this query in pgAdmin against the ecommerce database.
-- Starter examples for member 4: product 3 qualifies, product 4 is still PACKING.
-- Change the member and product IDs below to check a different pair.

-- EXISTS returns one boolean even when several order items match.
SELECT EXISTS (
    SELECT 1
    FROM public.sale_order AS orders
    -- The order records the buyer and status. The items record the products.
    JOIN public.sale_order_item AS items ON items.sale_order_id = orders.id
    WHERE orders.member_id = 4
      AND items.product_id = 3
      -- A purchase qualifies for a review only after the order is completed.
      AND orders.status = 'COMPLETED'
) AS has_completed_purchase;
