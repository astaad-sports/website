import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Fireworks } from "@/components/new-year/fireworks";
import { Scoreboard } from "@/components/new-year/scoreboard";
import { Button } from "@/components/ui/button";
import { newYearPhase } from "@/lib/new-year";
import { siteImage } from "@/lib/site-images";
import { cn } from "@/lib/utils";

import { Eyebrow } from "./eyebrow";

const PROMISES = ["Premium Quality", "Made for Players", "Built to Perform"];

const POSTER = siteImage("home/hero-astaad-sports");

/**
 * The hero: the Astaad Sports poster of players with their Astaad kit on the
 * right, the headline on the left. On phones the poster is cropped to its
 * title and first row of players, and fades into the headline and buttons, so
 * all of it fits on the first screen with the categories starting below.
 * Around New Year it takes a new headline, the scoreboard and fireworks.
 */
export function HomeHero() {
  const phase = newYearPhase();
  const newYear = phase !== null;
  return (
    <section
      aria-label={newYear ? "New year, new innings" : "Built for bigger innings"}
      data-motion-hero
      className="relative overflow-hidden bg-surface-dark text-on-dark"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[-260px] left-[700px] hidden h-[1300px] w-[360px] rotate-[26deg] bg-[linear-gradient(90deg,rgba(254,197,2,0)_0%,rgba(254,197,2,0.13)_50%,rgba(254,197,2,0)_100%)] lg:block"
      />

      {newYear && <Fireworks className="max-md:hidden" />}

      {/* From md the poster stands beside the headline column; from xl, where the promises
          fit under the headline, it is as tall as both rows. min-h rather than h, so a
          taller column grows the hero instead of clipping it. */}
      <div className="site-shell relative flex flex-col md:grid md:min-h-[640px] md:grid-cols-[minmax(0,1fr)_auto] md:grid-rows-[1fr_auto] md:gap-x-8 md:gap-y-8 md:py-12 lg:min-h-[760px] lg:gap-x-12 lg:py-14 xl:gap-x-16">
        <div
          data-motion-hero-copy
          className="relative flex max-w-[720px] flex-col gap-4 pb-6 max-md:-mt-[92px] md:col-start-1 md:row-start-1 md:gap-6 md:self-center md:py-0"
        >
          <Eyebrow bar className="hero-rise text-on-dark-muted max-md:hidden">
            Astaad Sports · Cricket equipment
          </Eyebrow>
          <h1
            className={cn(
              "hero-rise [--hero-delay:0.08s] type-display text-[length:min(56px,(100vw_-_32px)/9.3)] leading-[0.95] tracking-[-0.02em] md:text-[64px] md:leading-[0.88] md:tracking-[-0.03em] lg:text-[88px] xl:text-[112px] min-[1440px]:text-[124px]",
              // Two lines at every width, so the scoreboard fits under them.
              newYear && "md:text-[50px] lg:text-[66px] xl:text-[84px] min-[1440px]:text-[102px]"
            )}
          >
            {newYear ? "New year." : "Built for"}
            <br />
            <span className="text-brand-yellow">{newYear ? "New innings." : "Bigger innings"}</span>
          </h1>
          <p className="hero-rise [--hero-delay:0.18s] max-w-[300px] text-base leading-6 text-on-dark-muted max-md:hidden md:mt-2 md:max-w-[520px] md:text-xl md:leading-[30px]">
            {newYear
              ? "Walk out in 2027 with a bat built to your weight, profile and handle."
              : "Premium cricket equipment for players who never settle."}
          </p>
          {newYear && <Scoreboard servedArrived={phase === "arrived"} className="hero-rise [--hero-delay:0.18s] md:mt-1" />}
          <div className="hero-rise [--hero-delay:0.28s] flex flex-wrap items-center gap-2.5 md:mt-3 md:gap-4">
            <Button
              size="lg"
              render={<Link href="/shop/bats" />}
              nativeButton={false}
              className="h-13 flex-1 rounded-xs px-4 text-[15px] font-bold tracking-[0.02em] md:h-14 md:flex-none md:px-8"
            >
              Shop Bats
              <ArrowRight className="size-[18px]" strokeWidth={2.4} aria-hidden="true" />
            </Button>
            <Button
              size="lg"
              variant="secondary"
              render={<Link href="/shop" />}
              nativeButton={false}
              className="h-13 flex-1 rounded-xs border border-border-on-dark px-4 text-[15px] text-on-dark hover:border-on-dark hover:bg-transparent md:hidden"
            >
              Shop All Gear
            </Button>
            <Button
              size="lg"
              variant="secondary"
              render={<Link href="/#collection" />}
              nativeButton={false}
              className="hidden h-14 rounded-xs border border-border-on-dark px-8 text-[15px] text-on-dark hover:border-on-dark hover:bg-transparent md:inline-flex"
            >
              Explore Collection
            </Button>
          </div>
        </div>

        {/* On phones the promises give way to the poster and headline. */}
        <ul className="hero-rise [--hero-delay:0.4s] hidden flex-col gap-2 text-xs leading-4 font-semibold tracking-[0.22em] text-on-dark-muted uppercase sm:flex-row sm:flex-wrap sm:items-center sm:gap-0 md:col-span-2 md:col-start-1 md:row-start-2 md:flex xl:col-span-1">
          {PROMISES.map((promise, index) => (
            <li
              key={promise}
              className={index === 0 ? "sm:pr-7" : "sm:border-l sm:border-border-on-dark sm:px-7"}
            >
              {promise}
            </li>
          ))}
        </ul>

        {/* The poster, with its own embers glowing out from behind it and the yellow ring.
            It is cut to 3:4, from the title to the players' feet; phones show the top of it,
            edge to edge, fading to black behind the headline. From md it is as wide as the headline and the two buttons beside it
            allow. */}
        <div
          className={cn(
            "hero-poster relative isolate -mx-4 flex justify-center max-md:order-first max-md:h-[min(100vw,440px)] max-md:overflow-hidden md:col-start-2 md:row-start-1 md:mx-0 md:self-center xl:row-span-2",
            // Clear of the lights, and short enough for the scoreboard, with the categories still starting on the first screen.
            newYear && "max-md:h-[min(86vw,400px)] max-md:pt-3.5"
          )}
        >
          <div
            aria-hidden="true"
            data-motion-glow
            className="pointer-events-none absolute top-1/2 left-1/2 -z-10 h-[130%] w-[190%] -translate-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(234,88,12,0.34)_0%,rgba(154,52,18,0.18)_50%,rgba(14,14,14,0)_100%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 -z-10 hidden aspect-square w-[128%] -translate-1/2 rounded-full border border-brand-yellow/[0.38] lg:block"
          />
          <Image
            data-motion-hero-poster
            src={POSTER.src}
            alt="Astaad Sports: players in their team colours with their Astaad bats, gloves and helmets."
            width={POSTER.width}
            height={POSTER.height}
            preload
            sizes="(min-width: 1280px) 440px, (min-width: 1024px) 400px, (min-width: 768px) 280px, 100vw"
            className="h-auto w-full max-md:h-full max-md:object-cover max-md:object-top md:w-[280px] md:rounded-xs md:shadow-[0_40px_80px_rgba(0,0,0,0.65)] md:ring-1 md:ring-white/10 lg:w-[400px] xl:w-[440px]"
          />
          {newYear && <Fireworks className="mix-blend-screen md:hidden" />}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-[170px] bg-[linear-gradient(180deg,rgba(14,14,14,0)_0%,rgba(14,14,14,0.82)_48%,#0e0e0e_100%)] md:hidden"
          />
        </div>
      </div>
    </section>
  );
}
