import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { KitCard, KitMiniCard } from "./kit-card";
import type { KitTile } from "./kit-tiles";
import { SectionHeading } from "./section-heading";

/** "Complete your kit" — four tiles that pair with what the player is looking at (two to a row on phones); nothing while there are none. */
export function CompleteYourKit({
  eyebrow,
  items,
  href = "/shop",
}: {
  eyebrow: string;
  items: KitTile[];
  href?: string;
}) {
  if (items.length === 0) return null;
  return (
    <section
      aria-labelledby="kit-title"
      className="site-shell flex flex-col gap-8 pt-16 pb-16 max-md:gap-5 max-md:py-10 md:pt-[72px] xl:h-[600px] xl:pb-0"
    >
      <SectionHeading
        id="kit-title"
        face="display"
        compact
        plainOnPhones
        titleClassName="md:text-[48px]"
        eyebrow={eyebrow}
        title="Complete your kit"
        aside={
          <Link
            href={href}
            className="inline-flex items-center gap-2 self-start border-b-2 border-brand-yellow py-2 max-md:hidden text-sm leading-5 font-bold tracking-[0.08em] uppercase transition-colors hover:text-ink-muted md:self-auto"
          >
            Shop all gear
            <ArrowRight className="size-4" strokeWidth={2.2} aria-hidden="true" />
          </Link>
        }
      />
      <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:hidden">
        {items.map((item) => (
          <KitMiniCard key={item.slug} {...item} className="w-auto min-w-0" />
        ))}
      </div>
      <Link
        href={href}
        className="flex h-12 items-center justify-center rounded-xs border border-border-strong text-[15px] font-bold md:hidden"
      >
        Shop all gear
      </Link>
      <div className="grid gap-6 max-md:hidden sm:grid-cols-2 xl:grid-cols-4">
        {items.map((item) => (
          <KitCard key={item.slug} {...item} eyebrow={item.category} height={380} />
        ))}
      </div>
    </section>
  );
}
