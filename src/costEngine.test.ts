
import { describe, it, expect } from "vitest";
import {
  calculateMonthlyCost,
  formatCurrency,
} from "./costEngine";

describe("Cost Engine Tests", () => {
  it("calculates monthly and annual cost correctly", () => {
    const result = calculateMonthlyCost({
      requestsPerMonth: 100000,
      inputTokensPerRequest: 800,
      outputTokensPerRequest: 250,
      inputPricePerMillion: 0.15,
      outputPricePerMillion: 0.6,
    });

    expect(result.totalInputTokens).toBe(80000000);
    expect(result.totalOutputTokens).toBe(25000000);
    expect(result.inputCost).toBeCloseTo(12);
    expect(result.outputCost).toBeCloseTo(15);
    expect(result.monthlyCost).toBeCloseTo(27);
    expect(result.annualCost).toBeCloseTo(324);
  });

  it("returns zero cost when requests are zero", () => {
    const result = calculateMonthlyCost({
      requestsPerMonth: 0,
      inputTokensPerRequest: 800,
      outputTokensPerRequest: 250,
      inputPricePerMillion: 0.15,
      outputPricePerMillion: 0.6,
    });

    expect(result.monthlyCost).toBe(0);
    expect(result.annualCost).toBe(0);
  });

  it("handles zero token prices", () => {
    const result = calculateMonthlyCost({
      requestsPerMonth: 1000,
      inputTokensPerRequest: 500,
      outputTokensPerRequest: 200,
      inputPricePerMillion: 0,
      outputPricePerMillion: 0,
    });

    expect(result.monthlyCost).toBe(0);
  });

  it("rejects negative input values", () => {
    expect(() =>
      calculateMonthlyCost({
        requestsPerMonth: -100,
        inputTokensPerRequest: 800,
        outputTokensPerRequest: 250,
        inputPricePerMillion: 0.15,
        outputPricePerMillion: 0.6,
      })
    ).toThrow();
  });

  it("rejects invalid numeric values", () => {
    expect(() =>
      calculateMonthlyCost({
        requestsPerMonth: NaN,
        inputTokensPerRequest: 800,
        outputTokensPerRequest: 250,
        inputPricePerMillion: 0.15,
        outputPricePerMillion: 0.6,
      })
    ).toThrow();
  });

  it("formats currency correctly", () => {
    expect(formatCurrency(27)).toBe("$27.00");
  });

  it("calculates cost for a single request", () => {
    const result = calculateMonthlyCost({
      requestsPerMonth: 1,
      inputTokensPerRequest: 1000000,
      outputTokensPerRequest: 1000000,
      inputPricePerMillion: 2,
      outputPricePerMillion: 4,
    });

    expect(result.monthlyCost).toBe(6);
    expect(result.annualCost).toBe(72);
  });
});
