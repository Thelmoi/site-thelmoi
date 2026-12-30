const FEED_URL =
  "https://www.youtube.com/feeds/videos.xml?playlist_id=UULFBFYWtMSBfT-cM3YlN6a-YQ";
const CACHE_TTL = 3600;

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
    title: "Une journée dans un village perdu en Thaïlande",
    date: "",
  },
  {
    id: "ZPJNTex-at8",
    title: "Se lancer sur les réseaux, c'est plus dur que prévu",
    date: "",
  },
];

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

function decodeXml(text) {
  return String(text || "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

function parseFeed(xml) {
  const entries = [];
  const re = /<entry>([\s\S]*?)<\/entry>/g;
  let match;
  while ((match = re.exec(xml)) && entries.length < 5) {
    const block = match[1];
    if (block.includes("/shorts/")) continue;
    const idMatch = /<yt:videoId>([^<]+)<\/yt:videoId>/.exec(block);
    const titleMatch = /<title>([^<]+)<\/title>/.exec(block);
    const dateMatch = /<published>([^<]+)<\/published>/.exec(block);
    const id = idMatch ? idMatch[1].trim() : "";
    if (!id) continue;
    entries.push({
      id,
      title: decodeXml(titleMatch ? titleMatch[1] : ""),
      date: dateMatch ? dateMatch[1].trim() : "",
    });
  }
  return entries;
}

function jsonResponse(videos, status = 200) {
  return new Response(JSON.stringify({ videos }), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": `public, max-age=${CACHE_TTL}`,
      "Access-Control-Allow-Origin": "*",
    },
  });
}

export async function onRequestGet(context) {
  const cache = caches.default;
  const cacheKey = new Request(new URL("/api/videos", context.request.url).toString(), {
    method: "GET",
  });

  try {
    const cached = await cache.match(cacheKey);
    if (cached) return cached;
  } catch {}

  try {
    let res = null;
    for (let attempt = 0; attempt <= 3; attempt++) {
      try {
        res = await fetch(FEED_URL, {
          headers: {
            Accept: "application/atom+xml, application/xml, text/xml, */*",
            "User-Agent": UA,
          },
        });
      } catch {
        res = null;
      }
      if (res && res.ok) break;
    }

    if (!res || !res.ok) return jsonResponse(FALLBACK_VIDEOS);

    const xml = await res.text();
    const videos = parseFeed(xml);
    const payload = videos.length ? videos : FALLBACK_VIDEOS;
    const response = jsonResponse(payload);

    try {
      context.waitUntil(cache.put(cacheKey, response.clone()));
    } catch {}

    return response;
  } catch {
    return jsonResponse(FALLBACK_VIDEOS);
  }
}
