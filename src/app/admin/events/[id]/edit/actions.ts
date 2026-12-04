"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { api, type EventKind } from "@/lib/api";
import type { ActionState } from "@/lib/builder";
import { buildEventBody } from "@/lib/event-form";

import { apiErrorMessage } from "../generic-event";

/** Sets or clears the event's cherish PIN (empty clears → gallery disabled). */
export async function setCherish(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  const pin = (form.get("cherishPin") as string | null)?.trim() ?? "";
  try {
    await api(`/v1/events/${id}/cherish`, { method: "PUT", body: { pin: pin || null } });
  } catch (e) {
    return { error: apiErrorMessage(e, "Gagal menyimpan PIN.") };
  }
  revalidatePath(`/admin/events/${id}/edit`);
  return { ok: true };
}

/** Full replace (the API's PUT has no partial mode). Kind is fixed by the edit page. */
export async function updateEvent(
  id: string,
  kind: EventKind,
  _: ActionState,
  form: FormData,
): Promise<ActionState> {
  const built = buildEventBody(kind, form);
  if (!("body" in built)) return built;
  try {
    await api(`/v1/events/${id}`, { method: "PUT", body: built.body });
  } catch (e) {
    return { error: apiErrorMessage(e, "Gagal menyimpan acara.") };
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
}

/** Archives the event (soft delete) and returns to the matching dashboard tab. */
export async function deleteEvent(id: string, kind: EventKind): Promise<ActionState> {
  try {
    await api(`/v1/events/${id}`, { method: "DELETE" });
  } catch (e) {
    return { error: apiErrorMessage(e, "Gagal mengarsipkan acara.") };
  }
  revalidatePath("/admin", "layout");
  redirect(kind === "WEDDING" ? "/admin?produk=the-moments" : "/admin?produk=acara");
}

/** Saves the event's section config (which invitation sections show, in what order). */
export async function saveSections(
  id: string,
  sections: { key: string; sortOrder: number; enabled: boolean; config: Record<string, string> }[],
): Promise<ActionState> {
  try {
    await api(`/v1/events/${id}/sections`, { method: "PUT", body: { sections } });
  } catch (e) {
    return { error: apiErrorMessage(e, "Gagal menyimpan susunan bagian.") };
  }
  revalidatePath(`/admin/events/${id}/edit`);
  return { ok: true };
}
