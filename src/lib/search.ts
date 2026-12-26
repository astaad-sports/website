// The header's product search: matches what is typed against the public
// catalogue the browser already holds. Pure and client-safe.
import { BAT_RANGES, STORE_CATEGORIES, gearHref } from "@/lib/catalogue";
import {
  batsInSubcategory,
  categoryName,
  gearInCategory,
  subcategoryName,
  type StoreBat,
  type StoreCatalogue,
  type StoreGear,
} from "@/lib/products/model";
import { batAlt, gearAlt } from "@/lib/seo/titles";

/** A product found, as its row in the results shows it. */
export interface SearchResult {
  id: string;
  slug: string;
  name: string;
  /** The line under the name: a bat's willow grade (or range), a gear product's category. */
  note: string;
  price: number;
  href: string;
  image: string;
  alt: string;
  soldOut: boolean;
}

/** "G.O.A.T" → ["goat"], "Grade 1+ Players" → ["grade", "1+", "players"]: a grade's plus is part of it. */
function words(text: string): string[] {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f.'’]/g, "")
    .toLowerCase()
    .split(/[^a-z0-9+]+/)
    .filter((word) => /[a-z0-9]/.test(word));
}

/** "gloves" → "glove"; a word with no plural "s" comes back as it is. */
function singular(word: string): string {
  return /[^s]s$/.test(word) && word.length > 3 ? word.slice(0, -1) : word;
}

/** Shorter endings ("s", "ts") would match half the shop. */
const SHORTEST_ENDING = 3;

/**
 * How well one typed word matches one of a product's: the whole word in
 * either number, its beginning, or its ending ("bag" in "kitbag"). A plural
 * is a finished word, so "bats" is not the beginning of "batting".
 */
function wordScore(typed: string, word: string): number {
  if (singular(typed) === singular(word)) return 3;
  if (word.startsWith(typed)) return 2;
  if (typed.length >= SHORTEST_ENDING && singular(word).endsWith(singular(typed))) return 1;
  return 0;
}

const best = (typed: string, among: string[]) => Math.max(0, ...among.map((word) => wordScore(typed, word)));

/** A word found whole in the name; the most one word can score. */
const WHOLE_IN_NAME = 6;

/**
 * How well a product answers the search, or 0 when a typed word is nowhere on
 * it. How much of a word matched counts first, then finding it in the name.
 * The name with its spaces elsewhere counts too: "weaponx" for Weapon X, and
 * "g o a t" for G.O.A.T, ahead of bats with words that begin with those letters.
 */
function productScore(typed: string[], name: string, about: string[]): number {
  const nameWords = words(name);
  const otherWords = about.flatMap(words);
  const scores = typed.map((word) => Math.max(best(word, nameWords) * 2, best(word, otherWords) * 2 - 1, 0));
  const total = scores.includes(0) ? 0 : scores.reduce((sum, score) => sum + score, 0);
  const spelled = nameWords.join("").startsWith(typed.join(""));
  if (!spelled) return total;
  return typed.length > 1 ? typed.length * WHOLE_IN_NAME + 1 : Math.max(total, 1);
}

// On every product, so that "astaad goat" and "cricket pads" find something.
const ON_EVERYTHING = "Astaad cricket";

function batResult(bat: StoreBat): SearchResult {
  return {
    id: bat.id,
    slug: bat.slug,
    name: bat.name,
    note: bat.grade,
    price: bat.price,
    href: `/bats/${bat.slug}`,
    image: bat.images[0],
    alt: batAlt(bat),
    soldOut: bat.soldOut,
  };
}

function gearResult(product: StoreGear): SearchResult {
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    note: product.category,
    price: product.price,
    href: gearHref(product),
    image: product.images[0],
    alt: gearAlt(product),
    soldOut: product.soldOut,
  };
}

/**
 * The products matching every word of `query` in their name, category, willow
 * range or grade, best match first and otherwise in the shop's order. Nothing
 * for an empty search.
 */
export function searchCatalogue(catalogue: StoreCatalogue, query: string): SearchResult[] {
  const typed = words(query);
  if (typed.length === 0) return [];
  return [
    ...catalogue.bats.map((bat) => ({
      result: batResult(bat),
      about: [categoryName("bats"), subcategoryName(bat.subcategory) ?? "", bat.grade, ON_EVERYTHING],
    })),
    ...catalogue.gear.map((product) => ({
      result: gearResult(product),
      about: [categoryName(product.categorySlug), product.category, ON_EVERYTHING],
    })),
  ]
    .map(({ result, about }) => ({ result, score: productScore(typed, result.name, about) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ result }) => result);
}

/**
 * The shop's pages to offer before anything is typed and when nothing
 * matches: each category and bat range with something on sale.
 */
export function searchShortcuts(catalogue: StoreCatalogue): { label: string; href: string }[] {
  const ranges = BAT_RANGES.filter((range) => batsInSubcategory(catalogue, range.slug).length > 0);
  return STORE_CATEGORIES.flatMap((category) => {
    const bats = category.kind === "bats";
    const count = bats ? catalogue.bats.length : gearInCategory(catalogue, category.slug).length;
    if (count === 0) return [];
    return [category, ...(bats ? ranges : [])].map(({ name, href }) => ({ label: name, href }));
  });
}
