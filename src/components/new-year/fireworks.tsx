"use client";

import { useEffect, useRef } from "react";

import { MOTION_OK } from "@/components/motion/gsap";
import { cn } from "@/lib/utils";

/** Sent by the scoreboard as its last tin turns to 7: every sky on screen answers with a volley. */
export const MIDNIGHT_EVENT = "astaad-new-year";

/** Brand gold and yellow, white, and now and then the red of a cricket ball. */
const COLOURS = ["#fec502", "#dfba40", "#fff3c4", "#fec502", "#e0503a"];

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Seconds lived, and to live. */
  age: number;
  life: number;
  size: number;
  colour: string;
}

/** How many bursts open the show, and the seconds between them once it settles. */
const OPENING = 4;
const REST = 1.9;

/**
 * Gold fireworks on a canvas that fills its parent. Drawn only while it is on
 * screen in the tab being looked at, and never for visitors who ask for less
 * motion: they see the page without it.
 */
export function Fireworks({ className }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;

    const motion = window.matchMedia(MOTION_OK);
    let width = 0;
    let height = 0;
    let sparks: Spark[] = [];
    let onScreen = false;
    let frame = 0;
    let last = 0;
    let wait = 0.5;
    let fired = 0;

    function burst() {
      // Kept to the sky: the upper half, clear of the edges.
      const x = width * (0.12 + Math.random() * 0.76);
      const y = height * (0.08 + Math.random() * 0.38);
      const reach = Math.min(width, 560) * (0.26 + Math.random() * 0.16);
      const colour = COLOURS[Math.floor(Math.random() * COLOURS.length)];
      const count = 56;
      for (let index = 0; index < count; index++) {
        const angle = (index / count) * Math.PI * 2 + Math.random() * 0.1;
        const speed = reach * (0.75 + Math.random() * 0.5);
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          age: 0,
          life: 1.1 + Math.random() * 0.7,
          size: 1.5 + Math.random() * 1.1,
          colour: index % 6 === 0 ? "#fff3c4" : colour,
        });
      }
    }

    function draw(time: number) {
      const step = Math.min(0.05, (time - last) / 1000 || 0);
      last = time;
      wait -= step;
      if (wait <= 0) {
        burst();
        fired += 1;
        wait = fired < OPENING ? 0.45 : REST * (0.7 + Math.random() * 0.6);
      }

      context!.clearRect(0, 0, width, height);
      context!.lineCap = "round";
      sparks = sparks.filter((spark) => (spark.age += step) < spark.life);
      for (const spark of sparks) {
        // The air slows a spark, then it falls.
        const drag = Math.exp(-2.4 * step);
        spark.vx *= drag;
        spark.vy = spark.vy * drag + 46 * step;
        spark.x += spark.vx * step;
        spark.y += spark.vy * step;
        context!.globalAlpha = Math.min(1, (1 - spark.age / spark.life) * 1.5);
        context!.strokeStyle = spark.colour;
        context!.lineWidth = spark.size;
        context!.beginPath();
        context!.moveTo(spark.x - spark.vx * 0.1, spark.y - spark.vy * 0.1);
        context!.lineTo(spark.x, spark.y);
        context!.stroke();
      }
      context!.globalAlpha = 1;
      frame = window.requestAnimationFrame(draw);
    }

    function update() {
      const run = onScreen && width > 0 && !document.hidden && motion.matches;
      if (run && !frame) {
        last = performance.now();
        frame = window.requestAnimationFrame(draw);
      } else if (!run && frame) {
        window.cancelAnimationFrame(frame);
        frame = 0;
        sparks = [];
        context!.clearRect(0, 0, width, height);
      }
    }

    const resize = new ResizeObserver(([entry]) => {
      width = entry.contentRect.width;
      height = entry.contentRect.height;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      element.width = Math.round(width * ratio);
      element.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      update();
    });
    const seen = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      update();
    });
    function volley() {
      fired = -OPENING;
      wait = 0;
    }

    resize.observe(element);
    seen.observe(element);
    motion.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    window.addEventListener(MIDNIGHT_EVENT, volley);
    return () => {
      window.cancelAnimationFrame(frame);
      resize.disconnect();
      seen.disconnect();
      motion.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener(MIDNIGHT_EVENT, volley);
    };
  }, []);

  return <canvas ref={canvas} aria-hidden="true" className={cn("pointer-events-none absolute inset-0 size-full", className)} />;
}
