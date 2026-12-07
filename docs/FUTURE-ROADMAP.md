# Docita Future Roadmap (P0 to P3)

**Scope:** Forward execution roadmap bridging release gate readiness, pilot clinic onboarding, clinical workflow depth, and ecosystem integration (including standalone migration from **ClinicFlow**). See [`DOCITA_IMPROVEMENT_BACKLOG.md`](./operations/DOCITA_IMPROVEMENT_BACKLOG.md), [`ONBOARDING.md`](./ONBOARDING.md), and [`CONNECTOR_PARTNER_ROADMAP.md`](./CONNECTOR_PARTNER_ROADMAP.md) for current baselines.

---

## P0 -- Release Gate Unblocking, Security & Open PR Stabilization

1. **Close Remaining Production Release Blockers**
   - Restore required CI/deploy secrets documented in `docs/operations/DOCITA_IMPROVEMENT_BACKLOG.md` (`CLOUDFLARE_API_TOKEN`, `TURNSTILE_SECRET_KEY`), establish the `api-latency-gate` `R02` baseline, and verify staging soak checks end-to-end.
2. **Triage Dependabot & Land Open Engineering PRs**
   - Review and resolve the 30 open Dependabot alerts and open PR queue (`#321` landing editorial redesign, `#328` audit transaction stability & staging capture pacing, `#330`/`#331`, and `#333` through `#338`: `i18next`, `hono`, `react-router`, `astro`, `fallow`, `multer`).
3. **Strict Worker Bundle & Database Guardrails**
   - Keep `pnpm check:worker-size:app`, `pnpm check:worker-size:internal`, `pnpm db:guardrail`, and `pnpm check:hygiene` green on every pull request touching `apps/**`, `packages/**`, and database migrations.

---

## P1 -- First Paying Pilot Clinics & ClinicFlow Upgrade Funnel

1. **Zero-Friction Clinic Onboarding & ClinicFlow Bridge**
   - Eliminate the zero-active-clinic gap by onboarding the first 3 to 5 live Indian pilot clinics using repeatable verification runbooks (`docs/runbooks/`) and deterministic local/staging seeds (`pnpm db:seed:local`).
   - Support native one-click import from **ClinicFlow** exports (`GET /api/exports/docita?format=json|csv`) so clinics starting on standalone WhatsApp reminders graduate seamlessly into full Docita EMR, queue, and billing workflows without re-entering registers.
2. **Operational Reliability & Restore Drills**
   - Automate scheduled verification across `.github/workflows/database-backup.yml` (timed restore tests), `.github/workflows/db-migrations.yml`, and appointment timestamp integrity audits (`pnpm db:repair-appointments`).
3. **Production E2E & Latency Regression Confidence**
   - Run `.github/workflows/frontend-critical-e2e.yml` and `.github/workflows/api-e2e.yml` on curated staging snapshots with deterministic error-budget alerting.

---

## P2 -- Clinical Depth, Specialty Templates & GST Billing

1. **Deepen OPD & Multi-Doctor Clinic Operations**
   - Expand structured consultation templates, specialty Rx presets, vital trend charts, and diagnostic lab report vaults tailored for busy multi-doctor Indian clinics.
2. **GST-Compliant Clinic Billing & Settlement Accounting**
   - Provide clean invoice numbering, HSN/SAC tax support, refund/credit-note auditability, and CA-ready accounting export alignment.
3. **ABDM / ABHA Integration Foundations**
   - Build consent-driven health record interoperability primitives aligned with Indian digital health standards (`ABHA` linking and FHIR-friendly document exports) behind strict RBAC & audit logging.

---

## P3 -- Multi-Branch Clinic Networks & Enterprise Readiness

1. **Multi-Branch Analytics & Cross-Clinic RBAC**
   - Deliver organization-wide practitioner utilization, patient retention, prescription fulfillment, and revenue summaries across multi-city clinic groups.
2. **Continuous Synthetic Monitoring & Container Supply Chain**
   - Mature `.github/workflows/synthetic-monitoring.yml`, `.github/workflows/container-scan.yml`, and `.github/workflows/publish-backup-image.yml` into automated 24/7 SLO dashboards with zero-downtime migration verification.
