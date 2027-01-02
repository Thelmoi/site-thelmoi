const message = document.getElementById("message");
let messageTimer;

document.querySelectorAll("[data-soon]").forEach(function (link) {
  link.addEventListener("click", function (event) {
    event.preventDefault();
    message.textContent = link.dataset.soon;
    message.classList.add("is-visible");
    clearTimeout(messageTimer);
    messageTimer = setTimeout(function () {
      message.classList.remove("is-visible");
    }, 1800);
  });
});

const reveals = document.querySelectorAll(".reveal");
const scrolled = document.querySelectorAll("[data-scroll]");
const bottomBar = document.querySelector(".bottom-bar");
const galleryRow = document.querySelector(".gallery-row");
let galleryIsFree = false;

function limit(value) {
  return Math.max(0, Math.min(1, value));
}

function onScroll() {
  reveals.forEach(function (element) {
    if (element.getBoundingClientRect().top < innerHeight * 0.86) {
      element.classList.add("is-visible");
    }
  });

  scrolled.forEach(function (element) {
    const box = element.getBoundingClientRect();
    let progress = 1 - box.bottom / (innerHeight + box.height);
    if (element.dataset.scroll === "pinned") {
      progress = -box.top / (box.height - innerHeight);
    }
    element.style.setProperty("--q", limit(progress));
  });

  bottomBar.style.setProperty("--b", limit((scrollY - 300) / 120));

  if (galleryRow && !galleryIsFree) {
    const box = galleryRow.getBoundingClientRect();
    const progress = 1 - box.bottom / (innerHeight + box.height);
    galleryRow.scrollLeft = Math.max(0, progress - 0.42) * 1300;
  }
}

window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", onScroll);
window.addEventListener("load", onScroll);
onScroll();

let dragStart = null;
let scrollStart = 0;
let dragDistance = 0;

if (galleryRow) {
  galleryRow.addEventListener(
    "touchstart",
    function () {
      galleryIsFree = true;
    },
    { passive: true },
  );

  galleryRow.addEventListener(
    "wheel",
    function (event) {
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) galleryIsFree = true;
    },
    { passive: true },
  );

  galleryRow.addEventListener("pointerdown", function (event) {
    if (event.pointerType !== "mouse") return;
    galleryIsFree = true;
    dragStart = event.clientX;
    scrollStart = galleryRow.scrollLeft;
    dragDistance = 0;
    galleryRow.classList.add("is-dragging");
  });

  window.addEventListener("pointermove", function (event) {
    if (dragStart === null) return;
    dragDistance = Math.abs(event.clientX - dragStart);
    galleryRow.scrollLeft = scrollStart - (event.clientX - dragStart);
  });

  window.addEventListener("pointerup", function () {
    dragStart = null;
    galleryRow.classList.remove("is-dragging");
  });
}

const zoom = document.getElementById("zoom");
const zoomImage = zoom.querySelector("img");
const zoomClose = zoom.querySelector("button");

function closeZoom() {
  zoom.classList.remove("is-open");
}

document
  .querySelectorAll(".moodboard img, .gallery-row img, .duo img, .zoomable, .wall-columns img")
  .forEach(function (image) {
    image.addEventListener("click", function () {
      if (image.closest(".gallery-row") && dragDistance > 6) return;
      zoomImage.src = image.currentSrc || image.src;
      zoomImage.alt = image.alt;
      zoom.classList.toggle("is-tall", Boolean(image.closest(".wall-columns")));
      zoom.classList.add("is-open");
      zoom.querySelector("div").scrollTop = 0;
    });
  });

zoom.addEventListener("click", function (event) {
  if (event.target !== zoomImage) closeZoom();
});

zoomClose.addEventListener("click", closeZoom);

document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") closeZoom();
});

const star = document.getElementById("star");

if (star && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  let extraTurn = 0;
  let angle = 0;

  function turnStar() {
    const target = -star.getBoundingClientRect().top * 0.16 + extraTurn;
    angle += (target - angle) * 0.07;
    star.style.setProperty("--r", angle + "deg");
    requestAnimationFrame(turnStar);
  }

  star.addEventListener("click", function () {
    extraTurn += 144;
  });

  turnStar();
}
