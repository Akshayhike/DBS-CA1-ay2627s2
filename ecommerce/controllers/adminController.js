const adminModel = require("../models/adminModel");

async function getSaleOrderSummary(req, res) {
  const { startDate, endDate, productType, gender, status, sortBy } = req.query;
  const filters = [startDate, endDate, productType, gender, status, sortBy];
  if (filters.some((value) => value !== undefined && typeof value !== "string")) {
    return res.status(400).json({ success: false, message: "Select one value per filter." });
  }

  for (const date of [startDate, endDate]) {
    if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ success: false, message: "Use YYYY-MM-DD for dates." });
    }
  }

  try {
    const summary = await adminModel.getSaleOrderSummary({
      startDate, endDate, productType, gender, status, sortBy,
    });
    return res.json({ success: true, data: summary.rows, summary: summary.stats });
  } catch (err) {
    if (err.code === "22007" || err.code === "22008") {
      return res.status(400).json({ success: false, message: "Enter a valid calendar date." });
    }
    if (err.code === "22023") {
      return res.status(400).json({ success: false, message: err.message });
    }
    console.error(err);
    return res.status(500).json({ success: false, message: "Could not load the sales summary." });
  }
}

module.exports = { getSaleOrderSummary };
