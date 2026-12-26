import Image from "next/image";
import Link from "next/link";

import { BuyNowLink } from "@/components/cart/buy-now-link";
import { BAT_IMAGE } from "@/lib/catalogue";
import { formatPrice } from "@/lib/format";
import type { StoreBat } from "@/lib/products/model";
import { batAlt } from "@/lib/seo/titles";
import { cn } from "@/lib/utils";

import { CardCover } from "./card-cover";
import { CardRating } from "./card-rating";
import { OfferNote } from "./offer-note";
import { OutOfStockChip } from "./out-of-stock-chip";
import { SaleChip } from "./sale-chip";
import { StruckPrice } from "./struck-price";
import { WishlistButton } from "./wishlist-button";

/**
 * One bat on its plate: the blade, name, grade, price (with the rating beside
 * it once reviewed, and the running offer under it) and Buy Now, which opens
 * the bat's page, where its size and build are chosen; nothing is added to
 * the cart from here. Out of stock, it says so.
 */
export function BatPlate({ bat }: { bat: StoreBat }) {
  const href = `/bats/${bat.slug}`;
  const image = bat.images[0];
  // The Black Edition's darker blade is drawn from the standard cut-out; a real photo shows as it is.
  const darkBlade = bat.dark && image === BAT_IMAGE;
  const discounted = bat.mrp > bat.price;
  return (
    <article className="group relative flex flex-col gap-4">
      <div
        className={cn(
          "relative flex h-[320px] items-center justify-center overflow-hidden rounded-xs",
          bat.dark ? "bg-surface-dark-sunken" : "bg-surface-sunken"
        )}
      >
        <span className="absolute top-4 left-4 flex gap-1.5">
          {bat.soldOut && <OutOfStockChip onDark={bat.dark} />}
          {discounted && (
            <SaleChip percent={bat.off} />
          )}
          {bat.badges?.map((badge) => (
            <span
              key={badge}
              className="h-6 rounded-xs bg-surface-dark px-2.5 text-xs leading-6 font-bold tracking-[0.04em] text-on-dark"
            >
              {badge}
            </span>
          ))}
        </span>
        <WishlistButton productId={bat.id} name={bat.name} onDark={bat.dark} className="absolute top-2 right-2 z-10" />
        <Image
          src={image}
          alt={batAlt(bat)}
          width={112}
          height={284}
          className={cn(
            "h-[284px] w-[112px] object-contain transition-transform duration-300 group-hover:-translate-y-2 group-hover:-rotate-6",
            darkBlade
              ? "brightness-[0.62] contrast-[1.15] grayscale drop-shadow-[0_24px_24px_rgba(0,0,0,0.7)]"
              : "drop-shadow-[0_24px_24px_rgba(14,14,14,0.28)]"
          )}
        />
      </div>
      <div className="flex flex-col gap-0.5">
        <h3 className="text-2xl leading-8 font-bold tracking-[-0.01em]">
          <Link href={href}>{bat.name}</Link>
          {bat.tagline && (
            <span className="ml-1.5 text-[13px] leading-[18px] font-medium tracking-[0.12em] text-ink-muted uppercase">
              {bat.tagline}
            </span>
          )}
        </h3>
        <p className="text-[13px] leading-[18px] text-ink-muted">{bat.grade}</p>
      </div>
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <span className="flex items-baseline gap-3">
            <span className="text-2xl leading-[30px] font-bold">{formatPrice(bat.price)}</span>
            {discounted && (
              <StruckPrice className="text-[15px] leading-[22px]">
                {/* "MRP" only for a real one: with none, an offer strikes out the regular price. */}
                {bat.mrp > bat.regularPrice && "MRP "}
                {formatPrice(bat.mrp)}
              </StruckPrice>
            )}
          </span>
          <CardRating rating={bat.rating} />
        </div>
        {bat.offer && <OfferNote offer={bat.offer} />}
      </div>
      <BuyNowLink href={href} soldOut={bat.soldOut} className="relative z-10 h-12 w-full rounded-xs font-bold" />
      <CardCover href={href} />
    </article>
  );
}
