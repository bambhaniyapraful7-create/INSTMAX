
"use strict";

const $ = id => document.getElementById(id);

const CONFIG = window.INSTMAX_CONFIG;

if (!CONFIG || !CONFIG.SUPABASE_URL || !CONFIG.SUPABASE_PUBLISHABLE_KEY) {
  alert("Supabase config.js check karo.");
  throw new Error("Supabase config missing");
}

const supabaseClient = window.supabase.createClient(
  CONFIG.SUPABASE_URL,
  CONFIG.SUPABASE_PUBLISHABLE_KEY
);

let currentUser = null;
let currentProfile = null;
let postsCache = [];
let reelsCache = [];
let selectedPhoto = null;
let selectedReel = null;

function showMessage(message) {
  alert(message);
}

function showPage(pageId) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.remove("active-page");
  });

  const page = $(pageId);
  if (page) page.classList.add("active-page");

  document.querySelectorAll(".nav-item").forEach(btn => {
    btn.classList.toggle(
      "active",
      btn.dataset.page === pageId || btn.dataset.target === pageId
    );
  });
}

document.addEventListener("click", event => {
  const nav = event.target.closest("[data-page], [data-target]");
  if (!nav) return;

  const page = nav.dataset.page || nav.dataset.target;
  if (page) showPage(page);
});

// AUTH
async function signUp() {
  const name = $("signupName")?.value.trim();
  const username = $("signupUsername")?.value.trim();
  const email = $("signupEmail")?.value.trim();
  const password = $("signupPassword")?.value;

  if (!name || !username || !email || !password) {
    return showMessage("Badhi details bharo.");
  }

  if (password.length < 8) {
    return showMessage("Password at least 8 characters rakho.");
  }

  const { error } = await supabaseClient.auth.signUp({
    email,
    password,
    options: {
      data: {
        display_name: name,
        username: username.toLowerCase()
      }
    }
  });

  if (error) return showMessage(error.message);

  showMessage("Signup request complete. Email verification check karo.");
}

async function signIn() {
  const email = $("loginEmail")?.value.trim();
  const password = $("loginPassword")?.value;

  if (!email || !password) {
    return showMessage("Email aur password bharo.");
  }

  const { error } = await supabaseClient.auth.signInWithPassword({
    email,
    password
  });

  if (error) return showMessage(error.message);

  await loadApp();
}

async function signOut() {
  const { error } = await supabaseClient.auth.signOut();

  if (error) return showMessage(error.message);

  currentUser = null;
  currentProfile = null;
  location.reload();
}

// PROFILE
async function loadProfile() {
  const { data, error } = await supabaseClient
    .from("profiles")
    .select("*")
    .eq("id", currentUser.id)
    .maybeSingle();

  if (error) {
    console.error(error);
    return;
  }

  currentProfile = data;

  if ($("profileName")) {
    $("profileName").textContent =
      data?.display_name || data?.username || "INSTMAX User";
  }

  if ($("profileUsername")) {
    $("profileUsername").textContent =
      "@" + (data?.username || "member");
  }
}

async function saveProfile() {
  const displayName = $("editDisplayName")?.value.trim();
  const bio = $("editBio")?.value.trim();

  if (!displayName) return showMessage("Name required.");

  const { error } = await supabaseClient
    .from("profiles")
    .update({
      display_name: displayName,
      bio: bio || ""
    })
    .eq("id", currentUser.id);

  if (error) return showMessage(error.message);

  await loadProfile();
  showMessage("Profile updated.");
}

// PHOTO UPLOAD
$("photoInput")?.addEventListener("change", event => {
  selectedPhoto = event.target.files?.[0] || null;

  if (!selectedPhoto) return;

  if (!["image/jpeg", "image/png", "image/webp"].includes(selectedPhoto.type)) {
    selectedPhoto = null;
    return showMessage("Only JPG, PNG, WEBP images allowed.");
  }

  if (selectedPhoto.size > 5 * 1024 * 1024) {
    selectedPhoto = null;
    return showMessage("Image maximum size 5MB.");
  }

  const preview = $("photoPreview");
  if (preview) {
    preview.src = URL.createObjectURL(selectedPhoto);
    preview.hidden = false;
  }
});

// CREATE POST
async function publishPost() {
  const content = $("postText")?.value.trim();

  if (!content && !selectedPhoto) {
    return showMessage("Write something or select a photo.");
  }

  let imagePath = null;

  if (selectedPhoto) {
    const ext = selectedPhoto.name.split(".").pop().toLowerCase();
    const path = `${currentUser.id}/${crypto.randomUUID()}.${ext}`;

    const { error: uploadError } = await supabaseClient.storage
      .from("instmax-media")
      .upload(path, selectedPhoto, {
        contentType: selectedPhoto.type,
        upsert: false
      });

    if (uploadError) return showMessage(uploadError.message);

    imagePath = path;
  }

  const { error } = await supabaseClient
    .from("posts")
    .insert({
      user_id: currentUser.id,
      content: content || "",
      image_path: imagePath
    });

  if (error) return showMessage(error.message);

  if ($("postText")) $("postText").value = "";
  if ($("photoInput")) $("photoInput").value = "";
  if ($("photoPreview")) $("photoPreview").hidden = true;

  selectedPhoto = null;

  await loadPosts();
  showMessage("Post published!");
}

// LOAD POSTS
async function loadPosts() {
  const feed = $("feed");
  if (!feed) return;

  const { data, error } = await supabaseClient
    .from("posts")
    .select("id,user_id,content,image_path,created_at,profiles(username,display_name)")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    console.error(error);
    feed.textContent = "Posts load nahi hue.";
    return;
  }

  postsCache = data || [];
  feed.replaceChildren();

  for (const post of postsCache) {
    const card = document.createElement("article");
    card.className = "post-card";

    const name = document.createElement("strong");
    name.textContent =
      post.profiles?.display_name || post.profiles?.username || "INSTMAX User";

    const username = document.createElement("small");
    username.textContent = " @" + (post.profiles?.username || "member");

    const content = document.createElement("p");
    content.textContent = post.content || "";

    card.append(name, username, content);

    if (post.image_path) {
      const { data: signed } = await supabaseClient.storage
        .from("instmax-media")
        .createSignedUrl(post.image_path, 3600);

      if (signed?.signedUrl) {
        const image = document.createElement("img");
        image.src = signed.signedUrl;
        image.alt = "Post image";
        image.loading = "lazy";
        image.style.maxWidth = "100%";
        card.append(image);
      }
    }

    const actions = document.createElement("div");
    actions.className = "post-actions";

    const like = document.createElement("button");
    like.type = "button";
    like.textContent = "♡ Like";
    like.addEventListener("click", () => toggleLike(post.id));

    const save = document.createElement("button");
    save.type = "button";
    save.textContent = "🔖 Save";
    save.addEventListener("click", () => savePost(post.id));

    const share = document.createElement("button");
    share.type = "button";
    share.textContent = "↗ Share";
    share.addEventListener("click", () => sharePost(post.id));

    actions.append(like, save, share);
    card.append(actions);
    feed.append(card);
  }
}

// LIKE
async function toggleLike(postId) {
  const { data: existing, error: findError } = await supabaseClient
    .from("likes")
    .select("id")
    .eq("post_id", postId)
    .eq("user_id", currentUser.id)
    .maybeSingle();

  if (findError) return showMessage(findError.message);

  if (existing) {
    const { error } = await supabaseClient
      .from("likes")
      .delete()
      .eq("id", existing.id);

    if (error) return showMessage(error.message);
  } else {
    const { error } = await supabaseClient
      .from("likes")
      .insert({
        post_id: postId,
        user_id: currentUser.id
      });

    if (error) return showMessage(error.message);
  }

  await loadPosts();
}

// SAVE POST
async function savePost(postId) {
  const { error } = await supabaseClient
    .from("saved_posts")
    .insert({
      post_id: postId,
      user_id: currentUser.id
    });

  if (error) {
    if (error.code === "23505") {
      return showMessage("Already saved.");
    }
    return showMessage(error.message);
  }

  showMessage("Post saved.");
}

// SHARE
async function sharePost(postId) {
  const url = `${location.origin}${location.pathname}#post-${postId}`;

  if (navigator.share) {
    try {
      await navigator.share({ title: "INSTMAX Post", url });
    } catch (error) {
      if (error.name !== "AbortError") showMessage("Share failed.");
    }
  } else {
    try {
      await navigator.clipboard.writeText(url);
      showMessage("Link copied.");
    } catch {
      showMessage(url);
    }
  }
}

// REELS UPLOAD
$("reelInput")?.addEventListener("change", event => {
  selectedReel = event.target.files?.[0] || null;

  if (!selectedReel) return;

  if (!selectedReel.type.startsWith("video/")) {
    selectedReel = null;
    return showMessage("Select a video file.");
  }

  if (selectedReel.size > 25 * 1024 * 1024) {
    selectedReel = null;
    return showMessage("Video maximum size 25MB.");
  }
});

async function uploadReel() {
  const caption = $("reelCaption")?.value.trim();

  if (!selectedReel) {
    return showMessage("Select a video first.");
  }

  const ext = selectedReel.name.split(".").pop().toLowerCase();
  const path = `${currentUser.id}/${crypto.randomUUID()}.${ext}`;

  const { error: uploadError } = await supabaseClient.storage
    .from("instmax-reels")
    .upload(path, selectedReel, {
      contentType: selectedReel.type,
      upsert: false
    });

  if (uploadError) return showMessage(uploadError.message);

  const { error } = await supabaseClient
    .from("reels")
    .insert({
      user_id: currentUser.id,
      caption: caption || "",
      video_path: path
    });

  if (error) return showMessage(error.message);

  selectedReel = null;
  if ($("reelInput")) $("reelInput").value = "";
  if ($("reelCaption")) $("reelCaption").value = "";

  await loadReels();
  showMessage("Reel uploaded.");
}

// LOAD REELS
async function loadReels() {
  const container = $("reelsFeed");
  if (!container) return;

  const { data, error } = await supabaseClient
    .from("reels")
    .select("id,user_id,caption,video_path,created_at,profiles(username,display_name)")
    .order("created_at", { ascending: false })
    .limit(30);

  if (error) {
    console.error(error);
    container.textContent = "Reels load nahi hue.";
    return;
  }

  reelsCache = data || [];
  container.replaceChildren();

  for (const reel of reelsCache) {
    const { data: signed, error: urlError } = await supabaseClient.storage
      .from("instmax-reels")
      .createSignedUrl(reel.video_path, 3600);

    if (urlError || !signed?.signedUrl) continue;

    const card = document.createElement("article");
    card.className = "reel-card";

    const video = document.createElement("video");
    video.src = signed.signedUrl;
    video.controls = true;
    video.playsInline = true;
    video.preload = "metadata";
    video.style.width = "100%";
    video.style.maxHeight = "70vh";

    const caption = document.createElement("p");
    caption.textContent = reel.caption || "";

    const creator = document.createElement("small");
    creator.textContent =
      "@" + (reel.profiles?.username || "member");

    card.append(video, caption, creator);
    container.append(card);
  }
}

// BUTTONS
$("signupBtn")?.addEventListener("click", signUp);
$("loginBtn")?.addEventListener("click", signIn);
$("logoutBtn")?.addEventListener("click", signOut);
$("publishBtn")?.addEventListener("click", publishPost);
$("saveProfileBtn")?.addEventListener("click", saveProfile);
$("uploadReelBtn")?.addEventListener("click", uploadReel);

// APP START
async function loadApp() {
  const { data, error } = await supabaseClient.auth.getSession();

  if (error) {
    console.error(error);
    return;
  }

  currentUser = data.session?.user || null;

  const authPanel = $("authPanel");
  const appLayout = $("appLayout");

  if (!currentUser) {
    if (authPanel) authPanel.hidden = false;
    if (appLayout) appLayout.hidden = true;
    return;
  }

  if (authPanel) authPanel.hidden = true;
  if (appLayout) appLayout.hidden = false;

  await loadProfile();
  await loadPosts();
  await loadReels();
}

supabaseClient.auth.onAuthStateChange((_event, session) => {
  currentUser = session?.user || null;
  setTimeout(() => loadApp(), 0);
});

loadApp();
