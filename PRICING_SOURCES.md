

# Meterline — Pricing Sources

**Last reviewed:** December 26, 2026  
**Currency:** USD  
**Unit:** Price per 1 million tokens (MTok)  
**Catalog implementation:** `src/pricing.ts`

## 1. Purpose

Meterline uses a versioned pricing database to estimate monthly LLM API costs.

The database separates input and output token prices. Cached input prices are stored separately when included in the application catalog.

These are estimates, not billing guarantees. Actual charges can vary according to context length, region, service tier, caching conditions, batch processing, and provider changes.

## 2. Model Pricing Catalog

The following table records the entries currently present in `src/pricing.ts`. The original catalog records December 24, 2026 as its price-check date.

| Provider | Model ID | Tier | Input $/MTok | Output $/MTok | Cached input $/MTok |
|---|---|---|---:|---:|---:|
| OpenAI | `gpt-6.3-astra` | Flagship | 8.00 | 40.00 | 0.40 |
| OpenAI | `gpt-6.2-sol` | Mid | 2.00 | 10.00 | 0.10 |
| OpenAI | `gpt-6.1-terra` | Mid | 1.00 | 5.00 | 0.05 |
| OpenAI | `gpt-6-luna` | Budget | 0.10 | 0.50 | 0.01 |
| Anthropic | `claude-opus-5.6` | Flagship | 4.00 | 20.00 | 0.20 |
| Anthropic | `claude-sonnet-5.6` | Mid | 2.00 | 10.00 | 0.10 |
| Anthropic | `claude-haiku-5.5` | Budget | 0.05* | 0.25* | Not stored |
| Google | `gemini-4-neon` | Flagship | 3.00 | 15.00 | Not stored |
| Google | `gemini-4-hydrogen` | Mid | 1.50 | 7.50 | Not stored |
| Google | `gemini-4-helium` | Budget | 1.50 | 7.50 | Not stored |
| Mistral | `mistral-large-4` | Flagship | 0.70 | 2.10 | 0.07 |
| Mistral | `mistral-small-4` | Mid | 0.15 | 0.60 | Not stored |
| Mistral | `ministral-3-3b` | Budget | 0.10 | 0.10 | Not stored |
| DeepSeek | `deepseek-v4-pro` | Flagship | 1.32 | 3.96 | 0.044 |
| DeepSeek | `deepseek-v4-flash` | Budget | 0.30 | 1.20 | 0.006 |
| Groq | `gpt-oss-120b` | Flagship | 0.33 | 0.71 | Not stored |
| Groq | `gpt-oss-20b` | Budget | 0.17 | 0.36 | Not stored |

*Important: The Claude Haiku 5.5 values marked with an asterisk are the existing application values, not the standard API rates. Anthropic's standard rates for prompts up to 100K tokens are $0.10 input and $0.50 output per MTok. The existing catalog entry must be corrected before treating it as a standard-price estimate.*

A dash or "Not stored" means that the application catalog does not currently store that cached-input rate. It does not mean that caching is free.

## 3. Official Provider Pricing Sources

### OpenAI

Official source: https://developers.openai.com/api/docs/pricing

Model-specific pricing references:

- GPT-6.3 Astra: https://developers.openai.com/api/docs/models/gpt-6.3-astra
- GPT-6.2 Sol: https://developers.openai.com/api/docs/models/gpt-6.2-sol
- GPT-6.1 Terra: https://developers.openai.com/api/docs/models/gpt-6.1-terra
- GPT-6 Luna: https://developers.openai.com/api/docs/models/gpt-6-luna

The catalog uses standard short-context input and output prices. Cached input is recorded separately. Cache-write charges and long-context adjustments are not included in the basic catalog estimates.

Batch and Flex processing can have different rates from standard processing.

### Anthropic

Official source: https://claude.com/pricing

Documentation: https://platform.claude.com/docs/en/about-claude/pricing

Model references:

- Claude Opus 5.6: https://platform.claude.com/docs/en/models/opus-5-6/overview
- Claude Haiku 5.5: https://platform.claude.com/docs/en/models/haiku-5-5/overview

Prompt caching has separate read and write charges.

Haiku pricing depends on prompt length. Standard rates for prompts up to 100K tokens are $0.10 input and $0.50 output per MTok. Larger prompts have different rates.

Batch API pricing is also different from standard API pricing.

### Google

Official Gemini API pricing: https://ai.google.dev/gemini-api/docs/pricing

Google Cloud pricing: https://cloud.google.com/vertex-ai/generative-ai/pricing

The current application catalog contains Gemini 4 Neon, Gemini 4 Hydrogen, and Gemini 4 Helium.

The Neon model has published pricing of $3 input and $15 output per MTok. Its cached-input price is published separately and is not currently stored in the application catalog.

The Hydrogen and Helium entries require model-specific pricing and availability checks before production use. Model access can also depend on the API account and billing entitlement.

### Mistral

Official source: https://docs.mistral.ai/inference/pricing

The catalog contains:

- Mistral Large 4: $0.70 input and $2.10 output per MTok.
- Mistral Small 4: $0.15 input and $0.60 output per MTok.
- Ministral 3 (3B): $0.10 input and $0.10 output per MTok.

Mistral Large 4 has a documented cached-input rate of $0.07 per MTok. The application currently stores that rate separately.

Other cache rates are not assumed unless they are explicitly included in the catalog.

### DeepSeek

Official source: https://api-docs.deepseek.com/quick_start/pricing/

The catalog uses peak rates for its DeepSeek estimates:

- DeepSeek V4 Pro: $1.32 input and $3.96 output per MTok.
- DeepSeek V4 Flash: $0.30 input and $1.20 output per MTok.

Peak cached-input rates in the catalog are $0.044 and $0.006 respectively.

DeepSeek pricing also has off-peak rates. The off-peak rates for these entries are lower than their peak rates.

The `deepseek-v4-flash` identifier is a legacy alias. Current DeepSeek documentation identifies the newer Flash model and explains the legacy alias behaviour. The model identifier should be updated when the catalog is refreshed.

### Groq

Official sources:

- Pricing: https://console.groq.com/docs/pricing
- GPT OSS 120B: https://console.groq.com/docs/model/openai/gpt-oss-120b
- GPT OSS 20B: https://console.groq.com/docs/model/openai/gpt-oss-20b

The current catalog contains:

- GPT OSS 120B: $0.33 input and $0.71 output per MTok.
- GPT OSS 20B: $0.17 input and $0.36 output per MTok.

Cached input prices are not currently represented in these application entries.

## 4. Pricing Methodology

The cost engine calculates the basic monthly cost as:

`Monthly cost = (total input tokens / 1,000,000 × input price) + (total output tokens / 1,000,000 × output price)`

Total monthly input tokens:

`Requests per month × input tokens per request`

Total monthly output tokens:

`Requests per month × output tokens per request`

Prices are stored separately for input, output, and cached input where supported.

The cost engine does not delegate monetary calculations to an LLM.

## 5. Important Pricing Conditions

- Standard and cached input prices must not be treated as interchangeable.
- Cache-write charges can apply separately.
- Batch discounts are only applicable to eligible workloads.
- DeepSeek peak and off-peak prices differ.
- Google pricing can vary by model, context, account, and service tier.
- Anthropic Haiku pricing depends on prompt length.
- Provider prices can change without changes to the application.

The application does not model every provider-specific charge, discount, or service condition.

## 6. Price Verification Policy

Whenever the pricing catalog is updated:

1. Open the official provider pricing page.
2. Verify that the exact model identifier is supported.
3. Confirm standard input and output prices.
4. Check cached-input and cache-write prices separately.
5. Check prompt-length, context, batch, and regional conditions.
6. Update `src/pricing.ts` and this file together.
7. Record the date of the verification.

Do not assign a price of zero to a model simply because a price is unavailable.

Third-party price aggregators may help identify changes, but official provider documentation remains the primary source.

## 7. Known Limitations

- The pricing database is a static TypeScript catalog, not a live pricing API.
- Some cached-input rates are not represented in the current model data.
- The basic engine does not fully calculate cache-write or long-context charges.
- Provider-specific discounts may not be available to every account.
- The Claude Haiku 5.5 catalog entry currently differs from the published standard rate and needs correction.
- DeepSeek's Flash legacy identifier should be refreshed to the currently documented model identifier.
- Estimates exclude taxes, currency conversion, and infrastructure costs unless explicitly added.

Users should verify current provider billing conditions before making purchasing decisions.
