"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Radio as RadioPrimitive } from "@base-ui/react/radio";
import { ArrowRight, ShoppingCart } from "lucide-react";

import { AddToCartButton } from "@/components/cart/add-to-cart-button";
import { Button } from "@/components/ui/button";
import { RadioGroup } from "@/components/ui/radio-group";
import { batCartItem } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { BAT_SUBCATEGORIES, type BatSubcategory, type StoreBat } from "@/lib/products/model";
import { cn } from "@/lib/utils";

import { CardRating } from "./card-rating";
import { CodePrice } from "./coupon-ticket";
import { OfferNote } from "./offer-note";
import { OutOfStockChip } from "./out-of-stock-chip";
import { SaleChip } from "./sale-chip";
import { StruckPrice } from "./struck-price";
import { WishlistButton } from "./wishlist-button";

/** The bat picked off the rack: its name, grade and price, then View bat and an add-to-cart button. */
function PickedBat({ bat }: { bat: StoreBat }) {
  const discounted = bat.mrp > bat.price;
  return (
    <div className="flex flex-col gap-3 rounded-xs bg-surface-dark-raised p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="type-display text-[26px] leading-none tracking-[-0.01em]">{bat.name}</h3>
          <p className="text-[13px] leading-[18px] text-on-dark-subtle">{bat.grade}</p>
        </div>
        <WishlistButton productId={bat.id} name={bat.name} onDark className="-mt-2 -mr-2 shrink-0" />
      </div>
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <span className="text-[22px] leading-7 font-bold">{formatPrice(bat.price)}</span>
        {discounted && (
          <>
            <StruckPrice className="text-[13px] leading-[18px] text-on-dark-subtle">
              {/* "MRP" only for a real one: with none, an offer strikes out the regular price. */}
              {bat.mrp > bat.regularPrice && "MRP "}
              {formatPrice(bat.mrp)}
            </StruckPrice>
            <SaleChip percent={bat.off} size="xs" />
          </>
        )}
        {bat.soldOut && <OutOfStockChip onDark />}
        <CardRating rating={bat.rating} className="text-on-dark-subtle [&_.text-foreground]:text-on-dark" />
      </div>
      {bat.offer && <OfferNote offer={bat.offer} tone="dark" truncate />}
      <CodePrice
        product={{ id: bat.id, category: "bats", price: bat.price, regularPrice: bat.regularPrice }}
        className="-mt-1 text-brand-yellow"
      />
      <div className="flex gap-2">
        <Button
          render={<Link href={`/bats/${bat.slug}`} />}
          nativeButton={false}
          className="h-12 flex-1 rounded-xs text-[15px] font-bold"
        >
          View bat
          <span className="sr-only">: {bat.name}</span>
        </Button>
        <AddToCartButton
          item={batCartItem(bat)}
          productName={`Astaad ${bat.name}`}
          soldOut={bat.soldOut}
          variant="secondary"
          size="icon"
          aria-label={`Add ${bat.name} to cart`}
          className="size-12 shrink-0 rounded-xs border border-border-on-dark bg-transparent text-on-dark hover:border-on-dark hover:bg-transparent"
        >
          <ShoppingCart className="size-5" strokeWidth={1.75} aria-hidden="true" />
        </AddToCartButton>
      </div>
    </div>
  );
}

/** One range's bats on their rail. Hidden ones stay in the layout, so their photos load with the rack and switching is instant. */
function Rail({
  bats,
  picked,
  onPick,
  label,
  hidden,
}: {
  bats: StoreBat[];
  picked: string | null;
  onPick: (slug: string) => void;
  label: string;
  hidden: boolean;
}) {
  return (
    <RadioGroup
      aria-label={label}
      value={picked}
      onValueChange={(next) => onPick(next as string)}
      className={cn("no-scrollbar [grid-area:1/1] flex min-w-0 gap-0 overflow-x-auto px-4 pt-3", hidden && "invisible")}
    >
      {/* Of type, not first and last child: each radio brings a hidden input along. */}
      {bats.map((bat) => (
        <RadioPrimitive.Root
          key={bat.slug}
          value={bat.slug}
          aria-label={`${bat.name}, ${bat.grade}, ${formatPrice(bat.price)}${bat.soldOut ? ", out of stock" : ""}`}
          className="group relative flex max-w-[104px] min-w-[54px] flex-1 cursor-pointer flex-col items-center -outline-offset-2 first-of-type:ml-auto last-of-type:mr-auto focus-visible:outline-brand-yellow"
        >
          <span className="relative flex w-full justify-center">
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-4/5 bg-[radial-gradient(closest-side,rgba(254,197,2,0.34)_0%,rgba(254,197,2,0)_100%)] opacity-0 group-data-checked:opacity-100"
            />
            {/* The straight cut-out of the face: a real bat's shape, about 1:7.5. */}
            <Image
              src={bat.faceImage}
              alt=""
              width={48}
              height={280}
              sizes="48px"
              className="relative h-[280px] w-12 object-contain object-bottom opacity-75 transition-[opacity,translate] duration-200 group-data-checked:-translate-y-2 group-data-checked:opacity-100 motion-reduce:transition-none"
            />
          </span>
          {/* The rail, lit under the bat in hand. */}
          <span aria-hidden="true" className="h-[3px] w-full bg-border-on-dark group-data-checked:bg-brand-yellow" />
          <span className="pt-2 pb-1 text-[11px] leading-[14px] font-semibold tracking-[-0.01em] whitespace-nowrap text-on-dark-subtle tabular-nums group-data-checked:text-on-dark">
            {formatPrice(bat.price)}
          </span>
        </RadioPrimitive.Root>
      ))}
    </RadioGroup>
  );
}

/**
 * The phone's bat rack: every bat of a willow range standing side by side
 * with its price, as they do in the shop. Tapping one picks it off the rack
 * and shows its details underneath. The tabs switch range; one with no bats
 * on sale has no tab. More bats than fit make the rack scroll sideways.
 */
export function BatRack({ bats, className }: { bats: StoreBat[]; className?: string }) {
  const ranges = BAT_SUBCATEGORIES.map(({ slug, name }) => ({
    slug,
    name,
    bats: bats.filter((bat) => bat.subcategory === slug),
  })).filter((range) => range.bats.length > 0);
  const [chosen, setChosen] = useState<BatSubcategory>();
  /** The bat in hand on each range's rail; its first until one is tapped. */
  const [picks, setPicks] = useState<Partial<Record<BatSubcategory, string>>>({});
  const range = ranges.find(({ slug }) => slug === chosen) ?? ranges[0];
  if (!range) return null;
  const pickedFrom = (from: (typeof ranges)[number]) => from.bats.find(({ slug }) => slug === picks[from.slug]) ?? from.bats[0];
  const bat = pickedFrom(range);

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      {ranges.length > 1 && (
        <RadioGroup
          aria-label="Willow"
          value={range.slug}
          onValueChange={(next) => setChosen(next as BatSubcategory)}
          className="flex w-full gap-1 rounded-xs bg-surface-dark-raised p-1"
        >
          {ranges.map(({ slug, name }) => (
            <RadioPrimitive.Root
              key={slug}
              value={slug}
              className="flex h-11 flex-1 cursor-pointer items-center justify-center rounded-xs text-sm leading-5 font-semibold whitespace-nowrap text-on-dark-muted transition-colors focus-visible:outline-brand-yellow data-checked:bg-on-dark data-checked:text-on-yellow"
            >
              {name}
            </RadioPrimitive.Root>
          ))}
        </RadioGroup>
      )}

      <div className="-mx-4 grid grid-cols-[minmax(0,1fr)]">
        {ranges.map((entry) => (
          <Rail
            key={entry.slug}
            label={`${entry.name} on the rack`}
            bats={entry.bats}
            picked={pickedFrom(entry).slug}
            onPick={(slug) => setPicks((current) => ({ ...current, [entry.slug]: slug }))}
            hidden={entry !== range}
          />
        ))}
      </div>

      <PickedBat key={bat.slug} bat={bat} />

      <Link
        href="/shop/bats"
        className="flex min-h-11 items-center justify-center gap-2 text-sm leading-5 font-semibold text-on-dark underline-offset-4 hover:underline focus-visible:outline-brand-yellow"
      >
        See all bats
        <ArrowRight className="size-4" strokeWidth={2} aria-hidden="true" />
      </Link>
    </div>
  );
}
