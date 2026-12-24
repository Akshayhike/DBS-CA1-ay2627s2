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
      const actions = document.createElement("div");
      actions.className = "review-actions";
      const edit = document.createElement("a");
      edit.href = `/review/update/?id=${review.id}`;
      edit.textContent = "Edit";
      const remove = document.createElement("a");
      remove.href = `/review/delete/?id=${review.id}`;
      remove.textContent = "Delete";
      remove.className = "review-danger";
      actions.append(edit, remove);
      card.append(title, rating, body, actions);
      list.append(card);
    }
  } catch (err) {
    message.textContent = err.message;
  }
});
