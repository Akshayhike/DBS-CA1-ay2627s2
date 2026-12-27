async function loadProductDiscussion(productId) {
  document.querySelector(".filter-bar").hidden = true;
  document.getElementById("backToProducts").hidden = false;
  const list = document.getElementById("productGrid");
  list.className = "discussions";
  list.replaceChildren();
  const count = document.getElementById("productCount");
  count.textContent = "Loading reviews…";
  document.getElementById("pageTitle").textContent = "Product reviews";
  document.getElementById("pageDescription").textContent = "";

  if (!/^[1-9]\d*$/.test(productId) || Number(productId) > 2147483647) {
    count.textContent = "Choose a product from the catalogue.";
    return;
  }

  try {
    const { product, reviews } = await reviewRequest(`/api/product/retrieve/${productId}`);
    document.getElementById("pageTitle").textContent = product.name;
    document.getElementById("pageDescription").textContent = product.description;
    document.title = `${product.name} reviews | HydroMax Shop`;
    count.textContent = reviews.length
      ? `${reviews.length} review${reviews.length === 1 ? "" : "s"}`
      : "This product has no reviews yet.";

    const memberId = Number(localStorage.getItem("memberId"));
    for (const review of reviews) {
      list.append(renderDiscussion(review, memberId));
    }
  } catch (err) {
    count.textContent = err.message;
  }
}

function renderDiscussion(review, memberId) {
  const article = document.getElementById("reviewTemplate").content.firstElementChild.cloneNode(true);
  article.querySelector("h2").textContent = `${review.memberUsername} · ${review.rating} / 5 stars`;
  article.querySelector(".review-body").textContent = review.reviewText;
  const thread = article.querySelector(".thread");
  const status = article.querySelector(".discussion-status");
  const isAuthor = review.memberId === memberId;

  // Build all the nodes first so a reply can find its parent in any row order.
  const nodes = new Map();
  for (const comment of review.comments) {
    nodes.set(comment.id, renderComment(comment));
  }
  for (const comment of review.comments) {
    const parent = nodes.get(comment.parentCommentId);
    const replies = parent ? parent.querySelector(":scope > .thread") : thread;
    replies.append(nodes.get(comment.id));
  }

  if (isAuthor) {
    status.textContent = "You can reply to other members on your review.";
  } else {
    article.append(createForm(thread));
  }
  return article;

  function renderComment(comment) {
    const item = document.getElementById("commentTemplate").content.firstElementChild.cloneNode(true);
    // Use textContent so a customer's message is always displayed as plain text.
    item.querySelector("strong").textContent = comment.username;
    item.querySelector("p").textContent = comment.commentText;
    const replies = item.querySelector(".thread");
    const reply = item.querySelector(".reply");
    const remove = item.querySelector(".delete-comment");
    const isMine = comment.memberId === memberId;
    remove.hidden = !isMine;
    reply.hidden = isAuthor && isMine;

    reply.addEventListener("click", () => {
      const form = item.querySelector(":scope > form");
      if (form) {
        form.remove();
        reply.textContent = "Reply";
        return;
      }
      const editor = createForm(replies, comment);
      replies.before(editor);
      reply.textContent = "Cancel reply";
      editor.elements.commentText.focus();
    });

    remove.addEventListener("click", async () => {
      if (!window.confirm("Delete this comment?")) return;
      remove.disabled = true;
      try {
        await reviewRequest(`/api/comment/delete/${comment.id}`, { method: "DELETE" });
        item.remove();
        status.textContent = "Comment deleted.";
      } catch (err) {
        status.textContent = err.message;
        remove.disabled = false;
      }
    });
    return item;
  }

  function createForm(destination, parent = null) {
    const form = document.getElementById("commentFormTemplate").content.firstElementChild.cloneNode(true);
    const submit = form.querySelector("button");
    const feedback = form.querySelector('[role="status"]');
    if (parent) {
      form.querySelector("span").textContent = `Reply to ${parent.username}`;
      submit.textContent = "Post reply";
    }
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      submit.disabled = true;
      feedback.textContent = "Posting…";
      try {
        const { comment } = await reviewRequest("/api/comment/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reviewId: review.id,
            parentCommentId: parent ? parent.id : null,
            commentText: form.elements.commentText.value,
          }),
        });
        destination.append(renderComment(comment));
        if (parent) {
          form.parentElement.querySelector(".reply").textContent = "Reply";
          form.remove();
        } else {
          form.reset();
          feedback.textContent = "";
        }
        status.textContent = parent ? "Reply posted." : "Comment posted.";
      } catch (err) {
        feedback.textContent = err.message;
      } finally {
        submit.disabled = false;
      }
    });
    return form;
  }
}
