import { describe, it, expect } from "vitest";
import { compactNumber } from "@/lib/metrics/format";

describe("compactNumber", () => {
  it("shows small counts verbatim", () => {
    expect(compactNumber(0)).toBe("0");
    expect(compactNumber(1)).toBe("1");
    expect(compactNumber(999)).toBe("999");
  });

  it("compacts thousands with one decimal, dropping trailing .0", () => {
    expect(compactNumber(1000)).toBe("1k");
    expect(compactNumber(1234)).toBe("1.2k");
    expect(compactNumber(12_400)).toBe("12.4k");
    expect(compactNumber(999_000)).toBe("999k");
  });

  it("compacts millions and billions", () => {
    expect(compactNumber(1_200_000)).toBe("1.2M");
    expect(compactNumber(3_000_000_000)).toBe("3B");
  });

  it("treats non-positive / non-finite as 0", () => {
    expect(compactNumber(-5)).toBe("0");
    expect(compactNumber(NaN)).toBe("0");
    expect(compactNumber(Infinity)).toBe("0");
  });
});
