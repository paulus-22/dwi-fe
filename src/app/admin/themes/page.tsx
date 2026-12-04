import { PageTitle } from "@/components/ui";
import { ThemeManager, type CustomThemeRow } from "@/components/admin/theme-manager";
import { api } from "@/lib/api";

export const metadata = { title: "Tema kustom · The Moments by Bizzmo" };

export default async function ThemesPage() {
  let themes: CustomThemeRow[] = [];
  try {
    const res = await api<{ themes: CustomThemeRow[] }>("/v1/custom-themes");
    themes = res.themes ?? [];
  } catch {
    // Missing session redirects to login; anything else just shows an empty list.
  }

  return (
    <>
      <PageTitle kicker="Desain" title="Tema kustom" />
      <ThemeManager themes={themes} />
    </>
  );
}
