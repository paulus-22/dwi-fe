"use client";

import { useState } from "react";

import { Button, Notice } from "@/components/ui";

import { saveSections } from "@/app/admin/events/[id]/edit/actions";

/** The classic wedding flow, in order — the default when no config is set. */
const DEFAULT_SECTIONS: { key: string; label: string }[] = [
  { key: "quote", label: "Kutipan" },
  { key: "couple", label: "Pasangan" },
  { key: "story", label: "Kisah" },
  { key: "gallery", label: "Galeri Foto" },
  { key: "save-the-date", label: "Hitung mundur" },
  { key: "events", label: "Acara" },
  { key: "rundown", label: "Susunan acara" },
  { key: "dress-code", label: "Dress code" },
  { key: "rsvp", label: "Konfirmasi kehadiran" },
  { key: "pass", label: "Kartu masuk" },
  { key: "gift", label: "Hadiah" },
  { key: "wishes", label: "Ucapan" },
];

type Item = { key: string; label: string; enabled: boolean };

/**
 * Reorders and toggles the invitation's sections. The hero (cover) and the
 * closing letter are fixed and always render; this controls everything between.
 */
export function SectionComposer({
  eventId,
  current,
  fallback,
}: {
  eventId: string;
  current: { key: string; enabled: boolean }[] | null;
  /** The assigned custom theme's layout template — the base when no per-event config exists. */
  fallback: { key: string; enabled: boolean }[] | null;
}) {
  const [items, setItems] = useState<Item[]>(() => {
    const base = current && current.length > 0 ? current : fallback && fallback.length > 0 ? fallback : null;
    if (base) {
      const labels = new Map(DEFAULT_SECTIONS.map((s) => [s.key, s.label]));
      return base.map((c) => ({ key: c.key, label: labels.get(c.key) ?? c.key, enabled: c.enabled }));
    }
    return DEFAULT_SECTIONS.map((s) => ({ key: s.key, label: s.label, enabled: true }));
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  function move(i: number, dir: -1 | 1) {
    setItems((prev) => {
      const j = i + dir;
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  function toggle(i: number) {
    setItems((prev) => prev.map((it, idx) => (idx === i ? { ...it, enabled: !it.enabled } : it)));
  }

  async function save() {
    setBusy(true);
    setErr(null);
    setMsg(null);
    const res = await saveSections(
      eventId,
      items.map((it, i) => ({ key: it.key, sortOrder: i, enabled: it.enabled, config: {} })),
    );
    setBusy(false);
    if (res?.error) setErr(res.error);
    else setMsg("Susunan bagian disimpan.");
  }

  async function reset() {
    setBusy(true);
    setErr(null);
    setMsg(null);
    const res = await saveSections(eventId, []);
    setBusy(false);
    if (res?.error) setErr(res.error);
    else {
      const base = fallback && fallback.length > 0 ? fallback : null;
      if (base) {
        const labels = new Map(DEFAULT_SECTIONS.map((s) => [s.key, s.label]));
        setItems(base.map((c) => ({ key: c.key, label: labels.get(c.key) ?? c.key, enabled: c.enabled })));
        setMsg("Kembali ke susunan tema.");
      } else {
        setItems(DEFAULT_SECTIONS.map((s) => ({ key: s.key, label: s.label, enabled: true })));
        setMsg("Kembali ke susunan bawaan.");
      }
    }
  }

  return (
    <div className="rounded-xl border border-admin-border bg-white p-6 sm:col-span-2">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-admin-ink">Susunan bagian</h3>
          <p className="mt-1 text-sm text-admin-muted">
            Urutan &amp; tampilan bagian undangan. Sampul dan penutup selalu tampil.
          </p>
        </div>
        <Button variant="ghost" onClick={() => void reset()} disabled={busy}>
          {fallback && fallback.length > 0 ? "Reset ke tema" : "Reset ke bawaan"}
        </Button>
      </div>

      <ul className="mt-4 divide-y divide-admin-border rounded-xl border border-admin-border">
        {items.map((it, i) => (
          <li key={it.key} className="flex items-center gap-3 px-3 py-2">
            <span className="w-6 text-center text-xs tabular-nums text-admin-faint">{i + 1}</span>
            <span className={`min-w-0 flex-1 truncate text-sm ${it.enabled ? "text-admin-ink" : "text-admin-faint line-through"}`}>
              {it.label}
            </span>
            <button
              type="button"
              aria-label={`Naikkan ${it.label}`}
              disabled={i === 0 || busy}
              onClick={() => move(i, -1)}
              className="rounded border border-admin-border px-2 py-1 text-xs text-admin-muted transition-colors hover:bg-panel disabled:opacity-30"
            >
              ↑
            </button>
            <button
              type="button"
              aria-label={`Turunkan ${it.label}`}
              disabled={i === items.length - 1 || busy}
              onClick={() => move(i, 1)}
              className="rounded border border-admin-border px-2 py-1 text-xs text-admin-muted transition-colors hover:bg-panel disabled:opacity-30"
            >
              ↓
            </button>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-admin-muted">
              <input
                type="checkbox"
                checked={it.enabled}
                disabled={busy}
                onChange={() => toggle(i)}
                className="accent-[var(--accent)]"
              />
              Tampil
            </label>
          </li>
        ))}
      </ul>

      {err ? <Notice tone="error">{err}</Notice> : null}
      {msg ? <Notice>{msg}</Notice> : null}

      <div className="mt-4">
        <Button onClick={() => void save()} disabled={busy}>
          {busy ? "Menyimpan…" : "Simpan susunan"}
        </Button>
      </div>
    </div>
  );
}
