import Image from "next/image";

import { cn } from "@/lib/utils";

// Each label's line ends on the bat, `reach` px right of the column's centre
// (negative is left), at `top` px down the 330px drawing. The bat stands 300px
// tall, centred and turned 12°, so its edge moves left as it goes down.
const POINTERS: { label: string; side: "left" | "right"; top: number; reach: number }[] = [
  { label: "Handle", side: "left", top: 36, reach: 28 },
  { label: "Weight", side: "right", top: 104, reach: 20 },
  { label: "Profile", side: "left", top: 172, reach: -23 },
  { label: "Engraving", side: "right", top: 240, reach: 2 },
];

/** Phones: a bat (its straight cut-out, `src`) turned in its glow, four of its choices pointed out beside it. Decorative. */
export function PointedBat({ src }: { src: string }) {
  return (
    <div aria-hidden="true" className="relative h-[330px] w-full">
      <div className="absolute top-2 left-1/2 size-[300px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(254,197,2,0.26)_0%,rgba(254,197,2,0)_68%)]" />
      <Image
        src={src}
        alt=""
        width={42}
        height={300}
        sizes="48px"
        className="absolute top-[15px] left-[calc(50%-21px)] h-[300px] w-[42px] rotate-12 object-contain drop-shadow-[0_28px_32px_rgba(0,0,0,0.75)]"
      />
      {POINTERS.map((pointer) => (
        <div
          key={pointer.label}
          className={cn("absolute flex -translate-y-1/2 items-center", pointer.side === "right" && "flex-row-reverse")}
          style={
            pointer.side === "left"
              ? { top: pointer.top, left: 0, right: `calc(50% - ${pointer.reach}px)` }
              : { top: pointer.top, right: 0, left: `calc(50% + ${pointer.reach}px)` }
          }
        >
          <span className="flex h-8 shrink-0 items-center rounded-full border border-border-on-dark bg-surface-dark-raised px-3 text-xs leading-4 font-semibold">
            {pointer.label}
          </span>
          <span className="h-px flex-1 bg-brand-yellow/60" />
          <span className="size-[7px] shrink-0 rounded-full bg-brand-yellow" />
        </div>
      ))}
    </div>
  );
}
