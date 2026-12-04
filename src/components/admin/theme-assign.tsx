"use client";

import { useState } from "react";

import { Button, Notice, inputCls } from "@/components/ui";

import { setEventTheme } from "@/app/admin/themes/actions";

import type { CustomThemeRow } from "./theme-manager";

/** Assigns (or clears) the event's custom theme, right in the event editor. */
export function ThemeAssignCard({
  eventId,
  current,
  themes,
}: {
  eventId: string;
  current: string | null;
  themes: CustomThemeRow[];
}) {
  const [selected, setSelected] = useState(current ?? "");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setErr(null);
    setMsg(null);
    const res = await setEventTheme(eventId, selected || null);
    setBusy(false);
    if (res?.error) setErr(res.error);
    else setMsg("Tema acara disimpan.");
  }

  return (
    <div className="rounded-xl border border-admin-border bg-white p-6 sm:col-span-2">
      <h3 className="text-base font-semibold text-admin-ink">Tema kustom</h3>
      <p className="mt-1 text-sm text-admin-muted">
        Pilih tema yang didesain di halaman Tema kustom. Kosongkan untuk kembali ke tema bawaan.
      </p>
      <div className="mt-4 space-y-3">
        <select
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
          className={inputCls}
          aria-label="Tema kustom"
        >
          <option value="">Tema bawaan (dasar)</option>
          {themes.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        {err ? <Notice tone="error">{err}</Notice> : null}
        {msg ? <Notice>{msg}</Notice> : null}
        <Button disabled={busy} onClick={() => void save()}>
          {busy ? "Menyimpan…" : "Simpan tema acara"}
        </Button>
      </div>
    </div>
  );
}
