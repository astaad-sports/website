"use client";

import { useEffect, useRef, useState } from "react";

import { useCart } from "@/components/cart/use-cart";
import { checkCoupon } from "@/lib/orders/actions";

/**
 * Tap-to-copy for a coupon code. The tap also keeps the code for the cart
 * and for Buy now, once the server has checked it, so a customer who never
 * pastes it still gets the money off; a bigger code already there stays.
 * `copied` is true for two and a half seconds; `saved` while the cart holds this code.
 * With `save` false (the admin's preview) it only copies.
 */
export function useCopyCoupon(code: string, save = true) {
  const { coupon, setCoupon } = useCart();
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const current = useRef(coupon);

  useEffect(() => {
    current.current = coupon;
  });
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function keep() {
    if (!save || current.current?.code === code) return;
    try {
      const result = await checkCoupon(code);
      if (result.ok && (current.current?.percentOff ?? 0) < result.coupon.percentOff) setCoupon(result.coupon);
    } catch {
      // Offline, or the server is busy: the code is on the clipboard, and the cart offers it too.
    }
  }

  async function copy() {
    void keep();
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      return; // No clipboard (an old browser, a denied permission): the code is still there to read.
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2500);
  }

  return { copy, copied, saved: coupon?.code === code };
}
