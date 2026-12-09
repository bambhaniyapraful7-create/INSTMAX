
"use strict";

const $ = id => document.getElementById(id);

function showPage(pageId) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.remove("active-page");
  });

  const target = $(pageId);
  if (target) target.classList.add("active-page");

  document.querySelectorAll(".nav-item").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === pageId
    );
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function toggleLike(button) {
  const post = button.closest(".post");
  const count = post.querySelector(".like-count");
  const liked = button.classList.toggle("liked");

  let number = Number(count.textContent);
  number += liked ? 1 : -1;
  count.textContent = number;

  button.textContent = liked ? "♥ Liked" : "♡ Like";
}

function toggleSave(button) {
  button.classList.toggle("liked");
  button.textContent = button.classList.contains("liked")
    ? "⚑ Saved"
    : "⚑ Save";

  updateSaved();
}

function updateSaved() {
  const saved = [...document.querySelectorAll(".save-btn.liked")];
  const container = $("savedPosts");

  if (!saved.length) {
    container.className = "empty-state";
    container.innerHTML =
      '<div>⚑</div><h2>No saved posts yet</h2><p>Save posts to find them here.</p>';
    return;
  }

  container.className = "";
  container.innerHTML = "";

  saved.forEach(button => {
    const post = button.closest(".post");
    const clone = post.cloneNode(true);

    clone.querySelectorAll("button").forEach(btn => {
      btn.disabled = true;
    });

    container.appendChild(clone);
  });
}

function commentPost() {
  alert("Comments feature will be connected in the next step.");
}

function sharePost() {
  const url = window.location.href;

  if (navigator.share) {
    navigator.share({
      title: "PRAFUL SOCIAL",
      text: "Check out PRAFUL SOCIAL!",
      url
    }).catch(() => {});
  } else if (navigator.clipboard) {
    navigator.clipboard.writeText(url)
      .then(() => alert("Website link copied!"))
      .catch(() => alert(url));
  } else {
    alert(url);
  }
}

function createPost(text) {
  const article = document.createElement("article");
  article.className = "post card";

  const header = document.createElement("div");
  header.className = "post-header";

  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.textContent = "P";

  const user = document.createElement("div");
  user.className = "post-user";

  const name = document.createElement("b");
  name.textContent = "Praful";

  const time = document.createElement("small");
  time.textContent = "@praful · Just now";

  user.append(name, time);
  header.append(avatar, user);

  const paragraph = document.createElement("p");
  paragraph.className = "post-text";
  paragraph.textContent = text;

  const stats = document.createElement("div");
  stats.className = "post-stats";
  stats.innerHTML = '<span>❤️ <b class="like-count">0</b> likes</span><span>0 comments</span>';

  const actions = document.createElement("div");
  actions.className = "post-actions";

  const like = document.createElement("button");
  like.className = "like-btn";
  like.textContent = "♡ Like";
  like.addEventListener("click", () => toggleLike(like));

  const comment = document.createElement("button");
  comment.textContent = "◯ Comment";
  comment.addEventListener("click", commentPost);

  const share = document.createElement("button");
  share.textContent = "↗ Share";
  share.addEventListener("click", sharePost);

  const save = document.createElement("button");
  save.className = "save-btn";
  save.textContent = "⚑ Save";
  save.addEventListener("click", () => toggleSave(save));

  actions.append(like, comment, share, save);
  article.append(header, paragraph, stats, actions);

  return article;
}

function publishPost() {
  const input = $("postText");
  const text = input.value.trim();

  if (!text) {
    alert("Please write something first!");
    input.focus();
    return;
  }

  const feed = $("feed");
  feed.prepend(createPost(text));

  input.value = "";
  updatePostCount();
}

function updatePostCount() {
  const count = $("feed").querySelectorAll(".post").length;
  $("myPostCount").textContent = count;
}

$("publishBtn").addEventListener("click", publishPost);

$("postText").addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    publishPost();
  }
});

$("searchInput").addEventListener("input", event => {
  const query = event.target.value.toLowerCase().trim();

  document.querySelectorAll("#feed .post").forEach(post => {
    post.style.display = post.textContent.toLowerCase().includes(query)
      ? ""
      : "none";
  });
});

updatePostCount();
