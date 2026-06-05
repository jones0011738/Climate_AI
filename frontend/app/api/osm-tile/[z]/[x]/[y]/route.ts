export async function GET(request: Request) {
  const parts = new URL(request.url).pathname.split("/").filter(Boolean);
  const [z, x, y] = parts.slice(-3);
  const fallbackUrl = new URL(`/api/map-tile/${z}/${x}/${y}`, request.url);

  try {
    const upstream = await fetch(`https://tile.openstreetmap.org/${z}/${x}/${y}.png`, {
      headers: {
        "User-Agent": "ClimateRiskAI/1.0 local development map proxy",
      },
      next: { revalidate: 86400 },
    });

    if (!upstream.ok || !upstream.body) {
      return Response.redirect(fallbackUrl, 307);
    }

    return new Response(upstream.body, {
      headers: {
        "Cache-Control": "public, max-age=86400",
        "Content-Type": upstream.headers.get("content-type") ?? "image/png",
      },
    });
  } catch {
    return Response.redirect(fallbackUrl, 307);
  }
}
