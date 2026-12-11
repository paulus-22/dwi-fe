"use server";

import { revalidatePath } from "next/cache";

import { api } from "@/lib/api";
import type { ActionState } from "@/lib/builder";

import { apiErrorMessage } from "../events/[id]/generic-event";

export type ThemePayload = {
  id?: string;
  name: string;
  design: Record<string, string>;
  tokens: Record<string, string>;
  scannerTokens: Record<string, string>;
  /** Layout template: the section config applied when the theme is assigned. */
  sections: { key: string; sortOrder: number; enabled: boolean; config: Record<string, string> }[];
};

/** Creates or updates a custom theme (dashboard-designed, reusable). */
export async function saveTheme(input: ThemePayload): Promise<ActionState> {
  try {
    if (input.id) {
      await api(`/v1/custom-themes/${input.id}`, { method: "PUT", body: input });
    } else {
      await api("/v1/custom-themes", { method: "POST", body: input });
    }
  } catch (e) {
    return { error: apiErrorMessage(e, "Gagal menyimpan tema.") };
  }
  revalidatePath("/admin/themes");
  return { ok: true };
}

/** Deletes a custom theme; events using it fall back to their base theme. */
export async function removeTheme(id: string): Promise<ActionState> {
  try {
    await api(`/v1/custom-themes/${id}`, { method: "DELETE" });
  } catch (e) {
    return { error: apiErrorMessage(e, "Gagal menghapus tema.") };
  }
  revalidatePath("/admin/themes");
  return { ok: true };
}

/** Assigns (or clears) an event's custom theme. */
export async function setEventTheme(
  eventId: string,
  customThemeId: string | null,
): Promise<ActionState> {
  try {
    await api(`/v1/events/${eventId}/theme`, {
      method: "PUT",
      body: { customThemeId },
    });
  } catch (e) {
    return { error: apiErrorMessage(e, "Gagal mengubah tema acara.") };
  }
  revalidatePath(`/admin/events/${eventId}/edit`);
  return { ok: true };
}
