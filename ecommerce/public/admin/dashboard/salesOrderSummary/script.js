const filters = document.getElementById("filters");
const message = document.getElementById("message");
const tableBody = document.getElementById("summaryTableBody");
const resultCount = document.getElementById("resultCount");
const exportButton = document.getElementById("exportCSV");
const amountFormat = new Intl.NumberFormat("en-SG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const displayDate = new Intl.DateTimeFormat("en-SG", {
  day: "2-digit", month: "short", year: "numeric",
});
let pendingSearch;

if (!localStorage.getItem("token") || localStorage.getItem("role") !== "1") {
  window.location.replace("/auth/login");
} else {
  document.getElementById("navUsername").textContent = localStorage.getItem("username") || "Admin";
  setDefaultDates();
  exportButton.addEventListener("click", exportCSV);
  filters.addEventListener("submit", (event) => {
    event.preventDefault();
    loadSummary();
  });
  filters.addEventListener("reset", () => {
    pendingSearch?.abort();
    message.className = "message hidden";
    clearTable("Use the filters above and click Search to load data.", "No data loaded");
  });
  document.getElementById("allDates").addEventListener("click", () => {
    filters.elements.startDate.value = "";
    filters.elements.endDate.value = "";
    loadSummary();
  });
}

function formatCurrency(amount) {
  return `S$${amountFormat.format(amount)}`;
}

function setDefaultDates() {
  // Clamp the starting day to the last day of the target month, e.g. 31 August to 28 February.
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth() - 6, 1);
  const lastDay = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
  start.setDate(Math.min(today.getDate(), lastDay));
  filters.elements.startDate.defaultValue = formatDate(start);
  filters.elements.endDate.defaultValue = formatDate(today);
}

function formatDate(date) {
  // Date inputs use the administrator's local calendar day.
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

async function loadSummary() {
  // A slow response from an earlier search must never replace the latest results.
  pendingSearch?.abort();
  const request = new AbortController();
  pendingSearch = request;
  message.className = "message hidden";
  const params = new URLSearchParams(new FormData(filters));
  const startDate = params.get("startDate");
  const endDate = params.get("endDate");
  if (startDate && endDate && startDate > endDate) {
    showMessage(message, "Start date cannot be after end date.", "error");
    clearTable("Correct the dates and search again.", "Invalid dates");
    return;
  }

  clearTable("Loading sales data…", "Loading…");
  try {
    const response = await fetch(`/api/admin/dashboard/salesOrderSummary?${params}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      signal: request.signal,
    });
    if (response.status === 401 || response.status === 403) {
      window.location.replace("/auth/login");
      return;
    }
    const result = await response.json();
    if (request.signal.aborted) return;
    if (!response.ok || !result.success) {
      throw new Error(result.message || "Could not load the sales summary.");
    }
    renderTable(result.data);
    updateStatCards(result.summary);
  } catch (err) {
    if (request.signal.aborted) return;
    showMessage(message, err.message, "error");
    clearTable("Try searching again.", "Search failed");
  }
}

function renderTable(rows) {
  if (rows.length === 0) {
    clearTable("No matching orders. Try All dates or change a filter.", "0 rows");
    return;
  }

  const fragment = document.createDocumentFragment();
  for (const row of rows) {
    const tr = document.createElement("tr");
    // The database returns one row per product in an order. Treat names as plain text.
    const fields = [
      `#${row.orderId}`, displayDate.format(new Date(row.orderDatetime)),
      row.customerName, row.gender, row.productName, row.productType,
      row.quantity, formatCurrency(row.unitPrice), formatCurrency(row.totalAmount),
    ];
    for (const field of fields) {
      tr.insertCell().textContent = field ?? "–";
    }
    const badge = document.createElement("span");
    badge.className = `status-badge status-${row.status?.toLowerCase()}`;
    badge.textContent = row.status || "–";
    tr.insertCell().append(badge);
    fragment.append(tr);
  }
  tableBody.replaceChildren(fragment);
  exportButton.disabled = false;
  resultCount.textContent = `${rows.length} product row${rows.length === 1 ? "" : "s"}`;
}

function updateStatCards(summary) {
  // PostgreSQL counts distinct orders and calculates revenue from completed sales.
  document.getElementById("statTotalOrders").textContent = summary.totalOrders;
  document.getElementById("statTotalRevenue").textContent = formatCurrency(summary.totalRevenue);
  document.getElementById("statTotalCustomers").textContent = summary.totalCustomers;
  document.getElementById("statAvgOrder").textContent = formatCurrency(summary.avgOrder);
}

function clearTable(prompt, count) {
  exportButton.disabled = true;
  const row = document.createElement("tr");
  const cell = row.insertCell();
  cell.colSpan = 10;
  cell.className = "table-placeholder";
  cell.textContent = prompt;
  tableBody.replaceChildren(row);
  resultCount.textContent = count;
  document.querySelectorAll(".stat-value").forEach((card) => {
    card.textContent = "–";
  });
}

function csvCell(cell) {
  let value = cell.textContent;
  // A customer or product name can start with a spreadsheet formula character.
  if (/^\s*[=+@-]/.test(value)) {
    value = "'" + value;
  }
  // Quote every field to keep commas and line breaks inside their original cell.
  return '"' + value.replaceAll('"', '""') + '"';
}

function exportCSV() {
  if (exportButton.disabled) return;

  // Reuse the displayed headers, filters and sort order without another database call.
  const table = document.getElementById("summaryTable");
  const rows = Array.from(table.rows, (row) => Array.from(row.cells, csvCell).join(","));
  const csv = rows.join("\r\n") + "\r\n";
  // The UTF-8 byte order mark helps Excel recognise names with accented characters.
  const file = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = `sales-order-summary-${formatDate(new Date())}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}

function showMessage(el, msg, type) {
  el.textContent = msg;
  el.className = `message ${type}`;
}

function logout() {
  localStorage.clear();
  window.location.href = "/auth/login";
}
