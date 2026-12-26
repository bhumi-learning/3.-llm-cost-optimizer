
import { useEffect, useState, type FormEvent } from "react";
import {
  calculateMonthlyCost,
  formatCurrency,
} from "./costEngine";
import { pricingDatabase } from "./pricing";
import { optimizeWorkload } from "./optimizationEngine";

// Use the deployed API URL in production and localhost during local development.
const API_BASE_URL = (
  (import.meta as unknown as { env?: { VITE_API_BASE_URL?: string } }).env
    ?.VITE_API_BASE_URL ||"https://three-llm-cost-optimizer.onrender.com"
).replace(/\/$/, "");

type Workload = {
  id: number;
  name: string;
  provider: string;
  modelId: string;
  task: string;
  requests: string;
  inputTokens: string;
  outputTokens: string;
  repeatedPrefixShare: string;
  batchEligibleShare: string;
};

const providers = Array.from(
  new Set(pricingDatabase.map((item) => item.provider))
);

function getModelPrice(modelId: string, provider: string) {
  return (
    pricingDatabase.find((item) => item.id === modelId && item.provider === provider) ??
    pricingDatabase.find((item) => item.provider === provider)
  );
}

function getModelsForProvider(provider: string) {
  return pricingDatabase.filter((item) => item.provider === provider);
}

function formatTier(tier: string) {
  return tier.charAt(0).toUpperCase() + tier.slice(1);
}

function getTierRecommendations(workload: Workload) {
  const requestsPerMonth = Number(workload.requests);
  const inputTokensPerRequest = Number(workload.inputTokens);
  const outputTokensPerRequest = Number(workload.outputTokens);

  const tiers = [
    { tier: "budget", label: "Budget-friendly" },
    { tier: "mid", label: "Balanced" },
    { tier: "flagship", label: "Flagship" },
  ] as const;

  return tiers.flatMap(({ tier, label }) => {
    const candidates = pricingDatabase
      .filter((model) => model.tier === tier)
      .map((model) => ({
        model,
        monthlyCost: calculateMonthlyCost({
          requestsPerMonth,
          inputTokensPerRequest,
          outputTokensPerRequest,
          inputPricePerMillion: model.inputPrice,
          outputPricePerMillion: model.outputPrice,
        }).monthlyCost,
      }))
      .sort((a, b) => a.monthlyCost - b.monthlyCost);

    if (candidates.length === 0) return [];
    return [{ label, ...candidates[0] }];
  });
}

const initialWorkload: Workload = {
  id: 1,
  name: "Customer support chatbot",
  provider: "OpenAI",
  modelId: "gpt-6.3-astra",
  task: "Customer support",
  requests: "100000",
  inputTokens: "800",
  outputTokens: "250",
  repeatedPrefixShare: "30",
  batchEligibleShare: "20",
};

function App() {
  const [workloads, setWorkloads] = useState<Workload[]>(() => {
    try {
      const savedWorkloads = localStorage.getItem("meterline-workloads-v1");
      if (savedWorkloads) {
        const parsed = JSON.parse(savedWorkloads) as Workload[];
        if (
          Array.isArray(parsed) &&
          parsed.length > 0 &&
          parsed.every(
            (item) =>
              item &&
              typeof item.id === "number" &&
              typeof item.name === "string" &&
              typeof item.provider === "string" &&
              typeof item.modelId === "string" &&
              typeof item.task === "string" &&
              typeof item.requests === "string" &&
              typeof item.inputTokens === "string" &&
              typeof item.outputTokens === "string" &&
              typeof item.repeatedPrefixShare === "string" &&
              typeof item.batchEligibleShare === "string"
          )
        ) {
          return parsed;
        }
      }
    } catch {
      // If saved browser data is unavailable or invalid, use the starter workload.
    }
    return [initialWorkload];
  });
  const [showResults, setShowResults] = useState(false);
  const [error, setError] = useState("");
  const [aiDescription, setAiDescription] = useState("");
  const [isParsing, setIsParsing] = useState(false);
  const [aiMessage, setAiMessage] = useState("");
  const [leadEmail, setLeadEmail] = useState("");
  const [leadCompany, setLeadCompany] = useState("");
  const [leadRole, setLeadRole] = useState("");
  const [monthlySpendBand, setMonthlySpendBand] = useState("");
  const [isSavingReport, setIsSavingReport] = useState(false);
  const [saveReportError, setSaveReportError] = useState("");
  const [savedReportUrl, setSavedReportUrl] = useState("");
  const reportId = window.location.pathname.match(/^\/report\/([^/]+)\/?$/)?.[1] ?? "";
  const [publicReport, setPublicReport] = useState<any>(null);
  const [isLoadingPublicReport, setIsLoadingPublicReport] = useState(false);
  const [publicReportError, setPublicReportError] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem("meterline-workloads-v1", JSON.stringify(workloads));
    } catch {
      // The app remains usable if browser storage is disabled or full.
    }
  }, [workloads]);

  useEffect(() => {
    if (!reportId) return;

    const loadPublicReport = async () => {
      setIsLoadingPublicReport(true);
      setPublicReportError("");
      try {
        const response = await fetch(`${API_BASE_URL}/api/reports/${encodeURIComponent(reportId)}`);
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || "Unable to load this report.");
        }
        setPublicReport(data);
      } catch (err) {
        setPublicReportError(
          err instanceof Error ? err.message : "Unable to connect to the report service."
        );
      } finally {
        setIsLoadingPublicReport(false);
      }
    };

    void loadPublicReport();
  }, [reportId]);

  const updateWorkload = (
    id: number,
    field: keyof Workload,
    value: string
  ) => {
    setWorkloads((current) =>
      current.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      )
    );
    setShowResults(false);
    setError("");
  };

  const addWorkload = () => {
    setWorkloads((current) => [
      ...current,
      {
        id: Date.now(),
        name: "",
        provider: "OpenAI",
        modelId: getModelsForProvider("OpenAI")[0]?.id ?? "",
        task: "General",
        requests: "10000",
        inputTokens: "500",
        outputTokens: "200",
        repeatedPrefixShare: "0",
        batchEligibleShare: "0",
      },
    ]);
    setShowResults(false);
    setError("");
  };

  const removeWorkload = (id: number) => {
    if (workloads.length === 1) return;

    setWorkloads((current) =>
      current.filter((item) => item.id !== id)
    );
    setShowResults(false);
    setError("");
  };

  const parseWorkloadWithAI = async () => {
    setAiMessage("");
    setError("");

    if (aiDescription.trim().length < 10) {
      setAiMessage("Please describe your workload in at least 10 characters.");
      return;
    }

    setIsParsing(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/parse-workload`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: aiDescription.trim() }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "AI could not parse this workload.");
      }

      const parsed = data.workload;
      setWorkloads((current) =>
        current.map((item, index) =>
          index === 0
            ? {
                ...item,
                name: String(parsed.name || item.name),
                task: String(parsed.task || item.task),
                requests: String(parsed.requests ?? 0),
                inputTokens: String(parsed.inputTokens ?? 0),
                outputTokens: String(parsed.outputTokens ?? 0),
              }
            : item
        )
      );
      setShowResults(false);
      setAiMessage("AI extracted the details into the first workload. Please review and edit every value before calculating.");
    } catch (err) {
      setAiMessage(
        err instanceof Error
          ? err.message
          : "Could not connect to the AI service. Check that the backend is running."
      );
    } finally {
      setIsParsing(false);
    }
  };

  const results = workloads.map((workload) => {
    const model = getModelPrice(workload.modelId, workload.provider);

    if (!model) {
      throw new Error(`No pricing data found for ${workload.provider}.`);
    }

    const cost = calculateMonthlyCost({
      requestsPerMonth: Number(workload.requests),
      inputTokensPerRequest: Number(workload.inputTokens),
      outputTokensPerRequest: Number(workload.outputTokens),
      inputPricePerMillion: model.inputPrice,
      outputPricePerMillion: model.outputPrice,
    });

    const optimization = optimizeWorkload({
      currentModelId: model.id,
      requestsPerMonth: Number(workload.requests),
      inputTokensPerRequest: Number(workload.inputTokens),
      outputTokensPerRequest: Number(workload.outputTokens),
      repeatedPrefixShare: Number(workload.repeatedPrefixShare) / 100,
      batchEligibleShare: Number(workload.batchEligibleShare) / 100,
    });

    return { model, ...cost, optimization };
  });

  const totalMonthlyCost = results.reduce(
    (total, result) => total + result.monthlyCost,
    0
  );

  const totalAnnualCost = totalMonthlyCost * 12;

  const optimizedMonthlyCost = results.reduce(
    (total, result) => total + result.optimization.optimizedMonthlyCost,
    0
  );

  const totalMonthlySavings = Math.max(
    0,
    totalMonthlyCost - optimizedMonthlyCost
  );

  const optimizedAnnualCost = optimizedMonthlyCost * 12;
  const totalAnnualSavings = totalMonthlySavings * 12;

  const formatDisplayCurrency = (amount: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);

  const savingsByLever = [
    {
      label: "Model switching",
      amount: results.reduce(
        (total, result) => total + result.optimization.modelSwitchSavings,
        0
      ),
      color: "#9b83ff",
    },
    {
      label: "Prompt caching",
      amount: results.reduce(
        (total, result) => total + result.optimization.cachingSavings,
        0
      ),
      color: "#6f9dff",
    },
    {
      label: "Batch processing",
      amount: results.reduce(
        (total, result) => total + result.optimization.batchSavings,
        0
      ),
      color: "#55d6a0",
    },
  ];
  const largestLeverSaving = Math.max(
    1,
    ...savingsByLever.map((lever) => lever.amount)
  );

  const analyzeWorkload = () => {
    const hasInvalidInput = workloads.some((workload) => {
      const numbers = [
        workload.requests,
        workload.inputTokens,
        workload.outputTokens,
        workload.repeatedPrefixShare,
        workload.batchEligibleShare,
      ];

      return (
        !workload.name.trim() ||
        numbers.some(
          (value) =>
            value.trim() === "" ||
            !Number.isFinite(Number(value)) ||
            Number(value) < 0
        ) ||
        Number(workload.repeatedPrefixShare) > 100 ||
        Number(workload.batchEligibleShare) > 100
      );
    });

    if (hasInvalidInput) {
      setError(
        "Enter a workload name and valid numbers. Repeated prefix and batch eligible shares must be between 0 and 100."
      );
      setShowResults(false);
      return;
    }

    setError("");
    setShowResults(true);
  };

  const saveReport = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaveReportError("");
    setSavedReportUrl("");
    setIsSavingReport(true);

    // Only workload and cost information is placed in report_data.
    // Contact details are sent separately and are not part of the public report.
    const reportData = {
      generatedAt: new Date().toISOString(),
      currency: "USD",
      summary: {
        currentMonthlyCost: totalMonthlyCost,
        optimizedMonthlyCost,
        monthlySavings: totalMonthlySavings,
        currentAnnualCost: totalAnnualCost,
        optimizedAnnualCost,
        annualSavings: totalAnnualSavings,
      },
      savingsByLever: savingsByLever.map((lever) => ({
        label: lever.label,
        amount: lever.amount,
      })),
      workloads: workloads.map((workload, index) => {
        const result = results[index];
        return {
          name: workload.name,
          provider: workload.provider,
          model: result.model.model,
          task: workload.task,
          requestsPerMonth: Number(workload.requests),
          inputTokensPerRequest: Number(workload.inputTokens),
          outputTokensPerRequest: Number(workload.outputTokens),
          currentMonthlyCost: result.monthlyCost,
          optimizedMonthlyCost: result.optimization.optimizedMonthlyCost,
          monthlySavings: result.optimization.totalSavings,
          savingsPercentage: result.optimization.savingsPercentage,
          recommendedModel: result.optimization.recommendedModel.model,
          modelSwitchSavings: result.optimization.modelSwitchSavings,
          cachingSavings: result.optimization.cachingSavings,
          batchSavings: result.optimization.batchSavings,
          pricingUrl: result.model.pricingUrl,
        };
      }),
    };

    try {
      const response = await fetch(`${API_BASE_URL}/api/leads`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: leadEmail.trim(),
          company: leadCompany.trim() || undefined,
          role: leadRole.trim() || undefined,
          monthly_spend_band: monthlySpendBand || undefined,
          report_data: reportData,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Could not save your report. Please try again.");
      }

      const reportPath = data.reportUrl || (data.report_id ? `/report/${data.report_id}` : "");
      if (!reportPath) {
        throw new Error("The report was saved, but the server did not return a report link.");
      }

      setSavedReportUrl(new URL(reportPath, window.location.origin).toString());
    } catch (err) {
      setSaveReportError(
        err instanceof Error
          ? err.message
          : "Could not connect to the backend. Make sure the backend is running."
      );
    } finally {
      setIsSavingReport(false);
    }
  };

  if (reportId) {
    const report = publicReport?.report;
    const summary = report?.summary;
    const publicMoney = (amount: number) =>
      new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: report?.currency || "USD",
        maximumFractionDigits: 2,
      }).format(Number(amount) || 0);

    return (
      <div className="app-shell" style={{ minHeight: "100vh", color: "#f4f5fb", background: "#090b12", padding: "40px 5%" }}>
        <main style={{ width: "min(900px, 100%)", margin: "0 auto" }}>
          <div style={{ color: "#a895ff", fontWeight: 800, letterSpacing: 2, fontSize: 12, marginBottom: 14 }}>METERLINE · PUBLIC REPORT</div>
          <h1 style={{ fontSize: "clamp(30px, 5vw, 44px)", margin: "0 0 12px" }}>Your LLM cost report</h1>
          <p style={{ color: "#9ba1b4", lineHeight: 1.7, marginBottom: 28 }}>A saved summary of workload costs and estimated optimization opportunities.</p>

          {isLoadingPublicReport && <div className="panel">Loading your report...</div>}
          {publicReportError && <div className="error-message" role="alert">{publicReportError}</div>}

          {report && summary && (
            <>
              <section className="overview">
                <div className="stat-card"><div className="stat-label">Current monthly spend</div><div className="stat-value">{publicMoney(summary.currentMonthlyCost)}</div></div>
                <div className="stat-card"><div className="stat-label">Optimized monthly spend</div><div className="stat-value">{publicMoney(summary.optimizedMonthlyCost)}</div></div>
                <div className="stat-card"><div className="stat-label">Estimated monthly savings</div><div className="stat-value">{publicMoney(summary.monthlySavings)}</div></div>
              </section>

              <section className="panel" style={{ marginTop: 20 }}>
                <h2>Annual estimate</h2>
                <div className="breakdown">
                  <div className="breakdown-row"><span>Current annual spend</span><span>{publicMoney(summary.currentAnnualCost)}</span></div>
                  <div className="breakdown-row"><span>Optimized annual spend</span><span>{publicMoney(summary.optimizedAnnualCost)}</span></div>
                  <div className="breakdown-row"><span>Estimated annual savings</span><span>{publicMoney(summary.annualSavings)}</span></div>
                </div>
              </section>

              <section className="panel" style={{ marginTop: 20 }}>
                <h2>Workload breakdown</h2>
                {(report.workloads || []).map((item: any, index: number) => (
                  <div className="breakdown" key={`${item.name || "workload"}-${index}`}>
                    <div className="breakdown-row"><span>Workload</span><span>{item.name}</span></div>
                    <div className="breakdown-row"><span>Current model</span><span>{item.provider} · {item.model}</span></div>
                    <div className="breakdown-row"><span>Recommended model</span><span>{item.recommendedModel}</span></div>
                    <div className="breakdown-row"><span>Current monthly cost</span><span>{publicMoney(item.currentMonthlyCost)}</span></div>
                    <div className="breakdown-row"><span>Optimized monthly cost</span><span>{publicMoney(item.optimizedMonthlyCost)}</span></div>
                    <div className="breakdown-row"><span>Estimated monthly savings</span><span>{publicMoney(item.monthlySavings)}</span></div>
                  </div>
                ))}
              </section>

              <p className="demo-warning" style={{ marginTop: 20 }}>Savings are estimates based on the workload inputs and pricing assumptions at the time this report was created. Verify provider pricing and model suitability before making purchasing decisions.</p>
              <p className="bottom-note">Report ID: {publicReport.reportId}</p>
            </>
          )}

          <p style={{ marginTop: 28 }}><a href="/" style={{ color: "#b6a2ff" }}>← Back to LLM Cost Optimizer</a></p>
        </main>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Manrope:wght@400;500;600;700;800&display=swap');

        * { box-sizing: border-box; }

        body {
          margin: 0;
          background: #090b12;
          color: #f4f5fb;
          font-family: 'DM Sans', sans-serif;
        }

        button, input, select { font: inherit; }

        .app-shell {
          min-height: 100vh;
          background:
            radial-gradient(ellipse at 75% 0%, rgba(91,75,180,.16), transparent 35%),
            #090b12;
        }

        .topbar {
          min-height: 76px;
          border-bottom: 1px solid #202332;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 6%;
          background: rgba(10,12,20,.88);
        }

        .brand {
          display: flex;
          align-items: center;
          gap: 11px;
          font-family: 'Manrope', sans-serif;
          font-size: 19px;
          font-weight: 800;
        }

        .brand-mark {
          width: 35px;
          height: 35px;
          border-radius: 11px;
          display: grid;
          place-items: center;
          background: linear-gradient(135deg,#9675ff,#6244d7);
        }

        .brand-name span { color: #a998ff; }

        .nav-links {
          display: flex;
          gap: 30px;
          color: #9da2b5;
          font-size: 13px;
        }

        .nav-links a {
          color: inherit;
          text-decoration: none;
        }

        .nav-links a.active { color: white; }

        .status {
          border: 1px solid #2d3544;
          background: #151b25;
          border-radius: 30px;
          padding: 8px 12px;
          color: #b8c5d7;
          font-size: 11px;
        }

        .status-dot {
          display: inline-block;
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #55d6a0;
          margin-right: 7px;
        }

        .main {
          width: min(1120px,88%);
          margin: auto;
          padding: 58px 0 80px;
        }

        .eyebrow {
          color: #a895ff;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 2px;
          margin-bottom: 17px;
        }

        h1 {
          font-family: 'Manrope',sans-serif;
          font-size: clamp(34px,5vw,53px);
          line-height: 1.13;
          letter-spacing: -2.4px;
          margin: 0;
        }

        h1 span {
          background: linear-gradient(90deg,#b6a2ff,#7e9dff);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
        }

        .hero-copy {
          max-width: 620px;
          color: #9ba1b4;
          line-height: 1.8;
          font-size: 14px;
          margin: 18px 0 34px;
        }

        .overview {
          display: grid;
          grid-template-columns: repeat(3,1fr);
          gap: 14px;
          margin-bottom: 34px;
        }

        .stat-card {
          border: 1px solid #242838;
          background: linear-gradient(145deg,#151925,#10131d);
          border-radius: 14px;
          padding: 19px 20px;
        }

        .stat-label {
          color: #8f96aa;
          font-size: 12px;
          margin-bottom: 12px;
        }

        .stat-value {
          font-family: 'Manrope',sans-serif;
          font-size: 22px;
          font-weight: 800;
        }

        .stat-note {
          color: #737b90;
          font-size: 11px;
          margin-top: 7px;
        }

        .panel {
          border: 1px solid #272b3c;
          background: rgba(17,20,31,.92);
          border-radius: 17px;
          padding: 25px;
        }

        .panel-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 15px;
          margin-bottom: 23px;
        }

        h2 {
          font-family: 'Manrope',sans-serif;
          font-size: 18px;
          margin: 0 0 7px;
        }

        .panel-subtitle {
          color: #8991a6;
          font-size: 12px;
          line-height: 1.6;
        }

        .workload-card {
          border: 1px solid #292e40;
          background: #111520;
          border-radius: 13px;
          padding: 19px;
          margin-bottom: 14px;
        }

        .workload-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 18px;
        }

        .workload-title {
          font-size: 13px;
          font-weight: 700;
        }

        .workload-number {
          color: #9e8cff;
          margin-right: 9px;
        }

        .remove-button {
          color: #9299aa;
          background: transparent;
          border: 0;
          cursor: pointer;
          font-size: 12px;
        }

        .remove-button:hover { color: #ff8585; }

        .field-grid {
          display: grid;
          grid-template-columns: repeat(3,1fr);
          gap: 15px;
        }

        .field { min-width: 0; }

        .field label {
          display: block;
          color: #aab0c1;
          font-size: 11px;
          font-weight: 600;
          margin-bottom: 8px;
        }

        .field input,.field select {
          width: 100%;
          height: 41px;
          padding: 0 11px;
          color: #f0f1f8;
          background: #0c1019;
          border: 1px solid #30364a;
          border-radius: 8px;
          outline: none;
          font-size: 12px;
        }

        .field input:focus,.field select:focus {
          border-color: #9279ff;
          box-shadow: 0 0 0 3px rgba(146,121,255,.1);
        }

        .field select option { background: #111520; }

        .actions {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-top: 22px;
          flex-wrap: wrap;
        }

        .secondary-button,.primary-button {
          border-radius: 9px;
          padding: 12px 17px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          transition: .2s ease;
        }

        .secondary-button {
          color: #c3b8ff;
          background: #1a1830;
          border: 1px solid #3c326c;
        }

        .primary-button {
          color: white;
          border: 1px solid #9278ff;
          background: linear-gradient(135deg,#8d70f6,#654bd0);
        }

        .primary-button:hover { transform: translateY(-1px); }

        .error-message {
          margin-top: 16px;
          padding: 13px;
          border: 1px solid #713b48;
          background: #291820;
          border-radius: 9px;
          color: #ffb5c0;
          font-size: 12px;
        }

        .results {
          margin-top: 25px;
          padding-top: 22px;
          border-top: 1px solid #292e40;
        }

        .results-heading {
          margin-bottom: 16px;
        }

        .results-heading h2 { margin-bottom: 6px; }

        .demo-warning {
          color: #e8c88a;
          font-size: 11px;
          line-height: 1.6;
          margin-top: 8px;
        }

        .result-grid {
          display: grid;
          grid-template-columns: repeat(2,1fr);
          gap: 13px;
        }

        .result-card {
          border: 1px solid #34304f;
          background: #171729;
          border-radius: 12px;
          padding: 18px;
        }

        .result-label {
          color: #a8a4c1;
          font-size: 12px;
          margin-bottom: 10px;
        }

        .result-value {
          color: #d4caff;
          font-family: 'Manrope',sans-serif;
          font-size: 25px;
          font-weight: 800;
          overflow-wrap: anywhere;
        }

        .savings-panel {
          margin-top: 18px;
          padding: 19px;
          border: 1px solid #292e40;
          border-radius: 12px;
          background: #111520;
        }

        .savings-panel h3 {
          margin: 0 0 7px;
          color: #f1efff;
          font-family: 'Manrope',sans-serif;
          font-size: 15px;
        }

        .savings-intro {
          margin: 0 0 18px;
          color: #8991a6;
          font-size: 11px;
          line-height: 1.6;
        }

        .lever-row { margin-top: 15px; }

        .lever-meta {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 8px;
          color: #c8cadd;
          font-size: 12px;
        }

        .lever-track {
          height: 9px;
          overflow: hidden;
          border-radius: 20px;
          background: #25293a;
        }

        .lever-fill {
          height: 100%;
          border-radius: inherit;
          transition: width .25s ease;
        }

        .recommendations-panel {
          padding: 16px;
          border-top: 1px solid #292e40;
          background: #111520;
        }

        .recommendations-heading {
          margin: 0 0 5px;
          color: #f1efff;
          font-family: 'Manrope', sans-serif;
          font-size: 14px;
        }

        .recommendations-note {
          margin: 0 0 13px;
          color: #8991a6;
          font-size: 11px;
          line-height: 1.6;
        }

        .recommendation-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 10px;
        }

        .recommendation-card {
          min-width: 0;
          padding: 12px;
          border: 1px solid #30364b;
          border-radius: 9px;
          background: #171c2a;
        }

        .recommendation-type {
          color: #aa98ff;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .04em;
          text-transform: uppercase;
        }

        .recommendation-model {
          margin: 7px 0;
          color: #f0edff;
          font-size: 12px;
          font-weight: 700;
          overflow-wrap: anywhere;
        }

        .recommendation-provider {
          color: #9ba3b7;
          font-size: 10px;
        }

        .recommendation-cost {
          margin-top: 10px;
          color: #d9d1ff;
          font-size: 13px;
          font-weight: 700;
        }

        .recommendation-link {
          display: inline-block;
          margin-top: 8px;
          color: #b6a2ff;
          font-size: 10px;
          text-decoration: none;
        }

        .breakdown {
          margin-top: 17px;
          border: 1px solid #292e40;
          border-radius: 11px;
          overflow: hidden;
        }

        .breakdown-row {
          display: flex;
          justify-content: space-between;
          gap: 15px;
          padding: 13px 15px;
          border-bottom: 1px solid #292e40;
          font-size: 12px;
        }

        .breakdown-row:last-child { border-bottom: 0; }

        .breakdown-row span:first-child { color: #a0a6b8; }

        .breakdown-row span:last-child {
          color: #e4e0ff;
          text-align: right;
        }

        .bottom-note {
          text-align: center;
          color: #697186;
          font-size: 11px;
          margin-top: 25px;
        }

        .lead-capture {
          margin-top: 20px;
          padding: 20px;
          border: 1px solid #393253;
          border-radius: 12px;
          background: linear-gradient(145deg, #19172b, #111520);
        }

        .lead-capture h3 {
          margin: 0 0 7px;
          color: #f1efff;
          font-family: 'Manrope', sans-serif;
          font-size: 15px;
        }

        .lead-capture-copy {
          margin: 0 0 16px;
          color: #9691ad;
          font-size: 11px;
          line-height: 1.7;
        }

        .lead-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 13px;
        }

        .lead-field label {
          display: block;
          margin-bottom: 7px;
          color: #aab0c1;
          font-size: 11px;
          font-weight: 600;
        }

        .lead-field input,
        .lead-field select {
          width: 100%;
          min-height: 40px;
          padding: 0 11px;
          border: 1px solid #30364a;
          border-radius: 8px;
          outline: none;
          background: #0c1019;
          color: #f0f1f8;
          font: inherit;
          font-size: 12px;
        }

        .lead-field input:focus,
        .lead-field select:focus {
          border-color: #9279ff;
          box-shadow: 0 0 0 3px rgba(146,121,255,.1);
        }

        .lead-capture .primary-button:disabled {
          opacity: .65;
          cursor: wait;
        }

        .lead-error {
          margin-top: 13px;
          color: #ffb5c0;
          font-size: 12px;
          line-height: 1.6;
        }

        .lead-success {
          margin-top: 14px;
          padding: 13px;
          border: 1px solid #28634d;
          border-radius: 9px;
          background: #10251e;
          color: #a8edc9;
          font-size: 12px;
          line-height: 1.7;
          overflow-wrap: anywhere;
        }

        .lead-success a {
          color: #c7baff;
          font-weight: 700;
        }

        @media(max-width:700px) {
          .lead-grid { grid-template-columns: 1fr; }
          .recommendation-grid { grid-template-columns: 1fr; }
          .topbar { padding: 0 5%; min-height: 66px; }
          .nav-links { display: none; }
          .main { width: 90%; padding-top: 40px; }
          h1 { letter-spacing: -1.5px; }
          .overview { grid-template-columns: 1fr; gap: 10px; }
          .field-grid { grid-template-columns: 1fr; gap: 13px; }
          .panel { padding: 17px; }
          .panel-heading { flex-direction: column; }
          .actions { align-items: stretch; }
          .actions button { width: 100%; }
          .result-grid { grid-template-columns: 1fr; }
        }
      `}</style>

      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">M</div>
          <div className="brand-name">
            meterline<span>.</span>
          </div>
        </div>

        <nav className="nav-links">
          <a className="active" href="#optimizer">Optimizer</a>
          <a href="#results">Results</a>
          <a href="#about">About</a>
        </nav>

        <div className="status">
          <span className="status-dot" />
          Workspace ready
        </div>
      </header>

      <main className="main" id="optimizer">
        <div className="eyebrow">LLM COST INTELLIGENCE</div>

        <h1>
          Make your AI workload
          <br />
          <span>cost less. Do more.</span>
        </h1>

        <p className="hero-copy">
          Understand what your LLM API usage costs today and
          discover smarter ways to reduce your monthly spend
          without compromising quality.
        </p>

        <section className="overview">
          <div className="stat-card">
            <div className="stat-label">Providers available</div>
            <div className="stat-value">06</div>
            <div className="stat-note">Demo provider selection</div>
          </div>

          <div className="stat-card">
            <div className="stat-label">Workload lines</div>
            <div className="stat-value">{workloads.length}</div>
            <div className="stat-note">Included in this analysis</div>
          </div>

          <div className="stat-card">
            <div className="stat-label">Estimated monthly cost</div>
            <div className="stat-value">
              {showResults
                ? formatCurrency(totalMonthlyCost)
                : "Not calculated"}
            </div>
            <div className="stat-note">Based on listed provider model rates</div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Analyze your workload</h2>
              <div className="panel-subtitle">
                Enter your monthly API usage. Add multiple workloads
                to include them in one calculation.
              </div>
            </div>
            <div className="status">Step 01 / Workload details</div>
          </div>

          <div style={{ border: "1px solid #393253", background: "#171528", borderRadius: 12, padding: 18, marginBottom: 20 }}>
            <div style={{ color: "#c6baff", fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
              Describe your workload with AI
            </div>
            <p style={{ color: "#9691ad", fontSize: 12, lineHeight: 1.6, margin: "0 0 12px" }}>
              Describe your LLM usage in plain English. AI will fill the first workload form; you can review and edit the values.
            </p>
            <textarea
              value={aiDescription}
              onChange={(event) => setAiDescription(event.target.value)}
              maxLength={3000}
              rows={4}
              placeholder="Example: I run a customer support chatbot with 100,000 requests per month, 800 input tokens and 250 output tokens per request."
              style={{ width: "100%", resize: "vertical", padding: 12, color: "#f0f1f8", background: "#0c1019", border: "1px solid #39364f", borderRadius: 8, font: "inherit", fontSize: 12, lineHeight: 1.6 }}
            />
            <button
              className="secondary-button"
              onClick={parseWorkloadWithAI}
              disabled={isParsing}
              style={{ marginTop: 12, opacity: isParsing ? 0.65 : 1, cursor: isParsing ? "wait" : "pointer" }}
            >
              {isParsing ? "Parsing with AI..." : "✦ Parse with AI"}
            </button>
            {aiMessage && (
              <div role="status" style={{ marginTop: 12, color: aiMessage.startsWith("AI extracted") ? "#8fe0b9" : "#ffb5c0", fontSize: 12, lineHeight: 1.6 }}>
                {aiMessage}
              </div>
            )}
          </div>

          {workloads.map((workload, index) => (
            <div className="workload-card" key={workload.id}>
              <div className="workload-top">
                <div className="workload-title">
                  <span className="workload-number">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  Workload details
                </div>

                {workloads.length > 1 && (
                  <button
                    className="remove-button"
                    onClick={() => removeWorkload(workload.id)}
                  >
                    Remove
                  </button>
                )}
              </div>

              <div className="field-grid">
                <div className="field">
                  <label>Workload name</label>
                  <input
                    value={workload.name}
                    placeholder="e.g. Support chatbot"
                    onChange={(event) =>
                      updateWorkload(
                        workload.id,
                        "name",
                        event.target.value
                      )
                    }
                  />
                </div>

                <div className="field">
                  <label>Current provider</label>
                  <select
                    value={workload.provider}
                    onChange={(event) => {
                      const nextProvider = event.target.value;
                      const firstModel = getModelsForProvider(nextProvider)[0];
                      setWorkloads((current) =>
                        current.map((item) =>
                          item.id === workload.id
                            ? { ...item, provider: nextProvider, modelId: firstModel?.id ?? "" }
                            : item
                        )
                      );
                      setShowResults(false);
                      setError("");
                    }}
                  >
                    {providers.map((provider) => (
                      <option key={provider}>{provider}</option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label>Model (tier)</label>
                  <select
                    value={workload.modelId}
                    onChange={(event) =>
                      updateWorkload(workload.id, "modelId", event.target.value)
                    }
                  >
                    {getModelsForProvider(workload.provider).map((model) => (
                      <option key={model.id} value={model.id}>
                        {model.model} · {formatTier(model.tier)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label>Task type</label>
                  <select
                    value={workload.task}
                    onChange={(event) =>
                      updateWorkload(
                        workload.id,
                        "task",
                        event.target.value
                      )
                    }
                  >
                    <option>Customer support</option>
                    <option>General</option>
                    <option>Coding</option>
                    <option>Reasoning</option>
                    <option>Summarization</option>
                    <option>Classification</option>
                    <option>Content generation</option>
                  </select>
                </div>

                <div className="field">
                  <label>Requests per month</label>
                  <input
                    type="number"
                    min="0"
                    value={workload.requests}
                    onChange={(event) =>
                      updateWorkload(
                        workload.id,
                        "requests",
                        event.target.value
                      )
                    }
                  />
                </div>

                <div className="field">
                  <label>Average input tokens / request</label>
                  <input
                    type="number"
                    min="0"
                    value={workload.inputTokens}
                    onChange={(event) =>
                      updateWorkload(
                        workload.id,
                        "inputTokens",
                        event.target.value
                      )
                    }
                  />
                </div>

                <div className="field">
                  <label>Average output tokens / request</label>
                  <input
                    type="number"
                    min="0"
                    value={workload.outputTokens}
                    onChange={(event) =>
                      updateWorkload(
                        workload.id,
                        "outputTokens",
                        event.target.value
                      )
                    }
                  />
                </div>

                <div className="field">
                  <label>Repeated prompt prefix (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={workload.repeatedPrefixShare}
                    onChange={(event) =>
                      updateWorkload(workload.id, "repeatedPrefixShare", event.target.value)
                    }
                  />
                </div>

                <div className="field">
                  <label>Batch-eligible requests (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={workload.batchEligibleShare}
                    onChange={(event) =>
                      updateWorkload(workload.id, "batchEligibleShare", event.target.value)
                    }
                  />
                </div>
              </div>
            </div>
          ))}

          <div className="actions">
            <button
              className="secondary-button"
              onClick={addWorkload}
            >
              + Add another workload
            </button>

            <button
              className="primary-button"
              onClick={analyzeWorkload}
            >
              Calculate my cost →
            </button>
          </div>

          {error && (
            <div className="error-message" role="alert">
              {error}
            </div>
          )}

          {showResults && (
            <section className="results" id="results">
              <div className="results-heading">
                <h2>Your cost analysis</h2>
                <div className="panel-subtitle">
                  Estimated spend calculated from your workload inputs.
                </div>
                <div className="demo-warning">
                  Costs use the exact model selected for each workload. DeepSeek uses peak rates.
                  Provider pricing and eligibility can vary; verify the linked official pricing page
                  before making purchasing decisions.
                </div>
              </div>

              <div className="result-grid">
                <div className="result-card">
                  <div className="result-label">Current monthly spend</div>
                  <div className="result-value">{formatDisplayCurrency(totalMonthlyCost)}</div>
                </div>
                <div className="result-card">
                  <div className="result-label">Optimized monthly spend</div>
                  <div className="result-value">{formatDisplayCurrency(optimizedMonthlyCost)}</div>
                </div>
                <div className="result-card">
                  <div className="result-label">Estimated monthly savings</div>
                  <div className="result-value">{formatDisplayCurrency(totalMonthlySavings)}</div>
                </div>
                <div className="result-card">
                  <div className="result-label">Current annual spend</div>
                  <div className="result-value">{formatDisplayCurrency(totalAnnualCost)}</div>
                </div>
                <div className="result-card">
                  <div className="result-label">Optimized annual spend</div>
                  <div className="result-value">{formatDisplayCurrency(optimizedAnnualCost)}</div>
                </div>
                <div className="result-card">
                  <div className="result-label">Estimated annual savings</div>
                  <div className="result-value">{formatDisplayCurrency(totalAnnualSavings)}</div>
                </div>
              </div>

              <section className="savings-panel" aria-label="Savings by optimization lever">
                <h3>Savings by optimization lever</h3>
                <p className="savings-intro">
                  Estimated monthly savings attributed to each optimization step. These estimates
                  depend on the pricing and eligibility assumptions shown below.
                </p>
                {savingsByLever.map((lever) => (
                  <div className="lever-row" key={lever.label}>
                    <div className="lever-meta">
                      <span>{lever.label}</span>
                      <strong>{formatDisplayCurrency(lever.amount)}</strong>
                    </div>
                    <div
                      className="lever-track"
                      role="meter"
                      aria-label={`${lever.label} savings`}
                      aria-valuemin={0}
                      aria-valuemax={largestLeverSaving}
                      aria-valuenow={lever.amount}
                    >
                      <div
                        className="lever-fill"
                        style={{
                          width: `${Math.max(0, (lever.amount / largestLeverSaving) * 100)}%`,
                          background: lever.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </section>

              {workloads.map((workload, index) => {
                const result = results[index];

                return (
                  <div className="breakdown" key={workload.id}>
                    <div className="breakdown-row">
                      <span>{workload.name}</span>
                      <span>{workload.provider} · {result.model.model} ({formatTier(result.model.tier)})</span>
                    </div>

                    <div className="breakdown-row">
                      <span>Input token cost</span>
                      <span>{formatCurrency(result.inputCost)}</span>
                    </div>

                    <div className="breakdown-row">
                      <span>Output token cost</span>
                      <span>{formatCurrency(result.outputCost)}</span>
                    </div>

                    <div className="breakdown-row">
                      <span>Current monthly workload cost</span>
                      <span>{formatCurrency(result.monthlyCost)}</span>
                    </div>

                    <div className="recommendations-panel">
                      <h3 className="recommendations-heading">Top model options by price tier</h3>
                      <p className="recommendations-note">Lowest estimated monthly cost in each tier, calculated with this workload's request and token volumes. Tier labels are not a task-specific quality guarantee.</p>
                      <div className="recommendation-grid">
                        {getTierRecommendations(workload).map((recommendation) => (
                          <div className="recommendation-card" key={recommendation.model.id}>
                            <div className="recommendation-type">{recommendation.label}</div>
                            <div className="recommendation-model">{recommendation.model.model}</div>
                            <div className="recommendation-provider">{recommendation.model.provider}</div>
                            <div className="recommendation-cost">{formatDisplayCurrency(recommendation.monthlyCost)} / month</div>
                            <a className="recommendation-link" href={recommendation.model.pricingUrl} target="_blank" rel="noreferrer">Pricing source ↗</a>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="breakdown-row">
                      <span>Recommended same-tier model</span>
                      <span>{result.optimization.recommendedModel.model}</span>
                    </div>
                    <div className="breakdown-row">
                      <span>Estimated optimized cost</span>
                      <span>{formatCurrency(result.optimization.optimizedMonthlyCost)}</span>
                    </div>
                    <div className="breakdown-row">
                      <span>Estimated savings</span>
                      <span>{formatCurrency(result.optimization.totalSavings)} ({result.optimization.savingsPercentage.toFixed(1)}%)</span>
                    </div>
                    <div className="breakdown-row">
                      <span>Model switching savings</span>
                      <span>{formatCurrency(result.optimization.modelSwitchSavings)}</span>
                    </div>
                    <div className="breakdown-row">
                      <span>Prompt caching estimate</span>
                      <span>{formatCurrency(result.optimization.cachingSavings)}</span>
                    </div>
                    <div className="breakdown-row">
                      <span>Batch processing estimate</span>
                      <span>{formatCurrency(result.optimization.batchSavings)}</span>
                    </div>
                    <div className="breakdown-row">
                      <span>Official pricing source</span>
                      <span><a href={result.model.pricingUrl} target="_blank" rel="noreferrer" style={{ color: "#b6a2ff" }}>View source</a></span>
                    </div>
                  </div>
                );
              })}
              <div className="demo-warning">
                Optimization assumptions: model alternatives are compared within the same tier; caching applies only to the repeated input prefix; batch processing assumes a 50% discount on eligible remaining spend. Actual provider support and discounts must be verified. Savings are estimates, not guaranteed quotes.
              </div>

              <form className="lead-capture" onSubmit={saveReport}>
                <h3>Save your cost report</h3>
                <p className="lead-capture-copy">
                  Enter your email to save this analysis and generate a shareable report link. Your email and company details are stored separately and are not included in the public report.
                </p>

                <div className="lead-grid">
                  <div className="lead-field">
                    <label htmlFor="lead-email">Work email *</label>
                    <input
                      id="lead-email"
                      type="email"
                      value={leadEmail}
                      onChange={(event) => setLeadEmail(event.target.value)}
                      placeholder="you@company.com"
                      autoComplete="email"
                      required
                    />
                  </div>

                  <div className="lead-field">
                    <label htmlFor="lead-company">Company (optional)</label>
                    <input
                      id="lead-company"
                      type="text"
                      value={leadCompany}
                      onChange={(event) => setLeadCompany(event.target.value)}
                      placeholder="Your company"
                      autoComplete="organization"
                    />
                  </div>

                  <div className="lead-field">
                    <label htmlFor="lead-role">Your role (optional)</label>
                    <input
                      id="lead-role"
                      type="text"
                      value={leadRole}
                      onChange={(event) => setLeadRole(event.target.value)}
                      placeholder="e.g. Engineering lead"
                      autoComplete="organization-title"
                    />
                  </div>

                  <div className="lead-field">
                    <label htmlFor="monthly-spend-band">Current monthly AI spend (optional)</label>
                    <select
                      id="monthly-spend-band"
                      value={monthlySpendBand}
                      onChange={(event) => setMonthlySpendBand(event.target.value)}
                    >
                      <option value="">Select a range</option>
                      <option value="Under $1,000">Under $1,000</option>
                      <option value="$1,000-$5,000">$1,000–$5,000</option>
                      <option value="$5,000-$20,000">$5,000–$20,000</option>
                      <option value="$20,000-$100,000">$20,000–$100,000</option>
                      <option value="$100,000+">$100,000+</option>
                    </select>
                  </div>
                </div>

                <div className="actions">
                  <span className="panel-subtitle">* Required field</span>
                  <button className="primary-button" type="submit" disabled={isSavingReport}>
                    {isSavingReport ? "Saving report..." : "Save report and create link →"}
                  </button>
                </div>

                {saveReportError && (
                  <div className="lead-error" role="alert">{saveReportError}</div>
                )}

                {savedReportUrl && (
                  <div className="lead-success" role="status">
                    Your report has been saved. Share this link:
                    <br />
                    <a href={savedReportUrl} target="_blank" rel="noreferrer">{savedReportUrl}</a>
                  </div>
                )}
              </form>
            </section>
          )}
        </section>

        <div className="bottom-note" id="about">
          Meterline LLM Cost Optimizer · Provider pricing estimate
        </div>
      </main>
    </div>
  );
}

export default App;
