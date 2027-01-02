const API = "https://api.calendly.com";
const DEFAULT_EVENT = "https://api.calendly.com/event_types/39411ced-9274-4921-9542-19e24fd544bc";
const DAY = 24 * 60 * 60 * 1000;

export function getEventUri(env) {
  return env.CALENDLY_EVENT_TYPE_URI || DEFAULT_EVENT;
}

export async function callCalendly(env, path, body) {
  const options = {
    headers: {
      Authorization: "Bearer " + env.CALENDLY_API_TOKEN,
      "Content-Type": "application/json",
    },
  };
  if (body) {
    options.method = "POST";
    options.body = JSON.stringify(body);
  }
  return fetch(API + path, options);
}

async function getSlotsBetween(env, start, end) {
  const query = new URLSearchParams({
    event_type: getEventUri(env),
    start_time: start.toISOString(),
    end_time: end.toISOString(),
  });
  const response = await callCalendly(env, "/event_type_available_times?" + query);
  if (!response.ok) throw new Error("Calendly " + response.status);

  const data = await response.json();
  return data.collection
    .filter((slot) => !slot.status || slot.status === "available")
    .map((slot) => slot.start_time);
}

export async function getSlots(env) {
  const now = Date.now() + 60 * 1000;
  const middle = now + 30 * DAY;
  const end = now + 59 * DAY;
  const slots = await Promise.all([
    getSlotsBetween(env, new Date(now), new Date(middle)),
    getSlotsBetween(env, new Date(middle), new Date(end)),
  ]);
  return [...new Set(slots.flat())];
}

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
