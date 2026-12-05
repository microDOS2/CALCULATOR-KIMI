# Channel Calculator

A client-side React calculator for multi-channel product pricing, profitability, commissions, subscriptions, campaigns, and cash-flow planning.

## Run locally

Requirements: Node.js 20 or later.

```bash
npm ci
npm run dev
```

The development server runs on port 3000.

## Quality checks

```bash
npm test              # Unit and financial regression tests
npm run test:coverage # Coverage report
npm run test:e2e      # Real browser, mobile, export, and accessibility workflows
npm run lint          # ESLint
npm run build         # TypeScript and production build
npm run preview       # Serve the production build
```

Financial regression tests use independently calculated expected values. When changing a formula, add a test that covers both its numerical result and its units (order quantity versus monthly volume). Browser tests also require every view to expose working field help and verify representative formulas, keyboard focus, and mobile touch behavior.

## Field help and formulas

Inputs and calculated outputs provide accessible explanation controls that work with hover, keyboard focus, and touch. Help text distinguishes business meaning, mathematical formulas, units and scope, interpretation, and worked examples where useful. Table headers and chart metrics use the same conventions. Nonnumeric fields describe their function without forcing irrelevant formulas.

## Core model conventions

- **Order quantity** models a particular order and its channel mix.
- **Monthly volume** models recurring production, overhead allocation, dashboard profitability, and cash flow. It is not the order quantity.
- Fixed overhead is divided across monthly packs in channels enabled for overhead.
- Channel operating profit subtracts COGS, allocated overhead, and that channel's shipping cost.
- Blended operating profit and break-even include weighted shipping.
- Retail, wholesale, and distributor customer payment terms control their respective cash receipts. Zero-day terms are collected in month one; other terms use whole-month delays.
- COGS cash timing uses inventory lead time plus supplier payment terms.
- Hourly payroll is converted to monthly cost as `hourly rate × hours/week × 52 / 12`.
- Each subscription plan retains its own subscribers, price, growth, churn, and product COGS in cash-flow projections. Subscriber growth uses fractional expected values internally and whole subscribers for display.
- Cash breakeven is the first month of the sustained positive ending-balance run through month 12; it is `N/A` if the year does not end in an uninterrupted positive run.
- Override **gross** basis uses channel revenue. **Net** basis deducts COGS, not overhead or shipping.
- The weight-based shipping table applies to **retail only**. Wholesale and distributor retain separate flat per-pack rates.

## State, scenarios, and sharing

The application has no backend. Scenarios and autosaves are stored in the current browser's local storage.

The URL hash contains the calculator state so a copied link can reproduce the model. Current links use JSONCrush and LZ-String compression and omit unchanged default templates. Existing `c~` and legacy links remain readable. Very large scenarios can still exceed practical URL limits; the application warns when it cannot safely update a share URL.

**Share links contain business assumptions such as costs, prices, salaries, and commissions. Compression is not encryption. Share them only with intended recipients.** URL fragments are stored in browser history and anyone with the link can decode them.

CSV and Excel exports include the summary plus PO line items, monthly cash flow, and active subscription projections. Excel places detailed projections on separate worksheets. Scenario labels are included in export filenames. CSV import accepts comma-, tab-, and semicolon-delimited content. Saving is blocked at 50 scenarios rather than silently removing older work.

For browser tests, run `npx playwright install chromium` once before `npm run test:e2e`.

## Main source map

- `src/lib/calculator.ts` — authoritative financial calculations
- `src/hooks/useCalculator.ts` — state, migration, URL persistence, scenarios, and updates
- `src/lib/audit.ts` — change detection and audit entries
- `src/components/tabs/` — calculator workflows and presentations
- `src/lib/__tests__/` — independent financial regression tests

## Technology

React, TypeScript, Vite, Tailwind CSS, Radix UI/shadcn components, Recharts, and Vitest.
