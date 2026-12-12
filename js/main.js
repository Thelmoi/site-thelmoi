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

  function applyThumb(img, id, priority) {
    if (!img || !id) return;
    const mq = thumbUrl(id, "mqdefault");
    const sd = thumbUrl(id, "sddefault");
    img.dataset.vid = id;
    img.src = sd;
    img.srcset = `${mq} 320w, ${sd} 640w`;
    img.sizes = "(max-width: 480px) 100vw, 640px";
    img.width = 640;
    img.height = 360;
    img.decoding = "async";
    img.draggable = false;
    if (priority) {
      img.fetchPriority = "high";
      img.removeAttribute("loading");
    } else {
      img.fetchPriority = "low";
      img.loading = "lazy";
    }
  }

  function initCarousel(root) {
    const track = root.querySelector("[data-yt-track]");
    const titleEl = root.querySelector("[data-yt-title]");
    const dateEl = root.querySelector("[data-yt-date]");
    const dots = [...root.querySelectorAll("[data-dot]")];
    if (!track) return;

    let list = FALLBACK_VIDEOS.slice(0, 3);
    let index = 0;
    let timer = null;
    let resumeTimer = null;
    let dragX = 0;
    let startX = 0;
    let dragging = false;
    let moved = false;
    let width = 0;

    function slides() {
      return [...track.querySelectorAll(".yt-slide")];
    }

    function syncSlides(videos) {
      const next = videos.slice(0, 3);
      if (!next.length) return;
      list = next;
      const nodes = slides();
      list.forEach((video, i) => {
        let slide = nodes[i];
        if (!slide) {
          slide = document.createElement("a");
          slide.className = "yt-slide";
          slide.target = "_blank";
          slide.rel = "noopener";
          const img = document.createElement("img");
          const play = document.createElement("span");
          play.className = "play";
          play.setAttribute("aria-hidden", "true");
          slide.append(img, play);
          track.appendChild(slide);
        }
        slide.href = `https://www.youtube.com/watch?v=${video.id}`;
        slide.setAttribute("aria-label", video.title);
        slide.dataset.index = String(i);
        const img = slide.querySelector("img");
        if (img) {
          img.alt = video.title;
          if (img.dataset.vid !== video.id) applyThumb(img, video.id, i === 0);
          else if (i === 0) {
            img.fetchPriority = "high";
            img.removeAttribute("loading");
          } else {
            img.fetchPriority = "low";
            img.loading = "lazy";
          }
        }
      });
      while (slides().length > list.length) {
        track.removeChild(track.lastElementChild);
      }
      updateMeta();
    }

    function measure() {
      width = root.querySelector(".yt-viewport")?.clientWidth || root.clientWidth;
    }

    function updateMeta() {
      const cur = list[index];
      if (!cur) return;
      if (titleEl) titleEl.textContent = cur.title;
      if (dateEl) dateEl.textContent = formatDate(cur.date);
      dots.forEach((d, i) => d.classList.toggle("on", i === index));
      slides().forEach((slide, i) => {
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
      if (!list.length) return;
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

    track.addEventListener("click", (e) => {
      if (!moved) return;
      const link = e.target.closest("a.yt-slide");
      if (link) e.preventDefault();
      moved = false;
    });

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

    return {
      update(videos) {
        const same =
          videos?.length === list.length &&
          videos.every((v, i) => v.id === list[i].id && v.title === list[i].title && v.date === list[i].date);
        if (same) return;
        const keepIndex = index;
        syncSlides(videos);
        index = Math.min(keepIndex, list.length - 1);
        render(false);
      },
    };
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

  const carouselRoot = document.querySelector("[data-yt-carousel]");
  if (carouselRoot) {
    const carousel = initCarousel(carouselRoot);
    loadVideos().then((videos) => carousel?.update(videos));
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
