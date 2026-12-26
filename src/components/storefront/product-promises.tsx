import { BadgeCheck, Check, Clock, RotateCcw, Truck } from "lucide-react";

import { deliveryPromise, deliveryShort, type DeliveryTerms } from "./delivery";

/**
 * The ticked promises under a product page's price: delivery as Settings
 * have it, the dispatch time when the admin set one (in their words, "Ships
 * in 2–3 days"), returns and authenticity. On phones, a line of short ones
 * with icons, under the buttons.
 */
export function ProductPromises({ delivery }: { delivery: DeliveryTerms }) {
  const promises = [
    deliveryPromise(delivery.feePaise),
    delivery.dispatchTime,
    "Easy returns within 7 days",
    "100% Genuine Astaad Product",
  ].filter((promise): promise is string => Boolean(promise));

  const short = [
    { icon: Truck, label: deliveryShort(delivery.feePaise) },
    ...(delivery.dispatchTime ? [{ icon: Clock, label: delivery.dispatchTime }] : []),
    { icon: RotateCcw, label: "Returns within 7 days" },
    { icon: BadgeCheck, label: "100% genuine" },
  ];

  return (
    <>
      <ul className="flex flex-col gap-1.5 text-sm leading-5 max-md:hidden">
        {promises.map((promise) => (
          <li key={promise} className="flex items-center gap-2.5">
            <Check className="size-4 text-success" strokeWidth={2.2} aria-hidden="true" />
            {promise}
          </li>
        ))}
      </ul>
      <ul className="order-1 -mx-2 flex divide-x divide-border md:hidden">
        {short.map((promise) => (
          <li
            key={promise.label}
            className="flex flex-1 flex-col items-center gap-1.5 px-2 text-center text-xs leading-4 font-medium text-balance"
          >
            <promise.icon className="size-[18px]" strokeWidth={1.5} aria-hidden="true" />
            {promise.label}
          </li>
        ))}
      </ul>
    </>
  );
}
