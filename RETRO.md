
# Meterline — Project Retrospective

## 1. The Hardest Bug I Encountered

One of the hardest problems I faced during this project was getting the public report page to work correctly after deployment.

The report-saving feature was working, and the backend could successfully store report data in Supabase. However, when I opened a public report URL directly in the browser, the page returned a Not Found response. Initially, I was unsure whether the issue was related to the database, the backend API, or frontend routing.

I approached the problem by checking the backend health endpoint and verifying that the report could be retrieved from the API. This helped me narrow the issue down to the frontend deployment rather than the report storage logic.

The actual problem was that the application was deployed as a static site. Direct navigation to a nested React route such as `/report/:reportId` was not automatically serving the React application.

I fixed this by adding a rewrite rule in Render that redirects frontend routes to `/index.html`. After the change was deployed, I opened a public report URL directly and confirmed that the report displayed the current monthly cost, optimized cost, and estimated savings.

This experience taught me to debug deployment problems systematically. I learned to test the frontend, backend, database, and routing separately instead of assuming that every error belongs to the same layer.

## 2. A Decision I Reversed During the Week

My original AI workload extraction implementation used the OpenAI API. During development, I discovered that the available OpenAI API credits had been exhausted. Continuing with that configuration would have required adding billing, which was not a suitable option for completing this project.

Instead of removing the AI intake feature, I reconsidered the provider. I explored Google AI Studio and selected Gemini because it offers an OpenAI-compatible API interface.

I updated the backend client configuration to support a configurable base URL. This allowed me to keep the existing SDK-based integration while changing the API provider through backend environment variables. I also configured the Gemini API key on Render rather than exposing it in the frontend or repository.

After deploying the changes, I tested the AI Parse feature on the live Meterline website using a customer-support chatbot workload description. The application successfully extracted the workload information.

The important lesson was that an application's AI provider should not be unnecessarily difficult to replace. Keeping provider configuration separate from business logic makes future changes easier.

I also learned that a free API tier still has usage limits and availability constraints, so the application must retain a manual input fallback rather than depending entirely on AI.

## 3. How My Intake Prompt Evolved

The purpose of the AI intake feature is to convert a natural-language workload description into structured values that the deterministic cost engine can use.

An early validation test used the input `hello`. This description did not contain enough useful workload information, so the backend rejected it instead of sending an unsuitable request to the AI service.

I improved the intake process by defining a clearer output structure with five fields: workload name, task, monthly requests, input tokens per request, and output tokens per request.

I also refined the system prompt to instruct the model to return JSON, use only information supported by the user's description, avoid inventing request or token counts, and use zero when numerical information is missing.

For example, a description such as:

`We run a customer support chatbot handling 12000 requests per month. Each request uses 1500 input tokens and 500 output tokens.`

should produce structured workload values that the user can review.

I added Zod validation to check the AI response before returning it to the frontend. Invalid JSON or an unexpected schema is rejected rather than being passed into the cost engine.

The application also enforces a minimum and maximum description length and retains manual input as a fallback.

This helped me understand that good AI integration is not just about writing a prompt. It also requires validation, clear constraints, error handling, and user review.

## 4. How I Used AI Coding Tools

I used ChatGPT as a coding assistant throughout the project. It helped me understand implementation steps, work through errors, prepare code, review deployment configuration, and document technical decisions.

I also used Google AI Studio to create a Gemini API key. Gemini is integrated into Meterline for natural-language workload extraction. The actual cost calculations remain in deterministic TypeScript code rather than being delegated to the language model.

I did not treat generated code as automatically correct. I ran the production build, started the backend locally, and executed the automated tests. The latest recorded test run passed 16 tests across two test files.

One issue I caught during deployment configuration involved duplicate environment variable names. I initially tried to add variables that already existed in Render. Render rejected the duplicates, so I corrected the configuration by editing the existing variables instead of adding new copies.

I also checked the live health endpoint and manually tested AI Parse, report saving, and public report access after deployment.

AI tools helped me move faster, but I remained responsible for checking whether the code compiled, whether the tests passed, whether the application worked, and whether credentials were handled safely.

This experience taught me to use AI as an assistant rather than treating its output as a substitute for understanding and testing.

## 5. Self-Rating

- **Discipline: 8/10** — I stayed committed to the project, worked through technical and deployment difficulties, and continued improving the application.

- **Code quality: 7/10** — I used TypeScript, separated frontend and backend responsibilities, added validation and safeguards, and maintained automated tests. Some areas still need improvement before production-scale use.

- **Design sense: 7/10** — I focused on making workload entry, cost analysis, optimization results, and public reports understandable and usable.

- **Problem-solving: 8/10** — I worked through frontend routing, deployment configuration, API integration, and testing problems, and verified important changes locally and on the live application.

- **Product thinking: 8/10** — I considered the full user journey, including workload input, cost optimization, lead capture, report sharing, data privacy, and manual fallback when AI parsing is unavailable.
