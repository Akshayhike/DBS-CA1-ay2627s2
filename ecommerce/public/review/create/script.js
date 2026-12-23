document.addEventListener("DOMContentLoaded", async () => {
  if (!localStorage.getItem("token")) {
    window.location.href = "/auth/login";
    return;
  }

  document.getElementById("navUsername").textContent = localStorage.getItem("username") || "User";
  const form = document.getElementById("reviewForm");
  const product = document.getElementById("product");
  const submit = form.querySelector('button[type="submit"]');
  const message = document.getElementById("message");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    submit.disabled = true;
    message.textContent = "Saving review…";
    try {
      await reviewRequest("/api/review/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: Number(product.value),
          rating: Number(form.elements.rating.value),
          reviewText: form.elements.reviewText.value,
        }),
      });
      localStorage.removeItem("selectedProductId");
      localStorage.removeItem("selectedProductName");
      window.location.href = "/review/retrieve/all";
    } catch (err) {
      message.textContent = err.message;
      submit.disabled = false;
    }
  });

  try {
    const { products } = await reviewRequest("/api/product/retrieve/all");
    for (const item of products) {
      product.add(new Option(item.name || `Product #${item.id}`, item.id));
    }
    const selectedId = localStorage.getItem("selectedProductId");
    if (products.some((item) => String(item.id) === selectedId)) {
      product.value = selectedId;
    }
    submit.disabled = products.length === 0;
    message.textContent = products.length ? "" : "There are no products to review.";
  } catch (err) {
    message.textContent = err.message;
  }
});
