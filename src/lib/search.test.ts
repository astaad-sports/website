import { describe, expect, test } from "bun:test";

import { seedProductRows, toStoreCatalogue, type ProductWithImages, type StoreCatalogue } from "@/lib/products/model";

import { searchCatalogue, searchShortcuts } from "./search";

const seeds = seedProductRows();
const bat = seeds.find((row) => row.slug === "run-machine")!;

/** The seeded catalogue with a Kashmir willow and a tennis bat, which have no grade of their own. */
const rows: ProductWithImages[] = [
  ...seeds,
  { ...bat, id: "k", slug: "weapon-x", name: "Weapon X", subcategory: "kashmir-willow", grade: null, sortOrder: 90 },
  { ...bat, id: "t", slug: "scoop-master", name: "Scoop Master", subcategory: "tennis-bats", grade: null, sortOrder: 91 },
];
const catalogue: StoreCatalogue = toStoreCatalogue(rows);
const ALL_BATS = catalogue.bats.map((product) => product.slug);

const found = (query: string, from = catalogue) => searchCatalogue(from, query).map((result) => result.slug);

describe("what a search matches", () => {
  test("a product's name, from its first letters and in any case", () => {
    expect(found("godf")).toEqual(["the-godfather"]);
    expect(found("  RUN machine ")).toEqual(["run-machine"]);
  });

  test("a name with dots in it, typed with or without them", () => {
    expect(found("goat")).toEqual(["goat"]);
    expect(found("G.O.A.T")).toEqual(["goat"]);
    // One letter at a time also starts words on other bats ("Grade", "One", "Astaad", "Top"): the name comes first.
    expect(found("g o a t")[0]).toBe("goat");
  });

  test("a name of two words typed as one", () => {
    expect(found("weaponx")).toEqual(["weapon-x"]);
  });

  test("a category, singular or plural", () => {
    const helmets = ["club-cricket-helmet", "pro-cricket-helmet", "elite-cricket-helmet"];
    expect(found("helmets")).toEqual(helmets);
    expect(found("helmet")).toEqual(helmets);
    expect(found("glove")).toEqual(found("batting gloves"));
    expect(found("glove")).toHaveLength(3);
  });

  test("a kitbag, typed as one word, two words or just a bag", () => {
    expect(found("kitbag")).toHaveLength(3);
    expect(found("kit bag")).toEqual(found("kitbag"));
    expect(found("bags")).toEqual(found("kitbag"));
  });

  test("a willow range", () => {
    expect(found("kashmir")).toEqual(["weapon-x"]);
    expect(found("tennis bat")).toEqual(["scoop-master"]);
    expect(found("english willow")).toHaveLength(6);
  });

  test("a grade", () => {
    expect(found("grade 3")).toEqual(["combat-pro"]);
    expect(found("grade 1+")).toEqual(["the-godfather", "legacy-one"]);
  });

  test("every word has to match, whichever field it is in", () => {
    expect(found("pro gloves")).toEqual(["pro-batting-gloves"]);
    expect(found("kashmir gloves")).toEqual([]);
  });

  test("the shop's own name and \"cricket\" don't rule anything out", () => {
    expect(found("astaad goat")).toEqual(["goat"]);
    expect(found("cricket pads")).toEqual(found("pads"));
  });

  test("nothing typed, or only punctuation, finds nothing", () => {
    expect(found("")).toEqual([]);
    expect(found("   ")).toEqual([]);
    expect(found("...")).toEqual([]);
  });
});

describe("the order of the results", () => {
  test("\"bats\" is the bats alone, not batting gloves and pads", () => {
    expect(found("bats")).toEqual(ALL_BATS);
  });

  test("\"bat\", which may become \"batting\", puts the bats first", () => {
    expect(found("bat").slice(0, ALL_BATS.length)).toEqual(ALL_BATS);
    expect(found("bat")).toContain("pro-batting-pads");
  });

  test("the grade typed comes before the one that only starts with it", () => {
    expect(found("grade 1")).toEqual(["goat", "legacy-one", "the-godfather"]);
  });
});

describe("a result", () => {
  test("carries what its row shows and the product's page", () => {
    expect(searchCatalogue(catalogue, "goat")[0]).toMatchObject({
      name: "G.O.A.T",
      note: "Grade 1 English Willow",
      price: 16499,
      href: "/bats/goat",
      soldOut: false,
    });
    expect(searchCatalogue(catalogue, "club helmet")[0]).toMatchObject({
      name: "Club Cricket Helmet",
      note: "Helmet",
      href: "/shop/helmets/club-cricket-helmet",
      image: "/images/helmet.png",
    });
  });

  test("a hidden product is never found; one out of stock is, and says so", () => {
    const changed = toStoreCatalogue(
      rows.map((row) =>
        row.slug === "goat"
          ? { ...row, availability: "hidden" as const }
          : row.slug === "combat-pro"
            ? { ...row, availability: "out_of_stock" as const }
            : row
      )
    );
    expect(found("goat", changed)).toEqual([]);
    expect(searchCatalogue(changed, "combat")[0].soldOut).toBe(true);
  });
});

describe("the pages offered before and instead of results", () => {
  test("every category and range with something on sale", () => {
    expect(searchShortcuts(catalogue).map((link) => link.href)).toEqual([
      "/shop/bats",
      "/shop/kashmir-willow",
      "/shop/tennis-bats",
      "/shop/batting-pads",
      "/shop/batting-gloves",
      "/shop/helmets",
      "/shop/cricket-kitbags",
    ]);
  });

  test("not a range or category with nothing in it", () => {
    const seededOnly = toStoreCatalogue(seeds.filter((row) => row.category !== "helmets"));
    expect(searchShortcuts(seededOnly).map((link) => link.label)).toEqual([
      "Bats",
      "Batting Pads",
      "Batting Gloves",
      "Cricket Kitbags",
    ]);
  });
});
