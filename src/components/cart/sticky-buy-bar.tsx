"use client";

import { useEffect, useState } from "react";
import { ShoppingCart } from "lucide-react";

import { CodePrice, type CodeProduct } from "@/components/storefront/coupon-ticket";
import type { CartItem } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

import { AddToCartButton } from "./add-to-cart-button";
import { BuyNowButton } from "./buy-now-button";

/** Whether every BuyButtons on the page is off screen. */
function useBuyButtonsAway(): boolean {
  const [away, setAway] = useState(false);
  useEffect(() => {
    const inView = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) inView.add(entry.target);
        else inView.delete(entry.target);
      }
      setAway(inView.size === 0);
    });
    for (const buttons of document.querySelectorAll("[data-buy-buttons]")) observer.observe(buttons);
    return () => observer.disconnect();
  }, []);
  return away;
}

/**
 * The phone's buy bar on a product page: the price of what is chosen, Add to
 * cart and Buy now at the foot of the screen, while the page's own buttons
 * are out of sight. `data-buy-bar` leaves room for it at the end of the page
 * (see globals.css).
 */
export function StickyBuyBar({
  item,
  product,
  productName,
  soldOut,
}: {
  item: CartItem;
  /** The size chosen, as its price and a code's are shown. */
  product: CodeProduct;
  productName: string;
  soldOut: boolean;
}) {
  const shown = useBuyButtonsAway() && !soldOut;
  return (
    <div
      role="region"
      aria-label="Buy this product"
      data-buy-bar=""
      inert={!shown}
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] shadow-float transition-[translate,visibility] duration-300 ease-out motion-reduce:transition-none md:hidden",
        !shown && "invisible translate-y-full"
      )}
    >
      <div className="grid min-h-[72px] grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 px-4 py-2.5">
        <span className="flex min-w-0 flex-col">
          <span className="text-lg leading-6 font-bold">{formatPrice(product.price)}</span>
          <CodePrice product={product} className="text-[11px] leading-[14px]" />
        </span>
        <AddToCartButton
          item={item}
          productName={productName}
          size="icon"
          aria-label={`Add ${productName} to cart`}
          className="size-12 rounded-xs"
        >
          <ShoppingCart className="size-5" strokeWidth={2} aria-hidden="true" />
        </AddToCartButton>
        <BuyNowButton item={item} className="h-12 rounded-xs px-5 text-[15px] font-semibold whitespace-nowrap">
          Buy Now
        </BuyNowButton>
      </div>
    </div>
  );
}
