"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { MusicButton, useBackgroundMusic } from "@/components/invitation/music";
import type { PublicEvent } from "@/lib/event";

type CherishGuest = {
  code: string;
  name: string;
  category: string;
  vip: boolean;
  isWalkIn: boolean;
  attended: boolean;
  checkIn:
    | {
        at: string;
        headcount: number | null;
        override: boolean;
        device: string | null;
        memberName: string | null;
      }
    | null;
  selfie: string | null;
  selfieAt: string | null;
  message: string | null;
  respondentName: string | null;
};

type Payload = { guests: CherishGuest[]; count: number };

const CATEGORY_LABELS: Record<string, string> = {
  GEN: "Umum",
  VIP: "VIP",
  FAM: "Keluarga",
  FRN: "Teman",
  WRK: "Kolega",
};

function catLabel(c: string | null | undefined) {
  if (!c) return "";
  return CATEGORY_LABELS[c] ?? c;
}

function formatAt(iso: string | null, tz: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  try {
    return new Intl.DateTimeFormat("id-ID", {
      timeZone: tz,
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(d);
  } catch {
    return new Date(d.getTime()).toLocaleString("id-ID");
  }
}

export function CherishApp({ slug, event }: { slug: string; event: PublicEvent }) {
  const storageKey = `cherish:${slug}`;
  const [pin, setPin] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [payload, setPayload] = useState<Payload | null>(null);

  const [status, setStatus] = useState<"all" | "present" | "absent">("all");
  const [photoOnly, setPhotoOnly] = useState(false);
  const [category, setCategory] = useState("all");
  const [zoomed, setZoomed] = useState<number | null>(null);

  const music = useBackgroundMusic(event.musicUrl);

  const load = useCallback(
    async (p: string) => {
      setErr(null);
      try {
        const res = await fetch(`/api/cherish/${slug}?pin=${encodeURIComponent(p)}`, {
          cache: "no-store",
        });
        if (res.status === 403) {
          setErr("PIN tidak valid.");
          return false;
        }
        if (res.status === 404) {
          setErr("Halaman ini belum diaktifkan.");
          return false;
        }
        if (!res.ok) {
          setErr("Terjadi kesalahan. Coba lagi.");
          return false;
        }
        const data = (await res.json()) as Payload;
        setPayload(data);
        setPin(p);
        sessionStorage.setItem(storageKey, p);
        setUnlocked(true);
        return true;
      } catch {
        setErr("Tidak dapat menghubungi server.");
        return false;
      }
    },
    [slug, storageKey],
  );

  // Restore an unlocked session for this event.
  useEffect(() => {
    const saved = typeof sessionStorage !== "undefined" ? sessionStorage.getItem(storageKey) : null;
    if (saved) void load(saved);
  }, [storageKey, load]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    // This tap is the browser gesture that lets audio start — start the song
    // so it's already playing when the gallery opens.
    music.start();
    void load(pin);
  }

  const guests = payload?.guests ?? [];

  // Selfies may repeat for a family invite (one code, several door photos).
  // Guest-level metrics use unique codes; the cards below render every entry.
  const uniqueGuests = useMemo(() => {
    const m = new Map<string, CherishGuest>();
    for (const g of guests) if (!m.has(g.code)) m.set(g.code, g);
    return [...m.values()];
  }, [guests]);

  const categoryOptions = useMemo(() => {
    const seen = new Set<string>();
    const opts: string[] = [];
    for (const g of guests) {
      if (g.category && !seen.has(g.category)) {
        seen.add(g.category);
        opts.push(g.category);
      }
    }
    return opts;
  }, [guests]);

  const filtered = useMemo(() => {
    return guests.filter(
      (g) =>
        (status === "all" || (status === "present" ? g.attended : !g.attended)) &&
        (!photoOnly || !!g.selfie) &&
        (category === "all" || g.category === category),
    );
  }, [guests, status, photoOnly, category]);

  // Lightbox keyboard: Esc closes, arrow keys move through the gallery.
  useEffect(() => {
    if (zoomed === null) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setZoomed(null);
      else if (e.key === "ArrowLeft")
        setZoomed((z) => (z !== null && z > 0 ? z - 1 : z));
      else if (e.key === "ArrowRight")
        setZoomed((z) => (z !== null && z < filtered.length - 1 ? z + 1 : z));
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomed, filtered.length]);

  const zoomedGuest = zoomed !== null ? filtered[zoomed] ?? null : null;

  const present = uniqueGuests.filter((g) => g.attended).length;
  const absent = uniqueGuests.length - present;
  const withPhoto = guests.filter((g) => g.selfie).length;
  const walkIn = uniqueGuests.filter((g) => g.isWalkIn).length;
  const people = uniqueGuests.reduce(
    (s, g) => s + (g.attended && g.checkIn ? (g.checkIn.headcount ?? 1) : 0),
    0,
  );
  const pct = uniqueGuests.length ? Math.round((present / uniqueGuests.length) * 100) : 0;

  const pinUrl = (code: string) =>
    `/api/cherish/${slug}/photo?pin=${encodeURIComponent(pin)}&code=${encodeURIComponent(code)}`;
  const zipUrl = `/api/cherish/${slug}/download?pin=${encodeURIComponent(pin)}`;

  if (!event.cherishEnabled) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-6">
        <p className="font-display text-2xl text-olive-deep">Halaman ini belum diaktifkan.</p>
      </div>
    );
  }

  if (!unlocked || !payload) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center px-6">
        <p className="kicker text-peach-deep">Cherish the Moment</p>
        <h1 className="mt-2 text-center font-display text-[clamp(26px,5vw,44px)]">
          {event.brideShortName} &amp; {event.groomShortName}
        </h1>
        <p className="mt-3 text-center text-sm text-olive-deep/70">
          Masukkan PIN untuk membuka galeri kenangan.
        </p>
        <form onSubmit={submit} className="mt-6 w-full max-w-xs">
          <input
            autoFocus
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            inputMode="text"
            autoComplete="off"
            placeholder="PIN"
            className="mx-auto block w-full rounded-2xl border border-olive-deep/20 bg-white px-4 py-3.5 text-center text-lg tracking-[0.3em] outline-none focus:border-peach"
          />
          {err ? <p className="mt-3 text-center text-sm text-red-600">{err}</p> : null}
          <button
            type="submit"
            className="mt-4 block w-full rounded-full bg-peach px-5 py-3 font-medium text-peach-ink shadow-sm"
          >
            Buka galeri
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-16">
      {/* Music toggle, fixed top-right like the invitation. */}
      <div className="fixed right-4 top-4 z-20">
        <MusicButton playing={music.playing} onToggle={music.toggle} labels={{ play: "Putar", pause: "Jeda" }} />
      </div>

      <header className="text-center">
        <p className="kicker text-peach-deep">Cherish the Moment</p>
        <h1 className="mt-2 font-display text-[clamp(34px,6vw,60px)] leading-[1.05]">
          {event.brideShortName} &amp; {event.groomShortName}
        </h1>

        {/* Metrics — just above the download button. */}
        <div className="mx-auto mt-8 grid max-w-2xl grid-cols-4 gap-2 sm:grid-cols-7">
          {([
            ["Hadir", present],
            ["Belum hadir", absent],
            ["Foto", withPhoto],
            ["Tamu baru", walkIn],
            ["Total orang", people],
            ["Undangan", uniqueGuests.length],
            ["% hadir", `${pct}%`],
          ] as const).map(([label, value]) => (
            <div
              key={label}
              className="rounded-2xl border border-olive-deep/10 bg-white/80 py-3 text-center shadow-sm"
            >
              <div className="font-display text-[22px] leading-none text-olive-deep">{value}</div>
              <div className="mt-1.5 text-[10px] font-medium uppercase tracking-wide text-olive-deep/60">
                {label}
              </div>
            </div>
          ))}
        </div>

        {withPhoto > 0 ? (
          <a
            href={zipUrl}
            download
            className="mt-6 inline-flex items-center gap-2 rounded-full border border-olive-deep/20 bg-white px-5 py-2 text-sm font-medium text-olive-deep shadow-sm transition hover:border-peach"
          >
            ⤓ Unduh semua foto (zip)
          </a>
        ) : null}
      </header>

      {/* Filters */}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
        {(
          [
            ["all", "Semua"],
            ["present", "Hadir"],
            ["absent", "Belum hadir"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setStatus(k)}
            className={`rounded-full px-4 py-1.5 text-sm ${
              status === k ? "bg-peach text-peach-ink" : "border border-olive-deep/15 bg-white/60 text-olive-deep/70"
            }`}
          >
            {label}
          </button>
        ))}
        {categoryOptions.length > 1 ? (
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-full border border-olive-deep/15 bg-white/60 px-4 py-1.5 text-sm text-olive-deep outline-none"
            aria-label="Kategori"
          >
            <option value="all">Semua kategori</option>
            {categoryOptions.map((c) => (
              <option key={c} value={c}>
                {catLabel(c)}
              </option>
            ))}
          </select>
        ) : null}
        <label className="flex cursor-pointer items-center gap-2 rounded-full border border-olive-deep/15 bg-white/60 px-4 py-1.5 text-sm text-olive-deep">
          <input
            type="checkbox"
            checked={photoOnly}
            onChange={(e) => setPhotoOnly(e.target.checked)}
            className="accent-peach-deep"
          />
          Hanya yang berfoto
        </label>
      </div>

      <p className="mt-5 text-center text-sm text-olive-deep/60">
        Menampilkan {filtered.length} momen dari {uniqueGuests.length} tamu
      </p>

      {/* Gallery — fewer, bigger cards for clearer reading. */}
      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((g, idx) => (
          <figure
            key={`${g.code}:${g.selfie ?? "none"}`}
            onClick={() => setZoomed(idx)}
            className="cursor-pointer overflow-hidden rounded-2xl border border-olive-deep/10 bg-white shadow-sm transition hover:shadow-md"
          >
            <div className="relative">
              {g.selfie ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={g.selfie}
                  alt={g.name}
                  loading="lazy"
                  className="aspect-[4/5] w-full object-cover"
                />
              ) : (
                <div className="flex aspect-[4/5] w-full items-center justify-center bg-olive-mid/10 text-5xl text-olive-deep/20">
                  {g.attended ? "✓" : "·"}
                </div>
              )}
              {g.vip ? (
                <span className="absolute left-3 top-3 rounded-full bg-peach px-2.5 py-1 text-xs font-semibold tracking-wider text-peach-ink">
                  VIP
                </span>
              ) : null}
              {g.selfie ? (
                <a
                  href={pinUrl(g.code)}
                  download
                  onClick={(e) => e.stopPropagation()}
                  aria-label={`Unduh foto ${g.name}`}
                  className="absolute bottom-3 right-3 inline-flex size-10 items-center justify-center rounded-full bg-white/90 text-olive-deep shadow-md"
                >
                  ⤓
                </a>
              ) : null}
            </div>
            <figcaption className="px-4 py-3.5">
              <p className="text-base font-medium leading-snug">{g.name}</p>
              <p className="mt-1 text-sm text-olive-deep/65">
                {g.attended ? formatAt(g.checkIn?.at ?? null, event.timezone) : "Belum hadir"}
                {g.checkIn?.device ? ` · ${g.checkIn.device}` : ""}
              </p>
              {g.isWalkIn ? (
                <p className="mt-1.5 inline-block rounded-full bg-peach/20 px-2 py-0.5 text-[11px] text-peach-ink">
                  Tamu baru
                </p>
              ) : null}
              {g.message ? (
                <blockquote className="mt-2 border-l-2 border-peach pl-2.5 text-sm italic leading-relaxed text-olive-deep/80">
                  &ldquo;{g.message}&rdquo;
                  {g.respondentName ? ` — ${g.respondentName}` : ""}
                </blockquote>
              ) : null}
            </figcaption>
          </figure>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="mt-12 text-center text-olive-deep/60">Tidak ada hasil untuk filter ini.</p>
      ) : null}

      {/* Lightbox — Instagram-style: big image beside the caption, arrow-key nav. */}
      {zoomedGuest && zoomed !== null ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2 backdrop-blur-sm sm:p-6"
          onClick={() => setZoomed(null)}
        >
          <button
            type="button"
            aria-label="Tutup"
            onClick={() => setZoomed(null)}
            className="absolute right-4 top-4 z-10 flex size-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/25"
          >
            ✕
          </button>
          {zoomed > 0 ? (
            <button
              type="button"
              aria-label="Sebelumnya"
              onClick={(e) => {
                e.stopPropagation();
                setZoomed((z) => (z !== null ? z - 1 : z));
              }}
              className="absolute left-2 top-1/2 z-10 flex size-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-3xl text-white transition hover:bg-white/25"
            >
              ‹
            </button>
          ) : null}
          {zoomed < filtered.length - 1 ? (
            <button
              type="button"
              aria-label="Berikutnya"
              onClick={(e) => {
                e.stopPropagation();
                setZoomed((z) => (z !== null ? z + 1 : z));
              }}
              className="absolute right-2 top-1/2 z-10 flex size-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-3xl text-white transition hover:bg-white/25"
            >
              ›
            </button>
          ) : null}

          <div
            className="flex h-full w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl md:flex-row"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative flex-1 bg-black">
              {zoomedGuest.selfie ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={zoomedGuest.selfie}
                  alt={zoomedGuest.name}
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-7xl text-white/30">
                  {zoomedGuest.attended ? "✓" : "·"}
                </div>
              )}
            </div>

            <div className="w-full overflow-y-auto bg-white p-5 md:max-h-full md:w-80 lg:w-96 md:p-6">
              <p className="kicker text-peach-deep">Cherish the Moment</p>
              <h2 className="mt-1 font-display text-2xl leading-tight text-black">
                {zoomedGuest.name}
              </h2>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {zoomedGuest.vip ? (
                  <span className="rounded-full bg-peach px-2.5 py-1 text-xs font-semibold tracking-wider text-peach-ink">
                    VIP
                  </span>
                ) : null}
                {zoomedGuest.category ? (
                  <span className="rounded-full bg-olive-deep/10 px-2.5 py-1 text-xs text-olive-deep">
                    {catLabel(zoomedGuest.category)}
                  </span>
                ) : null}
                {zoomedGuest.isWalkIn ? (
                  <span className="rounded-full bg-peach/20 px-2.5 py-1 text-xs text-peach-ink">
                    Tamu baru
                  </span>
                ) : null}
              </div>
              <p className="mt-3 text-sm text-neutral-600">
                {zoomedGuest.attended
                  ? formatAt(zoomedGuest.checkIn?.at ?? null, event.timezone)
                  : "Belum hadir"}
                {zoomedGuest.checkIn?.device ? ` · ${zoomedGuest.checkIn.device}` : ""}
              </p>
              {zoomedGuest.checkIn && zoomedGuest.checkIn.headcount ? (
                <p className="mt-1 text-sm text-neutral-600">{zoomedGuest.checkIn.headcount} orang</p>
              ) : null}
              {zoomedGuest.message ? (
                <blockquote className="mt-4 border-l-2 border-peach pl-3 text-base italic leading-relaxed text-neutral-700">
                  &ldquo;{zoomedGuest.message}&rdquo;
                  {zoomedGuest.respondentName ? (
                    <span className="mt-1 block text-sm not-italic text-neutral-500">
                      — {zoomedGuest.respondentName}
                    </span>
                  ) : null}
                </blockquote>
              ) : null}
              {zoomedGuest.selfie ? (
                <a
                  href={pinUrl(zoomedGuest.code)}
                  download
                  className="mt-6 inline-flex items-center gap-2 rounded-full bg-peach px-5 py-2 text-sm font-medium text-peach-ink"
                >
                  ⤓ Unduh foto ini
                </a>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
