import { describe, expect, test } from "bun:test";

import { ORDER_STATUS_LABEL } from "./status";
import {
  ADMIN_STATUS_LABEL,
  countInFilter,
  daysSince,
  FULFILMENT_STEPS,
  filterStatuses,
  isFulfilmentStatus,
  likePattern,
  needsTracking,
  nextStep,
  normaliseSearch,
  parseOrderFilter,
  stockShortfallNotice,
  timestampPlan,
} from "./fulfilment";

describe("fulfilment steps", () => {
  test("a paid order is Pending to the admin and Confirmed to the customer", () => {
    expect(FULFILMENT_STEPS.map((step) => ADMIN_STATUS_LABEL[step])).toEqual([
      "Pending",
      "Confirmed",
      "Packed",
      "Shipped",
      "Delivered",
    ]);
    expect(ORDER_STATUS_LABEL.paid).toBe("Confirmed");
    expect(ORDER_STATUS_LABEL.packed).toBe("Packed");
  });

  test("only the five fulfilment steps can be chosen", () => {
    expect(isFulfilmentStatus("packed")).toBe(true);
    expect(isFulfilmentStatus("pending_payment")).toBe(false);
    expect(isFulfilmentStatus("cancelled")).toBe(false);
    expect(isFulfilmentStatus(undefined)).toBe(false);
  });

  test("the next-step button packs, ships, then delivers", () => {
    expect(nextStep("paid")).toEqual({ target: "packed", label: "Mark as packed" });
    expect(nextStep("confirmed")).toEqual({ target: "packed", label: "Mark as packed" });
    expect(nextStep("packed")).toEqual({ target: "shipped", label: "Mark as shipped" });
    expect(nextStep("shipped")).toEqual({ target: "delivered", label: "Mark as delivered" });
    expect(nextStep("delivered")).toBeNull();
    expect(nextStep("pending_payment")).toBeNull();
  });

  test("shipping and delivering need a tracking ID", () => {
    expect(needsTracking("packed")).toBe(false);
    expect(needsTracking("shipped")).toBe(true);
    expect(needsTracking("delivered")).toBe(true);
  });

  test("moving to a step stamps it and every earlier step, and clears the later ones", () => {
    expect(timestampPlan("packed")).toEqual({ stamp: ["confirmedAt", "packedAt"], clear: ["shippedAt", "deliveredAt"] });
    expect(timestampPlan("paid")).toEqual({ stamp: [], clear: ["confirmedAt", "packedAt", "shippedAt", "deliveredAt"] });
    expect(timestampPlan("delivered")).toEqual({
      stamp: ["confirmedAt", "packedAt", "shippedAt", "deliveredAt"],
      clear: [],
    });
  });
});

test("an order paid while out of stock names each product and how many were missing", () => {
  expect(
    stockShortfallNotice([
      { slug: "ew-pro-100", name: "Astaad EW Pro 100", missing: 1 },
      { slug: "pro-helmet", name: "Astaad Pro Helmet", missing: 2 },
    ])
  ).toBe(
    "Paid while out of stock: Astaad EW Pro 100 (1 more than you had), Astaad Pro Helmet (2 more than you had). Restock before shipping, or contact the customer about a refund."
  );
});

describe("the orders list", () => {
  test("Pending covers every order that has not shipped", () => {
    expect(filterStatuses("pending")).toEqual(["paid", "confirmed", "packed"]);
    expect(filterStatuses("all")).not.toContain("pending_payment");
  });

  test("Test holds paid test orders in every status", () => {
    expect(parseOrderFilter("test")).toBe("test");
    expect(filterStatuses("test")).toEqual(filterStatuses("all"));
  });

  test("the filter comes from the URL, with the old to_ship name kept", () => {
    expect(parseOrderFilter("shipped")).toBe("shipped");
    expect(parseOrderFilter("to_ship")).toBe("pending");
    expect(parseOrderFilter("nonsense")).toBe("all");
    expect(parseOrderFilter(["shipped"])).toBe("all");
  });

  test("search terms are trimmed, and their wildcards taken literally", () => {
    expect(normaliseSearch("  Rahul   Sharma ")).toBe("Rahul Sharma");
    expect(normaliseSearch("   ")).toBeNull();
    expect(normaliseSearch(undefined)).toBeNull();
    expect(normaliseSearch("x".repeat(200))).toHaveLength(80);
    expect(likePattern("50%_off\\")).toBe("%50\\%\\_off\\\\%");
  });
});

describe("daysSince", () => {
  const now = new Date("2026-10-10T12:00:00Z");

  test("counts whole days, so a shipment is a week old only after seven full days", () => {
    expect(daysSince(new Date("2026-10-03T12:00:00Z"), now)).toBe(7);
    expect(daysSince(new Date("2026-10-03T12:00:01Z"), now)).toBe(6);
    expect(daysSince(new Date("2026-10-10T01:00:00Z"), now)).toBe(0);
  });

  test("is 0 without a date", () => {
    expect(daysSince(null, now)).toBe(0);
  });
});

test("a filter counts the orders in its statuses", () => {
  const counts = { pending_payment: 9, paid: 2, packed: 1, shipped: 4, delivered: 20, cancelled: 3 };
  expect(countInFilter("all", counts)).toBe(30);
  expect(countInFilter("pending", counts)).toBe(3);
  expect(countInFilter("cancelled", counts)).toBe(3);
  expect(countInFilter("cancelled", {})).toBe(0);
});
