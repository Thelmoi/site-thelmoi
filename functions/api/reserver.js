import { callCalendly, getEventUri, getSlots, json } from "../_calendly.js";

const SUBJECTS = ["Un site", "Une appli", "Une identité visuelle", "Une vidéo", "Autre chose"];
const ACTIVITY_QUESTION = "Quelle est votre activité ?";
const PHONE_QUESTION = "Numéro de téléphone";

function cleanPhone(value) {
  let phone = String(value || "").replace(/[\s.()-]/g, "");
  if (phone.startsWith("00")) phone = "+" + phone.slice(2);
  if (/^0(262|692|693)\d{6}$/.test(phone)) phone = "+262" + phone.slice(1);
  if (/^0[1-9]\d{8}$/.test(phone)) phone = "+33" + phone.slice(1);
  return /^\+\d{8,15}$/.test(phone) ? phone : "";
}

function cleanText(value, max) {
  return String(value || "")
    .trim()
    .slice(0, max);
}

function isTimezone(value) {
  try {
    new Intl.DateTimeFormat("fr-FR", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

async function getAnswers(env, subject, phone) {
  const id = getEventUri(env).split("/").pop();
  const response = await callCalendly(env, "/event_types/" + id);
  if (!response.ok) throw new Error("Calendly " + response.status);

  const data = await response.json();
  const answers = {
    [ACTIVITY_QUESTION]: subject + " (portfolio)",
    [PHONE_QUESTION]: phone,
  };
  return data.resource.custom_questions
    .filter((question) => question.enabled && answers[question.name])
    .map((question) => ({
      question: question.name,
      answer: answers[question.name],
      position: question.position,
    }));
}

export async function onRequestPost(context) {
  const env = context.env;
  let form;

  try {
    form = await context.request.json();
  } catch {
    return json({ error: "invalid" }, 422);
  }

  const firstName = cleanText(form.firstName, 80);
  const lastName = cleanText(form.lastName, 80);
  const email = cleanText(form.email, 160).toLowerCase();
  const phone = cleanPhone(form.phone);
  const start = new Date(form.startTime);

  const isValid =
    !form.website &&
    firstName &&
    lastName &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
    phone &&
    SUBJECTS.includes(form.subject) &&
    ["visio", "whatsapp"].includes(form.place) &&
    !isNaN(start) &&
    form.timezone &&
    isTimezone(form.timezone);

  if (!isValid) return json({ error: "invalid" }, 422);

  try {
    const slots = await getSlots(env);
    const isFree = slots.some((slot) => new Date(slot).getTime() === start.getTime());
    if (!isFree) return json({ error: "taken" }, 409);

    const response = await callCalendly(env, "/invitees", {
      event_type: getEventUri(env),
      start_time: start.toISOString(),
      invitee: { name: firstName + " " + lastName, email: email, timezone: form.timezone },
      location:
        form.place === "whatsapp"
          ? { kind: "outbound_call", location: phone }
          : { kind: "google_conference" },
      questions_and_answers: await getAnswers(env, form.subject, phone),
    });

    if (response.status === 201) return json({ ok: true });
    return json({ error: "unavailable" }, 503);
  } catch {
    return json({ error: "unavailable" }, 503);
  }
}
