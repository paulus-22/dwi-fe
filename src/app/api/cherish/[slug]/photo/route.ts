import { API_URL } from "@/lib/api";

/** Relays one guest's selfie (attachment) from the Rust API for the single download. */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const u = new URL(request.url);
  const pin = u.searchParams.get("pin") ?? "";
  const code = u.searchParams.get("code") ?? "";

  let upstream: Response;
  try {
    upstream = await fetch(
      `${API_URL}/v1/public/events/${slug}/cherish/photo?pin=${encodeURIComponent(pin)}&code=${encodeURIComponent(code)}`,
      { cache: "no-store", signal: request.signal },
    );
  } catch {
    return new Response("unavailable", { status: 502 });
  }
  if (!upstream.ok) return new Response(await upstream.text(), { status: upstream.status });

  const bytes = new Uint8Array(await upstream.arrayBuffer());
  const headers: Record<string, string> = {
    "content-type": upstream.headers.get("content-type") ?? "image/jpeg",
    "cache-control": "no-store",
  };
  const cd = upstream.headers.get("content-disposition");
  if (cd) headers["content-disposition"] = cd;
  return new Response(bytes, { status: 200, headers });
}
