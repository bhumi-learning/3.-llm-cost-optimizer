# Meterline — LLM Cost Optimizer

> **Deployment status:** Live on Render. Frontend, backend, manual cost optimization, report saving, and public report sharing have been deployed and tested.

Meterline is an LLM cost-optimization tool for developers, founders, and engineering teams that want to understand and reduce their model API spend. It lets users describe one or more workloads, estimate current and optimized costs, compare model options, and save a report through an email-based lead form.

## Project links

- **Live application:** `https://meterline-optimizer.onrender.com
- **Backend health endpoint:** `https://three-llm-cost-optimizer.onrender.com/api/health
- **GitHub repository:** https://github.com/bhumi-learning/3.-llm-cost-optimizer
- **Demo video:** [Watch Meterline Demo](https://drive.google.com/file/d/1HoENMTWb-Fs948cBxbcmuRjGjx4l66On/view?usp=sharing)

## Screenshots

Add at least three real screenshots of the deployed application to `docs/screenshots/` and update the paths below before submission. Do not use mockups in place of screenshots of the working product.

| Screen | Screenshot |
|---|---|
| Workload input and AI intake | `docs/screenshots/workload-input.png` |
| Cost analysis and savings breakdown | `docs/screenshots/cost-analysis.png` |
| Saved public report | `docs/screenshots/public-report.png` |

## Features

- **Multi-workload input:** Add multiple workload lines and specify the provider, model, task, monthly requests, input tokens, output tokens, repeated-prefix share, and batch-eligible share.
- **Plain-English AI intake:** Send a workload description to the backend and convert it into structured fields. The extracted values are returned for user review before calculation.
- **Deterministic cost calculations:** Cost calculations run in application code rather than being delegated to the language model.
- **Model comparison:** Compare estimated monthly costs across budget, balanced, and flagship model tiers.
- **Optimization estimates:** Show model-switching, prompt-caching, and batch-processing savings estimates, with the assumptions displayed to users.
- **Persistent form state:** Workload inputs are stored in browser local storage so a page reload does not immediately clear the form.
- **Lead capture and report storage:** Save an analysis with an email address and optional company, role, and monthly-spend information in Supabase.
- **Public report route:** Generate a unique report URL. The public report endpoint returns report data without selecting the lead's email or company fields.
- **Abuse controls:** Validate AI intake input, limit request rates, and enforce a configurable daily AI budget in the backend.

> Savings are estimates, not guarantees. Provider pricing, cache eligibility, and batch eligibility can change. Users should verify current provider terms before making purchasing decisions.

## Tech stack

- **Frontend:** React, TypeScript, Vite
- **Backend:** Node.js, Express, TypeScript
- **AI intake:** OpenAI API with JSON response formatting and Zod validation
- **Database:** Supabase (Postgres)
- **Email:** Resend
- **Validation and protection:** Zod, `express-rate-limit`, request-body size limit
- **Tests:** Vitest

## Run locally

### Requirements

- Node.js and npm
- A Supabase project with the `public.leads` table configured
- An OpenAI API key for the AI intake feature
- A Resend API key for report email delivery (optional for local development)

### 1. Install dependencies

```bash
npm install
```

On Windows PowerShell, this project has been run with:

```powershell
npm.cmd install
```

### 2. Configure environment variables

Create a `.env` file in the project root. Copy the variable names from `.env.example` and add your own values locally.

```env
PORT=3001
CLIENT_ORIGIN=http://localhost:5173
PUBLIC_APP_URL=http://localhost:5173

OPENAI_API_KEY=your_openai_api_key
OPENAI_MODEL=gpt-4o-mini
OPENAI_INPUT_PRICE_PER_MILLION=your_input_price
OPENAI_OUTPUT_PRICE_PER_MILLION=your_output_price
DAILY_BUDGET_USD=5

SUPABASE_URL=your_supabase_project_url
SUPABASE_SECRET_KEY=your_supabase_secret_key

RESEND_API_KEY=your_resend_api_key
RESEND_FROM_EMAIL=Meterline <onboarding@resend.dev>
```

Keep real secrets only in `.env` and in the hosting provider's private environment-variable settings. **Never commit `.env`, API keys, database secret keys, or email-provider keys.** The `.env.example` file must contain placeholders only.

### 3. Start the backend

Open a terminal in the project root:

```powershell
npm.cmd run server
```

The backend listens on port `3001` by default. Check it at `http://localhost:3001/api/health`.

### 4. Start the frontend

Open a second terminal in the project root:

```powershell
npm.cmd run dev
```

Open the local Vite URL shown in the terminal (normally `http://localhost:5173`). Keep both terminals running while testing the application.

### 5. Run tests

```powershell
npm.cmd test
```

The current cost-engine and optimization-engine test suites have previously passed 16 tests. Re-run the tests before submission and update this statement if the test count or result changes.

## Backend safeguards

The backend currently applies the following controls:

- AI description length is limited to 10–3,000 characters.
- JSON request bodies are limited to 10 KB.
- AI parsing is rate-limited to 10 requests per IP per 15-minute window.
- Lead submissions are rate-limited to 5 requests per IP per hour.
- The AI endpoint reserves estimated request cost against a configurable daily budget (`DAILY_BUDGET_USD`, default `$5`).
- AI output is parsed as JSON and validated against a Zod schema before it is returned to the frontend.
- Public report retrieval selects report ID, report data, and creation time; it does not select lead email or company fields.

**Operational limitation:** the daily usage counter is held in server memory. It resets on server restart and is not shared between multiple backend instances. A production multi-instance deployment should move budget accounting to a shared, atomic store such as Redis or a database-backed ledger.

## Database setup

The backend expects a Supabase table named `public.leads` with fields compatible with the following schema:

```sql
CREATE TABLE public.leads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL,
    company TEXT,
    role TEXT,
    monthly_spend_band TEXT,
    report_id UUID NOT NULL DEFAULT gen_random_uuid(),
    report_data JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX leads_report_id_unique
    ON public.leads(report_id);

ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON TABLE public.leads TO service_role;
```

The Supabase secret/service-role key is used only by the backend. It must never be exposed through a frontend environment variable or committed to Git.

## Deployment

The application requires a deployed frontend **and** a reachable backend. A frontend deployment alone is not sufficient because AI parsing, lead capture, report storage, and public-report retrieval use the Express API.

Before deploying, update the frontend API requests so they use the deployed backend URL (rather than `http://localhost:3001`). Configure the production frontend origin in the backend's `CLIENT_ORIGIN`, and set `PUBLIC_APP_URL` to the deployed frontend URL so report emails contain the correct public link.

Suggested deployment sequence:

1. Deploy the Express backend to a Node.js hosting service.
2. Add all backend environment variables in that service's private settings.
3. Verify the deployed `/api/health` endpoint.
4. Deploy the Vite frontend as a static site using `npm run build` and publish the generated `dist/` directory.
5. Configure the frontend to call the deployed backend URL.
6. Test AI intake, report saving, public report retrieval, and email delivery using the deployed URLs.
7. Replace the placeholders in **Project links** with the real URLs.

**Deployment is not complete until both frontend and backend work from a separate browser/device and the public report URL loads outside localhost.**

## Email delivery note

Resend is integrated for report emails. The current test sender (`onboarding@resend.dev`) is restricted to the Resend account's verified recipient during testing. Sending to arbitrary users requires a verified sending domain and a valid sender address. Do not describe general-recipient production email delivery as enabled until this has been configured and tested.

## Decisions and trade-offs

1. **React + TypeScript + Vite:** Chosen for a typed component-based UI and a fast development workflow. The trade-off is that the Express API must be deployed and configured separately from the static frontend.
2. **AI for extraction, code for cost calculations:** The language model helps users turn natural language into structured workload information. Deterministic TypeScript functions calculate costs so the model cannot invent or alter monetary results.
3. **Supabase for persistence:** Supabase provides managed Postgres storage for leads and saved reports. The trade-off is reliance on a hosted database and careful handling of its backend-only secret key.
4. **Resend for transactional email:** Resend provides a focused email API and a simple backend integration. Its test sender is limited; production delivery to other recipients requires a verified domain.
5. **In-memory daily AI budget for the initial version:** This keeps the first implementation simple and avoids another infrastructure dependency. The trade-off is that the counter resets on server restart and is not safe for multiple backend instances; a shared store is needed before scaling.

## Required project documentation

The assignment submission also requires these files at the repository root. Add each file and complete it with accurate project-specific information before submitting:

### Engineering

- `ARCHITECTURE.md`
- `BUILD_LOG.md`
- `RETRO.md`
- `TESTS.md`
- `PRICING_SOURCES.md`
- `MODEL_TIERS.md`
- `PROMPTS.md`
- `.github/workflows/ci.yml`

### Product and business

- `GTM.md`
- `UNIT_ECONOMICS.md`
- `CUSTOMER_CONVERSATIONS.md` — must contain notes from three real conversations; do not invent interviews.
- `LANDING_COPY.md`
- `METRICS.md`

## Before final submission

- [ ] Replace the live frontend and backend URL placeholders.
- [ ] Add at least three genuine screenshots from the deployed product.
- [ ] Add the demo video link.
- [ ] Confirm `.env` and all secrets are absent from Git history and the client bundle.
- [ ] Confirm all tests pass and CI checks are green.
- [ ] Verify public report links work outside localhost and do not expose lead details.
- [ ] Verify email behaviour and clearly disclose any sender restrictions.
- [ ] Complete every required engineering and business document listed above.
- [ ] Run Lighthouse on the deployed mobile site and record the actual scores.
- [ ] Submit the GitHub URL, live deployed URL, and required details through the assignment's Google Form.
