"use client";

import { useCallback, useEffect, useId, useRef, useState, useTransition, type FormEvent, type Ref } from "react";

import { BadgeCheck } from "lucide-react";

import { gsap, useGSAP, withMotion } from "@/components/motion/gsap";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { priceCart } from "@/lib/cart";
import { formatPaise } from "@/lib/format";
import { normaliseCode, type AppliedCoupon } from "@/lib/offers/model";
import { checkCoupon, type CheckCouponResult } from "@/lib/orders/actions";
import { bestCode } from "@/lib/products/model";

import { useCatalogue } from "./catalogue-provider";
import { useCart } from "./use-cart";

const FAILED = "Something went wrong. Try again.";

/**
 * Checks the stored coupon with the server again: once the cart has loaded,
 * and whenever the returned function is called. The admin may have changed
 * or ended its offer since the customer applied it, and placeOrder prices
 * the code as it is now, so a stale copy would show the wrong total and fail
 * every Pay with "Prices changed". The server's terms replace the stored
 * ones; a code that no longer works is removed and `onRemoved` says why.
 * With `onOpen` false it checks only when asked: the checkout has a coupon
 * box, which does the check on opening.
 */
export function useCouponRecheck(onRemoved: (message: string) => void, onOpen = true): () => Promise<void> {
  const { priced, coupon, setCoupon } = useCart();
  const latest = useRef(coupon);
  useEffect(() => {
    latest.current = coupon;
  });

  const recheck = useCallback(async () => {
    const stored = latest.current;
    if (!stored) return;
    let result: CheckCouponResult;
    try {
      result = await checkCoupon(stored.code);
    } catch {
      return; // placeOrder checks the code again anyway.
    }
    // The customer applied or removed a coupon meanwhile: theirs stands.
    if (latest.current !== stored) return;
    if (!result.ok) {
      setCoupon(null);
      onRemoved(`${stored.code} was removed. ${result.error}`);
    } else if (JSON.stringify(result.coupon) !== JSON.stringify(stored)) {
      setCoupon(result.coupon);
    }
  }, [setCoupon, onRemoved]);

  // Once per page: `priced` is null until the stored cart has loaded.
  const loaded = priced !== null;
  const checked = useRef(false);
  useEffect(() => {
    if (!onOpen || !loaded || checked.current) return;
    checked.current = true;
    void recheck();
  }, [onOpen, loaded, recheck]);

  return recheck;
}

/**
 * The coupon the customer entered: "DIWALI20 applied · Diwali Sale", or why
 * it takes nothing off this cart, with Remove. `applied` and `covered` are
 * PricedCart's coupon.applied and coupon.covered. `noun` is what is being
 * priced: the cart, or the order when "Buy now" skipped the cart. `celebrate`
 * pops the tick, for a code the customer has just applied.
 */
function CouponStatus({
  coupon,
  applied,
  covered,
  noun,
  onRemove,
  removeRef,
  celebrate = false,
}: {
  coupon: AppliedCoupon;
  applied: boolean;
  /** The code covers something in the cart, but an offer already on it takes more off. */
  covered: boolean;
  noun: "cart" | "order";
  onRemove: () => void;
  removeRef?: Ref<HTMLButtonElement>;
  celebrate?: boolean;
}) {
  const id = useId();
  const tick = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      if (!celebrate || !applied) return;
      return withMotion(() => {
        gsap.fromTo(
          tick.current,
          { scale: 0, rotate: -45 },
          { scale: 1, rotate: 0, duration: 0.55, ease: "back.out(2.6)", delay: 0.1 }
        );
      });
    },
    { dependencies: [celebrate, applied], revertOnUpdate: true }
  );
  return (
    <div className="flex items-center justify-between gap-3">
      <p id={id} role="status" className="flex min-w-0 flex-col gap-0.5 type-body-sm">
        {applied ? (
          <span className="flex items-center gap-1.5">
            <span ref={tick} className="inline-flex shrink-0 text-success">
              <BadgeCheck className="size-4" strokeWidth={2} aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="font-semibold">{coupon.code} applied</span> · {coupon.name}
            </span>
          </span>
        ) : (
          <>
            <span className="font-semibold">{coupon.code}</span>
            {/* An expired code is removed when the cart or checkout checks it with the server. */}
            <span className="text-ink-muted">
              {covered ? `Your ${noun} already has a better offer.` : `This code doesn't apply to anything in your ${noun}.`}
            </span>
          </>
        )}
      </p>
      <Button
        ref={removeRef}
        type="button"
        variant="link"
        aria-label={`Remove coupon ${coupon.code}`}
        aria-describedby={id}
        onClick={onRemove}
        className="min-w-11 px-0"
      >
        Remove
      </Button>
    </div>
  );
}

/** The announced code that would lower this cart's total now, and by how much; null when none would. */
function useSuggestedCode(source: "cart" | "buy-now") {
  const catalogue = useCatalogue();
  const { items, priced } = useCart(source);
  const offer = bestCode(catalogue.announcements);
  if (!offer || !items || !priced) return null;
  // Its dates were checked when it was announced, so any start does here.
  const coupon: AppliedCoupon = { ...offer, startsAt: new Date(0).toISOString() };
  const savesPaise = priced.subtotalPaise - priceCart(items, catalogue, coupon, null).subtotalPaise;
  return savesPaise > 0 ? { code: offer.code, percentOff: offer.percentOff, savesPaise } : null;
}

/**
 * The coupon box in the cart and the checkout: the running code with an
 * Apply of its own when it would save money, then a code field and Apply,
 * checked on the server, then the coupon's status with Remove. Focus follows
 * the change: to Remove once a code is applied, back to the field once it is
 * removed. A stored code that no longer works is removed when the page opens,
 * with the reason under the field. `source` is what the code is priced
 * against (see useCart): the cart, or the one product "Buy now" chose.
 * It has a form of its own, so it cannot sit inside another form.
 */
export function CouponBox({ source = "cart" }: { source?: "cart" | "buy-now" }) {
  const id = useId();
  const { coupon, priced, setCoupon } = useCart(source);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  useCouponRecheck(setError);
  const inputRef = useRef<HTMLInputElement>(null);
  const removeRef = useRef<HTMLButtonElement>(null);
  const focusNext = useRef<"input" | "remove" | null>(null);
  const [justApplied, setJustApplied] = useState(false);
  const suggested = useSuggestedCode(source);

  // Runs once the field or Remove has rendered in place of the other.
  useEffect(() => {
    const target = focusNext.current === "remove" ? removeRef.current : focusNext.current === "input" ? inputRef.current : null;
    focusNext.current = null;
    target?.focus();
  }, [coupon]);

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!normaliseCode(code)) {
      setError("Enter a coupon code.");
      inputRef.current?.focus();
      return;
    }
    submit(code);
  }

  function submit(entered: string) {
    setError(null);
    startTransition(async () => {
      let result: CheckCouponResult;
      try {
        result = await checkCoupon(entered);
      } catch {
        result = { ok: false, error: FAILED };
      }
      if (!result.ok) {
        setError(result.error);
        inputRef.current?.focus();
        return;
      }
      focusNext.current = "remove";
      setCode("");
      setJustApplied(true);
      setCoupon(result.coupon);
    });
  }

  function remove() {
    focusNext.current = "input";
    setJustApplied(false);
    setCoupon(null);
  }

  const errorId = `${id}-error`;

  return (
    <div className="border-t border-border pt-5">
      {coupon ? (
        <CouponStatus
          coupon={coupon}
          applied={priced?.coupon?.applied ?? false}
          covered={priced?.coupon?.covered ?? false}
          noun={source === "buy-now" ? "order" : "cart"}
          onRemove={remove}
          removeRef={removeRef}
          celebrate={justApplied}
        />
      ) : (
        <form onSubmit={apply} noValidate aria-busy={pending} className="flex flex-col gap-2">
          {suggested && (
            <div className="mb-2 flex items-center gap-3 rounded-xs border border-dashed border-brand-yellow-hover bg-brand-yellow/15 py-2.5 pr-2.5 pl-3.5">
              <p className="flex min-w-0 flex-1 flex-col">
                <span className="text-[15px] leading-5 font-bold">Save {formatPaise(suggested.savesPaise)}</span>
                <span className="text-[13px] leading-[18px] break-all text-ink-muted">
                  {suggested.percentOff}% off with {suggested.code}
                </span>
              </p>
              <Button type="button" disabled={pending} onClick={() => submit(suggested.code)} className="shrink-0 px-5">
                Apply<span className="sr-only"> {suggested.code}</span>
              </Button>
            </div>
          )}
          <Label htmlFor={`${id}-code`}>Coupon code</Label>
          <div className="flex gap-2">
            <Input
              ref={inputRef}
              id={`${id}-code`}
              name="code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              maxLength={30}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              className="flex-1 uppercase"
            />
            <Button type="submit" variant="secondary" disabled={pending}>
              {pending ? "Applying…" : "Apply"}
            </Button>
          </div>
          {error && (
            <p id={errorId} role="alert" className="type-body-sm text-danger">
              {error}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
