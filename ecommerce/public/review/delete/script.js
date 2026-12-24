function showReview(form, review) {
  form.querySelector("#rating").textContent = `${review.rating} / 5 stars`;
  form.querySelector("#reviewText").textContent = review.reviewText;
}

function deleteReview(form, reviewId) {
  return reviewRequest(`/api/review/delete/${reviewId}`, { method: "DELETE" });
}

setupReviewForm(showReview, deleteReview);
