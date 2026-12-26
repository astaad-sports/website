"use client";

import { useRef } from "react";
import { Check, Copy } from "lucide-react";

import { cn } from "@/lib/utils";

import { gsap, useGSAP, withMotion } from "@/components/motion/gsap";

import { useCopyCoupon } from "./use-copy-coupon";

const TONES = {
  // On the yellow offer bar.
  yellow: "border-surface-dark bg-surface-dark text-brand-yellow hover:bg-surface-dark-raised",
  // On the black stage.
  dark: "border-brand-yellow/60 bg-brand-yellow/10 text-brand-yellow hover:bg-brand-yellow/20",
  // On white.
  light: "border-border-strong bg-surface-raised text-foreground hover:bg-surface-sunken",
};

/**
 * A coupon code as a small dashed ticket: tap to copy it, and keep it for the
 * cart (see useCopyCoupon; not with `save` false). Says "Copied" for a moment,
 * aloud too. CouponTicket is the full-size one.
 */
export function CopyCode({
  code,
  tone = "light",
  size = "sm",
  save = true,
  className,
}: {
  code: string;
  tone?: keyof typeof TONES;
  size?: "sm" | "lg";
  save?: boolean;
  className?: string;
}) {
  const { copy, copied } = useCopyCoupon(code, save);
  const icon = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      if (!copied) return;
      return withMotion(() => {
        gsap.fromTo(icon.current, { scale: 0.4, rotate: -30 }, { scale: 1, rotate: 0, duration: 0.4, ease: "back.out(2.4)" });
      });
    },
    { dependencies: [copied], revertOnUpdate: true }
  );

  const Icon = copied ? Check : Copy;
  return (
    <button
      type="button"
      onClick={copy}
      className={cn(
        "relative inline-flex shrink-0 cursor-pointer items-center rounded-xs border border-dashed font-bold tracking-[0.08em] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current",
        size === "lg" ? "h-12 gap-2.5 px-4 text-base" : "h-7 gap-1.5 px-2 text-xs after:absolute after:-inset-2",
        TONES[tone],
        className
      )}
    >
      <span>{code}</span>
      <span ref={icon} className="inline-flex" aria-hidden="true">
        <Icon className={size === "lg" ? "size-4.5" : "size-3.5"} strokeWidth={2} />
      </span>
      <span className="font-semibold tracking-normal normal-case max-[359px]:sr-only">{copied ? "Copied" : "Copy"}</span>
      <span aria-live="polite" className="sr-only">
        {copied ? `${code} copied` : ""}
      </span>
    </button>
  );
}
