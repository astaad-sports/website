import { describe, expect, test } from "bun:test";

import { pageInfo, pageNumbers, parsePage } from "./pagination";

test("a page in the URL is a whole number from 1, and anything else is page 1", () => {
  expect(parsePage("3")).toBe(3);
  for (const value of [undefined, "", "0", "-2", "2.5", "1e3", "abc", ["2", "3"], "99999999999"]) expect(parsePage(value)).toBe(1);
});

describe("pageInfo", () => {
  test("says which rows a page holds", () => {
    expect(pageInfo(160, 1, 25)).toEqual({ page: 1, pages: 7, size: 25, total: 160, from: 1, to: 25 });
    expect(pageInfo(160, 7, 25)).toMatchObject({ page: 7, from: 151, to: 160 });
  });

  test("a full last page adds no empty page after it", () => {
    expect(pageInfo(50, 2, 25)).toMatchObject({ pages: 2, from: 26, to: 50 });
  });

  test("a page past the end becomes the last page", () => {
    expect(pageInfo(30, 9, 25)).toMatchObject({ page: 2, from: 26, to: 30 });
  });

  test("an empty list is one page with no rows", () => {
    expect(pageInfo(0, 4, 25)).toMatchObject({ page: 1, pages: 1, from: 0, to: 0 });
  });
});

describe("pageNumbers", () => {
  test("shows every page while there are few", () => {
    expect(pageNumbers(1, 1)).toEqual([1]);
    expect(pageNumbers(2, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  test("keeps the ends and the pages around this one", () => {
    expect(pageNumbers(1, 12)).toEqual([1, 2, 3, 4, "gap", 12]);
    expect(pageNumbers(6, 12)).toEqual([1, "gap", 5, 6, 7, "gap", 12]);
    expect(pageNumbers(12, 12)).toEqual([1, "gap", 9, 10, 11, 12]);
  });

  test("a gap never stands for a single page", () => {
    expect(pageNumbers(4, 12)).toEqual([1, 2, 3, 4, 5, "gap", 12]);
  });

  test("this page is always there, and none repeats", () => {
    for (let pages = 1; pages <= 15; pages++) {
      for (let page = 1; page <= pages; page++) {
        const numbers = pageNumbers(page, pages).filter((n) => n !== "gap");
        expect(numbers).toContain(page);
        expect(new Set(numbers).size).toBe(numbers.length);
      }
    }
  });
});
