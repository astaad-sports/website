"use client";

import { useRef, useSyncExternalStore } from "react";

import { gsap, useGSAP, withMotion } from "@/components/motion/gsap";
import { useCountdown } from "@/components/motion/use-countdown";
import { NEW_YEAR } from "@/lib/new-year";
import { cn } from "@/lib/utils";

import { MIDNIGHT_EVENT } from "./fireworks";

const TIN =
  "flex h-[60px] w-[42px] items-center justify-center rounded-[3px] bg-[linear-gradient(180deg,#262626_0%,#0b0b0b_100%)] text-[42px] leading-none font-extrabold tabular-nums ring-1 ring-inset ring-white/15 max-[359px]:w-9 max-[359px]:text-[36px] lg:h-[84px] lg:w-[58px] lg:text-[60px]";

/** The two nails a tin hangs from. */
function Nails() {
  return (
    <span aria-hidden="true" className="absolute inset-x-2 top-1.5 flex justify-between lg:inset-x-3 lg:top-2">
      <span className="size-1 rounded-full bg-on-dark-subtle" />
      <span className="size-1 rounded-full bg-on-dark-subtle" />
    </span>
  );
}

function Tin({ digit }: { digit: string }) {
  return (
    <span className="relative">
      <span className={cn(TIN, "text-on-dark")}>{digit}</span>
      <Nails />
    </span>
  );
}

const never = () => () => {};

const pad = (value: number) => String(value).padStart(2, "0");

/**
 * The hand-turned scoreboard of a cricket ground, showing the year. Until
 * midnight on 31 December the 6 hangs over a yellow 7, and lifts every few
 * seconds to let it peek out; at midnight it swings away for good, on pages
 * already open too. `servedArrived` is which side of midnight the server was
 * on: a page it saved just before midnight still opens as it was served, then
 * turns the tin.
 */
export function Scoreboard({ servedArrived, className }: { servedArrived: boolean; className?: string }) {
  const board = useRef<HTMLDivElement>(null);
  const old = useRef<HTMLSpanElement>(null);
  const { days, hours, minutes, seconds, total } = useCountdown(NEW_YEAR.midnight);
  const hydrated = useSyncExternalStore(never, () => true, () => false);
  const arrived = hydrated ? total === 0 : servedArrived;

  const wasArrived = useRef(arrived);
  useGSAP(
    () => {
      const turned = arrived && !wasArrived.current;
      wasArrived.current = arrived;
      if (turned) window.dispatchEvent(new Event(MIDNIGHT_EVENT));
      return withMotion(() => {
        if (turned) {
          gsap.fromTo(old.current, { rotateX: 0, autoAlpha: 1 }, { rotateX: 175, autoAlpha: 0, duration: 0.9, ease: "power2.in" });
        } else if (!arrived) {
          gsap
            .timeline({ repeat: -1, repeatDelay: 3.6, delay: 1.4 })
            .to(old.current, { rotateX: 62, duration: 0.7, ease: "power2.out" })
            .to(old.current, { rotateX: 0, duration: 1.1, ease: "bounce.out" }, "+=0.5");
        }
      });
    },
    { dependencies: [arrived], scope: board, revertOnUpdate: true }
  );

  return (
    <div ref={board} className={cn("flex items-center gap-3.5 lg:gap-6", className)}>
      <span role="img" aria-label={arrived ? "2027" : "2026"} className="flex gap-[3px] lg:gap-1">
        <Tin digit="2" />
        <Tin digit="0" />
        <Tin digit="2" />
        <span className="relative perspective-[260px]">
          <span className={cn(TIN, "bg-none bg-brand-yellow text-on-yellow")}>7</span>
          <Nails />
          <span ref={old} className={cn("absolute inset-0 origin-top", arrived && "invisible")}>
            <span className={cn(TIN, "text-on-dark")}>6</span>
            <Nails />
          </span>
        </span>
      </span>
      {arrived ? (
        <p className="flex min-w-0 flex-col">
          <span className="text-[17px] leading-[22px] font-bold lg:text-xl lg:leading-7">Happy New Year</span>
          <span className="text-[13px] leading-[18px] text-on-dark-muted lg:text-base lg:leading-6">From all of us at Astaad</span>
        </p>
      ) : (
        <p role="timer" className="flex min-w-0 flex-col">
          <span className="text-[13px] leading-[18px] whitespace-nowrap text-on-dark-muted max-[359px]:text-xs lg:text-base lg:leading-6">2027 takes guard in</span>
          <span className="text-[19px] leading-6 font-bold whitespace-nowrap tabular-nums lg:text-[28px] lg:leading-9" suppressHydrationWarning>
            {/* One piece of text, so the first tick corrects all of what the server wrote. */}
            {`${days > 0 ? `${days}d ` : ""}${pad(hours)}:${pad(minutes)}:${pad(seconds)}`}
          </span>
        </p>
      )}
    </div>
  );
}
