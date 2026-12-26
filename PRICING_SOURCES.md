
# Pricing Sources

Last reviewed: December 22, 2026

## Purpose

Meterline uses publicly listed model API prices to estimate monthly LLM costs. Prices are expressed in USD per 1 million tokens unless otherwise stated.

These prices are reference estimates. Actual billing may vary by region, service tier, prompt length, provider updates, and usage conditions.

## Official Provider Sources

| Provider | Official pricing documentation |
|---|---|
| OpenAI | https://developers.openai.com/api/docs/pricing |
| Anthropic | https://platform.claude.com/docs/en/about-claude/pricing |
| Google | https://cloud.google.com/model-garden/pricing |
| Mistral | https://docs.mistral.ai/inference/pricing |
| DeepSeek | https://api-docs.deepseek.com/quick_start/pricing/ |
| Groq | https://console.groq.com/docs/models |

## Pricing Methodology

- Input and output token prices are stored separately.
- Cached input prices are recorded separately when publicly documented.
- Prices are represented in USD per 1 million tokens.
- Monthly estimates use the workload's request volume and average token counts.
- Provider-specific pricing conditions must be considered before presenting a final estimate.
- The application must not assume that every model supports prompt caching or batch discounts.

## Important Provider Notes

### OpenAI
Cached input pricing is model-specific. Cache write charges and other usage conditions are not included in the basic input/output estimate.

### Anthropic
Prompt caching has separate read and write pricing. Haiku pricing can vary with prompt length. The current basic model estimate does not automatically calculate every cache or long-context charge.

### Google
Pricing can vary by model, service tier, region, and token thresholds. The application must clearly identify the selected pricing tier.

### Mistral
Model prices and caching availability vary by model. Only documented prices should be used.

### DeepSeek
Peak and off-peak prices differ. The current database uses peak rates as a conservative reference. Actual cost may be lower during off-peak periods.

### Groq
Only models with publicly listed prices are included in the current database. Models without public pricing are not assigned invented prices.

## Limitations

- This database is not a live pricing API.
- Prices must be reviewed regularly against official provider documentation.
- Model quality tiers are working classifications, not guaranteed benchmark equivalence.
- Estimates do not include taxes, currency conversion, infrastructure, or other provider charges unless explicitly added.
- Caching and batch savings must not be applied without checking eligibility and avoiding double counting.

## Verification Policy

Before changing a model price:

1. Open the provider's official pricing page.
2. Confirm the exact model identifier.
3. Confirm input and output prices.
4. Check cache, batch, region, and service-tier conditions.
5. Update the database and this document together.
6. Record the date of verification.

Third-party estimates must not replace official provider pricing without clearly identifying the source.
