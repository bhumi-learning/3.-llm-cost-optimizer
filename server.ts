import "dotenv/config";
import express from "express";
import cors from "cors";
import OpenAI from "openai";
import { z } from "zod";

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(cors({
  origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
}));
app.use(express.json({ limit: "10kb" }));

const WorkloadSchema = z.object({
  name: z.string().min(1).max(100),
  task: z.string().min(1).max(100),
  requests: z.number().finite().nonnegative(),
  inputTokens: z.number().finite().nonnegative(),
  outputTokens: z.number().finite().nonnegative(),
});

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    message: "Meterline backend is running.",
  });
});

app.post("/api/parse-workload", async (req, res) => {
  const description = req.body?.description;

  if (
    typeof description !== "string" ||
    description.trim().length < 10 ||
    description.length > 3000
  ) {
    res.status(400).json({
      error: "Please enter a description between 10 and 3000 characters.",
    });
    return;
  }

  if (!process.env.OPENAI_API_KEY) {
    res.status(503).json({
      error: "AI service is not configured yet.",
    });
    return;
  }

  try {
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `Extract LLM workload information. Return JSON with exactly these fields:
{"name":"string","task":"string","requests":0,"inputTokens":0,"outputTokens":0}
Use only information supported by the description. Use 0 for missing numbers. Never invent usage numbers. All numbers must be non-negative.`,
        },
        {
          role: "user",
          content: description.trim(),
        },
      ],
    });

    const content = completion.choices[0]?.message?.content;

    if (!content) {
      res.status(502).json({ error: "AI returned an empty response." });
      return;
    }

    let parsed: unknown;

    try {
      parsed = JSON.parse(content);
    } catch {
      res.status(502).json({ error: "AI returned invalid JSON." });
      return;
    }

    const validation = WorkloadSchema.safeParse(parsed);

    if (!validation.success) {
      res.status(502).json({
        error: "AI response did not match the required workload format.",
      });
      return;
    }

    res.json({
      success: true,
      workload: validation.data,
      needsReview: true,
    });
  } catch (error) {
    console.error("Workload parsing failed:", error);
    res.status(500).json({
      error: "Unable to process workload. Please try again.",
    });
  }
});

app.listen(PORT, () => {
  console.log(`Meterline backend running at http://localhost:${PORT}`);
});
