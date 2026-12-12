const FEED_URL =
  "https://www.youtube.com/feeds/videos.xml?channel_id=UCBFYWtMSBfT-cM3YlN6a-YQ";
const CACHE_TTL = 3600;

function parseFeed(xml) {
  const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].slice(0, 3);
  return entries.map((match) => {
    const block = match[1];
    const id = (block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/) || [])[1] || "";
    const title = (block.match(/<title>([^<]+)<\/title>/) || [])[1] || "";
    const date = (block.match(/<published>([^<]+)<\/published>/) || [])[1] || "";
    return { id, title, date };
  }).filter((v) => v.id);
}

export async function onRequestGet(context) {
  const cache = caches.default;
  const cacheKey = new Request(new URL(context.request.url).origin + "/api/videos", {
    method: "GET",
  });

  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  try {
    const res = await fetch(FEED_URL, {
      headers: { Accept: "application/atom+xml,application/xml,text/xml" },
      cf: { cacheTtl: CACHE_TTL, cacheEverything: true },
    });

    if (!res.ok) {
      return new Response(JSON.stringify({ error: "feed_unavailable" }), {
        status: 502,
        headers: { "Content-Type": "application/json" },
      });
    }

    const xml = await res.text();
    const videos = parseFeed(xml);

    const response = new Response(JSON.stringify({ videos }), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": `public, max-age=${CACHE_TTL}`,
        "Access-Control-Allow-Origin": "*",
      },
    });

    context.waitUntil(cache.put(cacheKey, response.clone()));
    return response;
  } catch {
    return new Response(JSON.stringify({ error: "fetch_failed" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
