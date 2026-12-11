import { Fragment, type ReactNode } from "react";

import { Ceremonies, CeremonyMap } from "@/components/invitation/ceremonies";
import { Countdown } from "@/components/invitation/countdown";
import { Couple } from "@/components/invitation/couple";
import { shortGuestName } from "@/lib/guests";
import { DressCode } from "@/components/invitation/dress-code";
import { GallerySlideshow } from "@/components/invitation/gallery-slideshow";
import { Gift } from "@/components/invitation/gift";
import { Hero } from "@/components/invitation/hero";
import { Quote } from "@/components/invitation/quote";
import { Reveal } from "@/components/invitation/reveal";
import { RsvpForm } from "@/components/invitation/rsvp-form";
import { Rundown } from "@/components/invitation/rundown";
import { Interlude, MountedPhoto, Photo } from "@/components/invitation/photo";
import { Section } from "@/components/invitation/section";
import { InvitationShell } from "@/components/invitation/shell";
import { Story } from "@/components/invitation/story";
import { VoucherLink } from "@/components/invitation/voucher-link";
import { WishesWall } from "@/components/invitation/wishes";
import { ornamentSet, type OrnamentSet } from "@/components/motif";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";
import { pick, resolveLocale } from "@/i18n/locale";
import { coupleLine } from "@/lib/couple";
import { getWishesPage, type PublicEvent, type ResolvedGuest } from "@/lib/event";
import { formatHeroDate } from "@/lib/format";
import { resolveTheme, themeStyle, type ThemeDesign } from "@/lib/themes";

const WISHES_PAGE_SIZE = 10;

/** Everything a section needs to render itself. */
type SectionCtx = {
  event: PublicEvent;
  dict: Dictionary;
  locale: "id" | "en";
  ornaments: OrnamentSet;
  design: ThemeDesign;
  guest: ResolvedGuest | null;
  interlude: (slot: number) => ReactNode;
  quoteText: string;
  storyIntro: string;
  dressCodeNote: string;
  voucherHref: string | null;
};

type SectionDef = {
  key: string;
  /** Full-bleed photo slot rendered just before this section (moves with it). */
  interludeSlot?: number;
  render(c: SectionCtx): ReactNode;
};

/** The wedding invitation — a straight port of the old app's `/e/[slug]`. */
export async function WeddingInvitation({
  event,
  query,
  guest,
}: {
  event: PublicEvent;
  query: Record<string, string | string[] | undefined>;
  guest: ResolvedGuest | null;
}) {
  const localeParam = typeof query.lang === "string" ? query.lang : undefined;
  const locale = await resolveLocale(
    localeParam,
    event.defaultLocale === "EN" ? "en" : "id",
    event.bilingual,
  );
  const dict = getDictionary(locale);

  const { wishes, nextCursor } = await getWishesPage(event.slug, WISHES_PAGE_SIZE);

  const theme = resolveTheme(event.theme);
  // A dashboard-designed custom theme overrides the base theme's design and
  // colors; per-event `themeTokens` still win as the most specific layer.
  const design = event.customTheme?.design ?? theme.design;
  const ornaments = ornamentSet(design.ornament);

  // Named theme first, then any per-event overrides on top of it.
  const overrides = event.themeTokens;
  const cssVars = {
    ...themeStyle(event.theme),
    ...(event.customTheme?.tokens ?? {}),
    ...(overrides
      ? Object.fromEntries(
          Object.entries(overrides).map(([key, value]) => [`--color-${key}`, value]),
        )
      : {}),
  };

  /**
   * Full-bleed photos between sections, filled in order into the four slots
   * below. The slots are fixed rather than computed: these are breaks in the
   * reading, and where a reader gets a breath is a design decision, not
   * something to derive from how many files were uploaded.
   */
  const interludes = event.interludePhotos;
  const interlude = (slot: number) =>
    interludes[slot] ? <Interlude src={interludes[slot]} /> : null;

  const storyIntro = pick(locale, event.storyIntroId, event.storyIntroEn);
  const closingNote =
    pick(locale, event.closingNoteId, event.closingNoteEn) || dict.closing.default;
  const dressCodeNote = pick(locale, event.dressCodeNoteId, event.dressCodeNoteEn);
  const quoteText = pick(locale, event.quoteTextId, event.quoteTextEn);
  const voucherHref =
    guest && guest.passMode !== "GROUP"
      ? `/v/${event.slug}?to=${encodeURIComponent(guest.token)}`
      : null;
  const quickPass = voucherHref
    ? {
        href: voucherHref,
        initiallyReady: Boolean(guest?.rsvp?.attending || guest?.passMode === "DIRECT"),
        alwaysReady: guest?.passMode === "DIRECT",
        badgeLabel: dict.pass.confirmedBadge,
        ctaLabel: dict.rsvp.viewPass,
      }
    : null;

  const ctx: SectionCtx = {
    event,
    dict,
    locale,
    ornaments,
    design,
    guest,
    interlude,
    quoteText,
    storyIntro,
    dressCodeNote,
    voucherHref,
  };

  /**
   * The section registry. The default order below is the classic flow; an
   * event's `sections` config (dashboard) can reorder or hide entries. The
   * hero (the cover) and the closing letter are fixed and always render.
   */
  const sections: SectionDef[] = [
    {
      key: "quote",
      render: (c) => (
        <Quote ornaments={c.ornaments} text={c.quoteText} author={c.event.quoteAuthor} />
      ),
    },
    {
      key: "couple",
      render: (c) => (
        <Section
          ornaments={c.ornaments}
          id="couple"
          kicker={c.dict.couple.kicker}
          title={c.dict.couple.title}
          intro={c.storyIntro}
          divider={false}
          posy="right"
        >
          <Couple
            ornaments={c.ornaments}
            bride={{
              fullName: c.event.brideFullName,
              parents: c.event.brideParents,
              instagram: c.event.brideInstagram,
            }}
            groom={{
              fullName: c.event.groomFullName,
              parents: c.event.groomParents,
              instagram: c.event.groomInstagram,
            }}
            dict={c.dict}
          />
        </Section>
      ),
    },
    {
      key: "story",
      interludeSlot: 0,
      render: (c) =>
        c.event.milestones.length > 0 ? (
          <Section
            ornaments={c.ornaments}
            id="story"
            kicker={c.dict.story.kicker}
            title={c.dict.story.title}
            tone="cream"
            posy="left"
          >
            <Story milestones={c.event.milestones} locale={c.locale} />
          </Section>
        ) : null,
    },
    {
      key: "gallery",
      render: (c) =>
        c.event.galleryPhotos.length > 0 ? (
          <Section
            ornaments={c.ornaments}
            id="gallery"
            kicker="Pre-Wedding"
            title="Galeri Foto"
            tone="cream"
            posy="right"
          >
            <GallerySlideshow photos={c.event.galleryPhotos} />
          </Section>
        ) : null,
    },
    {
      key: "save-the-date",
      render: (c) => (
        <Section
          ornaments={c.ornaments}
          id="save-the-date"
          title={c.dict.countdown.title}
          tone="olive"
          posy="both"
        >
          <Countdown targetIso={c.event.headlineDate.toISOString()} dict={c.dict} />
        </Section>
      ),
    },
    {
      key: "events",
      interludeSlot: 1,
      render: (c) => (
        <Section
          ornaments={c.ornaments}
          id="events"
          kicker={c.dict.events.kicker}
          title={c.dict.events.title}
          divider={false}
          posy="right"
        >
          <Ceremonies
            ceremonies={c.event.ceremonies}
            layout={c.design.events}
            ornaments={c.ornaments}
            timezone={c.event.timezone}
            locale={c.locale}
            dict={c.dict}
          />
          <CeremonyMap ceremonies={c.event.ceremonies} />
        </Section>
      ),
    },
    {
      key: "rundown",
      interludeSlot: 2,
      render: (c) =>
        c.event.rundown.length > 0 ? (
          <Section
            ornaments={c.ornaments}
            id="rundown"
            title={c.dict.rundown.title}
            tone="olive"
            posy="left"
          >
            <Rundown items={c.event.rundown} locale={c.locale} />
          </Section>
        ) : null,
    },
    {
      key: "dress-code",
      render: (c) =>
        c.dressCodeNote || c.event.dressCodeColors.length > 0 || c.event.dressCodeImageUrl ? (
          <Section
            ornaments={c.ornaments}
            id="dress-code"
            kicker={c.dict.dressCode.kicker}
            title={c.dict.dressCode.title}
            tone="olive"
            divider={false}
          >
            <DressCode
              note={c.dressCodeNote}
              colors={c.event.dressCodeColors}
              imageUrl={c.event.dressCodeImageUrl}
              dict={c.dict}
            />
          </Section>
        ) : null,
    },
    {
      key: "rsvp",
      render: (c) =>
        c.guest && c.guest.passMode !== "GROUP" ? (
          <Section
            ornaments={c.ornaments}
            id="rsvp"
            title={c.dict.rsvp.title}
            tone="olive"
            posy="right"
          >
            <RsvpForm
              eventSlug={c.event.slug}
              token={c.guest.token}
              defaultName={c.guest.householdName}
              maxGuests={c.guest.plusGuestAllowance + 1}
              existing={
                c.guest.rsvp
                  ? {
                      attending: c.guest.rsvp.attending,
                      guestCount: c.guest.rsvp.guestCount,
                      message: c.guest.rsvp.message,
                    }
                  : null
              }
              dict={c.dict}
              voucherHref={c.voucherHref ?? undefined}
            />
          </Section>
        ) : null,
    },
    {
      key: "pass",
      render: (c) =>
        (c.guest?.rsvp?.attending || c.guest?.passMode === "DIRECT") &&
        c.guest?.passMode !== "GROUP" ? (
          <Section
            ornaments={c.ornaments}
            id="pass"
            kicker={c.dict.pass.kicker}
            title={c.dict.pass.title}
            tone="cream"
            posy="left"
          >
            <VoucherLink
              ornaments={c.ornaments}
              href={c.voucherHref ?? `/v/${c.event.slug}`}
              dict={c.dict}
            />
          </Section>
        ) : null,
    },
    {
      key: "gift",
      render: (c) =>
        c.event.giftAccounts.length > 0 || c.event.giftImageUrl || c.event.giftAddress ? (
          <Section
            ornaments={c.ornaments}
            id="gift"
            kicker={c.dict.gift.kicker}
            title={c.dict.gift.title}
            intro={c.dict.gift.note}
            posy="right"
          >
            {c.event.giftImageUrl ? (
              <Reveal variant="fade-up">
                <div className="mx-auto mb-10 max-w-[18rem]">
                  <MountedPhoto
                    src={c.event.giftImageUrl}
                    alt=""
                    ratio={0.8}
                    sizes="(max-width: 460px) 75vw, 288px"
                    natural
                  />
                </div>
              </Reveal>
            ) : null}
            <Gift accounts={c.event.giftAccounts} address={c.event.giftAddress} dict={c.dict} />
          </Section>
        ) : null,
    },
    {
      key: "wishes",
      interludeSlot: 3,
      render: (c) => (
        <Section
          ornaments={c.ornaments}
          id="wishes"
          kicker={c.dict.wishes.kicker}
          title={c.dict.wishes.title}
          posy="left"
        >
          <WishesWall
            eventSlug={c.event.slug}
            token={c.guest?.token ?? null}
            defaultName={c.guest?.householdName ?? ""}
            initialWishes={wishes}
            initialCursor={nextCursor}
            locale={c.locale}
            dict={c.dict}
          />
        </Section>
      ),
    },
  ];

  // Effective order: the event's dashboard config when present, else the
  // assigned custom theme's layout template, else the classic default.
  // Unknown keys are skipped; disabled entries are dropped.
  const configured =
    event.sections && event.sections.length > 0
      ? event.sections
      : event.customTheme?.sections && event.customTheme.sections.length > 0
        ? event.customTheme.sections
        : null;
  const order =
    configured && configured.length > 0
      ? [...configured]
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .filter((s) => s.enabled)
          .map((s) => s.key)
      : sections.map((s) => s.key);
  const byKey = new Map(sections.map((s) => [s.key, s]));

  return (
    <main style={cssVars} className="bg-olive-mid/10 font-body text-black">
      <InvitationShell
        locale={locale}
        showLocaleSwitch={event.bilingual}
        coverStyle={design.cover}
        ornamentFamily={design.ornament}
        musicUrl={event.musicUrl}
        musicLabels={{ play: dict.music.play, pause: dict.music.pause }}
        quickPass={quickPass}
        cover={{
          brideName: event.brideShortName,
          groomName: event.groomShortName,
          hashtag: event.hashtag,
          dateLabel: formatHeroDate(event.headlineDate, event.timezone),
          guestName: shortGuestName(guest?.householdName),
          greeting: dict.hero.guestFallback,
          salutation: dict.hero.salutation,
          kicker: dict.hero.kicker,
          openLabel: dict.hero.open,
          photoUrl: event.coverPhotoUrl,
          backgroundUrl: event.coverBackgroundUrl,
        }}
      >
        <Hero
          ornaments={ornaments}
          brideName={event.brideShortName}
          groomName={event.groomShortName}
          hashtag={event.hashtag}
          photoUrl={event.coverPhotoUrl}
          dict={dict}
        />

        {order.map((key) => {
          const def = byKey.get(key);
          if (!def) return null;
          return (
            <Fragment key={key}>
              {def.interludeSlot !== undefined ? interlude(def.interludeSlot) : null}
              {def.render(ctx)}
            </Fragment>
          );
        })}

        {/* Closing, set like the last page of a letter: generous whitespace,
            a signature, and a fleuron to end on. */}
        <section className="relative isolate overflow-hidden bg-olive-deep px-8 pb-24 pt-24 text-center">
          <ornaments.Backdrop tone="olive" />
          {event.closingPhotoUrl ? (
            <Reveal variant="fade-up">
              <div className="mx-auto mb-12 max-w-[18rem]">
                <Photo
                  src={event.closingPhotoUrl}
                  alt=""
                  ratio={0.75}
                  frame="arch"
                  sizes="(max-width: 460px) 75vw, 288px"
                  className="border border-cream/25"
                />
              </div>
            </Reveal>
          ) : null}

          <Reveal variant="zoom-in">
            <div className="flex justify-center">
              <ornaments.Crest width={170} height={62} />
            </div>
          </Reveal>

          <Reveal variant="fade-up" delay={140}>
            <p className="kicker mt-10 text-peach">{dict.closing.thanks}</p>
            <p className="mx-auto mt-7 max-w-[32ch] font-body text-[17px] leading-loose text-cream/80">
              {closingNote}
            </p>
          </Reveal>

          <Reveal variant="fade-up" delay={280}>
            <span className="mx-auto mt-14 block h-px w-12 bg-cream/25" />
            <p className="kicker mt-8 text-cream/70">{dict.closing.withLove}</p>
            <p className="display names mt-5 [--names-size:44px] leading-tight text-cream">
              {coupleLine(event)}
            </p>
            <p className="mt-5 font-ui text-[11px] tracking-[0.28em] text-cream/70">
              {formatHeroDate(event.headlineDate, event.timezone)}
            </p>
            {event.hashtag ? (
              <p className="mt-3 font-ui text-[11px] tracking-[0.24em] text-cream/70">
                {event.hashtag}
              </p>
            ) : null}
            {/* Fleuron. Kept on a generic serif stack because the display face
                does not carry U+2766. */}
            <p
              className="mt-12 font-[Georgia,'Times_New_Roman',serif] text-[30px] leading-none text-peach-ink"
              aria-hidden="true"
            >
              &#10086;
            </p>
          </Reveal>
        </section>
      </InvitationShell>
    </main>
  );
}
