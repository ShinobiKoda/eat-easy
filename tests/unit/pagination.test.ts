import { describe, expect, it } from "vitest";
import { buildPageHref, MAX_PAGE, pageWindow, paginateMeta, parsePage } from "@/lib/pagination";

describe("parsePage", () => {
  it("falls back to page 1 on missing, non-numeric, zero, or negative params", () => {
    expect(parsePage(undefined)).toBe(1);
    expect(parsePage("abc")).toBe(1);
    expect(parsePage("0")).toBe(1);
    expect(parsePage("-4")).toBe(1);
  });

  it("extracts the first item from array params and clamps huge values", () => {
    expect(parsePage(["3", "9"])).toBe(3);
    expect(parsePage("999999999")).toBe(MAX_PAGE);
  });
});

describe("paginateMeta", () => {
  it("computes Postgres range bounds and item counts for middle pages", () => {
    const meta = paginateMeta(27, 2, 10);
    expect(meta).toEqual({
      page: 2,
      pageSize: 10,
      total: 27,
      totalPages: 3,
      from: 10,
      to: 19,
      hasPrev: true,
      hasNext: true,
      startItem: 11,
      endItem: 20,
    });
  });

  it("clamps a page request past totalPages back to the final page", () => {
    const meta = paginateMeta(25, 9, 10);
    expect(meta).toEqual({
      page: 3,
      pageSize: 10,
      total: 25,
      totalPages: 3,
      from: 20,
      to: 29,
      hasPrev: true,
      hasNext: false,
      startItem: 21,
      endItem: 25,
    });
  });

  it("returns zero startItem and endItem when total is zero", () => {
    const meta = paginateMeta(0, 1, 10);
    expect(meta).toEqual({
      page: 1,
      pageSize: 10,
      total: 0,
      totalPages: 1,
      from: 0,
      to: 9,
      hasPrev: false,
      hasNext: false,
      startItem: 0,
      endItem: 0,
    });
  });
});

describe("pageWindow", () => {
  it("lists all pages directly when there are at most 7 pages", () => {
    expect(pageWindow(3, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(pageWindow(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("renders ellipses around the active middle page", () => {
    expect(pageWindow(5, 12)).toEqual([1, "ellipsis", 4, 5, 6, "ellipsis", 12]);
  });

  it("keeps leading pages expanded near the start", () => {
    expect(pageWindow(2, 12)).toEqual([1, 2, 3, 4, "ellipsis", 12]);
  });

  it("keeps trailing pages expanded near the end", () => {
    expect(pageWindow(11, 12)).toEqual([1, "ellipsis", 9, 10, 11, 12]);
  });
});

describe("buildPageHref", () => {
  it("omits empty params and page=1 while keeping other filters", () => {
    expect(buildPageHref("/orders", { status: undefined, page: 1 })).toBe("/orders");
    expect(buildPageHref("/orders", { status: "completed", page: 1 })).toBe("/orders?status=completed");
    expect(buildPageHref("/orders", { status: "completed", page: 3 })).toBe("/orders?status=completed&page=3");
  });
});

