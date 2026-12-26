import Link from "next/link";
import {
  ArrowLeftRight,
  Award,
  Feather,
  Grip,
  Hand,
  Luggage,
  Package,
  Ruler,
  ShieldCheck,
  SlidersHorizontal,
  type Truck,
} from "lucide-react";

import { CountUp } from "@/components/motion/count-up";
import { type GearCategorySlug, type StoreCategory } from "@/lib/catalogue";
import { formatPrice } from "@/lib/format";
import { gearLine, listInWords, type StoreGear } from "@/lib/products/model";
import type { PublicReview } from "@/lib/reviews/model";
import { midSentence } from "@/lib/words";

import { ChatLine } from "./chat-line";
import { ProductCoupon } from "./coupon-ticket";
import type { DeliveryTerms } from "./delivery";
import { Eyebrow } from "./eyebrow";
import { GearGallery } from "./gear-gallery";
import { GearOptions } from "./gear-options";
import { OfferNote } from "./offer-note";
import { ProductPromises } from "./product-promises";
import { ProductRatingLink } from "./product-reviews";
import { SaleChip } from "./sale-chip";
import { StockStatus } from "./stock-status";
import { StruckPrice } from "./struck-price";
import { WishlistButton } from "./wishlist-button";

interface Highlight {
  icon: typeof Truck;
  label: string;
}

/** Each category's highlights; "sizes" and "hands" stand for what the product itself is sold in. */
const HIGHLIGHTS: Record<GearCategorySlug, (Highlight | "sizes" | "hands")[]> = {
  "batting-pads": [
    { icon: ShieldCheck, label: "Leg protection" },
    { icon: Feather, label: "Light on the run" },
    "sizes",
    "hands",
  ],
  "batting-gloves": [
    { icon: Hand, label: "Palm grip" },
    { icon: ShieldCheck, label: "Finger protection" },
    "sizes",
    "hands",
  ],
  helmets: [
    { icon: ShieldCheck, label: "Steel grille" },
    { icon: SlidersHorizontal, label: "Adjustable fit" },
    "sizes",
    { icon: Feather, label: "Padded liner" },
  ],
  "cricket-kitbags": [
    { icon: Luggage, label: "Wheelie base" },
    { icon: Package, label: "Room for a full kit" },
    { icon: Grip, label: "Carry handles" },
    { icon: Award, label: "Astaad crest" },
  ],
};

/** "Medium, large and XL", or "Men’s size" for a product sold in one. */
function sizesLabel(sizes: string[]): string {
  if (sizes.length === 1) return `${sizes[0]} size`;
  const [first, ...rest] = sizes;
  return listInWords([first, ...rest.map(midSentence)]);
}

/** The category's highlights, with the sizes and hands this product is sold in (left out when it has none). */
function highlightsFor(product: StoreGear): Highlight[] {
  return HIGHLIGHTS[product.categorySlug].flatMap((entry) => {
    if (entry === "sizes") {
      return product.sizes.length ? [{ icon: Ruler, label: sizesLabel(product.sizes.map((size) => size.label)) }] : [];
    }
    if (entry === "hands") return product.hands ? [{ icon: ArrowLeftRight, label: "Right or left hand" }] : [];
    return [entry];
  });
}

/**
 * The gear product hero: the stage on the left; the wishlist heart, name,
 * rating (from the product's own published reviews), stock, price (with any
 * running offer), delivery promises, options and highlights on the right. From xl it is at
 * least 760px tall, growing with the options beside the stage. `size` (from
 * the address, see sizeInAddress) is the size the options start on.
 */
export function GearHero({
  product,
  category,
  delivery,
  reviews,
  size,
  chatPhone,
}: {
  product: StoreGear;
  category: StoreCategory;
  delivery: DeliveryTerms;
  reviews: PublicReview[];
  size?: string;
  /** The support mobile, for the phone's WhatsApp line. */
  chatPhone: string | null;
}) {
  // The % OFF chip and the saving show only while an offer runs; an MRP alone
  // is struck through as before. The struck price is then the MRP, or the
  // regular price when there is none.
  const offerMrp = product.offer ? product.mrp : undefined;
  return (
    <section aria-labelledby="pdp-title" className="grid grid-cols-1 lg:grid-cols-[54%_1fr] xl:min-h-[760px]">
      <GearGallery product={product} />
      <div className="flex flex-col gap-[18px] px-4 pt-6 pb-8 max-md:gap-4 md:px-8 md:py-10 xl:py-14 xl:pr-16 xl:pl-14">
        <div className="flex items-center justify-between gap-3">
          <Eyebrow bar>
            <Link href="/" className="transition-colors hover:text-foreground">
              Home
            </Link>
            <span aria-hidden="true">·</span>
            <Link href={category.href} className="transition-colors hover:text-foreground">
              {category.name}
            </Link>
          </Eyebrow>
          <WishlistButton productId={product.id} name={product.name} className="-my-3 -mr-2.5 shrink-0" />
        </div>
        {/* A container, so the title can size to its column: "Godfather" is
            about 6.44em wide, and at 64px it pushed the column past a 1024px
            screen. With room to spare the title keeps its size. */}
        <div className="@container flex flex-col gap-1.5">
          <h1
            id="pdp-title"
            className="type-display text-[length:min(38px,100cqw/6.5)] leading-[0.92] tracking-[-0.03em] md:text-[length:min(64px,100cqw/6.5)]"
          >
            {product.name}
          </h1>
          <p className="text-lg leading-[26px] text-ink-muted max-md:line-clamp-2 max-md:text-[15px] max-md:leading-[22px]">{gearLine(product)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-sm leading-5">
          {reviews.length > 0 && (
            <>
              <ProductRatingLink reviews={reviews} />
              <span aria-hidden="true" className="block h-4 w-px bg-border" />
            </>
          )}
          <StockStatus product={product} />
        </div>
        <div className="flex flex-col gap-1 border-border max-md:border-t max-md:pt-4 md:border-y md:py-4">
          <div className="flex flex-wrap items-center gap-3.5">
            <CountUp value={product.price} className="text-[34px] leading-10 font-bold tracking-[-0.02em] md:text-[40px] md:leading-[44px]" />
            {product.mrp && (
              <StruckPrice play="load" className="text-lg leading-6">
                {formatPrice(product.mrp)}
              </StruckPrice>
            )}
            {offerMrp && (
              <SaleChip percent={product.off} size="md" play="load" />
            )}
          </div>
          {product.offer && <OfferNote offer={product.offer} />}
          <span className="text-[13px] leading-[18px] text-ink-muted">
            {offerMrp ? (
              <>
                You save <CountUp value={offerMrp - product.price} className="font-semibold text-foreground" /> · inclusive of
                all taxes
              </>
            ) : (
              "Inclusive of all taxes"
            )}
          </span>
        </div>
        <ProductCoupon
          product={{
            id: product.id,
            category: product.categorySlug,
            price: product.price,
            regularPrice: product.regularPrice,
          }}
        />
        <ProductPromises delivery={delivery} />
        <GearOptions
          key={size ?? ""}
          size={size}
          product={{
            id: product.id,
            categorySlug: product.categorySlug,
            slug: product.slug,
            name: product.name,
            sizes: product.sizes,
            hands: product.hands,
            variants: product.variants,
            usualSize: product.usualSize,
            soldOut: product.soldOut,
            regularPrice: product.regularPrice,
            lowStockThreshold: product.lowStockThreshold,
          }}
          categoryName={category.name}
          categoryHref={category.href}
        />
        <ChatLine phone={chatPhone} question={product.sizes.length ? "Not sure which size?" : "Got a question?"} />
        <ul aria-label="Highlights" className="mt-2 grid grid-cols-2 gap-x-6 gap-y-3 max-md:hidden">
          {highlightsFor(product).map((item) => (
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
