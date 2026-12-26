import Image from "next/image";
import Link from "next/link";
import { ShoppingCart } from "lucide-react";

import { AddToCartButton } from "@/components/cart/add-to-cart-button";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

import { CardCover } from "./card-cover";
import { CardRating } from "./card-rating";
import { CodePrice } from "./coupon-ticket";
import type { KitTile } from "./kit-tiles";
import { OfferNote } from "./offer-note";
import { OutOfStockChip } from "./out-of-stock-chip";
import { StruckPrice } from "./struck-price";

export type KitCardProps = KitTile & {
  /** Category line above the name (product page). */
  eyebrow?: string;
  height?: 400 | 380;
  className?: string;
};

const CHIP = "h-6 rounded-xs bg-surface-dark px-2.5 text-xs leading-6 font-bold tracking-[0.04em] text-on-dark";

/**
 * The phone's 164px product card for a row that scrolls sideways: the cut-out
 * on grey, the name on two lines, its rating once reviewed, the price and a
 * round add-to-cart button. In a grid, `className` sets its width instead.
 * `withCode` adds what it costs with the running coupon.
 */
export function KitMiniCard({
  name,
  price,
  mrp,
  badge,
  href,
  image,
  imageAlt,
  imageWidth,
  imageHeight,
  cartItem,
  soldOut,
  offer,
  rating,
  codeProduct,
  withCode = false,
  className,
}: KitTile & { withCode?: boolean; className?: string }) {
  // The cut-out keeps its shape inside a 136 × 148 box.
  const scale = Math.min(136 / imageWidth, 148 / imageHeight);
  const width = Math.round(imageWidth * scale);
  const height = Math.round(imageHeight * scale);
  return (
    <article className={cn("relative flex h-full w-[164px] flex-col", className)}>
      <div className="relative flex h-[172px] items-center justify-center overflow-hidden rounded-xs bg-surface-sunken">
        <Image
          src={image}
          alt={imageAlt}
          width={width}
          height={height}
          sizes={`${width}px`}
          style={{ width, height }}
          className="object-contain drop-shadow-[0_14px_14px_rgba(14,14,14,0.25)]"
        />
      </div>
      {(badge || soldOut) && (
        <span className="absolute top-2.5 left-2.5 flex flex-wrap gap-1">
          {soldOut && <OutOfStockChip />}
          {badge && <span className={CHIP}>{badge}</span>}
        </span>
      )}
      <span className="mt-2.5 line-clamp-2 text-sm leading-5 font-semibold">
        <Link href={href}>{name}</Link>
      </span>
      <CardRating rating={rating} className="mt-0.5 self-start" />
      {offer && <OfferNote offer={offer} truncate className="mt-0.5 text-xs leading-4" />}
      <div className="mt-auto flex items-center justify-between gap-2 pt-1.5">
        <span className="flex min-w-0 flex-col">
          <span className="text-base leading-[22px] font-bold">{formatPrice(price)}</span>
          {mrp && <StruckPrice className="self-start text-xs leading-4">{formatPrice(mrp)}</StruckPrice>}
        </span>
        <AddToCartButton
          item={cartItem}
          productName={`Astaad ${name}`}
          soldOut={soldOut}
          size="icon"
          aria-label={`Add ${name} to cart`}
          className="relative z-10 size-11 shrink-0 rounded-full"
        >
          <ShoppingCart className="size-[18px]" strokeWidth={2} aria-hidden="true" />
        </AddToCartButton>
      </div>
      {withCode && <CodePrice product={codeProduct} className="mt-1 text-xs leading-4" />}
      <CardCover href={href} />
    </article>
  );
}

/**
 * A grey product tile with the cut-out floating above the name, a note (or
 * the running offer), the price with the rating beside it once reviewed, and
 * a round yellow add-to-cart button (greyed out when out of stock).
 */
export function KitCard({
  name,
  note,
  price,
  mrp,
  eyebrow,
  badge,
  href,
  image,
  imageAlt,
  imageWidth,
  imageHeight,
  imageTop,
  cartItem,
  soldOut,
  offer,
  rating,
  height = 400,
  className,
}: KitCardProps) {
  return (
    <article
      className={cn(
        "group relative overflow-hidden rounded-xs bg-surface-sunken p-6",
        height === 380 ? "h-[380px]" : "h-[400px]",
        className
      )}
    >
      {(badge || soldOut) && (
        <span className="pointer-events-none absolute top-5 left-5 z-10 flex gap-1.5">
          {soldOut && <OutOfStockChip />}
          {badge && <span className={CHIP}>{badge}</span>}
        </span>
      )}
      <Image
        src={image}
        alt={imageAlt}
        width={imageWidth}
        height={imageHeight}
        style={{ top: imageTop, marginLeft: -imageWidth / 2, width: imageWidth, height: imageHeight }}
        className="absolute left-1/2 object-contain drop-shadow-[0_20px_20px_rgba(14,14,14,0.28)] transition-transform duration-300 group-hover:-translate-y-2"
      />
      <div className="absolute inset-x-6 bottom-6 flex items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          {eyebrow && (
            <span className="text-xs leading-4 font-medium tracking-[0.16em] text-ink-muted uppercase">
              {eyebrow}
            </span>
          )}
          <span className="text-lg leading-6 font-bold">
            <Link href={href}>{name}</Link>
          </span>
          {/* The tile's height is fixed, so a running offer takes the note's line. */}
          {offer ? (
            <OfferNote offer={offer} truncate />
          ) : (
            note && <span className="truncate text-[13px] leading-[18px] text-ink-muted">{note}</span>
          )}
          <span className="mt-1 flex flex-wrap items-baseline gap-x-2.5">
            <span className="text-base leading-[22px] font-bold">
              {formatPrice(price)}
              {mrp && (
                <StruckPrice className="ml-1.5 text-[13px] font-normal">
                  {formatPrice(mrp)}
                </StruckPrice>
              )}
            </span>
            <CardRating rating={rating} />
          </span>
        </div>
        <AddToCartButton
          item={cartItem}
          productName={`Astaad ${name}`}
          soldOut={soldOut}
          size="icon"
          aria-label={`Add ${name} to cart`}
          className="relative z-10 size-11 shrink-0 rounded-full"
        >
          <ShoppingCart className="size-[18px]" strokeWidth={2} aria-hidden="true" />
        </AddToCartButton>
      </div>
      <CardCover href={href} />
    </article>
  );
}
