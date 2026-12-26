
# Meterline — System Architecture

## 1. Overview

Meterline is an LLM cost optimization lead-generation application for developers, founders, and engineering teams. It helps users describe their workloads, estimate current API costs, compare optimization options, and save shareable reports.

The application uses React and TypeScript for the frontend, an Express API for backend operations, Gemini for natural-language workload extraction, Supabase for persistence, and Resend for transactional email.

## 2. System Diagram

```mermaid
flowchart TD
    A[User / Browser] --> B[React + TypeScript Frontend]
    B --> C[Workload Input]
    C --> D{Input Method}
    D -->|Manual| E[Validated Workload]
    D -->|Plain English| F[Express API]
    F --> G[Rate Limit + Input Validation]
    G --> H[Gemini API]
    H --> I[JSON Response]
    I --> J[Zod Schema Validation]
    J --> E
    E --> K[Deterministic Cost Engine]
    K --> L[Model Comparison]
    L --> M[Optimization Results]
    M --> N[Save Report]
    N --> O[Express Backend]
    O --> P[Supabase Database]
    O --> Q[Resend Email]
    P --> R[Public Report Endpoint]
    R --> S[Shareable Report Page]
```

## 3. Data Flow

1. A visitor opens the React application and enters workload information manually or describes it in plain English.
2. Manual values are collected by the frontend. Plain-English descriptions are sent to the backend through `POST /api/parse-workload`.
3. The backend checks the request length, rate limit, daily AI budget, and required configuration before calling Gemini.
4. Gemini returns structured JSON containing the workload name, task, request count, input tokens, and output tokens.
5. Zod validates the returned values. The extracted values are returned for the user to review before calculation.
6. The deterministic TypeScript cost engine calculates estimated costs and optimization opportunities.
7. The user can submit an email address to save the report.
8. The backend stores the lead and report data in Supabase and attempts to send a report link using Resend.
9. A public report endpoint retrieves report data without exposing the lead's email or company information.

## 4. Technology Choices

| Layer | Technology | Reason |
|---|---|---|
| Frontend | React + TypeScript | Component-based UI and type safety |
| Build tool | Vite | Fast development and production builds |
| Backend | Node.js + Express | Separate API and server-side AI calls |
| AI intake | Gemini API through an OpenAI-compatible SDK | Natural-language extraction |
| Validation | Zod | Runtime schema validation |
| Database | Supabase / PostgreSQL | Persistent lead and report storage |
| Email | Resend | Transactional report emails |
| Testing | Vitest | Automated calculation tests |
| Hosting | Render | Separate frontend and backend deployments |

## 5. Cost and Latency Controls

- AI requests are rate-limited to 10 requests per 15 minutes per IP.
- Workload descriptions are limited to 3,000 characters.
- AI completion output is capped at 500 tokens.
- A configurable $5 daily AI budget is enforced in the backend.
- The budget reservation is based on estimated maximum request cost and adjusted using reported token usage.
- The daily budget counter is in memory, resets by UTC date, and resets if the backend restarts. It is a limitation of the current single-instance implementation.
- AI is used only for extracting structured workload information. Cost calculations remain deterministic application logic.
- Users can use manual input when AI extraction is unavailable.

## 6. Data Privacy

- Gemini API requests are made from the backend, not directly from the browser.
- API keys and database credentials are stored in private environment variables.
- Public report responses select report data without selecting lead email or company fields.
- The public report URL is accessible to anyone who has the link.

## 7. Scaling to 10,000 Reports per Day

For a higher-volume production deployment, I would:

1. Move the API to multiple stateless backend instances.
2. Use Redis for shared rate limits and atomic daily AI budget enforcement.
3. Add database indexes and review query performance for report retrieval.
4. Queue report emails and other non-critical operations in background workers.
5. Cache provider pricing data and refresh it on a controlled schedule.
6. Add request IDs, error tracking, latency monitoring, and usage dashboards.
7. Use database backups and retention policies for report data.
8. Add load testing before increasing production traffic.

## 8. Known Trade-offs

The initial implementation prioritizes a working, understandable MVP. The in-memory budget counter is not suitable for multiple instances or persistent accounting. The current email sender configuration may also require a verified sending domain for unrestricted production delivery. These limitations should be addressed before scaling.
```
