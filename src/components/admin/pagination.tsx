// The foot of a long admin list: which rows are shown, and the other pages.
// No hooks of its own, so server pages use it.
import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Ellipsis } from "lucide-react";

import { pageNumbers, type PageInfo } from "@/lib/pagination";
import { cn } from "@/lib/utils";

import { LinkPending } from "./link-pending";

const STEP = "inline-flex min-h-11 items-center gap-1 rounded-sm bg-surface-sunken px-3 text-sm leading-5 font-semibold";

/** Previous or Next; greyed out, and not a link, where there is no such page. */
function Step({ href, children }: { href: string | null; children: ReactNode }) {
  if (!href) {
    return (
      <span aria-disabled="true" className={cn(STEP, "text-ink-subtle")}>
        {children}
      </span>
    );
  }
  return (
    <Link href={href} className={cn(STEP, "transition-colors hover:bg-border")}>
      <LinkPending className="gap-1">{children}</LinkPending>
    </Link>
  );
}

/**
 * "26–50 of 160 orders" with Previous, page numbers and Next. Phones show
 * "2 of 7" in place of the numbers. A list that fits on one page shows
 * nothing: its count is already at the top.
 */
export function Pagination({ info, noun, hrefFor }: { info: PageInfo; noun: string; hrefFor: (page: number) => string }) {
  const { page, pages, from, to, total } = info;
  if (pages <= 1) return null;
  return (
    <nav aria-label={`Pages of ${noun}`} className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <p className="text-center text-[13px] leading-[18px] text-ink-muted tabular-nums">
        {from}–{to} of {total} {noun}
      </p>
      <div className="flex items-center justify-between gap-1.5">
        <Step href={page > 1 ? hrefFor(page - 1) : null}>
          <ChevronLeft className="size-4" strokeWidth={2} aria-hidden="true" />
          Previous
        </Step>
        <span className="text-sm leading-5 font-semibold tabular-nums lg:hidden">
          <span className="sr-only">Page </span>
          {page} of {pages}
        </span>
        <ol className="hidden items-center gap-1 lg:flex">
          {pageNumbers(page, pages).map((entry, index) => (
            <li key={entry === "gap" ? `gap-${index}` : entry}>
              {entry === "gap" ? (
                <span className="flex size-11 items-center justify-center text-ink-subtle">
                  <Ellipsis className="size-4" aria-hidden="true" />
                  <span className="sr-only">More pages</span>
                </span>
              ) : (
                <Link
                  href={hrefFor(entry)}
                  aria-label={`Page ${entry}`}
                  aria-current={entry === page ? "page" : undefined}
                  className={cn(
                    "flex h-11 min-w-11 items-center justify-center rounded-sm px-2 text-sm leading-5 font-semibold tabular-nums transition-colors",
                    entry === page ? "bg-brand-yellow text-on-yellow" : "hover:bg-surface-sunken"
                  )}
                >
                  <LinkPending>{entry}</LinkPending>
                </Link>
              )}
            </li>
          ))}
        </ol>
        <Step href={page < pages ? hrefFor(page + 1) : null}>
          Next
          <ChevronRight className="size-4" strokeWidth={2} aria-hidden="true" />
        </Step>
      </div>
    </nav>
  );
}
