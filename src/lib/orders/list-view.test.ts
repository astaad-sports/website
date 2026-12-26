import { expect, test } from "bun:test";

import { adminOrderHref, ordersHref, parseOrdersView } from "./list-view";

test("the plain list has a plain address", () => {
  expect(ordersHref()).toBe("/admin/orders");
  expect(ordersHref({ filter: "all", query: null, page: 1 })).toBe("/admin/orders");
});

test("an order carries the list it was opened from, and back again", () => {
  const view = { filter: "shipped" as const, query: "bat & pads", page: 3 };
  const href = adminOrderHref(10024, view);
  expect(href).toBe("/admin/orders/10024?status=shipped&q=bat+%26+pads&page=3");
  const params = Object.fromEntries(new URL(href, "https://x.test").searchParams);
  expect(parseOrdersView(params)).toEqual(view);
  expect(ordersHref(parseOrdersView(params))).toBe("/admin/orders?status=shipped&q=bat+%26+pads&page=3");
});

test("made-up parameters fall back to the first page of every order", () => {
  expect(parseOrdersView({ status: "https://evil.test", page: "-4", q: ["a", "b"] })).toEqual({ filter: "all", query: null, page: 1 });
});
