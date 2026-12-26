import Link from "next/link";
import { ArrowRight, Leaf, Scale, Target, Zap } from "lucide-react";

import { BuyButtons } from "@/components/cart/buy-buttons";
import { CountUp } from "@/components/motion/count-up";
import { Button } from "@/components/ui/button";
import { batCartItem } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { standardBatConfig, type StoreBat } from "@/lib/products/model";
import { findVariant, otherPrices, startingVariant, variantSoldOut } from "@/lib/products/variants";
import type { PublicReview } from "@/lib/reviews/model";

import { ChatLine } from "./chat-line";
import { ProductCoupon } from "./coupon-ticket";
import type { DeliveryTerms } from "./delivery";
import { Eyebrow } from "./eyebrow";
import { OfferNote } from "./offer-note";
import { ProductGallery } from "./product-gallery";
import { ProductPromises } from "./product-promises";
import { ProductRatingLink } from "./product-reviews";
import { SaleChip } from "./sale-chip";
import { StockStatus } from "./stock-status";
import { StruckPrice } from "./struck-price";
import { WishlistButton } from "./wishlist-button";

/**
 * The product hero: the gallery on the left; the wishlist heart, name, rating
 * (from the bat's own published reviews), stock, price (with any running
 * offer), any coupon it takes, delivery promises and actions on the right. From xl it is 760px
 * tall, growing when an offer or a dispatch time needs the room. With `size`
 * (from the address, see sizeInAddress), the price and the cart and buy
 * buttons are that size's.
 */
export function ProductHero({
  bat,
  delivery,
  reviews,
  size,
  chatPhone,
}: {
  bat: StoreBat;
  delivery: DeliveryTerms;
  reviews: PublicReview[];
  size?: string;
  /** The support mobile, for the phone's WhatsApp line. */
  chatPhone: string | null;
}) {
  const highlights = [
    { icon: Leaf, label: bat.grade },
    { icon: Scale, label: "Balanced Pickup" },
    { icon: Target, label: "Great Control" },
    { icon: Zap, label: "Game Ready" },
  ];
  // The size the address asks for, and the bat at that size's price.
  const chosen = size ? findVariant(bat, size) : undefined;
  const shown = chosen
    ? { ...bat, price: chosen.price, regularPrice: chosen.regularPrice, mrp: chosen.mrp, off: chosen.off }
    : bat;
  const discounted = shown.mrp > shown.price;
  // Sizes with a price of their own, and the sizes the price above is for.
  const standard = chosen ?? startingVariant(bat);
  const others = otherPrices(shown);
  const atThisPrice = bat.sizes.filter((size) => !others.some((variant) => variant.size === size.code));
  // What Add to cart and Buy now sell: the standard build, as the line
  // above them says. The size is named when the address chose it, or when the
  // price above is not this size's.
  const standardItem = batCartItem(bat, standardBatConfig(bat, chosen?.size));
  const standardSoldOut = chosen ? variantSoldOut(bat, chosen) : bat.soldOut;
  const standardSize = chosen
    ? ` · ${chosen.sizeLabel}`
    : standard.regularPrice !== bat.regularPrice
      ? ` · ${standard.sizeLabel} ${formatPrice(standard.price)}`
      : "";

  return (
    <section aria-labelledby="pdp-title" className="grid grid-cols-1 lg:grid-cols-[54%_1fr] xl:min-h-[760px]">
      <ProductGallery bat={bat} />
      <div className="relative flex flex-col gap-[18px] px-4 pt-6 pb-8 max-md:gap-4 md:px-8 md:py-10 xl:py-14 xl:pr-16 xl:pl-14">
        {/* On phones the heart sits beside the name, in the corner. */}
        <div className="flex items-center justify-between gap-3 max-md:absolute max-md:top-7 max-md:right-4">
          <Eyebrow bar className="max-md:hidden">
            Astaad Sports
          </Eyebrow>
          <WishlistButton productId={bat.id} name={bat.name} className="-my-3 -mr-2.5 shrink-0" />
        </div>
        {/* A container, so the title can size to its column: "Godfather" is
            about 6.44em wide, and at 72px it pushed the column past a 1024px
            screen. With room to spare the title keeps its size. */}
        <div className="@container flex flex-col gap-1.5 max-md:pr-12">
          <h1
            id="pdp-title"
            className="type-display text-[length:min(48px,100cqw/6.5)] leading-[0.92] tracking-[-0.03em] md:text-[length:min(72px,100cqw/6.5)]"
          >
            {bat.name}
          </h1>
          <p className="text-lg leading-[26px] text-ink-muted max-md:text-base max-md:leading-6">{bat.grade} Cricket Bat</p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-sm leading-5">
          {reviews.length > 0 && (
            <>
              <ProductRatingLink reviews={reviews} />
              <span aria-hidden="true" className="block h-4 w-px bg-border" />
            </>
          )}
          <StockStatus product={bat} />
        </div>
        <div className="flex flex-col gap-1 border-border max-md:border-t max-md:pt-4 md:border-y md:py-4">
          <div className="flex flex-wrap items-center gap-3.5">
            <CountUp value={shown.price} className="text-[34px] leading-10 font-bold tracking-[-0.02em] md:text-[40px] md:leading-[44px]" />
            {discounted && (
              <>
                <StruckPrice play="load" className="text-lg leading-6">
                  {formatPrice(shown.mrp)}
                </StruckPrice>
                <SaleChip percent={shown.off} size="md" play="load" />
              </>
            )}
          </div>
          {bat.offer && <OfferNote offer={bat.offer} />}
          <span className="text-[13px] leading-[18px] text-ink-muted">
            {discounted ? (
              <>
                You save <CountUp value={shown.mrp - shown.price} className="font-semibold text-foreground" /> · inclusive of
                all taxes
              </>
            ) : (
              "Inclusive of all taxes"
            )}
          </span>
          {others.length > 0 && (
            <span className="text-[13px] leading-[18px] text-ink-muted">
              {atThisPrice.length > 0 && `Price for ${atThisPrice.map((size) => size.label).join(" and ")}. `}
              {others.map((variant, index) => (
                <span key={variant.key}>
                  {index > 0 && " · "}
                  {variant.sizeLabel} <span className="font-semibold whitespace-nowrap text-foreground">{formatPrice(variant.price)}</span>
                </span>
              ))}
            </span>
          )}
        </div>
        <ProductCoupon product={{ id: bat.id, category: "bats", price: shown.price, regularPrice: shown.regularPrice }} />
        <ProductPromises delivery={delivery} />
        <div className="mt-1 flex flex-col gap-2.5">
          <Button
            render={<Link href="#build" />}
            nativeButton={false}
            className="h-12 w-full rounded-xs text-sm font-bold tracking-[0.1em] uppercase"
          >
            {bat.customization.enabled ? "Customize your bat" : "Choose your size"}
            <ArrowRight className="size-[18px]" strokeWidth={2.4} aria-hidden="true" />
          </Button>
          {!standardSoldOut && (
            <p className="flex items-center gap-3 text-center text-[13px] leading-[18px] text-ink-muted before:h-px before:min-w-4 before:flex-1 before:bg-border after:h-px after:min-w-4 after:flex-1 after:bg-border">
              or buy the standard build
              {standardSize}
            </p>
          )}
          <BuyButtons item={standardItem} productName={`Astaad ${bat.name}`} soldOut={standardSoldOut} quiet />
        </div>
        <ChatLine phone={chatPhone} question="Not sure which size or weight?" />
        <ul aria-label="Highlights" className="mt-2 grid grid-cols-2 gap-x-6 gap-y-3 max-md:hidden">
          {highlights.map((item) => (
            <li key={item.label} className="flex items-center gap-3 text-sm leading-5 font-semibold">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xs bg-surface-sunken">
                <item.icon className="size-5" strokeWidth={1.5} aria-hidden="true" />
              </span>
              {item.label}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
