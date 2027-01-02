const booking = document.getElementById("booking");
const callType = document.getElementById("call-type");
const callButtons = booking.querySelectorAll(".call-choice button");
const stepDate = document.getElementById("step-date");
const stepForm = document.getElementById("step-form");
const stepDone = document.getElementById("step-done");
const monthName = document.getElementById("month-name");
const monthBefore = document.getElementById("month-before");
const monthAfter = document.getElementById("month-after");
const days = document.getElementById("days");
const dayName = document.getElementById("day-name");
const hours = document.getElementById("hours");
const note = document.getElementById("booking-note");
const formNote = document.getElementById("form-note");
const goForm = document.getElementById("go-form");
const goDate = document.getElementById("go-date");
const recap = document.getElementById("recap");
const doneText = document.getElementById("done-text");

const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Paris";
const mailLink = '<a href="mailto:thelmoipro@gmail.com">thelmoipro@gmail.com</a>';

let place = "whatsapp";
let slotsByDay = {};
let month = new Date();
let chosenDay = "";
let chosenSlot = "";

function dayKey(date) {
  return date.getFullYear() + "-" + (date.getMonth() + 1) + "-" + date.getDate();
}

function formatDay(date) {
  return date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
}

function formatHour(date) {
  return date.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

function isSameMonth(first, second) {
  return first.getFullYear() === second.getFullYear() && first.getMonth() === second.getMonth();
}

callButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    place = button.dataset.place;
    callButtons.forEach(function (other) {
      other.classList.toggle("is-chosen", other === button);
      other.setAttribute("aria-pressed", other === button);
    });
    callType.textContent = place === "visio" ? "appel en visio, " : "appel WhatsApp, ";
    showRecap();
  });
});

function showMonth() {
  monthName.textContent = month.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  days.innerHTML = "";

  const year = month.getFullYear();
  const index = month.getMonth();
  const emptyDays = (new Date(year, index, 1).getDay() + 6) % 7;
  const lastDay = new Date(year, index + 1, 0).getDate();

  for (let number = 1; number <= lastDay; number++) {
    const key = dayKey(new Date(year, index, number));
    const isFree = Boolean(slotsByDay[key]);
    const cell = document.createElement(isFree ? "button" : "span");

    if (isFree) {
      cell.type = "button";
      cell.innerHTML = '<svg aria-hidden="true"><use href="#icon-heart"/></svg><b>' + number + "</b>";
      cell.setAttribute("aria-label", formatDay(new Date(year, index, number)));
      cell.classList.toggle("is-chosen", key === chosenDay);
      cell.addEventListener("click", function () {
        chooseDay(key);
      });
    } else {
      cell.textContent = number;
    }

    if (number === 1) cell.style.gridColumnStart = emptyDays + 1;
    days.appendChild(cell);
  }

  const allSlots = Object.values(slotsByDay).flat();
  const lastSlot = allSlots.length ? new Date(allSlots[allSlots.length - 1]) : new Date();
  monthBefore.disabled = isSameMonth(month, new Date());
  monthAfter.disabled = isSameMonth(month, lastSlot) || month > lastSlot;
}

function chooseDay(key) {
  chosenDay = key;
  chosenSlot = "";
  goForm.disabled = true;
  dayName.textContent = formatDay(new Date(slotsByDay[key][0]));
  hours.innerHTML = "";

  slotsByDay[key].forEach(function (slot) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = formatHour(new Date(slot));
    button.addEventListener("click", function () {
      chosenSlot = slot;
      goForm.disabled = false;
      hours.querySelectorAll("button").forEach(function (other) {
        other.classList.toggle("is-chosen", other === button);
      });
    });
    hours.appendChild(button);
  });

  showMonth();
}

function moveMonth(step) {
  month = new Date(month.getFullYear(), month.getMonth() + step, 1);
  showMonth();
}

monthBefore.addEventListener("click", function () {
  moveMonth(-1);
});

monthAfter.addEventListener("click", function () {
  moveMonth(1);
});

function showRecap() {
  if (!chosenSlot) return;
  const date = new Date(chosenSlot);
  const call = place === "visio" ? "en visio" : "sur WhatsApp";
  recap.textContent = formatDay(date) + " à " + formatHour(date) + ", " + call;
}

goForm.addEventListener("click", function () {
  showRecap();
  formNote.textContent = "";
  stepDate.hidden = true;
  stepForm.hidden = false;
});

goDate.addEventListener("click", function () {
  stepForm.hidden = true;
  stepDate.hidden = false;
});

function loadSlots() {
  return fetch("/api/creneaux")
    .then(function (response) {
      if (!response.ok) throw new Error();
      return response.json();
    })
    .then(function (data) {
      slotsByDay = {};
      data.slots.sort().forEach(function (slot) {
        const key = dayKey(new Date(slot));
        if (!slotsByDay[key]) slotsByDay[key] = [];
        slotsByDay[key].push(slot);
      });

      const firstDay = Object.keys(slotsByDay)[0];
      if (!firstDay) {
        showMonth();
        note.innerHTML = "Je n’ai plus de place en ce moment, écrivez-moi à " + mailLink;
        return;
      }

      const firstDate = new Date(slotsByDay[firstDay][0]);
      month = new Date(firstDate.getFullYear(), firstDate.getMonth(), 1);
      note.textContent = "Les heures sont affichées dans votre fuseau horaire";
      chooseDay(firstDay);
    })
    .catch(function () {
      showMonth();
      note.innerHTML = "Le calendrier ne répond pas, écrivez-moi à " + mailLink;
    });
}

stepForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const button = stepForm.querySelector("[type='submit']");
  const data = Object.fromEntries(new FormData(stepForm));
  data.place = place;
  data.startTime = chosenSlot;
  data.timezone = timezone;

  button.disabled = true;
  button.textContent = "Un instant…";
  formNote.textContent = "";

  fetch("/api/reserver", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  })
    .then(function (response) {
      if (response.ok) {
        doneText.textContent = "On se parle " + recap.textContent + ". Tous les détails arrivent par e-mail";
        stepForm.hidden = true;
        stepDone.hidden = false;
        callButtons.forEach(function (other) {
          other.disabled = true;
        });
        return;
      }
      if (response.status === 409) {
        stepForm.hidden = true;
        stepDate.hidden = false;
        loadSlots().then(function () {
          note.textContent = "Cette heure vient d’être prise, choisissez-en une autre";
        });
        return;
      }
      if (response.status === 422) {
        formNote.textContent =
          "Vérifiez votre e-mail et votre téléphone, avec l’indicatif de votre pays si besoin";
        return;
      }
      throw new Error();
    })
    .catch(function () {
      formNote.innerHTML = "La réservation n’a pas marché, écrivez-moi à " + mailLink;
    })
    .finally(function () {
      button.disabled = false;
      button.textContent = "Réserver";
    });
});

showMonth();
loadSlots();
