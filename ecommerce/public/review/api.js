async function reviewRequest(url, options = {}) {
  const token = localStorage.getItem("token");
  const response = await fetch(url, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, ...options.headers },
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || "The request failed. Please try again.");
  }
  return data;
}
