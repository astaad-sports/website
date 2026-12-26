// Where the admin is in the Orders list, kept in the URL. An order opened
// from the list carries the same parameters, so its Orders link goes back to
// the same filter, search and page.
import { parsePage } from "@/lib/pagination";

import { normaliseSearch, parseOrderFilter, type OrderFilter } from "./fulfilment";

export interface OrdersView {
  filter: OrderFilter;
  query: string | null;
  page: number;
}

export function parseOrdersView(params: Record<string, string | string[] | undefined>): OrdersView {
  return { filter: parseOrderFilter(params.status), query: normaliseSearch(params.q), page: parsePage(params.page) };
}

function withView(path: string, { filter = "all", query = null, page = 1 }: Partial<OrdersView>): string {
  const params = new URLSearchParams();
  if (filter !== "all") params.set("status", filter);
  if (query) params.set("q", query);
  if (page > 1) params.set("page", String(page));
  const search = params.toString();
  return search ? `${path}?${search}` : path;
}

/** The Orders list at a filter, search and page; the first page of every order without any. */
export function ordersHref(view: Partial<OrdersView> = {}): string {
  return withView("/admin/orders", view);
}

/** An order's page, remembering the list it was opened from. */
export function adminOrderHref(number: number, view: Partial<OrdersView> = {}): string {
  return withView(`/admin/orders/${number}`, view);
}
