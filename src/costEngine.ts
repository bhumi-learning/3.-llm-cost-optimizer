
export type CostInput = {
  requestsPerMonth: number;
  inputTokensPerRequest: number;
  outputTokensPerRequest: number;
  inputPricePerMillion: number;
  outputPricePerMillion: number;
};

export type CostResult = {
  totalInputTokens: number;
  totalOutputTokens: number;
  inputCost: number;
  outputCost: number;
  monthlyCost: number;
  annualCost: number;
};

export function calculateMonthlyCost(
  input: CostInput
): CostResult {
  const values = Object.values(input);

  if (values.some((value) => !Number.isFinite(value) || value < 0)) {
    throw new Error("All cost inputs must be valid non-negative numbers.");
  }

  const totalInputTokens =
    input.requestsPerMonth * input.inputTokensPerRequest;

  const totalOutputTokens =
    input.requestsPerMonth * input.outputTokensPerRequest;

  const inputCost =
    (totalInputTokens / 1_000_000) * input.inputPricePerMillion;

  const outputCost =
    (totalOutputTokens / 1_000_000) * input.outputPricePerMillion;

  const monthlyCost = inputCost + outputCost;

  return {
    totalInputTokens,
    totalOutputTokens,
    inputCost,
    outputCost,
    monthlyCost,
    annualCost: monthlyCost * 12,
  };
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 4,
  }).format(amount);
}
