import type { Metadata } from "next";

import { notFound } from "next/navigation";

import { coupleLine } from "@/lib/couple";
import { findPublicEvent } from "@/lib/event";
import { resolveTheme, themeStyle } from "@/lib/themes";

import { CherishApp } from "@/components/cherish/cherish";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const event = await findPublicEvent(slug);
  if (!event || event.kind !== "WEDDING") return { title: "Cherish the Moment" };
  return {
    title: `Cherish the Moment — ${coupleLine(event)}`,
    robots: { index: false, follow: false },
  };
}

export default async function CherishPage({ params }: Params) {
  const { slug } = await params;
  const event = await findPublicEvent(slug);
  if (!event || event.kind !== "WEDDING") notFound();

  const theme = resolveTheme(event.theme);
  // Named theme first, then any per-event color overrides (same as the invite).
  const cssVars = {
    ...themeStyle(event.theme),
    ...(event.themeTokens
      ? Object.fromEntries(Object.entries(event.themeTokens).map(([k, v]) => [`--color-${k}`, v]))
      : {}),
  };

  return (
    <main style={cssVars} className="min-h-screen bg-paper font-body text-black">
      <CherishApp slug={slug} event={event} />
    </main>
  );
}
