
export type ModelPrice = {
  id: string;
  provider: string;
  model: string;
  tier: "flagship" | "mid" | "budget";
  inputPrice: number;
  outputPrice: number;
  cachedInputPrice?: number;
  pricingUrl: string;
  checkedAt: string;
  pricingNote?: string;
};

export const pricingDatabase: ModelPrice[] = [
  // OpenAI
  {
    id: "gpt-6.3-astra",
    provider: "OpenAI",
    model: "GPT-6.3 Astra",
    tier: "flagship",
    inputPrice: 8,
    outputPrice: 40,
    cachedInputPrice: 0.4,
    pricingUrl: "https://developers.openai.com/api/docs/pricing",
    checkedAt: "2026-12-24",
    pricingNote: "Standard short-context rates per 1M tokens. Cache writes cost extra; Batch is 50% cheaper.",
  },
  {
    id: "gpt-6.2-sol",
    provider: "OpenAI",
    model: "GPT-6.2 Sol",
    tier: "mid",
    inputPrice: 2,
    outputPrice: 10,
    cachedInputPrice: 0.1,
    pricingUrl: "https://developers.openai.com/api/docs/pricing",
    checkedAt: "2026-12-24",
    pricingNote: "Standard rates per 1M tokens. Cache writes cost extra; Batch is 50% cheaper.",
  },
  {
    id: "gpt-6.1-terra",
    provider: "OpenAI",
    model: "GPT-6.1 Terra",
    tier: "mid",
    inputPrice: 1,
    outputPrice: 5,
    cachedInputPrice: 0.05,
    pricingUrl: "https://developers.openai.com/api/docs/pricing",
    checkedAt: "2026-12-24",
    pricingNote: "Standard rates per 1M tokens. Cache writes cost extra; Batch is 50% cheaper.",
  },
  {
    id: "gpt-6-luna",
    provider: "OpenAI",
    model: "GPT-6 Luna",
    tier: "budget",
    inputPrice: 0.1,
    outputPrice: 0.5,
    cachedInputPrice: 0.01,
    pricingUrl: "https://developers.openai.com/api/docs/pricing",
    checkedAt: "2026-12-24",
    pricingNote: "Standard rates per 1M tokens. Cache writes cost extra; Batch is 50% cheaper.",
  },

  // Anthropic
  {
    id: "claude-opus-5.6",
    provider: "Anthropic",
    model: "Claude Opus 5.6",
    tier: "flagship",
    inputPrice: 4,
    outputPrice: 20,
    cachedInputPrice: 0.2,
    pricingUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    checkedAt: "2026-12-24",
    pricingNote: "Cache writes have separate charges. Batch API offers 50% discount on input and output.",
  },
  {
    id: "claude-sonnet-5.6",
    provider: "Anthropic",
    model: "Claude Sonnet 5.6",
    tier: "mid",
    inputPrice: 2,
    outputPrice: 10,
    cachedInputPrice: 0.1,
    pricingUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    checkedAt: "2026-12-24",
    pricingNote: "Cache writes have separate charges. Batch API offers 50% discount on input and output.",
  },
  {
    id: "claude-haiku-5.5",
    provider: "Anthropic",
    model: "Claude Haiku 5.5",
    tier: "budget",
    inputPrice: 0.05,
    outputPrice: 0.25,
    pricingUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    checkedAt: "2026-12-24",
    pricingNote: "Verify prompt-length eligibility and cache-write charges before production use.",
  },

  // Google
  {
    id: "gemini-4-neon",
    provider: "Google",
    model: "Gemini 4 Neon",
    tier: "flagship",
    inputPrice: 3,
    outputPrice: 15,
    pricingUrl: "https://cloud.google.com/vertex-ai/generative-ai/pricing",
    checkedAt: "2026-12-24",
    pricingNote: "Verify model availability and context-based pricing before production use.",
  },
  {
    id: "gemini-4-hydrogen",
    provider: "Google",
    model: "Gemini 4 Hydrogen",
    tier: "mid",
    inputPrice: 1.5,
    outputPrice: 7.5,
    pricingUrl: "https://cloud.google.com/vertex-ai/generative-ai/pricing",
    checkedAt: "2026-12-24",
    pricingNote: "Verify model availability and context-based pricing before production use.",
  },
  {
    id: "gemini-4-helium",
    provider: "Google",
    model: "Gemini 4 Helium",
    tier: "budget",
    inputPrice: 1.5,
    outputPrice: 7.5,
    pricingUrl: "https://cloud.google.com/vertex-ai/generative-ai/pricing",
    checkedAt: "2026-12-24",
    pricingNote: "Verify model availability and context-based pricing before production use.",
  },

  // Mistral
  {
    id: "mistral-large-4",
    provider: "Mistral",
    model: "Mistral Large 4",
    tier: "flagship",
    inputPrice: 0.7,
    outputPrice: 2.1,
    cachedInputPrice: 0.07,
    pricingUrl: "https://docs.mistral.ai/deployment/laplateforme/pricing",
    checkedAt: "2026-12-24",
  },
  {
    id: "mistral-small-4",
    provider: "Mistral",
    model: "Mistral Small 4",
    tier: "mid",
    inputPrice: 0.15,
    outputPrice: 0.6,
    pricingUrl: "https://docs.mistral.ai/deployment/laplateforme/pricing",
    checkedAt: "2026-12-24",
  },
  {
    id: "ministral-3-3b",
    provider: "Mistral",
    model: "Ministral 3 3B",
    tier: "budget",
    inputPrice: 0.1,
    outputPrice: 0.1,
    pricingUrl: "https://docs.mistral.ai/deployment/laplateforme/pricing",
    checkedAt: "2026-12-24",
  },

  // DeepSeek
  {
    id: "deepseek-v4-pro",
    provider: "DeepSeek",
    model: "DeepSeek V4 Pro",
    tier: "flagship",
    inputPrice: 1.32,
    outputPrice: 3.96,
    cachedInputPrice: 0.044,
    pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing/",
    checkedAt: "2026-12-24",
    pricingNote: "Peak rates. Off-peak: input $0.66, output $1.98, cache $0.022 per 1M tokens.",
  },
  {
    id: "deepseek-v4-flash",
    provider: "DeepSeek",
    model: "DeepSeek V4 Flash",
    tier: "budget",
    inputPrice: 0.3,
    outputPrice: 1.2,
    cachedInputPrice: 0.006,
    pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing/",
    checkedAt: "2026-12-24",
    pricingNote: "Peak rates. Off-peak: input $0.15, output $0.60, cache $0.003 per 1M tokens.",
  },

  // Groq
  {
    id: "gpt-oss-120b",
    provider: "Groq",
    model: "GPT OSS 120B",
    tier: "flagship",
    inputPrice: 0.33,
    outputPrice: 0.71,
    pricingUrl: "https://console.groq.com/docs/pricing",
    checkedAt: "2026-12-24",
  },
  {
    id: "gpt-oss-20b",
    provider: "Groq",
    model: "GPT OSS 20B",
    tier: "budget",
    inputPrice: 0.17,
    outputPrice: 0.36,
    pricingUrl: "https://console.groq.com/docs/pricing",
    checkedAt: "2026-12-24",
  },
]
