import { API_URL } from "@/lib/api";

/** Relays the PIN-protected cherish gallery JSON from the Rust API. */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const pin = new URL(request.url).searchParams.get("pin") ?? "";

  let upstream: Response;
  try {
    upstream = await fetch(
      `${API_URL}/v1/public/events/${slug}/cherish?pin=${encodeURIComponent(pin)}`,
      { cache: "no-store", signal: request.signal },
    );
  } catch {
    return new Response("unavailable", { status: 502 });
  }
  const text = await upstream.text();
  return new Response(text, {
    status: upstream.status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}
