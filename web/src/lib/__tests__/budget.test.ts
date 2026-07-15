import { describe, expect, it } from "vitest";
import { getProcurementCommittedAmount } from "@/lib/budget-utils";
import { BUDGET_TEMPLATE } from "@/lib/templates/budget-template";
import { PROCUREMENT_TEMPLATE } from "@/lib/templates/procurement-template";

describe("budget templates", () => {
  it("includes demolition and contingency categories", () => {
    const names = BUDGET_TEMPLATE.map((item) => item.name);
    expect(names).toContain("拆除清运");
    expect(names).toContain("不可预见费");
  });

  it("includes procurement phases", () => {
    const phases = new Set(PROCUREMENT_TEMPLATE.map((item) => item.phase));
    expect(phases.has("水电")).toBe(true);
    expect(phases.has("泥瓦")).toBe(true);
  });
});

describe("getProcurementCommittedAmount", () => {
  it("returns zero when item is paid", () => {
    expect(getProcurementCommittedAmount(10, 100, true)).toBe(0);
  });

  it("calculates committed amount for unpaid items", () => {
    expect(getProcurementCommittedAmount(5, 200, false)).toBe(1000);
  });
});
