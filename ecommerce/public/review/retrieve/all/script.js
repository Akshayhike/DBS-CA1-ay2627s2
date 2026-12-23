document.addEventListener("DOMContentLoaded", async () => {
  if (!localStorage.getItem("token")) {
    window.location.href = "/auth/login";
    return;
  }

  document.getElementById("navUsername").textContent = localStorage.getItem("username") || "User";
  const list = document.getElementById("reviewList");
  const message = document.getElementById("message");
  try {
    const { reviews } = await reviewRequest("/api/review/retrieve/all");
    message.textContent = reviews.length ? "" : "You haven’t written any reviews yet.";
    for (const review of reviews) {
      const card = document.createElement("article");
      card.className = "review-panel";
      const title = document.createElement("h2");
      title.textContent = review.productName || `Product #${review.productId}`;
      const rating = document.createElement("p");
      rating.textContent = `${review.rating} / 5 stars`;
      const body = document.createElement("p");
      body.className = "review-text";
      // Render customer input as text so it cannot become page markup.
      body.textContent = review.reviewText;
      card.append(title, rating, body);
      list.append(card);
    }
  } catch (err) {
    message.textContent = err.message;
  }
});
