import { API_URL } from "@/lib/api";

/** Relays the zip of all selfies from the Rust API (bulk download). */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const pin = new URL(request.url).searchParams.get("pin") ?? "";

  let upstream: Response;
  try {
    upstream = await fetch(
      `${API_URL}/v1/public/events/${slug}/cherish/download?pin=${encodeURIComponent(pin)}`,
      { cache: "no-store", signal: request.signal },
    );
  } catch {
    return new Response("unavailable", { status: 502 });
  }
  if (!upstream.ok) return new Response(await upstream.text(), { status: upstream.status });

  const bytes = new Uint8Array(await upstream.arrayBuffer());
  const headers: Record<string, string> = {
    "content-type": "application/zip",
    "cache-control": "no-store",
  };
  const cd = upstream.headers.get("content-disposition");
  if (cd) headers["content-disposition"] = cd;
  return new Response(bytes, { status: 200, headers });
}
