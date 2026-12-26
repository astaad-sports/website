"use client";

import { useRef, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";

import { useCatalogue } from "@/components/cart/catalogue-provider";
import { gsap, useGSAP, withMotion } from "@/components/motion/gsap";
import { formatPrice, formatShortDate } from "@/lib/format";
import { bestCode, priceWithCode, type CodeOffer } from "@/lib/products/model";
import { cn } from "@/lib/utils";

import { useCopyCoupon } from "./use-copy-coupon";

/** A product as a code prices it: the size shown, where sizes have prices of their own. */
export interface CodeProduct {
  id: string;
  /** The category slug: "bats", "helmets"… */
  category: string;
  price: number;
  regularPrice: number;
}

/** Bites taken out of the ticket's top and bottom edge, where the stub tears off. */
const NOTCHES =
  "[mask:radial-gradient(circle_7px_at_var(--stub)_0,#0000_97%,#000)_intersect,radial-gradient(circle_7px_at_var(--stub)_100%,#0000_97%,#000)]";

/**
 * A coupon as a match ticket: the yellow stub says how much comes off, the
 * rest is the code. The whole ticket is one button that copies the code and
 * keeps it for the cart (see useCopyCoupon). `detail` is the line under the
 * code, and `savedDetail` replaces it once the cart holds the code. `tone` is the surface it sits on: black on white, white on black.
 */
export function CouponTicket({
  offer,
  detail,
  savedDetail = "Saved to your cart",
  tone = "light",
  size = "md",
  className,
}: {
  offer: Pick<CodeOffer, "code" | "percentOff">;
  detail: ReactNode;
  savedDetail?: ReactNode;
  tone?: "light" | "dark";
  size?: "md" | "lg";
  className?: string;
}) {
  const { copy, copied, saved } = useCopyCoupon(offer.code);
  const stub = useRef<HTMLSpanElement>(null);
  const large = size === "lg";

  // A tap tugs the stub, as if tearing it off.
  useGSAP(
    () => {
      if (!copied) return;
      return withMotion(() => {
        gsap.fromTo(stub.current, { x: -9, rotate: -4 }, { x: 0, rotate: 0, duration: 0.7, ease: "elastic.out(1, 0.45)" });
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
        "group block w-full max-w-[440px] cursor-pointer rounded-xs text-left focus-visible:outline-2 focus-visible:outline-offset-2",
        tone === "dark" ? "focus-visible:outline-brand-yellow" : "focus-visible:outline-focus",
        className
      )}
    >
      <span className="sr-only">Copy code</span>
      <span
        className={cn(
          "flex items-stretch overflow-hidden rounded-xs",
          NOTCHES,
          large ? "min-h-[84px] [--stub:92px] md:min-h-[96px] md:[--stub:128px]" : "min-h-[68px] [--stub:84px]",
          tone === "dark" ? "bg-on-dark text-foreground" : "bg-surface-dark text-on-dark"
        )}
      >
        <span
          ref={stub}
          className="type-display flex w-(--stub) shrink-0 flex-col items-center justify-center bg-brand-yellow text-on-yellow"
        >
          <span className={cn("leading-none tracking-[-0.03em]", large ? "text-[32px] md:text-[44px]" : "text-[28px]")}>
            {offer.percentOff}%
          </span>
          <span className={cn("-mt-1 leading-none", large ? "text-[18px] md:text-[22px]" : "text-[15px]")}>off</span>
        </span>
        <span
          className={cn(
            "flex min-w-0 flex-1 items-center gap-3 border-l-2 border-dashed py-2.5 pr-3",
            large ? "pl-4 md:pl-5" : "pl-3.5",
            tone === "dark" ? "border-border-strong" : "border-on-dark-subtle"
          )}
        >
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className={cn("font-bold tracking-[0.06em] break-all", large ? "text-[17px] leading-[22px] md:text-xl md:leading-6" : "text-[17px] leading-[22px]")}>
              {offer.code}
            </span>
            <span className={cn("text-xs leading-4", tone === "dark" ? "text-ink-muted" : "text-on-dark-muted")}>
              {saved ? savedDetail : detail}
            </span>
          </span>
          <span
            aria-hidden="true"
            className="flex h-9 w-20 max-[359px]:w-10 shrink-0 items-center justify-center gap-1.5 rounded-xs bg-brand-yellow text-[13px] font-bold text-on-yellow transition-colors group-hover:bg-brand-yellow-hover"
          >
            <Icon className="size-4" strokeWidth={2.2} />
            <span className="max-[359px]:hidden">{copied ? "Copied" : "Copy"}</span>
          </span>
        </span>
      </span>
      <span aria-live="polite" className="sr-only">
        {copied ? `${offer.code} copied` : ""}
      </span>
    </button>
  );
}

/** "31 Dec": no year, as a running offer ends soon (see OfferNote). */
function lastDay(offer: CodeOffer): string {
  const end = new Date(offer.endsAt);
  return formatShortDate(end, end);
}

/** The biggest announced code as a ticket, for any page; nothing while none is running. */
export function StoreCoupon({ className, ...props }: { tone?: "light" | "dark"; size?: "md" | "lg"; className?: string }) {
  const offer = bestCode(useCatalogue().announcements);
  if (!offer) return null;
  return (
    <CouponTicket
      offer={offer}
      detail={`On ${offer.covers} till ${lastDay(offer)}`}
      className={className}
      {...props}
    />
  );
}

/** The code this product takes, with what it then costs; nothing when no code makes it cheaper. */
function useCodePrice(product: CodeProduct) {
  const offer = bestCode(useCatalogue().announcements, product);
  const price = offer && priceWithCode(product, offer);
  return offer && price ? { offer, price } : null;
}

/** The ticket on a product page: "You pay ₹14,849". */
export function ProductCoupon({ product, className }: { product: CodeProduct; className?: string }) {
  const code = useCodePrice(product);
  if (!code) return null;
  const price = <span className="text-sm font-bold whitespace-nowrap text-on-dark">{formatPrice(code.price)}</span>;
  return (
    <CouponTicket
      offer={code.offer}
      detail={<>You pay {price}</>}
      savedDetail={<>Saved. You pay {price}</>}
      className={className}
    />
  );
}

/** "₹14,849 with SPECIAL10", under a price; nothing when no code makes it cheaper. */
export function CodePrice({ product, className }: { product: CodeProduct; className?: string }) {
  const code = useCodePrice(product);
  if (!code) return null;
  return (
    <span className={cn("text-[13px] leading-[18px] font-semibold", className)}>
      {formatPrice(code.price)} <span className="font-normal opacity-75">with {code.offer.code}</span>
    </span>
  );
}
