# SaaS Pricing Catalog & Quote Builder

A premium, glassmorphic Next.js web application built for sales analysts to configure SaaS product catalogs (products, tiers, base rates, and paid feature add-ons) and generate itemized, shareable customer quotes.

## 🚀 Deployed URL & Codebase
- **Live Deployment on Vercel**: [https://hiring-task-himanshu.vercel.app](https://hiring-task-himanshu.vercel.app)
- **GitHub Repository**: [https://github.com/himanshusharma1059-sys/hiring_task](https://github.com/himanshusharma1059-sys/hiring_task)

---

## 🛠️ Features Completed

### Part 1: Pricing Catalog Manager
- **Product Management**: Ability to create multiple SaaS products with custom descriptions.
- **Product Tiers**: Ability to define product tiers (e.g. Starter, Growth, Enterprise) and set their base monthly per-seat prices.
- **Feature Matrix**: Ability to create features and set availability per tier:
  - **Included**: Included at no extra cost.
  - **Paid Add-on**: Available for purchase on top.
  - **Not Available**: Off-limits for that tier.
- **Add-on Pricing Models**: Fully models the three required pricing structures for paid add-ons:
  - **Fixed monthly price** (flat monthly rate).
  - **Per-seat price** (scales dynamically).
  - **Percentage of product price** (calculated relative to the base product seat cost after term discounts).

### Part 2: Quote Calculator & Shareable Views
- **Quote Calculator**:
  - Select any configured product, product tier, and input base seat counts.
  - Configure contract terms with standard discounts (Monthly: 0%, Annual: 15%, Two-year: 25%).
  - Toggle available paid add-ons.
  - **Independent Seat Quantities**: For per-seat add-ons, set custom seat counts separate from the main product's seat count.
  - **Custom Quote Discount**: Optionally apply an overall quote-wide percentage discount (0% to 99%).
  - Enter client name and save.
- **Saved Quote Logs**: Browse historical quote submissions, check totals, and copy Markdown proposals.
- **Public Shareable Proposal Page**:
  - Generates a unique, read-only proposal page at `/quote/[id]` that can be shared with clients without requiring authentication.
  - Features an itemized table detailing exactly **how each line-item cost was calculated** using math formulas.
  - Displays contract terms, base rates, sub-totals, discounts, monthly totals, and Total Contract Value (TCV).

---

## 💻 Running the Application Locally

### Prerequisites
- Node.js (v18.x or newer)
- Docker (optional, for local PostgreSQL)

### Local Setup
1. **Clone the Repository**:
   ```bash
   git clone https://github.com/himanshusharma1059-sys/saas-pricing-catalog.git
   cd saas-pricing-catalog
   ```

2. **Configure Database**:
   The application uses **PostgreSQL**. For ease of local development, a Docker Compose file is provided.
   - Start the local PostgreSQL instance:
     ```bash
     docker compose up -d
     ```
   - Ensure the `.env` file lists the correct connection string:
     ```env
     DATABASE_URL="postgresql://catalog_user:catalog_password@localhost:5432/saas_catalog?schema=public"
     ```

3. **Install Dependencies**:
   ```bash
   npm install
   ```

4. **Initialize DB & Run Seed**:
   Sync your database tables and seed sample pricing catalog data:
   ```bash
   npx prisma db push
   npx prisma db seed
   ```

5. **Start Dev Server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

> [!NOTE]
> **In-Memory Fallback Mode**: If `DATABASE_URL` is omitted or local database connection fails, the app automatically switches to **In-Memory Database Mode**. This allows you to explore the tool instantly without setting up Postgres!

---

## 🧪 Testing

### Unit Tests (Vitest)
Unit tests cover all pricing math calculations, discount structures, independent seat counts, and percent-of-base calculations.
```bash
npx vitest run
```

### End-to-End Tests (Playwright)
E2E tests automate the full workflow: adding catalog products/tiers/features, setting availability/pricing models, building a quote with custom options, saving it, and verifying calculations on the public shareable quote URL.
```bash
npx playwright test
```

---

## 🧠 Architecture & Design Decisions

1. **Decoupled Pricing Math Engine (`src/lib/pricing.ts`)**:
   We isolated the SaaS pricing formulas into a separate utility. This guarantees that the Quote Calculator UI, the quote save controller, the public shareable invoice, and the test suite all share a single source of truth for math, preventing drift.
2. **Dual Database / In-Memory State**:
   We built a robust wrapper in `src/lib/db.ts` that tries connecting to PostgreSQL via Prisma. If it fails (such as in offline testing or default Vercel deployments), it seamlessly falls back to a global in-memory catalog pre-seeded with the example dataset. This makes local review and deployments zero-config.
3. **Public Read-Only Dynamic Route (`/quote/[id]`)**:
   We created a clean client page that resolves the quote and catalog data, calculating line-item equations dynamically. The page is fully responsive, print-friendly, and has zero authentication requirements, fulfilling client-sharing criteria.

---

## 💡 Assumptions Made
- **Term Discounts**: Applied strictly to the base product per-seat price (as specified in `catalog-example.xlsx`). Add-ons are billed separately.
- **Percent of Product Cost Add-on**: Calculated against the *monthly base product cost* after the contract term discount has been applied.
- **Add-on Seat Default**: When a per-seat add-on is selected, it defaults to the main product's seat count, but the analyst can change it to any arbitrary quantity.
- **Currency**: Fixed to USD (`$`), with all amounts formatted to 2 decimal places.

---

## ❓ Questions We Would Have Asked
- **Term Discount Applicability**: Do term discounts (15% for Annual, 25% for Two-Year) apply to per-seat add-ons as well, or only to the base product subscription price? (We assumed base product only).
- **Add-on Seat Caps**: Should custom seat counts for add-ons be capped at the main product seat count? (We allowed any quantity).
- **Security & Deletion**: Should catalog items be deleteable, or is catalog archiving sufficient?

---

## 🔮 What to Build Next
1. **Revision Versioning**: Allow editing existing quotes by saving them as new versions (e.g. `Acme proposal - v2`).
2. **PDF Generator**: Add a "Download PDF" button to download the quote proposal locally.
3. **Multi-Currency Support**: Model conversions and localize catalog items for global operations.
4. **Roles & Permissions**: Introduce authentication to separate analysts (write catalog) from clients (read quote).
