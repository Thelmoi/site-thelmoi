import { getSlots, json } from "../_calendly.js";

export async function onRequestGet(context) {
  try {
    return json({ slots: await getSlots(context.env) });
  } catch {
    return json({ error: "unavailable" }, 503);
  }
}
