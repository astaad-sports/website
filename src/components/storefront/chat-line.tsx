import { whatsappHref } from "@/lib/format";

import { WhatsAppGlyph } from "./whatsapp-glyph";

/**
 * The phone's way to ask before buying, on a product page: a line of its own
 * in place of the floating WhatsApp button, which would cover the price (see
 * `data-chat-link` in globals.css). Below md only; nothing without a support mobile.
 */
export function ChatLine({ phone, question }: { phone: string | null; question: string }) {
  const href = phone ? whatsappHref(phone) : null;
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      data-chat-link
      className="order-2 flex min-h-12 items-center gap-3 rounded-xs bg-surface-sunken px-4 text-sm leading-5 md:hidden"
    >
      <WhatsAppGlyph className="size-5 shrink-0" />
      <span className="min-w-0 flex-1">{question}</span>
      <span className="font-bold underline underline-offset-[3px]">Ask us</span>
    </a>
  );
}
