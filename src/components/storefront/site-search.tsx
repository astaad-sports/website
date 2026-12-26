"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type RefObject } from "react";
import { ArrowRight, Search, X } from "lucide-react";

import { useCatalogue } from "@/components/cart/catalogue-provider";
import { Input } from "@/components/ui/input";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { formatPrice } from "@/lib/format";
import { searchCatalogue, searchShortcuts } from "@/lib/search";
import { cn } from "@/lib/utils";

const PLACEHOLDER = "Search bats, gloves, helmets...";
const NONE = -1;

/**
 * The search's state, shared by the header field and the phone's sheet: what
 * is typed, the products it finds, and the highlighted one. Focus stays in
 * the field while the arrow keys move the highlight through the list (the
 * ARIA combobox pattern). `first` is where the highlight starts.
 */
function useProductSearch(first: number) {
  const catalogue = useCatalogue();
  const id = useId();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(first);
  const results = useMemo(() => searchCatalogue(catalogue, query), [catalogue, query]);
  const optionId = (index: number) => `${id}-option-${index}`;

  return {
    query,
    results,
    active,
    setActive,
    listId: `${id}-list`,
    optionId,
    type(value: string) {
      setQuery(value);
      setActive(first);
    },
    /** Up and down go round the ends of the list. */
    move(step: 1 | -1) {
      if (!results.length) return;
      const from = active === NONE && step === -1 ? 0 : active;
      const next = (from + step + results.length) % results.length;
      setActive(next);
      document.getElementById(optionId(next))?.scrollIntoView({ block: "nearest" });
    },
    /** Follows the highlighted product's link. False when nothing is highlighted. */
    openActive(): boolean {
      const option = active === NONE ? null : document.getElementById(optionId(active));
      option?.click();
      return option !== null;
    },
  };
}

type ProductSearch = ReturnType<typeof useProductSearch>;

/** The pill on the black bar: the icon, the field and, once something is typed, a button to clear it. */
function SearchField({
  search,
  open,
  inputRef,
  onSubmit,
  onKeyDown,
  onOpen,
  inputClassName,
}: {
  search: ProductSearch;
  /** Whether the results are on screen. */
  open: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  onSubmit: () => void;
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
  onOpen?: () => void;
  inputClassName?: string;
}) {
  const listed = open && search.results.length > 0;

  function submit(event: FormEvent) {
    event.preventDefault();
    onSubmit();
  }

  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    // Mid-word in an input method, the keys choose its suggestions.
    if (event.nativeEvent.isComposing) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (open) search.move(event.key === "ArrowDown" ? 1 : -1);
      else onOpen?.();
    }
    onKeyDown?.(event);
  }

  return (
    // Before the page's script is ready, Enter goes to the shop.
    <form action="/shop" role="search" aria-label="Products" onSubmit={submit} className="min-w-0 flex-1">
      <div className="flex h-11 w-full items-center rounded-full bg-surface-dark-raised pr-1 text-on-dark-subtle focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand-yellow">
        <label className="flex h-full min-w-0 flex-1 cursor-text items-center gap-3 pl-[18px]">
          <Search className="size-[18px] shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <Input
            ref={inputRef}
            type="search"
            role="combobox"
            aria-label="Search products"
            aria-autocomplete="list"
            aria-expanded={listed}
            aria-controls={listed ? search.listId : undefined}
            aria-activedescendant={listed && search.active !== NONE ? search.optionId(search.active) : undefined}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="search"
            placeholder={PLACEHOLDER}
            value={search.query}
            onChange={(event) => {
              search.type(event.target.value);
              onOpen?.();
            }}
            onFocus={onOpen}
            onClick={onOpen}
            onKeyDown={keyDown}
            className={cn(
              "h-auto flex-1 rounded-none border-0 bg-transparent px-0 py-0 text-sm leading-5 text-on-dark placeholder:text-on-dark-subtle focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden",
              inputClassName
            )}
          />
        </label>
        {search.query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              search.type("");
              inputRef.current?.focus();
            }}
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-on-dark-subtle hover:text-on-dark focus-visible:outline-2 focus-visible:outline-brand-yellow"
          >
            <X className="size-4" strokeWidth={2} aria-hidden="true" />
          </button>
        )}
      </div>
    </form>
  );
}

/** Links to the shop's categories and bat ranges, for a search not begun or one that found nothing. */
function Shortcuts({ title, onPick }: { title: string; onPick: () => void }) {
  const catalogue = useCatalogue();
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[13px] leading-[18px] font-semibold text-ink-muted">{title}</p>
      <ul className="flex flex-wrap gap-2">
        {searchShortcuts(catalogue).map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              onClick={onPick}
              className="flex min-h-11 items-center rounded-xs border border-border bg-surface-raised px-4 text-sm font-semibold transition-colors hover:border-border-strong"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** What was typed, answered: the products found, or that there are none and where to look instead. */
function SearchResults({ search, onPick }: { search: ProductSearch; onPick: () => void }) {
  const { results, active } = search;
  const typed = search.query.trim();

  if (!results.length) {
    return (
      <div className="flex flex-col gap-5 p-4">
        <div className="flex flex-col gap-1">
          <p className="text-base leading-[22px] font-semibold break-words">Nothing found for “{typed}”</p>
          <p className="text-sm leading-5 text-ink-muted">Check the spelling, or try a bat’s name, a willow or a grade.</p>
        </div>
        <Shortcuts title="Browse the shop" onPick={onPick} />
        <Link
          href="/shop"
          onClick={onPick}
          className="flex min-h-11 items-center gap-2 self-start text-sm font-semibold underline-offset-4 hover:underline"
        >
          See everything
          <ArrowRight className="size-4" strokeWidth={2} aria-hidden="true" />
        </Link>
      </div>
    );
  }

  return (
    <div id={search.listId} role="listbox" aria-label="Products found" className="flex flex-col p-2">
      {results.map((result, index) => (
        <Link
          key={result.id}
          id={search.optionId(index)}
          role="option"
          aria-selected={index === active}
          // The arrow keys reach it from the field, so Tab goes past the list.
          tabIndex={-1}
          href={result.href}
          onClick={onPick}
          onMouseMove={() => index !== active && search.setActive(index)}
          className="flex scroll-my-2 items-center gap-3 rounded-xs p-2 aria-selected:bg-surface-sunken aria-selected:shadow-[inset_3px_0_0_var(--brand-yellow)]"
        >
          <span className="flex size-16 shrink-0 items-center justify-center rounded-xs bg-surface-sunken">
            <Image
              src={result.image}
              alt=""
              width={56}
              height={56}
              sizes="56px"
              className="size-14 object-contain"
            />
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[15px] leading-5 font-semibold">{result.name}</span>
            <span className="text-[13px] leading-[18px] text-ink-muted">{result.note}</span>
          </span>
          <span className="flex shrink-0 flex-col items-end">
            <span className="text-[15px] leading-5 font-bold whitespace-nowrap">{formatPrice(result.price)}</span>
            {result.soldOut && <span className="text-[13px] leading-[18px] text-ink-muted">Out of stock</span>}
          </span>
        </Link>
      ))}
    </div>
  );
}

/** Tells a screen reader how many products were found as the search is typed. */
function SearchStatus({ search }: { search: ProductSearch }) {
  const count = search.results.length;
  const found = count ? `${count} ${count === 1 ? "product" : "products"} found` : "Nothing found";
  return (
    <p role="status" className="sr-only">
      {search.query.trim() ? found : ""}
    </p>
  );
}

/**
 * The desktop header's search: results drop down under the field as it is
 * typed in, the best match highlighted, so Enter opens it. Escape closes the
 * list, then clears the field.
 */
export function HeaderSearch({ className }: { className?: string }) {
  const search = useProductSearch(0);
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const shown = open && search.query.trim() !== "";

  function close() {
    setOpen(false);
    search.type("");
    input.current?.blur();
  }

  return (
    <div
      className={cn("relative", className)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        if (shown) {
          // From a link in the panel, back to the field before the panel goes.
          input.current?.focus();
          setOpen(false);
        } else {
          search.type("");
        }
      }}
    >
      <SearchField
        search={search}
        open={shown}
        inputRef={input}
        onOpen={() => setOpen(true)}
        onSubmit={() => {
          if (shown) search.openActive();
          else setOpen(true);
        }}
      />
      <SearchStatus search={search} />
      {shown && (
        <div
          // Keeps the focus in the field: Safari doesn't focus a clicked link, and the blur would close the panel first.
          onMouseDown={(event) => event.preventDefault()}
          className="absolute top-full right-0 z-50 mt-2 max-h-[min(520px,calc(100dvh-120px))] w-full min-w-[400px] overflow-y-auto overscroll-contain rounded-xs border border-border bg-surface-raised text-foreground shadow-float"
        >
          <SearchResults search={search} onPick={close} />
        </div>
      )}
    </div>
  );
}

/**
 * The phone's search: an icon in the header that opens a full-screen sheet
 * with the field at the top, the shop's categories until something is typed,
 * then the products. The keyboard's Search key puts the keyboard away so the
 * results can be seen, unless the arrow keys have highlighted one.
 */
export function SearchSheet({ className, iconClassName }: { className?: string; iconClassName?: string }) {
  const search = useProductSearch(NONE);
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const typed = search.query.trim() !== "";

  function toggle(next: boolean) {
    setOpen(next);
    if (next) search.type("");
  }

  return (
    <Sheet open={open} onOpenChange={toggle}>
      <SheetTrigger aria-label="Search" className={className}>
        <Search className={iconClassName} strokeWidth={1.5} aria-hidden="true" />
      </SheetTrigger>
      <SheetContent
        side="top"
        showCloseButton={false}
        initialFocus={input}
        className="gap-0 text-foreground data-[side=top]:h-dvh data-[side=top]:border-b-0"
      >
        <SheetTitle className="sr-only">Search</SheetTitle>
        <div className="flex h-16 shrink-0 items-center gap-1 bg-surface-dark pr-1 pl-4 text-on-dark">
          <SearchField
            search={search}
            open={typed}
            inputRef={input}
            onSubmit={() => {
              if (!search.openActive()) input.current?.blur();
            }}
            // 16px, or iPhones zoom the page in on the field.
            inputClassName="text-base"
          />
          <SheetClose
            data-slot="search-close"
            className="flex h-11 shrink-0 items-center rounded-xs px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-brand-yellow"
          >
            Close
          </SheetClose>
        </div>
        <SearchStatus search={search} />
        <div
          // Scrolling the results puts the phone's keyboard away.
          onTouchMove={() => input.current?.blur()}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]"
        >
          {typed ? (
            <SearchResults search={search} onPick={() => setOpen(false)} />
          ) : (
            <div className="p-4">
              <Shortcuts title="Browse the shop" onPick={() => setOpen(false)} />
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
