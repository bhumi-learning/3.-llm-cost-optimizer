
import { pricingDatabase } from "./pricing";
import type { ModelPrice } from "./pricing";

export type OptimizationInput = {
  currentModelId: string;
  requestsPerMonth: number;
  inputTokensPerRequest: number;
  outputTokensPerRequest: number;
  repeatedPrefixShare: number;
  batchEligibleShare: number;
};

export type OptimizationResult = {
  currentModel: ModelPrice;
  recommendedModel: ModelPrice;
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  modelSwitchSavings: number;
  cachingSavings: number;
  batchSavings: number;
  totalSavings: number;
  savingsPercentage: number;
  assumptions: string[];
};

function validateInput(input: OptimizationInput): void {
  const numericValues = [
    input.requestsPerMonth,
    input.inputTokensPerRequest,
    input.outputTokensPerRequest,
    input.repeatedPrefixShare,
    input.batchEligibleShare,
  ];

  if (
    numericValues.some(
      (value) => !Number.isFinite(value) || value < 0
    )
  ) {
    throw new Error(
      "All optimization inputs must be valid non-negative numbers."
    );
  }

  if (
    input.repeatedPrefixShare > 1 ||
    input.batchEligibleShare > 1
  ) {
    throw new Error(
      "Percentage values must be between 0 and 1."
    );
  }
}

function calculateCost(
  model: ModelPrice,
  requests: number,
  inputTokens: number,
  outputTokens: number
): number {
  const totalInputTokens = requests * inputTokens;
  const totalOutputTokens = requests * outputTokens;

  const inputCost =
    (totalInputTokens / 1_000_000) * model.inputPrice;

  const outputCost =
    (totalOutputTokens / 1_000_000) * model.outputPrice;

  return inputCost + outputCost;
}

function findCheapestSameTierModel(
  currentModel: ModelPrice
): ModelPrice {
  const sameTierModels = pricingDatabase.filter(
    (model) => model.tier === currentModel.tier
  );

  if (sameTierModels.length === 0) {
    return currentModel;
  }

  return sameTierModels.reduce((cheapest, model) => {
    const modelCost = model.inputPrice + model.outputPrice;
    const cheapestCost =
      cheapest.inputPrice + cheapest.outputPrice;

    return modelCost < cheapestCost ? model : cheapest;
  });
}

export function optimizeWorkload(
  input: OptimizationInput
): OptimizationResult {
  validateInput(input);

  const currentModel = pricingDatabase.find(
    (model) => model.id === input.currentModelId
  );

  if (!currentModel) {
    throw new Error(`Model not found: ${input.currentModelId}`);
  }

  const recommendedModel =
    findCheapestSameTierModel(currentModel);

  const currentMonthlyCost = calculateCost(
    currentModel,
    input.requestsPerMonth,
    input.inputTokensPerRequest,
    input.outputTokensPerRequest
  );

  const recommendedBaseCost = calculateCost(
    recommendedModel,
    input.requestsPerMonth,
    input.inputTokensPerRequest,
    input.outputTokensPerRequest
  );

  const modelSwitchSavings = Math.max(
    0,
    currentMonthlyCost - recommendedBaseCost
  );

  const totalInputTokens =
    input.requestsPerMonth * input.inputTokensPerRequest;

  const repeatedInputTokens =
    totalInputTokens * input.repeatedPrefixShare;

  let cachingSavings = 0;

  if (
    recommendedModel.cachedInputPrice !== undefined &&
    repeatedInputTokens > 0
  ) {
    const normalRepeatedInputCost =
      (repeatedInputTokens / 1_000_000) *
      recommendedModel.inputPrice;

    const cachedRepeatedInputCost =
      (repeatedInputTokens / 1_000_000) *
      recommendedModel.cachedInputPrice;

    cachingSavings = Math.max(
      0,
      normalRepeatedInputCost - cachedRepeatedInputCost
    );
  }

  const remainingCostAfterCaching = Math.max(
    0,
    recommendedBaseCost - cachingSavings
  );

  const batchSavings =
    remainingCostAfterCaching *
    input.batchEligibleShare *
    0.5;

  const optimizedMonthlyCost = Math.max(
    0,
    recommendedBaseCost - cachingSavings - batchSavings
  );

  const totalSavings = Math.max(
    0,
    currentMonthlyCost - optimizedMonthlyCost
  );

  const savingsPercentage =
    currentMonthlyCost > 0
      ? (totalSavings / currentMonthlyCost) * 100
      : 0;

  const assumptions: string[] = [
    "Model switching compares models in the same quality tier.",
    "Model quality is not guaranteed to be identical; workload testing is recommended.",
    "Prompt caching savings apply only when cached input pricing is available.",
    "Cache-write charges and provider-specific cache eligibility are not included.",
    "Batch savings assume a 50% discount on eligible remaining spend.",
    "Batch savings are illustrative and must be verified against actual provider support and pricing.",
    "Actual costs may vary based on context length, provider pricing and usage patterns.",
  ];

  return {
    currentModel,
    recommendedModel,
    currentMonthlyCost,
    optimizedMonthlyCost,
    modelSwitchSavings,
    cachingSavings,
    batchSavings,
    totalSavings,
    savingsPercentage,
    assumptions,
  };
}
