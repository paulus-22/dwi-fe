"use client";

import { useActionState } from "react";

import { Button, Notice, inputCls } from "@/components/ui";
import type { ActionState } from "@/lib/builder";

import { setCherish } from "../../app/admin/events/[id]/edit/actions";

/**
 * Sets or clears the event's "Cherish the Moment" gallery PIN. Standalone save
 * (independent of the big editor form) because it hits its own API endpoint.
 */
export function CherishPinCard({ id, current }: { id: string; current?: string | null }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    setCherish.bind(null, id),
    undefined,
  );

  return (
    <div className="rounded-xl border border-admin-border bg-white p-6 sm:col-span-2">
      <h3 className="text-base font-semibold text-admin-ink">Cherish the Moment</h3>
      <p className="mt-1 text-sm text-admin-muted">
        Halaman publik <code className="text-admin-muted">/cherish/&#123;slug&#125;</code> untuk
        laporan kehadiran &amp; galeri foto selfie, dibuka dengan PIN. Kosongkan untuk menonaktifkan.
      </p>
      <form action={formAction} className="mt-4 space-y-3">
        <label className="block space-y-1.5">
          <span className="text-sm text-admin-muted">PIN (4–20 huruf/angka)</span>
          <input
            name="cherishPin"
            defaultValue={current ?? ""}
            autoComplete="off"
            autoCapitalize="off"
            className={inputCls}
            maxLength={20}
          />
        </label>
        {state?.error ? <Notice tone="error">{state.error}</Notice> : null}
        {state?.ok ? <Notice>PIN disimpan.</Notice> : null}
        <Button disabled={pending}>{pending ? "Menyimpan…" : "Simpan PIN"}</Button>
      </form>
    </div>
  );
}
