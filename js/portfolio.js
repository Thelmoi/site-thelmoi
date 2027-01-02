const message = document.getElementById("message");
let messageTimer;

function showMessage(text) {
  message.textContent = text;
  message.classList.add("is-visible");
  clearTimeout(messageTimer);
  messageTimer = setTimeout(function () {
    message.classList.remove("is-visible");
  }, 1800);
}

document.querySelectorAll("[data-soon]").forEach(function (link) {
  link.addEventListener("click", function (event) {
    event.preventDefault();
    showMessage(link.dataset.soon);
  });
});

const folders = document.querySelectorAll(".page-top .folder");

if (folders.length > 1) {
  folders.forEach(function (folder, index) {
    setTimeout(
      function () {
        folder.classList.add("is-open");
      },
      500 + index * 280,
    );
    setTimeout(
      function () {
        folder.classList.remove("is-open");
      },
      1500 + index * 280,
    );
  });
}

document.querySelectorAll(".folder").forEach(function (folder) {
  folder.addEventListener("click", function (event) {
    if (folder.closest(".main-folder")) return;

    folder.classList.add("is-open");

    if (folder.dataset.soon) {
      setTimeout(function () {
        folder.classList.remove("is-open");
      }, 1700);
      return;
    }

    if (event.metaKey || event.ctrlKey) return;

    event.preventDefault();
    setTimeout(function () {
      window.location.href = folder.href;
    }, 480);
  });
});

window.addEventListener("pageshow", function (event) {
  if (event.persisted) {
    document.querySelectorAll(".page-top .folder").forEach(function (folder) {
      if (!folder.closest(".main-folder")) folder.classList.remove("is-open");
    });
  }
});

const sites = document.querySelector(".sites");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function getScreens(card) {
  return card.querySelectorAll(".screen-laptop img, .screen-phone img");
}

function getPosition(image) {
  const transform = getComputedStyle(image).transform;
  return transform === "none" ? "translateY(0)" : transform;
}

function stopAnimations(image) {
  image.getAnimations().forEach(function (animation) {
    animation.cancel();
  });
}

function startScroll(card) {
  const picture = card.querySelector(".project-image");
  if (picture.classList.contains("is-scrolling")) return;
  picture.classList.add("is-scrolling");

  getScreens(card).forEach(function (image) {
    const distance = image.offsetHeight - image.parentElement.offsetHeight;
    if (distance <= 0) return;

    const start = getPosition(image);
    const end = "translateY(" + -distance + "px)";
    stopAnimations(image);
    image.animate(
      [
        { transform: start, easing: "cubic-bezier(0.3, 0, 0.5, 1)" },
        { transform: end, offset: 0.84 },
        { transform: end, offset: 0.9, easing: "cubic-bezier(0.5, 0, 0.2, 1)" },
        { transform: "translateY(0)" },
      ],
      { duration: 15000, iterations: Infinity, delay: 150 },
    );
  });
}

function stopScroll(card) {
  const picture = card.querySelector(".project-image");
  if (!picture.classList.contains("is-scrolling")) return;
  picture.classList.remove("is-scrolling");

  getScreens(card).forEach(function (image) {
    const start = getPosition(image);
    stopAnimations(image);
    image.animate([{ transform: start }, { transform: "translateY(0)" }], {
      duration: 900,
      easing: "cubic-bezier(0.4, 0, 0.1, 1)",
    });
  });
}

if (sites) {
  const cards = sites.querySelectorAll("article");

  cards.forEach(function (card) {
    const picture = card.querySelector(".project-image");
    picture.addEventListener("click", function () {
      card.querySelector(".text-link").click();
    });

    if (!reducedMotion && window.matchMedia("(hover: hover)").matches) {
      picture.addEventListener("mouseenter", function () {
        startScroll(card);
      });
      picture.addEventListener("mouseleave", function () {
        stopScroll(card);
      });
    }
  });

  if (!reducedMotion && !window.matchMedia("(hover: hover)").matches) {
    let timer;

    function findCenteredCard() {
      let centered = null;
      let smallest = Infinity;

      cards.forEach(function (card) {
        const box = card.querySelector(".project-image").getBoundingClientRect();
        const visible = (Math.min(box.bottom, innerHeight) - Math.max(box.top, 0)) / box.height;
        const distance = Math.abs(box.left + box.width / 2 - innerWidth / 2);
        if (visible > 0.6 && distance < box.width / 2 && distance < smallest) {
          smallest = distance;
          centered = card;
        }
      });

      cards.forEach(function (card) {
        if (card !== centered) stopScroll(card);
      });
      if (centered) startScroll(centered);
    }

    function waitThenFind() {
      clearTimeout(timer);
      timer = setTimeout(findCenteredCard, 220);
    }

    window.addEventListener("scroll", waitThenFind, { passive: true });
    window.addEventListener("resize", waitThenFind);
    sites.addEventListener("scroll", waitThenFind, { passive: true });
    window.addEventListener("load", waitThenFind);
  }
}
