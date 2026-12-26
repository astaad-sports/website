"use client";

import type { ReactNode } from "react";
import { useLinkStatus } from "next/link";

import { cn } from "@/lib/utils";

/**
 * A link's label that pulses while its page loads. Changing only the filter
 * or page keeps the list on screen, so without it a tap seems to do nothing.
 */
export function LinkPending({ children, className }: { children: ReactNode; className?: string }) {
  const { pending } = useLinkStatus();
  return (
    <span className={cn("inline-flex items-center gap-1.5", pending && "animate-pulse motion-reduce:animate-none motion-reduce:opacity-60", className)}>
      {children}
    </span>
  );
}
