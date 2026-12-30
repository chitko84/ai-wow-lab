import { describe, it, expect } from "vitest";
import { forecast, roomStep, energyModel, summarize } from "../lib/models";
import { reportHTML, escapeHTML } from "../lib/report";
import { features } from "../features/registry";
describe("transparent models", () => {
  it("extrapolates a known linear series exactly", () => {
    const f = forecast([2, 4, 6, 8], 3);
    expect(f.slope).toBe(2);
    expect(f.predictions).toEqual([10, 12, 14]);
  });
  it("rejects insufficient and nonfinite inputs", () => {
    expect(() => forecast([1, 2, 3])).toThrow();
    expect(() => forecast([1, 2, NaN, 4])).toThrow();
  });
  it("keeps a flat series flat", () =>
    expect(forecast([5, 5, 5, 5]).predictions).toEqual([5, 5, 5, 5]));
  it("energy explanations sum to the exact prediction", () => {
    const m = energyModel(12, 31, 5);
    expect(m.total).toBeCloseTo(7.35);
    expect(m.contributions.reduce((s, c) => s + c.value, 0)).toBe(m.total);
    expect(energyModel(0, 10, 0).total).toBe(2);
  });
  it("ventilation draws CO2 toward ambient and people increase it", () => {
    expect(roomStep(24, 1000, 0, 100, 24).co2).toBeLessThan(1000);
    expect(roomStep(24, 420, 20, 0, 24).co2).toBeGreaterThan(420);
    expect(roomStep(24, 420, 0, 0, 24).co2).toBe(420);
  });
  it("summary retains original sentences", () => {
    const source =
      "Plants need sunlight. Plants need water. Clean water supports growth. This is a laboratory.";
    const summary = summarize(source);
    expect(summary).toContain("water");
    expect(summary.split(".").filter(Boolean).length).toBeLessThanOrEqual(3);
    expect(summarize("")).toBe("");
  });
});
describe("registry and export", () => {
  it("has exactly 25 uniquely numbered experiments on two routes", () => {
    expect(features).toHaveLength(25);
    expect(new Set(features.map((f) => f.id)).size).toBe(25);
    expect(new Set(features.map((f) => f.n)).size).toBe(25);
    expect([...new Set(features.map((f) => f.page))].sort()).toEqual([
      "/",
      "/playground",
    ]);
  });
  it("escapes all user-provided HTML in downloadable reports", () => {
    const html = reportHTML([
      {
        id: "1",
        at: "now",
        feature: "<script>alert(1)</script>",
        inputs: { prompt: "<img src=x onerror=alert(1)>" },
        outputs: { value: '"hello"' },
        note: "<unsafe>",
      },
    ]);
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;script&gt;");
    expect(escapeHTML('&<"')).toBe("&amp;&lt;&quot;");
  });
  it("exports actual chart values with labeled axes", () => {
    const html = reportHTML([
      {
        id: "1",
        at: "now",
        feature: "prediction",
        inputs: { values: [1, 2, 3, 4] },
        outputs: {
          slope: 1,
          chart: [
            { period: 1, observed: 1 },
            { period: 2, observed: 2 },
          ],
        },
        note: "test model",
      },
    ]);
    expect(html).toContain("<svg");
    expect(html).toContain("period");
    expect(html).toContain("1.00 units per period");
  });
});
