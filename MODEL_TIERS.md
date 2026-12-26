
# Meterline — Model Tiers

## 1. Purpose

Meterline groups models into three application tiers:

- **Flagship:** Models positioned for workloads where output quality and capability are prioritized over minimum cost.
- **Mid:** Models intended as a balance between cost and capability.
- **Budget:** Models intended for cost-sensitive workloads where a smaller or less expensive model may be sufficient.

These are product-planning categories, not independently verified benchmark rankings. A model's placement does not guarantee that it will perform better than every model in a lower tier.

## 2. Current Model Catalog

The following assignments match the current `pricingDatabase` in `src/pricing.ts`.

| Provider | Flagship | Mid | Budget |
|---|---|---|---|
| OpenAI | GPT-6.3 Astra | GPT-6.2 Sol, GPT-6.1 Terra | GPT-6 Luna |
| Anthropic | Claude Opus 5.6 | Claude Sonnet 5.6 | Claude Haiku 5.5 |
| Google | Gemini 4 Neon | Gemini 4 Hydrogen | Gemini 4 Helium |
| Mistral | Mistral Large 4 | Mistral Small 4 | Ministral 3 3B |
| DeepSeek | DeepSeek V4 Pro | — | DeepSeek V4 Flash |
| Groq | GPT OSS 120B | — | GPT OSS 20B |

## 3. Intended Workload Fit

### Flagship

Intended for workloads where reasoning depth, complex instructions, and output quality justify a higher estimated token cost.

Potential workload examples:

- Complex multi-step reasoning.
- Detailed code analysis and generation.
- Difficult customer-support escalations.
- Complex document analysis.
- High-value outputs requiring careful review.

Models in this category:

- GPT-6.3 Astra
- Claude Opus 5.6
- Gemini 4 Neon
- Mistral Large 4
- DeepSeek V4 Pro
- GPT OSS 120B

### Mid

Intended for general production workloads where cost and quality both matter.

Potential workload examples:

- Routine content generation.
- General coding assistance.
- Standard customer-support conversations.
- Summarization.
- Structured extraction and classification.

Models in this category:

- GPT-6.2 Sol
- GPT-6.1 Terra
- Claude Sonnet 5.6
- Gemini 4 Hydrogen
- Mistral Small 4

### Budget

Intended for relatively straightforward and repetitive workloads where lower estimated cost is important.

Potential workload examples:

- Simple classification.
- Short text summarization.
- Basic extraction.
- Repetitive FAQ responses.
- High-volume tasks with simple instructions.

Models in this category:

- GPT-6 Luna
- Claude Haiku 5.5
- Gemini 4 Helium
- Ministral 3 3B
- DeepSeek V4 Flash
- GPT OSS 20B

## 4. Why These Placements Were Chosen

The initial tier assignments use a combination of catalog positioning, provider model naming, published pricing, and product judgment.

The assignments are not the result of a common benchmark run conducted by Meterline.

The cost engine uses the application's configured tier values and model prices. It does not claim that a more expensive model always produces better results for a particular task.

For practical model selection, users should test representative prompts against the candidate models and evaluate:

- Answer accuracy.
- Instruction following.
- Output quality.
- Latency.
- Token consumption.
- Total cost per successful task.

## 5. Important Catalog Considerations

- The Google Gemini Hydrogen and Helium entries currently have the same input and output prices in the application catalog, despite having different tier assignments.
- DeepSeek's Flash entry should be checked against the currently documented model identifier before production use.
- The application catalog's Claude Haiku 5.5 pricing requires correction and verification.
- A model appearing in this table does not guarantee that the user's API account has access to it.
- The catalog is static and must be refreshed when providers change their models or prices.

These limitations are documented rather than hidden.

## 6. Model Selection Methodology

The current recommendation process considers workload volume, token usage, model pricing, and optimization assumptions.

Model switching is an estimated opportunity, not an automatic guarantee that a cheaper model will meet the same quality requirements.

A production implementation should add task-specific quality evaluations and allow teams to define minimum acceptable quality thresholds before routing workloads to cheaper models.

## 7. Future Improvements

Future work could include:

1. A repeatable evaluation dataset for coding, extraction, summarization, and reasoning.
2. Quality scores based on measured task success rather than model naming.
3. Latency and reliability measurements.
4. Cost-per-successful-task comparisons.
5. User-defined model allowlists and quality thresholds.
6. Automated catalog validation against official provider model lists.
7. Regular price and availability refreshes.

## 8. Related Documentation

- `PRICING_SOURCES.md` — provider pricing references and price-checking methodology.
- `ARCHITECTURE.md` — application structure and cost calculation flow.
- `TESTS.md` — current automated and manual testing coverage.
- `PROMPTS.md` — AI workload extraction prompt and output schema.
