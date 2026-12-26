
import "dotenv/config";
import express from "express";
import cors from "cors";
import OpenAI from "openai";
import { z } from "zod";
import { rateLimit } from "express-rate-limit";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";

const app = express();
const PORT = Number(process.env.PORT) || 3001;

const DAILY_BUDGET_USD = Number(process.env.DAILY_BUDGET_USD ?? 5);
const MAX_COMPLETION_TOKENS = 500;
const MAX_DESCRIPTION_LENGTH = 3000;
const inputPrice = Number(process.env.OPENAI_INPUT_PRICE_PER_MILLION);
const outputPrice = Number(process.env.OPENAI_OUTPUT_PRICE_PER_MILLION);

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl || !supabaseSecretKey) {
  throw new Error("Supabase environment variables are missing.");
}

const supabase = createClient(supabaseUrl, supabaseSecretKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

// Email is optional during local development.
const resendApiKey = process.env.RESEND_API_KEY;
const resend = resendApiKey ? new Resend(resendApiKey) : null;
const emailFrom = process.env.RESEND_FROM_EMAIL || "Meterline <onboarding@resend.dev>";

const publicAppUrl = (
  process.env.PUBLIC_APP_URL ||
  process.env.CLIENT_ORIGIN ||
  "http://localhost:5173"
).replace(/\/$/, "");

const WorkloadSchema = z.object({
  name: z.string().trim().min(1).max(100),
  task: z.string().trim().min(1).max(100),
  requests: z.number().finite().nonnegative(),
  inputTokens: z.number().finite().nonnegative(),
  outputTokens: z.number().finite().nonnegative(),
});

const LeadSchema = z.object({
  email: z.string().trim().email().max(254),
  company: z.string().trim().max(150).optional(),
  role: z.string().trim().max(100).optional(),
  monthly_spend_band: z.string().trim().max(50).optional(),
  report_data: z.record(z.string(), z.unknown()),
});

const ReportIdSchema = z.string().uuid();

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  })
);

app.use(express.json({ limit: "10kb" }));

const aiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: "Too many AI requests. Please try again later.",
  },
});

const leadRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: "Too many submissions. Please try again later.",
  },
});

let dailyUsage = {
  date: new Date().toISOString().slice(0, 10),
  reservedUsd: 0,
};

function resetDailyUsageIfNeeded() {
  const today = new Date().toISOString().slice(0, 10);

  if (dailyUsage.date !== today) {
    dailyUsage = {
      date: today,
      reservedUsd: 0,
    };
  }
}

function estimateMaximumCost(description: string): number {
  const estimatedInputTokens = Math.ceil(description.length / 3);
  const inputCost = (estimatedInputTokens * inputPrice) / 1_000_000;
  const outputCost =
    (MAX_COMPLETION_TOKENS * outputPrice) / 1_000_000;

  return inputCost + outputCost;
}

async function sendReportEmail(
  to: string,
  reportUrl: string
): Promise<boolean> {
  if (!resend) {
    console.warn("Report email skipped: RESEND_API_KEY is not configured.");
    return false;
  }

  try {
    const { error } = await resend.emails.send({
      from: emailFrom,
      to,
      subject: "Your Meterline LLM Cost Optimization Report",
      text: [
        "Your LLM cost optimization report is ready.",
        "",
        `View your private report link: ${reportUrl}`,
        "",
        "This report link can be opened by anyone who has the URL. Your email and company details are not shown on the public report page.",
        "",
        "— Meterline",
      ].join("\n"),
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#202333;line-height:1.6">
          <h1 style="font-size:24px;margin-bottom:8px">Your report is ready</h1>
          <p>Your LLM cost optimization report has been saved successfully.</p>
          <p style="margin:28px 0">
            <a href="${reportUrl}" style="display:inline-block;background:#7660d8;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:700">View your report</a>
          </p>
          <p style="font-size:13px;color:#626779">This report link can be opened by anyone who has the URL. Your email and company details are not shown on the public report page.</p>
          <p style="margin-top:28px">— Meterline</p>
        </div>
      `,
    });

    if (error) {
      console.error("Resend could not send report email:", error.message);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Report email failed:", error);
    return false;
  }
}

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    message: "Meterline backend is running.",
    supabaseConfigured: true,
    emailConfigured: Boolean(resend),
  });
});

// Save lead and report in Supabase, then email the public report link.
app.post("/api/leads", leadRateLimiter, async (req, res) => {
  const validation = LeadSchema.safeParse(req.body);

  if (!validation.success) {
    res.status(400).json({
      error: "Please provide a valid email and report data.",
    });
    return;
  }

  try {
    const lead = validation.data;

    const { data, error } = await supabase
      .from("leads")
      .insert({
        email: lead.email,
        company: lead.company || null,
        role: lead.role || null,
        monthly_spend_band: lead.monthly_spend_band || null,
        report_data: lead.report_data,
      })
      .select("report_id")
      .single();

    if (error || !data) {
      console.error("Supabase lead save failed:", error);
      res.status(500).json({
        error: "Unable to save your report. Please try again.",
      });
      return;
    }

    const reportUrl = `${publicAppUrl}/report/${encodeURIComponent(data.report_id)}`;
    const emailSent = await sendReportEmail(lead.email, reportUrl);

    res.status(201).json({
      success: true,
      reportId: data.report_id,
      reportUrl: `/report/${data.report_id}`,
      emailSent,
      message: emailSent
        ? "Your report has been saved and emailed successfully."
        : "Your report has been saved. Email delivery is not available yet.",
    });
  } catch (error) {
    console.error("Lead submission failed:", error);

    res.status(500).json({
      error: "Unable to save your report. Please try again.",
    });
  }
});

// Fetch a public report without exposing lead information.
app.get("/api/reports/:reportId", async (req, res) => {
  const validation = ReportIdSchema.safeParse(req.params.reportId);

  if (!validation.success) {
    res.status(400).json({
      error: "Invalid report ID.",
    });
    return;
  }

  try {
    const { data, error } = await supabase
      .from("leads")
      .select("report_id, report_data, created_at")
      .eq("report_id", validation.data)
      .single();

    if (error || !data) {
      res.status(404).json({
        error: "Report not found.",
      });
      return;
    }

    res.json({
      success: true,
      reportId: data.report_id,
      report: data.report_data,
      createdAt: data.created_at,
    });
  } catch (error) {
    console.error("Public report fetch failed:", error);

    res.status(500).json({
      error: "Unable to load report.",
    });
  }
});

// Parse workload using Gemini AI.
app.post("/api/parse-workload", aiRateLimiter, async (req, res) => {
  const description = req.body?.description;

  if (
    typeof description !== "string" ||
    description.trim().length < 10 ||
    description.trim().length > MAX_DESCRIPTION_LENGTH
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

  if (
    !Number.isFinite(inputPrice) ||
    !Number.isFinite(outputPrice) ||
    inputPrice < 0 ||
    outputPrice < 0
  ) {
    res.status(503).json({
      error: "AI pricing configuration is missing or invalid.",
    });
    return;
  }

  if (!Number.isFinite(DAILY_BUDGET_USD) || DAILY_BUDGET_USD <= 0) {
    res.status(503).json({
      error: "Daily AI budget configuration is invalid.",
    });
    return;
  }

  resetDailyUsageIfNeeded();

  const cleanDescription = description.trim();
  const estimatedCost = estimateMaximumCost(cleanDescription);

  if (dailyUsage.reservedUsd + estimatedCost > DAILY_BUDGET_USD) {
    res.status(429).json({
      error: "Daily AI budget reached. Please try again tomorrow.",
    });
    return;
  }

  dailyUsage.reservedUsd += estimatedCost;
  let reservationFinalized = false;

  try {
    // Gemini API connection through OpenAI-compatible endpoint.
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      baseURL:
        process.env.OPENAI_BASE_URL ||
        "https://generativelanguage.googleapis.com/v1beta/openai/",
    });

    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gemini-3.8-flash",
      max_completion_tokens: MAX_COMPLETION_TOKENS,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `
You extract LLM workload information from a user description.
Return a JSON object with exactly these fields:
{
  "name": "string",
  "task": "string",
  "requests": number,
  "inputTokens": number,
  "outputTokens": number
}
Rules:
- Use only information supported by the user's description.
- If a numeric value is missing, use 0.
- Never invent usage numbers.
- Do not estimate missing requests or token counts.
- Use a short workload name and task description.
- All numeric values must be finite and non-negative.
- Return JSON only.
          `,
        },
        {
          role: "user",
          content: cleanDescription,
        },
      ],
    });

    const usage = completion.usage;

    if (usage) {
      const actualCost =
        (usage.prompt_tokens * inputPrice +
          usage.completion_tokens * outputPrice) /
        1_000_000;

      dailyUsage.reservedUsd = Math.max(
        0,
        dailyUsage.reservedUsd - estimatedCost + actualCost
      );

      reservationFinalized = true;
    }

    const content = completion.choices[0]?.message?.content;

    if (!content) {
      res.status(502).json({
        error: "AI returned an empty response.",
      });
      return;
    }

    let parsed: unknown;

    try {
      parsed = JSON.parse(content);
    } catch {
      res.status(502).json({
        error: "AI returned invalid JSON.",
      });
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
    if (!reservationFinalized) {
      dailyUsage.reservedUsd = Math.max(
        0,
        dailyUsage.reservedUsd - estimatedCost
      );
    }

    console.error("Workload parsing failed:", error);

    res.status(500).json({
      error: "Unable to process workload. Please try again.",
    });
  }
});

// Handle malformed JSON and unexpected errors.
app.use(
  (
    error: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    if (error instanceof SyntaxError) {
      res.status(400).json({
        error: "Invalid JSON request.",
      });
      return;
    }

    console.error("Server error:", error);

    res.status(500).json({
      error: "Internal server error.",
    });
  }
);

app.listen(PORT, () => {
  console.log(`Meterline backend running at http://localhost:${PORT}`);
  console.log("Supabase client initialized.");
  console.log(
    resend
      ? "Resend email client initialized."
      : "Resend email is not configured."
  );
});
