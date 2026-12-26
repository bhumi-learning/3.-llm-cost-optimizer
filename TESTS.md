
# Meterline — Testing Documentation

## 1. Testing Tools

The project uses:

- Vitest for automated tests.
- TypeScript compiler checks through the production build.
- Manual testing in the browser for frontend and deployed application flows.

## 2. Automated Test Coverage

The current automated test suite contains two test files.

| Test file | Tests | Purpose |
|---|---:|---|
| `src/costEngine.test.ts` | 7 | Verify cost calculation behaviour |
| `src/optimizationEngine.test.ts` | 9 | Verify optimization calculation behaviour |
| **Total** | **16** | **Both test files passed** |

## 3. Latest Test Results

Command:

```bash
npm.cmd test
```

Latest recorded output:

```text
Test Files  2 passed (2)
Tests       16 passed (16)
```

All 16 tests passed in the latest recorded run.

## 4. Production Build Check

Command:

```bash
npm.cmd run build
```

Result:

- TypeScript build completed successfully.
- Vite production build completed successfully.
- Production frontend assets were generated in the `dist/` directory.

## 5. Backend Startup Check

Command:

```bash
npm.cmd run server
```

Observed result:

- Meterline backend started at port 3001.
- Supabase client initialized.
- Resend email client initialized.

The local backend startup check completed successfully.

## 6. Manual Application Checks

The following flows were manually checked during development:

| Feature | Observed result |
|---|---|
| Backend health endpoint | Returned status `ok` |
| Manual workload calculation | Worked on the deployed application |
| AI workload parsing | Successfully extracted the sample workload |
| Report saving | Success message displayed |
| Public report page | Displayed current cost, optimized cost, and estimated savings |
| Frontend deployment | Live on Render |
| Backend deployment | Live on Render |

## 7. Test Limitations

The current 16 automated tests cover the cost and optimization engines. They do not represent complete end-to-end or load-test coverage.

The following improvements are still needed:

- Automated tests for backend API endpoints.
- Automated tests for invalid AI responses and schema failures.
- Automated tests for rate limits and daily budget enforcement.
- Automated tests for lead saving and public report retrieval.
- Browser-based end-to-end tests.
- Load testing before production-scale usage.

## 8. How to Run Tests Locally

Install dependencies:

```bash
npm install
```

Run automated tests:

```bash
npm test
```

Run the production build:

```bash
npm run build
```

Start the backend locally:

```bash
npm run server
```

On Windows PowerShell, the corresponding commands used during development were prefixed with `npm.cmd`.
