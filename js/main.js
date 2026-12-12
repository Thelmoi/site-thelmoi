(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ——— Mobile menu ——— */
  const menu = document.getElementById("menu");
  const burger = document.querySelector(".burger");
  const menuClose = document.querySelector(".menu-close");

  function openMenu() {
    if (!menu) return;
    menu.classList.add("open");
    menu.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    burger?.setAttribute("aria-expanded", "true");
  }

  function closeMenu() {
    if (!menu) return;
    menu.classList.remove("open");
    menu.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    burger?.setAttribute("aria-expanded", "false");
  }

  burger?.addEventListener("click", openMenu);
  menuClose?.addEventListener("click", closeMenu);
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
      id: "BkCpHlPqzE",
      title: "J’AI 1 AN DE PLUS… ET JE LE FÊTE À L’AUTRE BOUT DU MONDE 🌏",
      date: "2026-11-16T00:11:17+00:00",
    },
  ];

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
    if (img.dataset.vid === id) return;
    img.dataset.vid = id;
    delete img.dataset.fallback;
    img.alt = "Miniature YouTube";
    img.onerror = () => {
      if (img.dataset.fallback === "1") return;
      img.dataset.fallback = "1";
      img.src = thumbUrl(id, "hqdefault");
    };
    img.src = thumbUrl(id, "maxresdefault");
  }

  function initCarousel(videos) {
    const root = document.querySelector("[data-yt-carousel]");
    if (!root || !videos?.length) return;

    const list = videos.slice(0, 3);
    let index = 0;
    let timer = null;
    let paused = false;

    const sideL = root.querySelector(".side.l");
    const sideR = root.querySelector(".side.r");
    const main = root.querySelector(".main");
    const titleEl = main?.querySelector(".cap h3");
    const subEl = main?.querySelector(".cap p");
    const durEl = main?.querySelector(".dur");
    const dots = [...document.querySelectorAll(".dots [data-dot]")];

    if (durEl) durEl.hidden = true;

    function at(i) {
      return list[(i + list.length) % list.length];
    }

    function render() {
      const prev = at(index - 1);
      const cur = at(index);
      const next = at(index + 1);

      setThumb(sideL?.querySelector("img"), prev.id);
      setThumb(main?.querySelector("img"), cur.id);
      setThumb(sideR?.querySelector("img"), next.id);

      if (sideL) {
        sideL.href = `https://www.youtube.com/watch?v=${prev.id}`;
        sideL.setAttribute("aria-label", prev.title);
      }
      if (sideR) {
        sideR.href = `https://www.youtube.com/watch?v=${next.id}`;
        sideR.setAttribute("aria-label", next.title);
      }
      if (main) {
        main.href = `https://www.youtube.com/watch?v=${cur.id}`;
        main.setAttribute("aria-label", cur.title);
      }
      if (titleEl) titleEl.textContent = cur.title;
      if (subEl) subEl.textContent = formatDate(cur.date);

      dots.forEach((d, i) => d.classList.toggle("on", i === index));
    }

    function go(to) {
      index = (to + list.length) % list.length;
      render();
    }

    function next() {
      go(index + 1);
    }

    function prev() {
      go(index - 1);
    }

    function start() {
      if (reduceMotion || list.length < 2) return;
      stop();
      timer = window.setInterval(() => {
        if (!paused) next();
      }, 6000);
    }

    function stop() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    }

    root.addEventListener("mouseenter", () => {
      paused = true;
    });
    root.addEventListener("mouseleave", () => {
      paused = false;
    });

    dots.forEach((d, i) => {
      d.addEventListener("click", () => {
        go(i);
        start();
      });
    });

    /* swipe */
    let startX = 0;
    let dx = 0;
    root.addEventListener(
      "touchstart",
      (e) => {
        startX = e.changedTouches[0].clientX;
        dx = 0;
        paused = true;
      },
      { passive: true }
    );
    root.addEventListener(
      "touchmove",
      (e) => {
        dx = e.changedTouches[0].clientX - startX;
      },
      { passive: true }
    );
    root.addEventListener(
      "touchend",
      () => {
        if (Math.abs(dx) > 40) {
          if (dx < 0) next();
          else prev();
          start();
        }
        paused = false;
      },
      { passive: true }
    );

    render();
    start();
  }

  async function loadVideos() {
    try {
      const res = await fetch("/api/videos", { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error("api");
      const data = await res.json();
      if (!data.videos?.length) throw new Error("empty");
      return data.videos;
    } catch {
      return FALLBACK_VIDEOS;
    }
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
