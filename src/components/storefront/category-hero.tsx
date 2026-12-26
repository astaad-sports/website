import Image from "next/image";
import Link from "next/link";

import { type StoreCategory } from "@/lib/catalogue";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

import { StoreCoupon } from "./coupon-ticket";
import { deliveryPromise } from "./delivery";
import { Eyebrow } from "./eyebrow";

/**
 * The black category stage: breadcrumb, display title, tagline, the count,
 * starting price and delivery (as Settings have it), and the cut-out under
 * the floodlight. `from` is the lowest price on sale, offers included, or
 * null while the category has nothing on sale; the stats then say it is
 * coming soon. With no picture (the Shop page) there is no floodlight either,
 * and the stage is as tall as its words. `imageAlt` says what the picture is
 * (see categoryAlt). On phones the picture is small and beside the title, so
 * the products start on the first screen. A running code is the last thing on it.
 */
export function CategoryHero({
  category,
  count,
  from,
  deliveryFeePaise,
  parent = { label: "Shop", href: "/shop" },
  imageClassName,
  imageAlt = "",
}: {
  category: Pick<StoreCategory, "name" | "tagline"> & Partial<Pick<StoreCategory, "image" | "tile">>;
  count: number;
  from: number | null;
  deliveryFeePaise: number;
  /** The breadcrumb step between Home and this category; null when there is none. */
  parent?: { label: string; href: string } | null;
  imageClassName?: string;
  imageAlt?: string;
}) {
  const picture = category.image && category.tile
    ? { src: category.image, width: category.tile.width * 2, height: category.tile.height * 2 }
    : null;

  return (
    <section
      aria-labelledby="category-title"
      className="relative overflow-hidden bg-surface-dark text-on-dark"
    >
      {picture && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-[6%] hidden size-[560px] -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(254,197,2,0.22)_0%,rgba(254,197,2,0)_66%)] lg:block"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-[9%] hidden size-[440px] -translate-y-1/2 rounded-full border border-brand-yellow/30 lg:block"
          />
        </>
      )}
      <div
        className={cn(
          "site-shell relative flex flex-col gap-10 max-md:flex-row max-md:items-center max-md:gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-16 lg:py-16",
          picture ? "py-6 md:py-14 lg:min-h-[520px]" : "py-6 md:py-14"
        )}
      >
        <div className="flex min-w-0 max-w-[640px] flex-col gap-6 max-md:flex-1 max-md:gap-2.5">
          <Eyebrow bar className="text-on-dark-muted max-md:hidden">
            <Link href="/" className="transition-colors hover:text-brand-yellow">
              Home
            </Link>
            <span aria-hidden="true">·</span>
            {parent && (
              <>
                <Link href={parent.href} className="transition-colors hover:text-brand-yellow">
                  {parent.label}
                </Link>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span className="text-on-dark">{category.name}</span>
          </Eyebrow>
          <h1
            id="category-title"
            className="type-display text-[length:min(38px,10.2vw)] leading-[0.95] tracking-[-0.03em] md:text-[96px] md:leading-[0.9]"
          >
            {category.name}
          </h1>
          <p className="max-w-[520px] text-[15px] leading-[22px] text-on-dark-muted md:text-xl md:leading-[30px]">
            {category.tagline}
          </p>
          {/* Phones have delivery on the products; the count and starting price are enough here. */}
          <p className="text-[13px] leading-[18px] font-semibold text-on-dark md:hidden">
            {from === null ? "Coming soon" : `${count} ${count === 1 ? "model" : "models"} from ${formatPrice(from)}`}
          </p>
          <ul className="flex flex-col gap-2 max-md:hidden text-xs leading-4 font-semibold tracking-[0.22em] text-on-dark-muted uppercase sm:flex-row sm:flex-wrap sm:items-center sm:gap-0">
            {from === null ? (
              <li className="sm:pr-7">Coming soon</li>
            ) : (
              <>
                <li className="sm:pr-7">
                  {count} {count === 1 ? "model" : "models"}
                </li>
                <li className="sm:border-l sm:border-border-on-dark sm:px-7">from {formatPrice(from)}</li>
              </>
            )}
            <li className="sm:border-l sm:border-border-on-dark sm:px-7">{deliveryPromise(deliveryFeePaise)}</li>
          </ul>
          <StoreCoupon tone="dark" className="max-md:hidden" />
        </div>
        {picture && (
          <div
            className="relative mx-auto w-full shrink-0 max-md:mx-0 max-md:aspect-auto! max-md:h-[136px] max-md:w-[128px] lg:mx-0"
            style={{ maxWidth: picture.width, aspectRatio: `${picture.width} / ${picture.height}` }}
          >
            <Image
              src={picture.src}
              alt={imageAlt}
              fill
              priority
              sizes={`(max-width: 767px) 128px, ${picture.width}px`}
              className={cn("object-contain drop-shadow-[0_48px_56px_rgba(0,0,0,0.75)]", imageClassName)}
            />
          </div>
        )}
      </div>
      <div className="site-shell relative pb-5 empty:hidden md:hidden">
        <StoreCoupon tone="dark" className="max-w-none" />
      </div>
    </section>
  );
}
