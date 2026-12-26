
import { describe, it, expect } from "vitest";
import { optimizeWorkload } from "./optimizationEngine";
import { pricingDatabase } from "./pricing";

const requests = 100000;
const inputTokens = 800;
const outputTokens = 250;

function getModelCost(model: (typeof pricingDatabase)[number]) {
  const inputCost =
    (requests * inputTokens * model.inputPrice) / 1_000_000;

  const outputCost =
    (requests * outputTokens * model.outputPrice) / 1_000_000;

  return inputCost + outputCost;
}

const firstModel = pricingDatabase[0];

if (!firstModel) {
  throw new Error("Pricing database is empty. Tests cannot run.");
}

const sameTierModels = pricingDatabase.filter(
  (model) => model.tier === firstModel.tier
);

const cheapestModel = sameTierModels.reduce((cheapest, model) =>
  getModelCost(model) < getModelCost(cheapest) ? model : cheapest
);

const mostExpensiveModel = sameTierModels.reduce((expensive, model) =>
  getModelCost(model) > getModelCost(expensive) ? model : expensive
);

const cachedCandidates = pricingDatabase.filter(
  (model) => model.cachedInputPrice !== undefined
);

const cheapestCachedModel = cachedCandidates
  .map((model) => ({
    model,
    cost: getModelCost(model),
  }))
  .filter(({ model }) =>
    pricingDatabase
      .filter((item) => item.tier === model.tier)
      .every((item) => getModelCost(model) <= getModelCost(item))
  )
  .sort((a, b) => a.cost - b.cost)[0]?.model;

describe("Optimization Engine Tests", () => {
  it("selects the cheapest model in the same tier", () => {
    const result = optimizeWorkload({
      currentModelId: mostExpensiveModel.id,
      requestsPerMonth: requests,
      inputTokensPerRequest: inputTokens,
      outputTokensPerRequest: outputTokens,
      repeatedPrefixShare: 0,
      batchEligibleShare: 0,
    });

    expect(result.recommendedModel.id).toBe(cheapestModel.id);
  });

  it("calculates model switching savings correctly", () => {
    const result = optimizeWorkload({
      currentModelId: mostExpensiveModel.id,
      requestsPerMonth: requests,
      inputTokensPerRequest: inputTokens,
      outputTokensPerRequest: outputTokens,
      repeatedPrefixShare: 0,
      batchEligibleShare: 0,
    });

    expect(result.modelSwitchSavings).toBeCloseTo(
      result.currentMonthlyCost -
        result.recommendedModel.inputPrice * requests * inputTokens / 1_000_000 -
        result.recommendedModel.outputPrice * requests * outputTokens / 1_000_000
    );
  });

  it("returns zero savings when workload has zero requests", () => {
    const result = optimizeWorkload({
      currentModelId: firstModel.id,
      requestsPerMonth: 0,
      inputTokensPerRequest: inputTokens,
      outputTokensPerRequest: outputTokens,
      repeatedPrefixShare: 0.5,
      batchEligibleShare: 0.5,
    });

    expect(result.currentMonthlyCost).toBe(0);
    expect(result.optimizedMonthlyCost).toBe(0);
    expect(result.totalSavings).toBe(0);
  });

  it("calculates batch savings using the 50% assumption", () => {
    const result = optimizeWorkload({
      currentModelId: firstModel.id,
      requestsPerMonth: requests,
      inputTokensPerRequest: inputTokens,
      outputTokensPerRequest: outputTokens,
      repeatedPrefixShare: 0,
      batchEligibleShare: 0.4,
    });

    const expectedBatchSavings =
      result.recommendedModel.inputPrice * requests * inputTokens / 1_000_000 +
      result.recommendedModel.outputPrice * requests * outputTokens / 1_000_000;

    expect(result.batchSavings).toBeCloseTo(
      expectedBatchSavings * 0.4 * 0.5
    );
  });

  it("rejects negative workload values", () => {
    expect(() =>
      optimizeWorkload({
        currentModelId: firstModel.id,
        requestsPerMonth: -100,
        inputTokensPerRequest: inputTokens,
        outputTokensPerRequest: outputTokens,
        repeatedPrefixShare: 0,
        batchEligibleShare: 0,
      })
    ).toThrow();
  });

  it("rejects share values greater than 1", () => {
    expect(() =>
      optimizeWorkload({
        currentModelId: firstModel.id,
        requestsPerMonth: requests,
        inputTokensPerRequest: inputTokens,
        outputTokensPerRequest: outputTokens,
        repeatedPrefixShare: 1.5,
        batchEligibleShare: 0,
      })
    ).toThrow();
  });

  it("rejects an unknown model ID", () => {
    expect(() =>
      optimizeWorkload({
        currentModelId: "unknown-model-id",
        requestsPerMonth: requests,
        inputTokensPerRequest: inputTokens,
        outputTokensPerRequest: outputTokens,
        repeatedPrefixShare: 0,
        batchEligibleShare: 0,
      })
    ).toThrow();
  });

  it("does not double-count savings across optimization levers", () => {
    const result = optimizeWorkload({
      currentModelId: firstModel.id,
      requestsPerMonth: requests,
      inputTokensPerRequest: inputTokens,
      outputTokensPerRequest: outputTokens,
      repeatedPrefixShare: 0.5,
      batchEligibleShare: 0.4,
    });

    expect(result.totalSavings).toBeCloseTo(
      result.currentMonthlyCost - result.optimizedMonthlyCost
    );

    expect(result.optimizedMonthlyCost).toBeGreaterThanOrEqual(0);
  });

  it("calculates caching savings when a cheapest cached model is available", () => {
    if (!cheapestCachedModel) {
      return;
    }

    const result = optimizeWorkload({
      currentModelId: cheapestCachedModel.id,
      requestsPerMonth: requests,
      inputTokensPerRequest: inputTokens,
      outputTokensPerRequest: outputTokens,
      repeatedPrefixShare: 0.5,
      batchEligibleShare: 0,
    });

    const expectedCachingSavings =
      (requests *
        inputTokens *
        0.5 *
        Math.max(
          0,
          cheapestCachedModel.inputPrice -
            (cheapestCachedModel.cachedInputPrice ?? 0)
        )) /
      1_000_000;

    expect(result.cachingSavings).toBeCloseTo(expectedCachingSavings);
  });
});
