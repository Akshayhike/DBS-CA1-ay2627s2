const { query } = require("../config/database");

async function getSaleOrderSummary({ startDate, endDate, productType, gender, status, sortBy }) {
  // Empty dropdowns and dates mean the administrator wants all matching values.
  const result = await query(
    "SELECT public.get_sale_order_summary($1, $2, $3, $4, $5, $6) AS summary",
    [startDate || null, endDate || null, productType || null, gender || null, status || null, sortBy || "order_date"]
  );
  return result.rows[0].summary;
}

module.exports = { getSaleOrderSummary };
