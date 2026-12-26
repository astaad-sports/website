import Link from "next/link";
import { Menu, Truck, User } from "lucide-react";

import { Crest } from "@/components/astaad";
import { CartLink } from "@/components/cart/cart-link";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { PartyLights } from "@/components/new-year/party-lights";
import { WishlistLink, WishlistMenuLink } from "@/components/wishlist/wishlist-link";
import { STORE_CATEGORIES } from "@/lib/catalogue";
import { cn } from "@/lib/utils";

import { OffersMenuItem, OffersNavLink, SiteOfferBar } from "./offer-bar";
import { HeaderSearch, SearchSheet } from "./site-search";

const ACTION_ICON = "size-[22px]";
const ACTION_LINK =
  "relative flex size-11 items-center justify-center rounded-full text-on-dark transition-colors hover:bg-surface-dark-raised";

function HeaderAction({
  href,
  label,
  icon: Icon,
  className,
}: {
  href: string;
  label: string;
  icon: typeof Truck;
  className?: string;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      className={cn(ACTION_LINK, className)}
    >
      <Icon className={ACTION_ICON} strokeWidth={1.5} aria-hidden="true" />
    </Link>
  );
}

/**
 * The 72px black storefront header: crest, the five category links, the
 * product search, then account, wishlist and cart. On small screens the links
 * move into a Sheet behind a menu button, the crest sits in the centre and
 * the search opens from an icon beside the cart. `sticky`
 * keeps the bar at the top of the screen on phones (below md) as the page scrolls.
 * While an offer is announced, the yellow offer bar sits above it (and
 * scrolls away), and "Offers" joins the links. Around New Year a string of
 * lights hangs from it; `lights={false}` keeps them off product photos and the checkout.
 */
export function SiteHeader({
  activeHref,
  sticky,
  lights = true,
}: {
  activeHref?: string;
  sticky?: boolean;
  lights?: boolean;
}) {
  const links = STORE_CATEGORIES.map((category) => ({
    label: category.name,
    href: category.href,
  }));

  return (
    <>
      <SiteOfferBar />
      <header
        className={cn(
          "border-b border-surface-dark-raised bg-surface-dark text-on-dark",
          sticky && "sticky top-0 z-40 md:static"
        )}
      >
        <div className="site-shell flex h-14 items-center gap-4 lg:h-[72px] lg:gap-10">
          {/* The two sides share the room equally, so the crest stays in the centre. */}
          <div className="flex flex-1 lg:hidden">
            <Sheet>
              <SheetTrigger
                aria-label="Open menu"
                className="flex size-11 items-center justify-center rounded-full text-on-dark hover:bg-surface-dark-raised"
              >
                <Menu className={ACTION_ICON} strokeWidth={1.5} aria-hidden="true" />
              </SheetTrigger>
              <SheetContent
                side="left"
                className="w-4/5 border-border-on-dark bg-surface-dark text-on-dark [&_[data-slot=sheet-close]]:text-on-dark [&_[data-slot=sheet-close]]:hover:bg-surface-dark-raised"
              >
                <SheetHeader className="border-b border-border-on-dark">
                  <SheetTitle className="sr-only">Menu</SheetTitle>
                  <Crest size={40} className="self-start" />
                </SheetHeader>
                <nav aria-label="Shop">
                  <ul className="flex flex-col">
                    {links.map((link) => (
                      <li key={link.href}>
                        {/* Closes the menu too: a link to the page you are on would otherwise leave it open. */}
                        <SheetClose
                          data-slot="sheet-link"
                          nativeButton={false}
                          render={
                            <Link
                              href={link.href}
                              aria-current={link.href === activeHref ? "page" : undefined}
                              className="flex min-h-11 items-center px-4 text-sm leading-5 font-semibold text-on-dark aria-[current=page]:text-brand-yellow"
                            />
                          }
                        >
                          {link.label}
                        </SheetClose>
                      </li>
                    ))}
                    <OffersMenuItem active={activeHref === "/offers"} />
                  </ul>
                </nav>
                <div className="mt-auto flex flex-col border-t border-border-on-dark">
                  <Link href="/account" className="flex min-h-11 items-center gap-3 px-4 text-sm font-semibold">
                    <User className="size-5" strokeWidth={1.5} aria-hidden="true" />
                    Account
                  </Link>
                  <WishlistMenuLink className="flex min-h-11 items-center gap-3 px-4 text-sm font-semibold" />
                </div>
              </SheetContent>
            </Sheet>
          </div>

          <Link
            href="/"
            aria-label="Astaad Sports home"
            className="flex h-12 shrink-0 items-center"
          >
            <Crest size={46} priority className="h-10! lg:h-[46px]!" />
          </Link>

          <nav aria-label="Shop" className="hidden items-center gap-7 lg:flex">
            {links.map((link) => {
              const active = link.href === activeHref;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "text-[13px] leading-5 font-semibold tracking-[0.02em] whitespace-nowrap text-on-dark-muted transition-colors hover:text-brand-yellow",
                    active && "border-b-2 border-brand-yellow pb-0.5 text-brand-yellow"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
            <OffersNavLink
              active={activeHref === "/offers"}
              className={cn(
                "text-[13px] leading-5 font-semibold tracking-[0.02em] whitespace-nowrap text-brand-yellow transition-colors hover:text-on-dark",
                activeHref === "/offers" && "border-b-2 border-brand-yellow pb-0.5"
              )}
            />
          </nav>

          <HeaderSearch className="ml-auto hidden w-full max-w-[440px] lg:block" />

          <div className="flex flex-1 items-center justify-end gap-1 lg:flex-none">
            <SearchSheet className={cn(ACTION_LINK, "lg:hidden")} iconClassName={ACTION_ICON} />
            <HeaderAction href="/account" label="Account" icon={User} className="hidden lg:flex" />
            <WishlistLink className={cn(ACTION_LINK, "hidden lg:flex")} iconClassName={ACTION_ICON} />
            <CartLink className={ACTION_LINK} iconClassName={ACTION_ICON} />
          </div>
        </div>
      </header>
      {lights && <PartyLights />}
    </>
  );
}
