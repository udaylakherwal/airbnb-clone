import { describe, expect, it } from "vitest";
import { computePriceBreakdown } from "@/lib/pricing";
import { diffNights, formatDateRange } from "@/lib/utils";

describe("pricing & date helpers", () => {
  it("computes accurate itemized booking breakdown", () => {
    const res = computePriceBreakdown(200, 50, 4);
    expect(res.nights).toBe(4);
    expect(res.subtotal).toBe(800);
    expect(res.cleaningFee).toBe(50);
    expect(res.serviceFee).toBe(112); // 14% of 800
    expect(res.taxes).toBe(102); // 12% of (800 + 50)
    expect(res.totalPrice).toBe(1064);
  });

  it("calculates night count and readable date range", () => {
    expect(diffNights("2027-03-10", "2027-03-15")).toBe(5);
    expect(formatDateRange("2027-03-10", "2027-03-15")).toBe("Mar 10 – 15");
    expect(formatDateRange(null, null)).toBe("Any week");
  });
});
