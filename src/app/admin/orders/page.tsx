import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Search, ShoppingBag } from "lucide-react";

import { LinkPending } from "@/components/admin/link-pending";
import { OrderRow, OrdersTable } from "@/components/admin/order-rows";
import { Pagination } from "@/components/admin/pagination";
import { BUTTON_SECONDARY, CHIP, CHIP_OFF, CHIP_ON, PAGE, SEARCH_FIELD } from "@/components/admin/styles";
import { countOrdersByStatus, listOrdersForAdmin } from "@/db/orders";
import { requireAdmin } from "@/lib/auth/session";
import { countInFilter, ORDER_FILTERS, type OrderFilter } from "@/lib/orders/fulfilment";
import { ordersHref, parseOrdersView } from "@/lib/orders/list-view";
import { orderPhotos } from "@/lib/orders/photos";
import { pageInfo } from "@/lib/pagination";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Orders" };

const PAGE_SIZE = 25;

/** Every paid order, a page at a time: search, filter by where it is, and open one to update it. */
export default async function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  const view = parseOrdersView(await searchParams);
  const { filter, query } = view;
  await requireAdmin(ordersHref(view));
  const [orders, counts, allCounts, testCounts] = await Promise.all([
    listOrdersForAdmin({ filter, query, limit: PAGE_SIZE, offset: (view.page - 1) * PAGE_SIZE }),
    countOrdersByStatus(query),
    query ? countOrdersByStatus() : null,
    countOrdersByStatus(query, { test: true }),
  ]);

  const chipCount = (id: OrderFilter) => countInFilter(id, id === "test" ? testCounts : counts);
  const info = pageInfo(chipCount(filter), view.page, PAGE_SIZE);
  // An old link, or the last order on a page moved to another filter.
  if (info.page !== view.page) redirect(ordersHref({ ...view, page: info.page }));
  const photos = await orderPhotos(orders);

  const active = ORDER_FILTERS.find((entry) => entry.id === filter)!;
  const testView = filter === "test";
  const total = testView ? chipCount("test") : chipCount("all");
  // Cancelled and Test only appear while they hold something.
  const chips = ORDER_FILTERS.filter(
    ({ id }) => (id !== "test" && id !== "cancelled") || id === filter || chipCount(id) > 0
  );

  let empty: { title: string; detail: string } | null = null;
  if (orders.length === 0) {
    if (query) empty = { title: `No orders match “${query}”`, detail: "Search by order ID, customer, phone, product or tracking ID." };
    else if (testView) empty = { title: "No test orders", detail: "Orders placed from a test account show up here." };
    else if ((allCounts ? countInFilter("all", allCounts) : total) === 0)
      empty = { title: "No orders yet", detail: "New orders show up here as soon as they are paid." };
    else empty = { title: `No ${active.label.toLowerCase()} orders`, detail: "Orders show up here when their status changes." };
  }

  return (
    <main className={PAGE}>
      <header className="flex flex-col gap-1">
        <h1 className="type-heading-lg">Orders</h1>
        <p className="hidden text-[13px] leading-[18px] text-ink-muted tabular-nums lg:block">
          {total} {testView ? "test " : ""}
          {total === 1 ? "order" : "orders"}
          {query && ` matching “${query}”`}
        </p>
      </header>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-4">
        <form action="/admin/orders" role="search" className="lg:w-80 lg:shrink-0">
          {filter !== "all" && <input type="hidden" name="status" value={filter} />}
          <label className="relative block">
            <span className="sr-only">Search orders by order ID, customer, phone, product or tracking ID</span>
            <Search
              className="pointer-events-none absolute top-3 left-3 size-5 text-ink-muted"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <input type="search" name="q" defaultValue={query ?? ""} placeholder="Search order…" className={SEARCH_FIELD} />
          </label>
        </form>

        <nav aria-label="Filter by status" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:px-0 [&::-webkit-scrollbar]:hidden">
          {chips.map((entry) => {
            const on = entry.id === filter;
            return (
              <Link
                key={entry.id}
                href={ordersHref({ filter: entry.id, query })}
                aria-current={on ? "page" : undefined}
                className={cn(CHIP, on ? CHIP_ON : CHIP_OFF)}
              >
                <LinkPending>
                  {entry.label}
                  <span className={cn("font-medium tabular-nums", on ? "text-on-yellow" : "text-ink-muted")}>
                    {chipCount(entry.id)}
                  </span>
                </LinkPending>
              </Link>
            );
          })}
        </nav>
      </div>

      {testView && (
        <p className="text-[13px] leading-[18px] text-ink-muted">
          Placed from test accounts. No money was taken and no stock was used, so don’t ship these.
        </p>
      )}

      {empty ? (
        <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
          <ShoppingBag className="size-10 text-ink-subtle" strokeWidth={1.5} aria-hidden="true" />
          <p className="text-base leading-[22px] font-semibold">{empty.title}</p>
          <p className="text-[13px] leading-[18px] text-ink-muted">{empty.detail}</p>
          {query && (
            <Link href={ordersHref({ filter })} className={cn(BUTTON_SECONDARY, "mt-2")}>
              Clear search
            </Link>
          )}
        </div>
      ) : (
        <>
          <ul aria-label={`${active.label} orders`} className="flex flex-col border-t border-border lg:hidden">
            {orders.map((order) => (
              <OrderRow key={order.id} order={order} photos={photos} view={view} />
            ))}
          </ul>
          <OrdersTable orders={orders} photos={photos} view={view} className="hidden lg:table" />
          <Pagination
            info={info}
            noun={filter === "all" ? "orders" : `${active.label.toLowerCase()} orders`}
            hrefFor={(page) => ordersHref({ ...view, page })}
          />
        </>
      )}
    </main>
  );
}
