
# Meterline — Build Log

This document records the major implementation milestones and decisions made while building Meterline.

## Project Goal

Build a practical LLM cost optimization application that allows users to estimate workload costs, explore optimization opportunities, and save shareable reports.

## Milestone 1 — Project Setup

- Created the React + TypeScript application using Vite.
- Set up the Express and TypeScript backend.
- Organized frontend and backend responsibilities.
- Configured local development scripts.

## Milestone 2 — Cost Calculation Engine

- Implemented deterministic workload cost calculations.
- Added model pricing and model tier data structures.
- Implemented optimization calculations for model selection, caching, and batch processing.
- Added automated tests for cost and optimization calculations.

## Milestone 3 — Frontend Experience

- Built the workload input interface.
- Added manual workload entry.
- Added AI-assisted workload description input.
- Built cost analysis and optimization result views.
- Added report-saving and public report experiences.

## Milestone 4 — Backend and AI Integration

- Implemented Express API endpoints.
- Added workload parsing using the Gemini API through an OpenAI-compatible interface.
- Added Zod validation for AI-generated structured output.
- Added request rate limiting and input length validation.
- Added configurable daily AI budget controls.
- Preserved manual input as a fallback when AI parsing is unavailable.

## Milestone 5 — Persistence and Email

- Integrated Supabase for report and lead persistence.
- Integrated Resend for report email delivery.
- Added public report retrieval.
- Kept private lead information out of public report responses.

## Milestone 6 — Testing

- Added Vitest.
- Tested the cost calculation engine.
- Tested the optimization engine.
- Latest recorded test run: 2 test files passed, 16 tests passed.

## Milestone 7 — Deployment

- Deployed the frontend on Render.
- Deployed the backend on Render.
- Configured frontend-to-backend communication.
- Configured production environment variables.
- Verified the backend health endpoint.
- Tested manual workload calculation on the live application.
- Tested AI workload parsing on the live application.
- Tested report saving and public report access.

## Milestone 8 — Documentation and Demo

- Updated the README with live application and backend links.
- Added screenshots of the workload input, cost analysis, and public report.
- Added the demo video link.
- Added system architecture documentation.
- Continued preparing the remaining assignment documentation.

## Current Limitations

- AI parsing depends on Gemini API availability and free-tier quotas.
- The daily AI budget counter is in memory and resets when the server restarts.
- Resend's test sender has recipient restrictions.
- Production email delivery to arbitrary recipients requires appropriate sender-domain verification.
- Load testing and production-scale monitoring remain future improvements.

## Development Reflection

The project was developed incrementally, with emphasis on deterministic cost calculations, validated AI extraction, safe backend configuration, and a usable manual fallback.

The implementation prioritizes a functional MVP while documenting areas that need further work before large-scale production use.
