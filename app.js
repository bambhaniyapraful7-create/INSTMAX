
"use strict";

const $ = id => document.getElementById(id);

let selectedPhoto = null;
let selectedPhotoURL = "";
let installPrompt = null;

const themes = {
  pink: {
    bg:"#100b18",panel:"#1a1224",card:"#21172d",
    border:"#35253f",text:"#fff4fa",muted:"#a99aad",
    pink:"#ff3978",purple:"#a66bff"
  },
  blue: {
    bg:"#071321",panel:"#102035",card:"#142a42",
    border:"#29445e",text:"#eff7ff",muted:"#9bb2ca",
    pink:"#299dff",purple:"#6a73ff"
  },
  red: {
    bg:"#190909",panel:"#260e10",card:"#321417",
    border:"#57262a",text:"#fff1f1",muted:"#c5a0a0",
    pink:"#ff3e4d",purple:"#ff814d"
  },
  green: {
    bg:"#081710",panel:"#10251a",card:"#163224",
    border:"#28513a",text:"#effff4",muted:"#a1c3ad",
    pink:"#24d68a",purple:"#78c95d"
  },
  purple: {
    bg:"#11091d",panel:"#20122f",card:"#2b1940",
    border:"#493064",text:"#f8f0ff",muted:"#b9a6ca",
    pink:"#bd65ff",purple:"#7e5cff"
  },
  orange: {
    bg:"#1b1008",panel:"#2b1a0d",card:"#392313",
    border:"#5b3a1f",text:"#fff7ed",muted:"#c9ae94",
    pink:"#ff8a35",purple:"#ffbd52"
  },
  cyan: {
    bg:"#07171a",panel:"#10282c",card:"#15363b",
    border:"#28545a",text:"#edffff",muted:"#a0c4c7",
    pink:"#17d9d0",purple:"#3d9dff"
  },
  gold: {
    bg:"#171307",panel:"#29210c",card:"#382e12",
    border:"#655022",text:"#fff9e8",muted:"#c9b98e",
    pink:"#ffc343",purple:"#ff8f42"
  },
  light: {
    bg:"#f2edf6",panel:"#ffffff",card:"#ffffff",
    border:"#ded4e8",text:"#25152f",muted:"#756780",
    pink:"#ec3d80",purple:"#8455d8"
  }
};

const themeNames = {
  pink:"Pink Premium",
  blue:"Ocean Blue",
  red:"Ruby Red",
  green:"Emerald",
  purple:"Royal Purple",
  orange:"Sunset Orange",
  cyan:"Neon Cyan",
  gold:"Golden",
  light:"Light Mode"
};

function applyTheme(name) {
  const theme = themes[name];
  if (!theme) return;

  Object.entries(theme).forEach(([key,value]) => {
    document.documentElement.style.setProperty("--" + key,value);
  });

  document.querySelectorAll(".theme-option").forEach(button => {
    button.classList.toggle("active",button.dataset.theme === name);
  });

  try {
    localStorage.setItem("instmax_theme",name);
  } catch(error) {}
}

function createThemeOptions() {
  const container = $("themeOptions");
  if (!container) return;

  Object.entries(themes).forEach(([name,theme]) => {
    const button = document.createElement("button");
    button.className = "theme-option";
    button.dataset.theme = name;

    const dot = document.createElement("span");
    dot.className = "theme-dot";
    dot.style.background = `linear-gradient(135deg,${theme.pink},${theme.purple})`;

    const label = document.createElement("span");
    label.textContent = themeNames[name];

    button.append(dot,label);
    button.addEventListener("click",() => applyTheme(name));
    container.appendChild(button);
  });

  let saved = "pink";
  try {
    saved = localStorage.getItem("instmax_theme") || "pink";
  } catch(error) {}

  applyTheme(saved);
}

function showPage(pageId) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.remove("active-page");
  });

  const target = $(pageId);
  if (target) target.classList.add("active-page");

  document.querySelectorAll(".nav-item").forEach(button => {
    button.classList.toggle("active",button.dataset.page === pageId);
  });

  window.scrollTo({top:0,behavior:"smooth"});
}

function toggleLike(button) {
  const post = button.closest(".post");
  const count = post.querySelector(".like-count");
  const liked = button.classList.toggle("liked");

  let number = Number(count.textContent);
  count.textContent = Math.max(0,number + (liked ? 1 : -1));
  button.textContent = liked ? "♥ Liked" : "♡ Like";
}

function toggleSave(button) {
  button.classList.toggle("liked");
  button.textContent = button.classList.contains("liked")
    ? "⚑ Saved" : "⚑ Save";
  updateSaved();
}

function updateSaved() {
  const saved = [...document.querySelectorAll(".save-btn.liked")];
  const container = $("savedPosts");

  container.innerHTML = "";

  if (!saved.length) {
    container.className = "empty-state";
    container.innerHTML =
      "<div>⚑</div><h2>No saved posts yet</h2><p>Save posts to find them here.</p>";
    return;
  }

  container.className = "";

  saved.forEach(button => {
    const clone = button.closest(".post").cloneNode(true);
    clone.querySelectorAll("button").forEach(btn => btn.disabled = true);
    container.appendChild(clone);
  });
}

function commentPost() {
  alert("Comments will be added with the database in a future step.");
}

async function sharePost() {
  const details = {
    title:"INSTMAX",
    text:"Your World. Your Community.",
    url:location.href
  };

  if (navigator.share) {
    try { await navigator.share(details); }
    catch(error) {}
  } else if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(location.href);
      alert("INSTMAX link copied!");
    } catch(error) {
      alert(location.href);
    }
  } else {
    alert(location.href);
  }
}

/* PHOTO UPLOAD PREVIEW */

function openPhotoPicker() {
  $("photoInput").click();
}

function clearPhoto() {
  if (selectedPhotoURL) URL.revokeObjectURL(selectedPhotoURL);

  selectedPhoto = null;
  selectedPhotoURL = "";

  $("photoInput").value = "";
  $("photoPreview").innerHTML = "";
  $("photoPreview").classList.remove("visible");
}

$("photoInput").addEventListener("change",event => {
  const file = event.target.files[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    alert("Please choose an image.");
    return;
  }

  if (file.size > 8 * 1024 * 1024) {
    alert("Image must be smaller than 8 MB.");
    event.target.value = "";
    return;
  }

  clearPhoto();

  selectedPhoto = file;
  selectedPhotoURL = URL.createObjectURL(file);

  const preview = $("photoPreview");
  const image = document.createElement("img");
  image.src = selectedPhotoURL;
  image.alt = "Photo preview";

  const remove = document.createElement("button");
  remove.className = "remove-photo";
  remove.textContent = "✕";
  remove.type = "button";
  remove.addEventListener("click",clearPhoto);

  preview.append(image,remove);
  preview.classList.add("visible");
});

/* CREATE POST */

function createPost(text,photoURL) {
  const article = document.createElement("article");
  article.className = "post card";

  const header = document.createElement("div");
  header.className = "post-header";

  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.textContent = "I";

  const user = document.createElement("div");
  user.className = "post-user";

  const name = document.createElement("b");
  name.textContent = "INSTMAX Member";

  const time = document.createElement("small");
  time.textContent = "@instmax · Just now";

  user.append(name,time);
  header.append(avatar,user);

  const paragraph = document.createElement("p");
  paragraph.className = "post-text";
  paragraph.textContent = text;

  article.append(header,paragraph);

  if (photoURL) {
    const image = document.createElement("img");
    image.className = "post-image";
    image.src = photoURL;
    image.alt = "Uploaded post photo";
    article.append(image);
  }

  const stats = document.createElement("div");
  stats.className = "post-stats";
  stats.innerHTML = '<span>❤️ <b class="like-count">0</b> likes</span><span>0 comments</span>';

  const actions = document.createElement("div");
  actions.className = "post-actions";

  const like = document.createElement("button");
  like.className = "like-btn";
  like.textContent = "♡ Like";
  like.addEventListener("click",() => toggleLike(like));

  const comment = document.createElement("button");
  comment.textContent = "◯ Comment";
  comment.addEventListener("click",commentPost);

  const share = document.createElement("button");
  share.textContent = "↗ Share";
  share.addEventListener("click",sharePost);

  const save = document.createElement("button");
  save.className = "save-btn";
  save.textContent = "⚑ Save";
  save.addEventListener("click",() => toggleSave(save));

  actions.append(like,comment,share,save);
  article.append(stats,actions);

  return article;
}

function publishPost() {
  const input = $("postText");
  const text = input.value.trim();

  if (!text && !selectedPhoto) {
    alert("Write something or select a photo first!");
    input.focus();
    return;
  }

  const photoURL = selectedPhotoURL || "";
  $("feed").prepend(createPost(text,photoURL));

  clearPhoto();
  input.value = "";
  updatePostCount();
}

function updatePostCount() {
  $("myPostCount").textContent =
    $("feed").querySelectorAll(".post").length;
}

$("publishBtn").addEventListener("click",publishPost);

$("postText").addEventListener("keydown",event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    publishPost();
  }
});

/* SEARCH */

$("searchInput").addEventListener("input",event => {
  const query = event.target.value.toLowerCase().trim();

  document.querySelectorAll("#feed .post").forEach(post => {
    post.style.display =
      post.textContent.toLowerCase().includes(query) ? "" : "none";
  });
});

/* DATA SAVER */

function setDataSaver(enabled) {
  document.body.classList.toggle("data-saving",enabled);

  document.querySelectorAll("img").forEach(image => {
    image.loading = enabled ? "lazy" : "eager";
  });

  try {
    localStorage.setItem("instmax_data_saver",String(enabled));
  } catch(error) {}
}

const saverToggle = $("dataSaver");

let saverEnabled = false;
try {
  saverEnabled = localStorage.getItem("instmax_data_saver") === "true";
} catch(error) {}

saverToggle.checked = saverEnabled;
setDataSaver(saverEnabled);

saverToggle.addEventListener("change",() => {
  setDataSaver(saverToggle.checked);
});

/* PWA INSTALL */

window.addEventListener("beforeinstallprompt",event => {
  event.preventDefault();
  installPrompt = event;
  $("installBtn").hidden = false;
});

$("installBtn").addEventListener("click",async () => {
  if (!installPrompt) {
    alert("If available, use your browser menu and select Install App or Add to Home Screen. HTTPS is required.");
    return;
  }

  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
});

window.addEventListener("appinstalled",() => {
  $("installBtn").textContent = "✓ INSTMAX Installed";
  installPrompt = null;
});

/* SERVICE WORKER */

if ("serviceWorker" in navigator && location.protocol === "https:") {
  window.addEventListener("load",() => {
    navigator.serviceWorker.register("./service-worker.js")
      .catch(error => console.error("PWA registration failed:",error));
  });
}

createThemeOptions();
updatePostCount();
