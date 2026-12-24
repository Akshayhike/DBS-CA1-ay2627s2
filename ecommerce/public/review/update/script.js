function fillEditForm(form, review) {
  form.elements.rating.value = review.rating;
  form.elements.reviewText.value = review.reviewText;
}

function saveChanges(form, reviewId) {
  return reviewRequest(`/api/review/update/${reviewId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      rating: Number(form.elements.rating.value),
      reviewText: form.elements.reviewText.value,
    }),
  });
}

setupReviewForm(fillEditForm, saveChanges);
