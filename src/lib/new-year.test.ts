import { expect, test } from "bun:test";

import { newYearPhase } from "./new-year";

const at = (time: string) => newYearPhase(new Date(time));

test("counts down until midnight in India, wherever the server is", () => {
  expect(at("2026-12-26T12:00:00+05:30")).toBe("countdown");
  expect(at("2026-12-31T18:29:59Z")).toBe("countdown");
  expect(at("2026-12-31T18:30:00Z")).toBe("arrived");
});

test("comes down by itself after 5 January", () => {
  expect(at("2027-01-05T23:59:59+05:30")).toBe("arrived");
  expect(at("2027-01-06T00:00:00+05:30")).toBeNull();
  expect(at("2026-12-25T23:59:59+05:30")).toBeNull();
});
