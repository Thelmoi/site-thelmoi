(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ——— Mobile menu ——— */
  const menu = document.getElementById("menu");
  const overlay = document.getElementById("menu-overlay");
  const burger = document.querySelector(".burger");

  function openMenu() {
    if (!menu) return;
    menu.classList.add("open");
    menu.setAttribute("aria-hidden", "false");
    menu.hidden = false;
    overlay?.classList.add("open");
    if (overlay) overlay.hidden = false;
    document.body.classList.add("menu-open");
    burger?.classList.add("is-open");
    burger?.setAttribute("aria-expanded", "true");
    burger?.setAttribute("aria-label", "Fermer le menu");
  }

  function closeMenu() {
    if (!menu) return;
    menu.classList.remove("open");
    menu.setAttribute("aria-hidden", "true");
    overlay?.classList.remove("open");
    document.body.classList.remove("menu-open");
    burger?.classList.remove("is-open");
    burger?.setAttribute("aria-expanded", "false");
    burger?.setAttribute("aria-label", "Ouvrir le menu");
    window.setTimeout(() => {
      if (!menu.classList.contains("open")) {
        menu.hidden = true;
        if (overlay) overlay.hidden = true;
      }
    }, 280);
  }

  burger?.addEventListener("click", () => {
    if (menu?.classList.contains("open")) closeMenu();
    else openMenu();
  });
  overlay?.addEventListener("click", closeMenu);
  menu?.querySelectorAll("a").forEach((a) => a.addEventListener("click", closeMenu));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeMenu();
  });

  /* ——— YouTube carousel ——— */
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
  ];

  let videosPromise = null;

  function formatDate(iso) {
    if (!iso) return "";
    try {
      return new Intl.DateTimeFormat("fr-FR", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date(iso));
    } catch {
      return "";
    }
  }

  function thumbUrl(id, quality) {
    return `https://i.ytimg.com/vi/${id}/${quality}.jpg`;
  }

  function setThumb(img, id) {
    if (!img || !id) return;
    if (img.dataset.vid === id && img.dataset.ready === "1") return;
    img.dataset.vid = id;
    img.dataset.ready = "0";
    img.alt = "Miniature YouTube";

    const apply = (quality, isFallback) => {
      const probe = new Image();
      probe.onload = () => {
        if (probe.naturalWidth <= 120 && !isFallback) {
          apply("hqdefault", true);
          return;
        }
        img.src = probe.src;
        img.dataset.ready = "1";
        if (isFallback) img.dataset.fallback = "1";
        else delete img.dataset.fallback;
      };
      probe.onerror = () => {
        if (!isFallback) apply("hqdefault", true);
      };
      probe.src = thumbUrl(id, quality);
    };

    apply("maxresdefault", false);
  }

  function initCarousel(videos) {
    const root = document.querySelector("[data-yt-carousel]");
    if (!root || !videos?.length) return;

    const list = videos.slice(0, 3);
    const track = root.querySelector("[data-yt-track]");
    const titleEl = root.querySelector("[data-yt-title]");
    const dateEl = root.querySelector("[data-yt-date]");
    const dots = [...root.querySelectorAll("[data-dot]")];
    if (!track) return;

    let index = 0;
    let timer = null;
    let resumeTimer = null;
    let dragX = 0;
    let startX = 0;
    let dragging = false;
    let moved = false;
    let width = 0;

    track.innerHTML = "";
    list.forEach((video, i) => {
      const a = document.createElement("a");
      a.className = "yt-slide";
      a.href = `https://www.youtube.com/watch?v=${video.id}`;
      a.target = "_blank";
      a.rel = "noopener";
      a.setAttribute("aria-label", video.title);
      a.dataset.index = String(i);

      const img = document.createElement("img");
      img.width = 1280;
      img.height = 720;
      img.decoding = "async";
      img.draggable = false;
      setThumb(img, video.id);

      const play = document.createElement("span");
      play.className = "play";
      play.setAttribute("aria-hidden", "true");

      a.append(img, play);
      a.addEventListener("click", (e) => {
        if (moved) {
          e.preventDefault();
          moved = false;
        }
      });
      track.appendChild(a);
    });

    function measure() {
      width = root.querySelector(".yt-viewport")?.clientWidth || root.clientWidth;
    }

    function updateMeta() {
      const cur = list[index];
      if (titleEl) titleEl.textContent = cur.title;
      if (dateEl) dateEl.textContent = formatDate(cur.date);
      dots.forEach((d, i) => d.classList.toggle("on", i === index));
      track.querySelectorAll(".yt-slide").forEach((slide, i) => {
        slide.classList.toggle("is-active", i === index);
      });
    }

    function render(animate) {
      measure();
      const offset = -index * width + dragX;
      track.style.transition = animate && !reduceMotion ? "transform 0.35s ease" : "none";
      track.style.transform = `translate3d(${offset}px, 0, 0)`;
      updateMeta();
    }

    function go(to, animate = true) {
      index = ((to % list.length) + list.length) % list.length;
      dragX = 0;
      render(animate);
    }

    function next() {
      go(index + 1);
    }

    function stopAuto() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      if (resumeTimer) {
        clearTimeout(resumeTimer);
        resumeTimer = null;
      }
    }

    function startAuto() {
      if (reduceMotion || list.length < 2) return;
      stopAuto();
      timer = window.setInterval(next, 6000);
    }

    function pauseThenResume() {
      stopAuto();
      resumeTimer = window.setTimeout(startAuto, 4000);
    }

    root.addEventListener("mouseenter", stopAuto);
    root.addEventListener("mouseleave", () => {
      if (!dragging) startAuto();
    });

    dots.forEach((d, i) => {
      d.addEventListener("click", () => {
        go(i);
        pauseThenResume();
      });
    });

    const viewport = root.querySelector(".yt-viewport");

    function onPointerDown(clientX) {
      dragging = true;
      moved = false;
      startX = clientX;
      dragX = 0;
      stopAuto();
      track.style.transition = "none";
      measure();
    }

    function onPointerMove(clientX) {
      if (!dragging) return;
      dragX = clientX - startX;
      if (Math.abs(dragX) > 8) moved = true;
      const offset = -index * width + dragX;
      track.style.transform = `translate3d(${offset}px, 0, 0)`;
    }

    function onPointerUp() {
      if (!dragging) return;
      dragging = false;
      const threshold = Math.max(48, width * 0.18);
      if (dragX <= -threshold) go(index + 1);
      else if (dragX >= threshold) go(index - 1);
      else go(index);
      pauseThenResume();
    }

    viewport?.addEventListener(
      "touchstart",
      (e) => {
        if (e.touches.length !== 1) return;
        onPointerDown(e.touches[0].clientX);
      },
      { passive: true }
    );
    viewport?.addEventListener(
      "touchmove",
      (e) => {
        if (!dragging || e.touches.length !== 1) return;
        onPointerMove(e.touches[0].clientX);
      },
      { passive: true }
    );
    viewport?.addEventListener("touchend", onPointerUp, { passive: true });
    viewport?.addEventListener("touchcancel", onPointerUp, { passive: true });

    window.addEventListener("resize", () => {
      dragX = 0;
      render(false);
    });

    render(false);
    startAuto();
  }

  function loadVideos() {
    if (videosPromise) return videosPromise;
    videosPromise = (async () => {
      try {
        const res = await fetch("/api/videos", { headers: { Accept: "application/json" } });
        if (!res.ok) throw new Error("api");
        const data = await res.json();
        if (!data.videos?.length) throw new Error("empty");
        return data.videos;
      } catch {
        return FALLBACK_VIDEOS;
      }
    })();
    return videosPromise;
  }

  if (document.querySelector("[data-yt-carousel]")) {
    loadVideos().then(initCarousel);
  }

  /* ——— Studio horizontal scroll ——— */
  const studioGrid = document.querySelector("[data-studio-grid]");
  if (studioGrid) {
    const left = document.querySelector(".ar.l");
    const right = document.querySelector(".ar.r");
    const step = () => Math.max(studioGrid.clientWidth * 0.7, 240);

    left?.addEventListener("click", () => {
      studioGrid.scrollBy({ left: -step(), behavior: reduceMotion ? "auto" : "smooth" });
    });
    right?.addEventListener("click", () => {
      studioGrid.scrollBy({ left: step(), behavior: reduceMotion ? "auto" : "smooth" });
    });
  }

  /* ——— Bio timeline ——— */
  const timeline = document.querySelector(".tl");
  if (timeline) {
    const items = [...timeline.querySelectorAll("li")];

    function updateTimeline() {
      const rect = timeline.getBoundingClientRect();
      const viewMid = window.innerHeight * 0.55;
      const start = rect.top;
      const end = rect.bottom;
      const span = Math.max(end - start, 1);
      let progress = ((viewMid - start) / span) * 100;
      progress = Math.min(100, Math.max(0, progress));
      timeline.style.setProperty("--tl-progress", `${progress}%`);

      items.forEach((li) => {
        const r = li.getBoundingClientRect();
        const visible = r.top < window.innerHeight * 0.85 && r.bottom > 0;
        li.classList.toggle("on", visible || reduceMotion);
      });
    }

    if (reduceMotion) {
      items.forEach((li) => li.classList.add("on"));
      timeline.style.setProperty("--tl-progress", "100%");
    } else {
      updateTimeline();
      window.addEventListener("scroll", updateTimeline, { passive: true });
      window.addEventListener("resize", updateTimeline);
    }
  }
})();
