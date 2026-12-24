// Load a fresh copy of the signed-in member's review before enabling either action.
async function setupReviewForm(fillForm, submitReview) {
  if (!localStorage.getItem("token")) {
    window.location.href = "/auth/login";
    return;
  }

  document.getElementById("navUsername").textContent = localStorage.getItem("username") || "User";
  const form = document.getElementById("reviewForm");
  const message = document.getElementById("message");
  const reviewId = new URLSearchParams(window.location.search).get("id");
  if (!reviewId || !/^\d+$/.test(reviewId)) {
    message.textContent = "Select a review from My Reviews.";
    return;
  }

  try {
    const { review } = await reviewRequest(`/api/review/retrieve/${reviewId}`);
    document.getElementById("productName").textContent = review.productName || `Product #${review.productId}`;
    fillForm(form, review);
    form.hidden = false;
    message.textContent = "";

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const submit = form.querySelector('button[type="submit"]');
      submit.disabled = true;
      message.textContent = "Saving changes…";
      try {
        await submitReview(form, review.id);
        window.location.href = "/review/retrieve/all";
      } catch (err) {
        message.textContent = err.message;
        submit.disabled = false;
      }
    });
  } catch (err) {
    message.textContent = err.message;
  }
}
