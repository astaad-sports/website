import type { Metadata } from "next";
import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronDown, ChevronLeft, CircleAlert, FlaskConical, Mail, MessageCircle, Phone } from "lucide-react";

import { CancelOrder } from "@/components/admin/cancel-order";
import { CopyButton } from "@/components/admin/copy-button";
import { itemsSummary, OrderPhoto } from "@/components/admin/order-rows";
import { FailedEmails } from "@/components/admin/failed-emails";
import { NextStepButton, StatusStepper } from "@/components/admin/fulfilment-controls";
import { StatusLabel } from "@/components/admin/status-label";
import { PAGE, SECTION_LABEL } from "@/components/admin/styles";
import { TrackingForm } from "@/components/admin/tracking-form";
import { listOrderEmails } from "@/db/emails";
import { getOrderForAdmin } from "@/db/orders";
import { primaryImagesBySlug } from "@/db/products";
import { listWhatsAppMessages } from "@/db/whatsapp";
import type { OrderItemOffer } from "@/db/schema";
import { requireAdmin } from "@/lib/auth/session";
import { emailsToSendAgain, isAdminAlert, ORDER_EMAIL_LABEL, refundFromEmailKey } from "@/lib/email/kinds";
import {
  formatMobile,
  formatOrderDate,
  formatOrderNumber,
  formatPaise,
  formatShortDate,
  mobileHref,
  parseOrderNumber,
  whatsappHref,
} from "@/lib/format";
import { canCancel, isFulfilmentStatus, stockShortfallNotice } from "@/lib/orders/fulfilment";
import { ordersHref, parseOrdersView } from "@/lib/orders/list-view";
import { productImage } from "@/lib/orders/product-image";
import { defaultCarrier } from "@/lib/settings/model";
import { getStoreSettings } from "@/lib/settings/store";
import { cn } from "@/lib/utils";
import { formatWaId } from "@/lib/whatsapp/config";
import { WHATSAPP_MESSAGE_LABEL } from "@/lib/whatsapp/templates";

export async function generateMetadata({ params }: PageProps<"/admin/orders/[number]">): Promise<Metadata> {
  const number = parseOrderNumber((await params).number);
  return { title: number ? `Order #${formatOrderNumber(number)}` : "Order" };
}

const placedAt = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});

function Section({ id, title, children, className }: { id: string; title: string; children: ReactNode; className?: string }) {
  return (
    <section aria-labelledby={id} className={cn("flex flex-col gap-3 border-t border-border py-5", className)}>
      <h2 id={id} className={cn(SECTION_LABEL, "scroll-mt-20")}>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** "Diwali Sale · 20% off · Coupon DIWALI20": the offer that set a line's price at checkout. */
function LineOffer({ offer }: { offer: OrderItemOffer }) {
  return (
    <span className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px] leading-[18px]">
      <span>{offer.name}</span>
      <span aria-hidden="true" className="text-ink-muted">
        ·
      </span>
      <span className="rounded-xs bg-brand-yellow px-1.5 font-semibold text-on-yellow tabular-nums">{offer.percentOff}% off</span>
      {offer.code && (
        <>
          <span aria-hidden="true" className="text-ink-muted">
            ·
          </span>
          <span>
            Coupon <span className="font-semibold tracking-[0.04em]">{offer.code}</span>
          </span>
        </>
      )}
    </span>
  );
}

/** A row above the total: "Offers" with its coupon under it, and the amount. */
function TotalsRow({ label, detail, amount }: { label: string; detail?: ReactNode; amount: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="flex flex-col">
        <span className="text-[15px] leading-[22px]">{label}</span>
        {detail && <span className="text-[13px] leading-[18px] text-ink-muted">{detail}</span>}
      </span>
      <span className="text-[15px] leading-[22px] whitespace-nowrap tabular-nums">{amount}</span>
    </div>
  );
}

/** One order: move it along, add its tracking ID, and see who and what it is for. */
export default async function AdminOrderPage({ params, searchParams }: PageProps<"/admin/orders/[number]">) {
  const { number: raw } = await params;
  // The list the order was opened from, for the way back.
  const view = parseOrdersView(await searchParams);
  await requireAdmin(`/admin/orders/${raw}`);
  const number = parseOrderNumber(raw);
  if (!number) notFound();
  const order = await getOrderForAdmin(number);
  if (!order) notFound();
  // The product's current primary photo; the built-in cut-out for a product since removed.
  const [photos, settings, emails, whatsapp] = await Promise.all([
    primaryImagesBySlug(order.items.map((item) => item.productSlug)),
    getStoreSettings(),
    listOrderEmails(order.id),
    listWhatsAppMessages(order.id),
  ]);

  const status = order.status;
  const inFulfilment = isFulfilmentStatus(status);
  const hasTracking = Boolean(order.trackingNumber);
  const customerName = order.customer.name?.trim() || order.shipName;
  const email = order.customer.email ?? order.email;
  const chat = whatsappHref(order.shipPhone);
  const [first] = order.items;
  // As a courier's label or booking form wants it.
  const label = [
    order.shipName,
    order.shipLine1,
    order.shipLine2,
    `${order.shipCity}, ${order.shipState} ${order.shipPincode}`,
    formatMobile(order.shipPhone),
  ]
    .filter(Boolean)
    .join("\n");
  // Failed or stuck emails that Send again can still send; one about a step the order has left stays quiet.
  const failedEmails = emailsToSendAgain(emails, order).map((row) => ({
    id: row.id,
    label: ORDER_EMAIL_LABEL[row.kind],
    recipients: row.recipients.split(",").join(", "),
    stuck: row.status !== "failed",
    error: row.status === "failed" ? row.error : null,
  }));
  // What the customer has been sent; the admins' own alerts are not theirs.
  const emailed = emails.filter((row) => row.status === "sent" && !isAdminAlert(row.kind));
  // Refunds Razorpay has told us about, whether or not their email went.
  const refunds = emails.flatMap((row) => {
    const refund = row.kind === "refunded" ? refundFromEmailKey(row.key) : null;
    return refund ? [{ id: row.id, amountPaise: refund.amountPaise, at: row.createdAt }] : [];
  });

  return (
    <main className={cn(PAGE, "gap-4 pt-1 lg:gap-6 lg:pt-6")}>
      <div className="flex flex-col gap-1">
        <Link
          href={order.isTest ? ordersHref({ ...view, filter: "test" }) : ordersHref(view)}
          className="-ml-1.5 inline-flex min-h-11 items-center gap-1 self-start rounded-sm pr-2 text-sm leading-5 font-semibold"
        >
          <ChevronLeft className="size-5" strokeWidth={1.5} aria-hidden="true" />
          Orders
        </Link>
        <h1 className="type-heading-lg tabular-nums">Order #{formatOrderNumber(order.number)}</h1>
        <div className="flex items-center justify-between gap-3 lg:justify-start lg:gap-4">
          <p className="text-[13px] leading-[18px] text-ink-muted">Placed {placedAt.format(order.createdAt)}</p>
          <StatusLabel status={status} />
        </div>
        {order.isTest && (
          <p className="mt-2 flex items-start gap-2 text-[15px] leading-[22px] font-semibold">
            <FlaskConical className="mt-0.5 size-5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span>
              Test order from a test account. No money was taken and no stock was used, so don’t ship it. You can
              still move it through the steps to see what the customer sees.
            </span>
          </p>
        )}
        {order.stockShortfall && order.stockShortfall.length > 0 && (
          <p className="mt-2 flex items-start gap-2 text-[15px] leading-[22px] font-semibold text-danger">
            <CircleAlert className="mt-0.5 size-5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span>{stockShortfallNotice(order.stockShortfall)}</span>
          </p>
        )}
        <FailedEmails emails={failedEmails} />
        {/* On phones the products and address are below the controls, so what to pack is said up here too. */}
        <a href="#product-title" className="mt-2 flex min-h-14 items-center gap-3 border-t border-border pt-4 lg:hidden">
          <OrderPhoto
            src={first && (photos.get(first.productSlug) ?? productImage(first.productKind, first.productSlug) ?? undefined)}
            className="size-12"
          />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-[15px] leading-[22px] font-semibold">{itemsSummary(order)}</span>
            <span className="truncate text-[13px] leading-[18px] text-ink-muted">
              {order.shipName} · {order.shipCity}
            </span>
          </span>
          <ChevronDown className="size-5 shrink-0 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
          <span className="sr-only">Go to the products and address</span>
        </a>
      </div>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-12">
        {/* On phones the controls come first; on desktop they sit in the right-hand column. */}
        <div className="flex flex-col lg:sticky lg:top-6 lg:order-2">
          {inFulfilment ? (
            <>
              <Section id="status-title" title="Status">
                <StatusStepper orderId={order.id} status={status} hasTracking={hasTracking} />
              </Section>
              <Section id="tracking-title" title="Tracking">
                <TrackingForm
                  orderId={order.id}
                  status={status}
                  carrier={order.carrier}
                  trackingNumber={order.trackingNumber}
                  shippedOn={order.shippedAt ? formatShortDate(order.shippedAt) : null}
                  defaultCarrier={defaultCarrier(settings)}
                />
              </Section>
              <div className="border-t border-border pt-5 max-lg:hidden">
                <NextStepButton orderId={order.id} status={status} hasTracking={hasTracking} placement="inline" />
              </div>
              {canCancel(status) && (
                <div className="flex flex-col border-t border-border pt-3 pb-2 lg:mt-5">
                  <CancelOrder
                    orderId={order.id}
                    status={status}
                    orderNumber={formatOrderNumber(order.number)}
                    total={formatPaise(order.totalPaise)}
                    test={order.isTest}
                  />
                </div>
              )}
            </>
          ) : status === "cancelled" ? (
            <Section id="status-title" title="Status">
              <p className="text-[15px] leading-[22px] font-semibold text-ink-muted">
                {order.cancelledAt ? `Cancelled on ${formatOrderDate(order.cancelledAt)}.` : "This order was cancelled."}
              </p>
              {refunds.map((refund) => (
                <p key={refund.id} className="text-[13px] leading-[18px] text-ink-muted">
                  Razorpay refunded {formatPaise(refund.amountPaise)} on {formatOrderDate(refund.at)}.
                </p>
              ))}
              {order.paidAt && !order.isTest && refunds.length === 0 && (
                <p className="text-[13px] leading-[18px] text-ink-muted">
                  If you haven’t yet, refund {formatPaise(order.totalPaise)} in the Razorpay dashboard
                  {order.razorpayPaymentId && ` (payment ${order.razorpayPaymentId})`}. The returns policy promises it
                  within 7 working days.
                </p>
              )}
            </Section>
          ) : (
            <Section id="status-title" title="Status">
              <p className="text-[15px] leading-[22px] font-semibold text-danger">Not paid yet. Do not ship this order.</p>
            </Section>
          )}
        </div>

        <div className="flex flex-col lg:order-1">
          <Section id="customer-title" title="Customer">
            <div className="flex flex-col items-start">
              {order.userId ? (
                <Link
                  href={`/admin/customers/${order.userId}`}
                  className="inline-flex min-h-11 items-center text-[15px] leading-[22px] font-semibold underline underline-offset-4"
                >
                  {customerName}
                </Link>
              ) : (
                // Ordered without an account, so there is no customer page to open.
                <p className="flex min-h-11 flex-wrap items-center gap-x-2 text-[15px] leading-[22px]">
                  <span className="font-semibold">{customerName}</span>
                  <span className="text-ink-muted">Guest checkout</span>
                </p>
              )}
              <a href={mobileHref(order.shipPhone)} className="flex min-h-11 items-center gap-2.5 text-[15px] leading-[22px] tabular-nums">
                <Phone className="size-5 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
                {formatMobile(order.shipPhone)}
              </a>
              {chat && (
                <a
                  href={chat}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-11 items-center gap-2.5 text-[15px] leading-[22px]"
                >
                  <MessageCircle className="size-5 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
                  Message on WhatsApp
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              )}
              {email && (
                <a href={`mailto:${email}`} className="flex min-h-11 items-center gap-2.5 text-[15px] leading-[22px] break-all">
                  <Mail className="size-5 shrink-0 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
                  {email}
                </a>
              )}
              {emailed.length > 0 && (
                <p className="text-[13px] leading-[18px] text-ink-muted">
                  Emailed:{" "}
                  {emailed.map((row) => `${ORDER_EMAIL_LABEL[row.kind]} ${formatShortDate(row.updatedAt)}`).join(" · ")}
                </p>
              )}
              {whatsapp.length > 0 && (
                <ul className="flex flex-col gap-0.5 pt-1 text-[13px] leading-[18px] text-ink-muted">
                  {whatsapp.map((row) => (
                    <li key={row.id} className={cn(row.status === "failed" && "text-danger")}>
                      WhatsApp {WHATSAPP_MESSAGE_LABEL[row.kind].toLowerCase()} to {formatWaId(row.to)}: {row.status}{" "}
                      {formatShortDate(row.updatedAt)}
                      {row.status === "failed" && row.error && ` · ${row.error}`}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Section>

          <Section id="address-title" title="Shipping address">
            <address className="flex flex-col text-[15px] leading-[22px] not-italic select-all">
              <span>{order.shipName}</span>
              <span>{order.shipLine1}</span>
              {order.shipLine2 && <span>{order.shipLine2}</span>}
              <span>
                {order.shipCity}, {order.shipState} {order.shipPincode}
              </span>
            </address>
            <div className="flex">
              <CopyButton text={label} label="Copy address and mobile" />
            </div>
          </Section>

          <Section id="product-title" title={order.items.length === 1 ? "Product" : "Products"}>
            <ul className="flex flex-col gap-4">
              {order.items.map((item) => {
                const image = photos.get(item.productSlug) ?? productImage(item.productKind, item.productSlug);
                const regularPaise =
                  item.offer && item.offer.regularPricePaise > item.unitPricePaise ? item.offer.regularPricePaise : null;
                return (
                  <li key={item.id} className="flex flex-col gap-2">
                    <div className="flex items-start gap-3">
                      <span className="relative size-12 shrink-0 overflow-hidden rounded-sm bg-surface-sunken">
                        {image && <Image src={image} alt="" fill sizes="48px" className="object-contain p-1" />}
                      </span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="text-[15px] leading-[22px] font-semibold">{item.productName}</span>
                        <span className="text-[13px] leading-[18px] text-ink-muted tabular-nums">
                          Qty {item.quantity}
                          {item.quantity > 1 && ` × ${formatPaise(item.unitPricePaise)}`}
                        </span>
                        {item.offer && <LineOffer offer={item.offer} />}
                      </span>
                      <span className="flex shrink-0 items-baseline gap-2">
                        {regularPaise !== null && (
                          <span className="text-[13px] leading-[18px] whitespace-nowrap text-ink-muted tabular-nums">
                            <span className="sr-only">Regular price </span>
                            <s>{formatPaise(regularPaise * item.quantity)}</s>
                          </span>
                        )}
                        <span className="text-[15px] leading-[22px] font-semibold whitespace-nowrap tabular-nums">
                          {regularPaise !== null && <span className="sr-only">Paid </span>}
                          {formatPaise(item.lineTotalPaise)}
                        </span>
                      </span>
                    </div>
                    {item.options.length > 0 && (
                      <dl className="ml-15 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-[13px] leading-[18px]">
                        {item.options.map((option) => (
                          <div key={option.label} className="contents">
                            <dt className="text-ink-muted">{option.label}</dt>
                            <dd className={cn(option.label === "Engraving" && "font-bold tracking-[0.06em]")}>{option.value}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </li>
                );
              })}
            </ul>
            {/* With an offer the subtotal is at regular prices, so the rows add up to the total. */}
            <div className="flex flex-col gap-3 border-t border-border pt-3">
              {order.discountPaise > 0 && (
                <>
                  <TotalsRow label="Subtotal" amount={formatPaise(order.subtotalPaise + order.discountPaise)} />
                  <TotalsRow
                    label="Offers"
                    detail={
                      order.couponCode && (
                        <>
                          Coupon <span className="font-semibold tracking-[0.04em] text-foreground">{order.couponCode}</span>
                        </>
                      )
                    }
                    amount={`−${formatPaise(order.discountPaise)}`}
                  />
                </>
              )}
              {order.shippingPaise > 0 && <TotalsRow label="Delivery" amount={formatPaise(order.shippingPaise)} />}
              <div className="flex items-start justify-between gap-3">
                <span className="flex flex-col">
                  <span className="text-[15px] leading-[22px] font-semibold">Total</span>
                  <span className="text-[13px] leading-[18px] text-ink-muted">
                    {order.paidAt ? `Paid via Razorpay on ${formatOrderDate(order.paidAt)}` : "Not paid"}
                    {order.shippingPaise === 0 && " · Free delivery"}
                  </span>
                  {order.razorpayPaymentId && (
                    <span className="text-[13px] leading-[18px] break-all text-ink-muted">{order.razorpayPaymentId}</span>
                  )}
                </span>
                <span className="text-[15px] leading-[22px] font-bold whitespace-nowrap tabular-nums">
                  {formatPaise(order.totalPaise)}
                </span>
              </div>
            </div>
          </Section>
        </div>
      </div>

      {inFulfilment && <NextStepButton orderId={order.id} status={status} hasTracking={hasTracking} placement="bar" />}
    </main>
  );
}
