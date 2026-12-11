"use client";

import { useState } from "react";

import { Button, Notice, inputCls } from "@/components/ui";
import { THEMES } from "@/lib/themes";

import { removeTheme, saveTheme, type ThemePayload } from "@/app/admin/themes/actions";

export type CustomThemeRow = {
  id: string;
  name: string;
  design: Record<string, string>;
  tokens: Record<string, string>;
  scannerTokens: Record<string, string>;
  sections: { key: string; sortOrder: number; enabled: boolean; config: Record<string, string> }[];
};

const DESIGN_FIELDS: { key: string; label: string; options: [string, string][] }[] = [
  { key: "type", label: "Tipografi", options: [["classic", "Klasik"], ["modern", "Modern"], ["editorial", "Editorial"], ["romantic", "Romantis"]] },
  { key: "ornament", label: "Ornamen", options: [["botanical", "Botanical"], ["deco", "Deco"], ["minimal", "Minimal"], ["rose", "Mawar"]] },
  { key: "cover", label: "Sampul", options: [["envelope", "Amplop"], ["arch", "Lengkung"], ["card", "Kartu"], ["keepsake", "Kenangan"]] },
  { key: "shape", label: "Sudut", options: [["soft", "Lembut"], ["sharp", "Tajam"]] },
  { key: "events", label: "Tata acara", options: [["editorial", "Editorial"], ["lace", "Renda"]] },
];

const INVITE_TOKENS: [string, string][] = [
  ["olive-deep", "Band gelap"], ["olive-mid", "Band lembut"], ["cream", "Krem"], ["ink", "Teks utama"],
  ["ink-soft", "Teks sekunder"], ["line", "Garis"], ["peach", "Aksen"], ["peach-ink", "Teks aksen"],
  ["peach-deep", "Aksen dalam"], ["peach-line", "Garis aksen"], ["peach-soft", "Aksen lembut"],
  ["peach-text", "Teks di aksen"], ["leaf", "Daun"], ["leaf-deep", "Daun dalam"], ["leaf-pale", "Daun pucat"],
  ["stem", "Tangkai"], ["petal", "Kelopak"], ["champagne", "Emas"],
];

const SCANNER_TOKENS: [string, string][] = [
  ["night", "Latar"], ["ground", "Dasar"], ["panel", "Panel"], ["panel-2", "Panel 2"], ["edge", "Garis tepi"],
  ["cream", "Teks utama"], ["cream-dim", "Teks sekunder"], ["mute", "Teks redup"],
  ["peach", "Aksen"], ["peach-deep", "Aksen dalam"], ["peach-ink", "Teks aksen"], ["gold", "Emas"],
  ["ok", "Sukses"], ["ok-deep", "Sukses dalam"], ["warn", "Peringatan"], ["warn-deep", "Peringatan dalam"],
  ["bad", "Gagal"], ["bad-deep", "Gagal dalam"],
];

/** The classic wedding flow — the default layout template for new themes. */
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

const SCANNER_DEFAULTS: Record<string, string> = {
  night: "#1b1e14", ground: "#23261a", panel: "#2d3122", "panel-2": "#373b2b", edge: "#464a37",
  cream: "#f5f0e8", "cream-dim": "#c9c3b6", mute: "#9b9584", peach: "#e9af8a", "peach-deep": "#d8936b",
  "peach-ink": "#4a2e1d", gold: "#d8c3a5", ok: "#7fb069", "ok-deep": "#2f4a26", warn: "#e8b04b",
  "warn-deep": "#4d3a16", bad: "#e0664f", "bad-deep": "#4f2219",
};

function seedDraft(theme?: CustomThemeRow): ThemePayload {
  const base = THEMES["sage-peach"].tokens as Record<string, string>;
  return {
    id: theme?.id,
    name: theme?.name ?? "",
    design: {
      type: theme?.design.type ?? "classic",
      ornament: theme?.design.ornament ?? "botanical",
      cover: theme?.design.cover ?? "envelope",
      shape: theme?.design.shape ?? "soft",
      events: theme?.design.events ?? "editorial",
      note: theme?.design.note ?? "",
    },
    tokens: { ...base, ...(theme?.tokens ?? {}) },
    scannerTokens: { ...SCANNER_DEFAULTS, ...(theme?.scannerTokens ?? {}) },
    sections:
      theme?.sections && theme.sections.length > 0
        ? theme.sections
        : DEFAULT_SECTIONS.map((s, i) => ({ key: s.key, sortOrder: i, enabled: true, config: {} })),
  };
}

export function ThemeManager({ themes }: { themes: CustomThemeRow[] }) {
  const [editing, setEditing] = useState<ThemePayload | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function save() {
    if (!editing) return;
    setBusy(true);
    setErr(null);
    setMsg(null);
    const res = await saveTheme(editing);
    setBusy(false);
    if (res?.error) setErr(res.error);
    else {
      setMsg("Tema disimpan.");
      setEditing(null);
    }
  }

  function moveSection(i: number, dir: -1 | 1) {
    if (!editing) return;
    const j = i + dir;
    if (j < 0 || j >= editing.sections.length) return;
    const next = [...editing.sections];
    [next[i], next[j]] = [next[j], next[i]];
    setEditing({ ...editing, sections: next });
  }

  function toggleSection(i: number) {
    if (!editing) return;
    setEditing({
      ...editing,
      sections: editing.sections.map((s, idx) => (idx === i ? { ...s, enabled: !s.enabled } : s)),
    });
  }

  async function remove(id: string, name: string) {
    if (!window.confirm(`Hapus tema "${name}"? Acara yang memakainya akan kembali ke tema dasar.`)) return;
    setBusy(true);
    setErr(null);
    const res = await removeTheme(id);
    setBusy(false);
    if (res?.error) setErr(res.error);
  }

  return (
    <div className="space-y-6">
      {err ? <Notice tone="error">{err}</Notice> : null}
      {msg ? <Notice>{msg}</Notice> : null}

      {/* List */}
      <div className="rounded-xl border border-admin-border bg-white p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-admin-ink">Tema kustom</h3>
          <Button onClick={() => setEditing(seedDraft())} disabled={busy}>
            Buat tema baru
          </Button>
        </div>
        {themes.length === 0 ? (
          <p className="mt-4 text-sm text-admin-muted">
            Belum ada tema kustom. Buat satu untuk mendesain undangan &amp; scanner tanpa kode.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-admin-border">
            {themes.map((t) => (
              <li key={t.id} className="flex items-center gap-4 py-3">
                <span className="flex shrink-0 gap-0.5 rounded-md p-1" style={{ background: t.tokens["olive-deep"] ?? "#1b1e14" }}>
                  {[t.tokens.cream, t.tokens.peach, t.tokens.leaf, t.scannerTokens.night].map((c, i) => (
                    <span key={i} className="size-3 rounded-sm" style={{ background: c ?? "#ccc" }} />
                  ))}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-admin-ink">{t.name}</span>
                  <span className="block text-xs text-admin-muted">
                    {t.design.ornament ?? "botanical"} · {t.design.type ?? "classic"}
                  </span>
                </span>
                <Button variant="ghost" onClick={() => setEditing(seedDraft(t))} disabled={busy}>
                  Edit
                </Button>
                <Button variant="ghost" onClick={() => void remove(t.id, t.name)} disabled={busy}>
                  Hapus
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Designer */}
      {editing ? (
        <div className="rounded-xl border border-admin-border bg-white p-6">
          <h3 className="text-base font-semibold text-admin-ink">
            {editing.id ? `Edit tema — ${editing.name}` : "Tema baru"}
          </h3>

          <label className="mt-4 block space-y-1.5">
            <span className="text-sm text-admin-muted">Nama tema</span>
            <input
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              className={inputCls}
              maxLength={60}
              placeholder="mis. Rose Sage Klasik"
            />
          </label>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {DESIGN_FIELDS.map((f) => (
              <label key={f.key} className="block space-y-1.5">
                <span className="text-sm text-admin-muted">{f.label}</span>
                <select
                  value={editing.design[f.key] ?? ""}
                  onChange={(e) =>
                    setEditing({ ...editing, design: { ...editing.design, [f.key]: e.target.value } })
                  }
                  className={inputCls}
                >
                  {f.options.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <TokenPanel
              title="Warna undangan"
              tokens={INVITE_TOKENS}
              values={editing.tokens}
              onChange={(key, value) =>
                setEditing({ ...editing, tokens: { ...editing.tokens, [key]: value } })
              }
            />
            <TokenPanel
              title="Warna scanner"
              tokens={SCANNER_TOKENS}
              values={editing.scannerTokens}
              onChange={(key, value) =>
                setEditing({ ...editing, scannerTokens: { ...editing.scannerTokens, [key]: value } })
              }
            />
          </div>

          {/* Layout template — which sections show, in what order. */}
          <div className="mt-6">
            <p className="text-sm font-medium text-admin-ink">Susunan bagian (template)</p>
            <p className="mt-1 text-sm text-admin-muted">
              Urutan &amp; tampilan bagian undangan saat tema ini dipasang. Sampul dan penutup selalu tampil.
            </p>
            <ul className="mt-2 divide-y divide-admin-border rounded-xl border border-admin-border">
              {editing.sections.map((it, i) => (
                <li key={it.key} className="flex items-center gap-3 px-3 py-2">
                  <span className="w-6 text-center text-xs tabular-nums text-admin-faint">{i + 1}</span>
                  <span
                    className={`min-w-0 flex-1 truncate text-sm ${
                      it.enabled ? "text-admin-ink" : "text-admin-faint line-through"
                    }`}
                  >
                    {DEFAULT_SECTIONS.find((d) => d.key === it.key)?.label ?? it.key}
                  </span>
                  <button
                    type="button"
                    aria-label="Naikkan"
                    disabled={i === 0}
                    onClick={() => moveSection(i, -1)}
                    className="rounded border border-admin-border px-2 py-1 text-xs text-admin-muted transition-colors hover:bg-panel disabled:opacity-30"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label="Turunkan"
                    disabled={i === editing.sections.length - 1}
                    onClick={() => moveSection(i, 1)}
                    className="rounded border border-admin-border px-2 py-1 text-xs text-admin-muted transition-colors hover:bg-panel disabled:opacity-30"
                  >
                    ↓
                  </button>
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-admin-muted">
                    <input
                      type="checkbox"
                      checked={it.enabled}
                      onChange={() => toggleSection(i)}
                      className="accent-[var(--accent)]"
                    />
                    Tampil
                  </label>
                </li>
              ))}
            </ul>
          </div>

          {/* Live preview */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div
              className="rounded-xl border p-4"
              style={{ background: editing.tokens["olive-deep"] ?? "#3a4a2f" }}
            >
              <p className="text-[11px] uppercase tracking-widest" style={{ color: editing.tokens["peach-text"] ?? "#fff" }}>
                Undangan
              </p>
              <p className="mt-1 font-serif text-lg" style={{ color: editing.tokens.cream ?? "#fff" }}>
                Tari &amp; Iful
              </p>
              <div className="mt-3 rounded-lg p-3" style={{ background: editing.tokens.cream ?? "#fff" }}>
                <p className="text-xs" style={{ color: editing.tokens.ink ?? "#222" }}>
                  Kartu undangan — aksen{" "}
                  <span style={{ color: editing.tokens.peach ?? "#e9af8a" }}>peach</span>, daun{" "}
                  <span style={{ color: editing.tokens.leaf ?? "#7fb069" }}>leaf</span>.
                </p>
              </div>
            </div>
            <div
              className="rounded-xl border p-4"
              style={{ background: editing.scannerTokens.night ?? "#1b1e14" }}
            >
              <p className="text-[11px] uppercase tracking-widest" style={{ color: editing.scannerTokens.mute ?? "#9b9584" }}>
                Scanner
              </p>
              <div className="mt-2 rounded-lg p-3" style={{ background: editing.scannerTokens.panel ?? "#2d3122" }}>
                <p className="text-sm" style={{ color: editing.scannerTokens.cream ?? "#f5f0e8" }}>
                  Scan tamu
                </p>
                <span
                  className="mt-2 inline-block rounded-full px-3 py-1 text-xs"
                  style={{ background: editing.scannerTokens.peach ?? "#e9af8a", color: editing.scannerTokens["peach-ink"] ?? "#4a2e1d" }}
                >
                  Check-in
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 flex gap-3">
            <Button onClick={() => void save()} disabled={busy || !editing.name.trim()}>
              {busy ? "Menyimpan…" : "Simpan tema"}
            </Button>
            <Button variant="ghost" onClick={() => setEditing(null)} disabled={busy}>
              Batal
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function TokenPanel({
  title,
  tokens,
  values,
  onChange,
}: {
  title: string;
  tokens: [string, string][];
  values: Record<string, string>;
  onChange(key: string, value: string): void;
}) {
  return (
    <div>
      <p className="text-sm font-medium text-admin-ink">{title}</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {tokens.map(([key, label]) => (
          <label key={key} className="flex items-center gap-2 rounded-lg border border-admin-border px-2 py-1.5">
            <input
              type="color"
              value={values[key] ?? "#000000"}
              onChange={(e) => onChange(key, e.target.value)}
              className="size-7 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
              aria-label={label}
            />
            <span className="min-w-0 flex-1 truncate text-xs text-admin-ink">{label}</span>
            <input
              value={values[key] ?? ""}
              onChange={(e) => onChange(key, e.target.value)}
              className="w-16 rounded border border-admin-border bg-transparent px-1 py-0.5 text-[11px] text-admin-muted outline-none"
              spellCheck={false}
            />
          </label>
        ))}
      </div>
    </div>
  );
}
