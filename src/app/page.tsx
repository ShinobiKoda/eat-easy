import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { JsonLd } from "@/components/seo/json-ld";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { DishOrbitCarousel } from "@/components/ui/dish-orbit-carousel";
import { RestaurantDeck } from "@/components/ui/restaurant-deck";
import { ScrollExpandMedia } from "@/components/ui/scroll-expansion-hero";
import { BigWordmark, MagneticLink } from "@/features/landing/components/footer-bits";
import { BrowseArt, PayArt, TrackArt } from "@/features/landing/components/illustrations";
import { MoodChat } from "@/features/landing/components/mood-chat";
import { CountUp, DrawIn, Glow, Reveal, SplitHeading, TiltCard, VelocityMarquee } from "@/features/landing/components/motion-bits";
import { RewardsMeter } from "@/features/landing/components/rewards-meter";
import { SmoothScroll } from "@/features/landing/components/smooth-scroll";
import { HERO, getLandingData } from "@/features/landing/data";
import { DEFAULT_DESCRIPTION, DEFAULT_OG_IMAGE, DEFAULT_TITLE, organizationWebSiteJsonLd } from "@/lib/seo";

export const metadata: Metadata = {
  title: { absolute: DEFAULT_TITLE },
  description: DEFAULT_DESCRIPTION,
  alternates: { canonical: "/" },
      openGraph: {
    type: "website",
    url: "/",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630, type: "image/jpeg", alt: DEFAULT_TITLE }],
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [DEFAULT_OG_IMAGE],
  },
};

const PAGE_BG = "#212134";

export default async function LandingPage() {
  const { deck, dishes, moods, cuisines, dishCount, restaurantCount, avgRating } = await getLandingData();
  const half = Math.ceil(cuisines.length / 2);

  return (
    <div className="relative overflow-x-clip bg-[#212134] text-ink-100 [color-scheme:dark]">
      <JsonLd data={organizationWebSiteJsonLd()} />
      <SmoothScroll />
      <LandingNav />

      <ScrollExpandMedia
        bgImageSrc={HERO.background}
        mediaSrc={HERO.media}
        mediaAlt="Skewers sizzling over an open grill"
        title="Eat Easy"
        hint="Scroll to dig in"
        cta={
          <Link
            href="/home"
            className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-ink-900/65 px-5 py-2.5 text-sm font-semibold text-white shadow-lg backdrop-blur-md transition hover:border-brand-400/60 hover:bg-ink-900/85"
          >
            <span className="size-2 rounded-full bg-brand-400" aria-hidden />
            <span>Explore menus &amp; order now</span>
            <span className="text-brand-400" aria-hidden>→</span>
          </Link>
        }
        overlay={
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 text-white md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="font-display text-4xl leading-[1.05] font-bold tracking-tight sm:text-6xl">
                Order what you&apos;re craving, <span className="text-brand-400">without the hassle.</span>
              </p>
              <p className="mt-4 max-w-lg text-lg text-ink-100">
                Local kitchens, a menu assistant that reads your mood and budget, and rewards every week.
              </p>
              <p className="mt-2 text-sm text-ink-300">
                No account needed to browse kitchens, place an order, or try the AI assistant.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/home" className="inline-flex h-13 items-center rounded-2xl bg-gradient-to-r from-brand-400 to-brand-500 px-7 font-semibold text-white shadow-[0_18px_40px_-12px_rgba(255,123,44,0.8)] transition hover:brightness-105">
                Start ordering
              </Link>
              <Link href="/restaurants" className="inline-flex h-13 items-center rounded-2xl border border-white/30 bg-white/10 px-7 font-semibold text-white backdrop-blur transition hover:bg-white/20">
                Browse menus
              </Link>
            </div>
          </div>
        }
      />

      {/* Stats + tickers */}
      <section className="relative py-16">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-5 md:grid-cols-4">
          {[
            { v: <CountUp to={restaurantCount} />, l: "kitchens" },
            { v: <CountUp to={dishCount} suffix="+" />, l: "dishes on the menu" },
            { v: <CountUp to={avgRating} decimals={1} suffix="★" />, l: "average rating" },
            { v: <CountUp to={3} suffix=" taps" />, l: "from craving to checkout" },
          ].map((s, i) => (
            <Reveal key={s.l} delay={i * 0.08} className="border-l border-white/10 pl-5">
              <p className="font-display text-4xl font-bold text-white sm:text-5xl">{s.v}</p>
              <p className="mt-1 text-sm text-ink-400">{s.l}</p>
            </Reveal>
          ))}
        </div>
        <div className="mt-16 flex flex-col gap-4">
          <VelocityMarquee items={cuisines.slice(0, half)} className="text-ink-700" />
          <VelocityMarquee items={cuisines.slice(half)} reverse className="text-plum-300/50" />
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="relative scroll-mt-24 py-24">
        <Glow />
        <div className="relative mx-auto max-w-6xl px-5">
          <SplitHeading
            text="From craving to doorstep"
            accent="in three taps."
            className="max-w-3xl font-display text-4xl font-bold tracking-tight text-white sm:text-6xl"
          />
          <div className="mt-16 grid gap-6 md:grid-cols-3">
            {[
              { art: <BrowseArt />, n: "01", title: "Pick a kitchen", body: `${restaurantCount} restaurants and ${dishCount} dishes, with live prices and what's sold out.` },
              { art: <PayArt />, n: "02", title: "Pay securely", body: "Checkout with Paystack. Prices and coupons are checked on our side, never in your browser." },
              { art: <TrackArt />, n: "03", title: "Track it live", body: "Watch your order go from paid to preparing to ready, the moment the kitchen moves it." },
            ].map((s, i) => (
              <Reveal key={s.n} delay={i * 0.12} y={60}>
                <TiltCard className="h-full rounded-[28px]">
                  <article className="flex h-full flex-col gap-5 rounded-[28px] bg-white/[0.04] p-6 ring-1 ring-white/10 backdrop-blur-sm">
                    <div className="rounded-2xl bg-[#1a1a2b] p-4 ring-1 ring-white/5">
                      <DrawIn>{s.art}</DrawIn>
                    </div>
                    <div>
                      <p className="font-display text-sm font-bold text-brand-400">{s.n}</p>
                      <h3 className="mt-1 font-display text-2xl font-bold text-white">{s.title}</h3>
                      <p className="mt-2 text-ink-300">{s.body}</p>
                    </div>
                  </article>
                </TiltCard>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Restaurants */}
      <section id="restaurants" className="relative scroll-mt-24 pt-24">
        <div className="mx-auto max-w-6xl px-5">
          <SplitHeading text="Where are we" accent="eating tonight?" className="max-w-3xl font-display text-4xl font-bold tracking-tight text-white sm:text-6xl" />
        </div>
        <RestaurantDeck cards={deck} ground={PAGE_BG} />
      </section>

      {/* Dishes */}
      {dishes.length > 1 && (
        <section id="menu" className="relative bg-gradient-to-b from-[#212134] via-[#2c2c45] to-[#212134]">
          <DishOrbitCarousel dishes={dishes} />
        </section>
      )}

      {/* Assistant */}
      {moods.length > 0 && (
        <section className="relative py-28">
          <Glow />
          <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-5 lg:grid-cols-2">
            <div>
              <SplitHeading text="Not sure what you want?" accent="Tell us how you feel." className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl" />
              <Reveal delay={0.2}>
                <p className="mt-5 max-w-lg text-lg text-ink-300">
                  Pick a mood and a budget. The assistant reads every menu and comes back with dishes that fit, priced to the naira.
                </p>
                <Link href="/assistant" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-400 hover:underline">
                  Try the menu assistant →
                </Link>
              </Reveal>
            </div>
            <Reveal delay={0.1}>
              <MoodChat picks={moods} />
            </Reveal>
          </div>
        </section>
      )}

      {/* Rewards */}
      <section className="mx-auto max-w-6xl px-5 pb-28">
        <Reveal className="relative overflow-hidden rounded-[36px] bg-gradient-to-br from-plum-500 via-[#4a4579] to-[#2c2c45] p-10 text-white ring-1 ring-white/10 sm:p-16">
          <div aria-hidden className="absolute -top-24 -right-24 size-80 rounded-full bg-brand-500/30 blur-3xl" />
          <div className="relative grid items-center gap-10 md:grid-cols-[1.3fr_1fr]">
            <div>
              <SplitHeading text="Eat more," accent="pay less." className="font-display text-4xl font-bold tracking-tight sm:text-6xl" />
              <p className="mt-4 max-w-md text-plum-100">Every order fills your weekly bar. Hit the goal and the next one&apos;s on us, plus coupons for new kitchens.</p>
              <MagneticLink href="/signup" className="mt-8 inline-flex h-13 items-center rounded-2xl bg-white px-7 font-semibold text-plum-700 transition-colors hover:bg-brand-50">
                Create a free account
              </MagneticLink>
            </div>
            <RewardsMeter />
          </div>
        </Reveal>
      </section>

      {/* Footer */}
      <footer className="relative overflow-hidden border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 pt-16 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-sm">
            <Logo tone="light" />
            <p className="mt-4 text-sm text-ink-400">Food, made easy. Local kitchens, secure Paystack checkout, live order tracking.</p>
          </div>
          <nav className="grid grid-cols-2 gap-x-12 gap-y-3 text-sm font-semibold text-ink-300">
            <Link href="/restaurants" className="hover:text-white">Restaurants</Link>
            <Link href="/signup" className="hover:text-white">Sign up</Link>
            <a href="#how" className="hover:text-white">How it works</a>
            <Link href="/login" className="hover:text-white">Log in</Link>
            <Link href="/help" className="hover:text-white">Help &amp; FAQ</Link>
          </nav>
        </div>
        <BigWordmark text="Eat Easy" />
        <div className="mx-auto flex max-w-6xl flex-col-reverse items-center justify-between gap-4 px-5 pb-8 sm:flex-row">
          <p className="text-xs text-ink-600">Photos from Unsplash. Recipes from TheMealDB.</p>
          <div className="flex items-center gap-3 text-xs text-ink-400">
            <span>Theme</span>
            <ThemeSwitcher />
          </div>
        </div>
      </footer>
    </div>
  );
}

function LandingNav() {
  return (
    <header className="fixed inset-x-0 top-4 z-40 px-4">
      <nav className="mx-auto flex h-14 max-w-5xl items-center gap-1 rounded-2xl bg-ink-900/70 pr-2 pl-2.5 text-xs font-semibold text-white shadow-[0_20px_50px_-20px_rgba(0,0,0,0.6)] ring-1 ring-white/10 backdrop-blur-xl sm:gap-2 sm:pl-3 sm:text-sm">
        <Link href="/" className="mr-auto [&_svg]:size-8 sm:[&_svg]:size-9">
          <Logo tone="light" />
        </Link>
        <a href="#how" className="hidden rounded-lg px-3 py-2 text-ink-200 hover:text-white md:block">How it works</a>
        <a href="#restaurants" className="hidden rounded-lg px-3 py-2 text-ink-200 hover:text-white md:block">Restaurants</a>
        <a href="#menu" className="hidden rounded-lg px-3 py-2 text-ink-200 hover:text-white md:block">Menu</a>
        <Link href="/home" className="whitespace-nowrap rounded-lg px-2 py-2 text-brand-400 transition hover:text-brand-50 sm:px-3">Explore</Link>
        <Link href="/login" className="whitespace-nowrap rounded-lg px-2 py-2 text-ink-200 hover:text-white sm:px-3">Log in</Link>
        <Link href="/signup" className="whitespace-nowrap rounded-xl bg-gradient-to-r from-brand-400 to-brand-500 px-3 py-2 text-white hover:brightness-105 sm:px-4">
          <span className="sm:hidden">Sign up</span>
          <span className="hidden sm:inline">Get started</span>
        </Link>
      </nav>
    </header>
  );
}
