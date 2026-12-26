import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChevronLeft, Search } from "lucide-react";

import { CustomerRow, customersHref } from "@/components/admin/customer-rows";
import { OrderRow } from "@/components/admin/order-rows";
import { byStoreOrder, matchesProductSearch, ProductResultRow, toProductListItem } from "@/components/admin/product-row";
import { BUTTON_SECONDARY, PAGE, SEARCH_FIELD, SECTION_LABEL } from "@/components/admin/styles";
import { countCustomers, listCustomers } from "@/db/customers";
import { countOrdersByStatus, listOrdersForAdmin } from "@/db/orders";
import { listProductsWithImages } from "@/db/products";
import { requireAdmin } from "@/lib/auth/session";
import { countInFilter, normaliseSearch } from "@/lib/orders/fulfilment";
import { ordersHref } from "@/lib/orders/list-view";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Search" };

const SEARCH_LABEL = "Search orders, products and customers";

/** Orders and customers named here; the rest are a link to their own list. */
const MOST = 10;

/** "View all 43 orders", under the first few. */
function ViewAll({ href, total, noun }: { href: string; total: number; noun: string }) {
  if (total <= MOST) return null;
  return (
    <Link href={href} className={cn(BUTTON_SECONDARY, "mt-3 lg:self-start")}>
      View all {total} {noun}
      <ArrowRight aria-hidden="true" />
    </Link>
  );
}

/** Products by name, SKU, grade or range, in store order. There are a few dozen at most. */
async function findProducts(query: string) {
  return (await listProductsWithImages())
    .filter((product) => matchesProductSearch(product, query))
    .sort(byStoreOrder)
    .map(toProductListItem);
}

/**
 * One search box for the whole admin: orders by order ID, customer name,
 * phone or email, product, or tracking ID; products by name, SKU, grade or
 * range, each opening its editor; customers by name, email or mobile number.
 */
export default async function AdminSearchPage({ searchParams }: PageProps<"/admin/search">) {
  const query = normaliseSearch((await searchParams).q);
  await requireAdmin(query ? `/admin/search?q=${encodeURIComponent(query)}` : "/admin/search");
  const [orders, orderCounts, productHits, customers, customerTotal] = query
    ? await Promise.all([
        listOrdersForAdmin({ query, limit: MOST }),
        countOrdersByStatus(query),
        findProducts(query),
        listCustomers({ query, limit: MOST }),
        countCustomers(query),
      ])
    : [[], {}, [], [], 0];
  const orderTotal = countInFilter("all", orderCounts);

  return (
    <main className={PAGE}>
      <div className="flex items-center gap-1">
        <Link
          href="/admin"
          aria-label="Close search"
          className="-ml-3 flex size-11 shrink-0 items-center justify-center rounded-sm lg:hidden"
        >
          <ChevronLeft className="size-6" strokeWidth={1.5} aria-hidden="true" />
        </Link>
        <h1 className="sr-only lg:not-sr-only lg:type-heading-lg">Search</h1>
        <form action="/admin/search" role="search" className="flex-1 lg:hidden">
          <label className="relative block">
            <span className="sr-only">{SEARCH_LABEL}</span>
            <Search className="pointer-events-none absolute top-3 left-3 size-5 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
            <input
              type="search"
              name="q"
              defaultValue={query ?? ""}
              placeholder="Search orders, products, customers…"
              autoFocus={!query}
              className={SEARCH_FIELD}
            />
          </label>
        </form>
      </div>

      <form action="/admin/search" role="search" className="hidden lg:block lg:max-w-lg">
        <label className="relative block">
          <span className="sr-only">{SEARCH_LABEL}</span>
          <Search className="pointer-events-none absolute top-3 left-3 size-5 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
          <input
            type="search"
            name="q"
            defaultValue={query ?? ""}
            placeholder="Search orders, products, customers…"
            className={SEARCH_FIELD}
          />
        </label>
      </form>

      {!query ? (
        <div className="flex flex-col gap-1">
          <p className="text-[15px] leading-[22px] font-semibold">Search by order ID, product or customer</p>
          <p className="text-[13px] leading-[18px] text-ink-muted">
            Try an order number like 10024, a customer’s name or phone, a product, or a tracking ID.
          </p>
        </div>
      ) : orders.length === 0 && productHits.length === 0 && customers.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
          <Search className="size-10 text-ink-subtle" strokeWidth={1.5} aria-hidden="true" />
          <p className="text-base leading-[22px] font-semibold break-all">No results for “{query}”</p>
          <p className="text-[13px] leading-[18px] text-ink-muted">
            Check the spelling, or try an order ID, product or customer name.
          </p>
        </div>
      ) : (
        <>
          {orders.length > 0 && (
            <section aria-labelledby="orders-found" className="flex flex-col">
              <div className="flex min-h-11 items-center justify-between">
                <h2 id="orders-found" className={SECTION_LABEL}>
                  Orders
                </h2>
                <span className="text-xs leading-4 font-semibold text-ink-muted tabular-nums">{orderTotal}</span>
              </div>
              <ul className="flex flex-col border-t border-border">
                {orders.map((order) => (
                  <OrderRow key={order.id} order={order} />
                ))}
              </ul>
              <ViewAll href={ordersHref({ query })} total={orderTotal} noun="orders" />
            </section>
          )}
          {customers.length > 0 && (
            <section aria-labelledby="customers-found" className="flex flex-col">
              <div className="flex min-h-11 items-center justify-between">
                <h2 id="customers-found" className={SECTION_LABEL}>
                  Customers
                </h2>
                <span className="text-xs leading-4 font-semibold text-ink-muted tabular-nums">{customerTotal}</span>
              </div>
              <ul className="flex flex-col border-t border-border">
                {customers.map((customer) => (
                  <CustomerRow key={customer.id} customer={customer} />
                ))}
              </ul>
              <ViewAll href={customersHref({ query })} total={customerTotal} noun="customers" />
            </section>
          )}
          {productHits.length > 0 && (
            <section aria-labelledby="products-found" className="flex flex-col">
              <div className="flex min-h-11 items-center justify-between">
                <h2 id="products-found" className={SECTION_LABEL}>
                  Products
                </h2>
                <span className="text-xs leading-4 font-semibold text-ink-muted tabular-nums">{productHits.length}</span>
              </div>
              <ul className="flex flex-col border-t border-border">
                {productHits.map((item) => (
                  <ProductResultRow key={item.id} item={item} />
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </main>
  );
}
