import Link from "next/link";
import { notFound } from "next/navigation";

import { EventForm } from "@/components/admin/event-form";
import { CherishPinCard } from "@/components/admin/cherish-pin";
import { ThemeAssignCard } from "@/components/admin/theme-assign";
import { SectionComposer } from "@/components/admin/section-composer";
import type { CustomThemeRow } from "@/components/admin/theme-manager";
import { PageTitle } from "@/components/ui";
import { api, ApiError, eventKind, eventName, type EventItem } from "@/lib/api";
import { toLocalInput, type EventDefaults } from "@/lib/event-form";

import { updateEvent } from "./actions";

export const metadata = { title: "Edit acara · The Moments by Bizzmo" };

type Detail = Omit<EventDefaults, "dressCodeColors" | "interludePhotos" | "headlineDate"> & {
  headlineDate: string;
  dressCodeColors: string[];
  interludePhotos: string[];
  cherishPin?: string | null;
  customThemeId?: string | null;
};

export default async function EditEventPage({ params }: PageProps<"/admin/events/[id]/edit">) {
  const { id } = await params;
  let res: { event: EventItem; detail: Detail };
  try {
    res = await api(`/v1/events/${id}`);
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 403)) notFound();
    throw e;
  }
  const { event, detail } = res;
  if (event.role !== "OWNER") notFound();

  let customThemes: CustomThemeRow[] = [];
  try {
    const tr = await api<{ themes: CustomThemeRow[] }>("/v1/custom-themes");
    customThemes = tr.themes ?? [];
  } catch {
    customThemes = [];
  }

  let sections: { key: string; enabled: boolean }[] | null = null;
  try {
    const sr = await api<{ sections: { key: string; enabled: boolean }[] }>(`/v1/events/${id}/sections`);
    sections = sr.sections ?? null;
  } catch {
    sections = null;
  }

  // The assigned custom theme's layout template — the base the composer falls
  // back to when the event has no per-event section config.
  const assignedTheme = customThemes.find((t) => t.id === detail.customThemeId) ?? null;
  const themeSections =
    assignedTheme && assignedTheme.sections && assignedTheme.sections.length > 0
      ? assignedTheme.sections.map((s) => ({ key: s.key, enabled: s.enabled }))
      : null;

  const kind = eventKind(event);
  const timezone = detail.timezone ?? "Asia/Jakarta";
  const defaults: EventDefaults = {
    ...detail,
    title: event.title,
    subtitle: event.subtitle,
    // NOTE: the API currently returns neither brideFullName nor groomFullName
    // (not in `event`, not in `detail`), so those two inputs open empty unless
    // `detail` starts carrying them (spread above).
    brideShortName: event.brideShortName,
    groomShortName: event.groomShortName,
    hashtag: event.hashtag,
    status: event.status,
    headlineDate: toLocalInput(detail.headlineDate, timezone),
    dressCodeColors: detail.dressCodeColors.join(", "),
    interludePhotos: detail.interludePhotos.join("\n"),
  };

  return (
    <>
      <PageTitle kicker="Edit acara" title={eventName(event)}>
        <Link href={`/admin/events/${id}`} className="text-sm text-admin-muted transition-colors hover:text-admin-ink">
          ← Kembali ke acara
        </Link>
      </PageTitle>
      <div className="max-w-3xl space-y-5">
        <CherishPinCard id={id} current={detail.cherishPin} />
        <ThemeAssignCard eventId={id} current={detail.customThemeId ?? null} themes={customThemes} />
        <SectionComposer eventId={id} current={sections} fallback={themeSections} />
        <EventForm
          kind={kind}
          action={updateEvent.bind(null, id, kind)}
          defaults={defaults}
          submitLabel="Simpan perubahan"
          pendingLabel="Menyimpan…"
        />
      </div>
    </>
  );
}
