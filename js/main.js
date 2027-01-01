const burger = document.getElementById("burger");
const menu = document.getElementById("menu");

function setMenu(isOpen) {
  menu.classList.toggle("open", isOpen);
  burger.classList.toggle("open", isOpen);
  burger.setAttribute("aria-expanded", isOpen);
  burger.setAttribute("aria-label", isOpen ? "Fermer le menu" : "Ouvrir le menu");
}

burger.addEventListener("click", function () {
  setMenu(!menu.classList.contains("open"));
});

menu.querySelectorAll("a").forEach(function (link) {
  link.addEventListener("click", function () {
    setMenu(false);
  });
});

document.addEventListener("click", function (event) {
  if (!menu.contains(event.target) && !burger.contains(event.target)) {
    setMenu(false);
  }
});

document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") {
    setMenu(false);
  }
});

const FALLBACK_VIDEOS = [
  {
    id: "6zHPEePn55U",
    title: "UNE JOURNÉE AVEC MOI (marché de fruits, mall, night market...)",
    date: "2026-12-06T14:04:26+00:00",
  },
  {
    id: "riG8k7dckp0",
    title: "ON A TESTÉ UN COIFFEUR EN THAÏLANDE (grosse erreur ?)",
    date: "2026-11-21T12:59:12+00:00",
  },
  {
    id: "BkCpHlPqrtE",
    title: "J’AI 1 AN DE PLUS… ET JE LE FÊTE À L’AUTRE BOUT DU MONDE 🌏",
    date: "2026-11-16T00:11:17+00:00",
  },
  {
    id: "w-cYYQ4xIcc",
    title: "UNE JOURNÉE DANS UN VILLAGE PERDU EN THAILANDE 🇹🇭 (j’étais pas prête)",
    date: "",
  },
  {
    id: "ZPJNTex-at8",
    title: "SE LANCER SUR LES RÉSEAUX… C'EST PLUS DUR QUE PRÉVU ! | GIRL TALK 💗",
    date: "",
  },
];

const mainVideo = document.getElementById("main-video");
const otherVideos = document.getElementById("other-videos");

function cleanTitle(title) {
  return title
    .replace(/\([^)]*\)/g, "")
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{1F1E6}-\u{1F1FF}]/gu, "")
    .replace(/\|.*$/, "")
    .replace(/\s+/g, " ")
    .trim();
}

function formatDate(date) {
  if (!date) return "";
  return new Date(date).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function loadThumb(img, id) {
  function useFallback() {
    img.onload = null;
    img.onerror = null;
    img.src = "https://i.ytimg.com/vi/" + id + "/sddefault.jpg";
  }

  img.onload = function () {
    if (img.naturalWidth <= 120) useFallback();
  };
  img.onerror = useFallback;
  img.src = "https://i.ytimg.com/vi/" + id + "/maxresdefault.jpg";
}

function createVideo(video, isMain) {
  const title = cleanTitle(video.title);

  const link = document.createElement("a");
  link.className = "video";
  link.href = "https://www.youtube.com/watch?v=" + video.id;
  link.target = "_blank";
  link.rel = "noopener";

  const thumb = document.createElement("span");
  thumb.className = "thumb";

  const img = document.createElement("img");
  img.alt = title;
  img.width = 1280;
  img.height = 720;
  if (isMain) img.fetchPriority = "high";
  loadThumb(img, video.id);
  thumb.appendChild(img);

  const heading = document.createElement("h3");
  heading.className = "video-title";
  heading.textContent = title;

  link.appendChild(thumb);

  if (isMain) {
    const play = document.createElement("span");
    play.className = "play";
    thumb.appendChild(play);

    const meta = document.createElement("div");
    meta.className = "video-meta";
    meta.appendChild(heading);

    if (video.date) {
      const date = document.createElement("p");
      date.className = "video-date";
      date.textContent = formatDate(video.date);
      meta.appendChild(date);
    }

    link.appendChild(meta);
  } else {
    link.appendChild(heading);
  }

  return link;
}

function showVideos(videos) {
  mainVideo.innerHTML = "";
  otherVideos.innerHTML = "";
  mainVideo.appendChild(createVideo(videos[0], true));
  videos.slice(1, 5).forEach(function (video) {
    otherVideos.appendChild(createVideo(video, false));
  });
}

function updateVideos(videos) {
  const isSame = FALLBACK_VIDEOS.every(function (video, index) {
    return videos[index] && videos[index].id === video.id;
  });

  if (!isSame) {
    showVideos(videos);
    return;
  }

  document.querySelectorAll("#main-video .video-title, #other-videos .video-title").forEach(function (title, index) {
    title.textContent = cleanTitle(videos[index].title);
  });
}

if (mainVideo && otherVideos) {
  showVideos(FALLBACK_VIDEOS);

  fetch("/api/videos")
    .then(function (response) {
      return response.json();
    })
    .then(function (data) {
      if (data.videos && data.videos.length > 0) {
        updateVideos(data.videos);
      }
    })
    .catch(function () {});
}

const REELS = [
  "Dg78JKEBWja",
  "Dg5XYf9Bv62",
  "De1RhTtvcu-",
  "DezZVb2ODdc",
  "DeumFPYOeLD",
  "DeuJysfO54t",
  "DetVulVuQ9-",
  "DerfNPUOycl",
  "Deq4UA4OKdJ",
  "DepNhKTOznn",
  "DeoiYIyuKJn",
  "DemnH5VueY8",
];

const reels = document.getElementById("reels");

if (reels) {
  for (let copy = 0; copy < 2; copy++) {
    const group = document.createElement("div");
    group.className = "reels-group";
    if (copy === 1) {
      group.setAttribute("aria-hidden", "true");
    }
    REELS.forEach(function (id) {
      const link = document.createElement("a");
      link.className = "reel";
      link.href = "https://www.instagram.com/reel/" + id + "/";
      link.target = "_blank";
      link.rel = "noopener";
      link.setAttribute("aria-label", "Voir cette vidéo sur Instagram");
      if (copy === 1) {
        link.setAttribute("tabindex", "-1");
      }
      const img = document.createElement("img");
      img.src = "/images/reels/" + id + ".webp";
      img.alt = "";
      img.width = 540;
      img.height = 840;
      img.fetchPriority = "low";
      const play = document.createElement("span");
      play.className = "play";
      link.appendChild(img);
      link.appendChild(play);
      group.appendChild(link);
    });
    reels.appendChild(group);
  }
}
