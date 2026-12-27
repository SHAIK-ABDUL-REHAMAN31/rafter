# RAFTER --- Advanced Web Application Architecture

> Enterprise-oriented web-only architecture for RAFTER. This blueprint
> separates frontend, backend, database, admin, shared packages,
> infrastructure, testing, and documentation.
>
> **Architecture approach:** pnpm monorepo, Turborepo, domain-driven
> design, modular backend, independently buildable/deployable
> applications, and clear ownership boundaries.

------------------------------------------------------------------------

## 1. Architecture principles

-   Keep one monorepo for coordinated development and shared tooling.
-   Separate the user-facing frontend, backend API, database assets, and
    internal admin application.
-   Organize product capabilities into independently maintainable
    feature/domain modules.
-   Keep business rules out of UI components and route handlers.
-   Keep database access and secrets out of browser-accessible packages.
-   Use shared packages for contracts, validation, design tokens, and
    genuinely reusable utilities.
-   Enforce dependency boundaries and avoid circular dependencies.
-   Start with a modular monolith; extract services only when
    independent scaling, deployment, or ownership justifies it.
-   Treat security, observability, testing, migrations, and
    documentation as first-class engineering concerns.

## 2. Complete root structure

``` text
rafter-web/
│
├── frontend/                  # User-facing web application
├── backend/                   # Server-side API and business capabilities
├── database/                  # Database schemas, migrations, policies, seeds
├── admin/                     # Internal administration application
├── shared/                    # Reusable packages and contracts
├── infrastructure/            # Deployment, cloud, security, monitoring
├── tests/                     # Cross-application testing
├── scripts/                   # Development and automation scripts
├── docs/                       # Technical and product documentation
│
├── .github/
│   └── workflows/
├── .husky/
├── .changeset/
├── .vscode/
│
├── .env.example
├── .gitignore
├── .npmrc
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
├── tsconfig.base.json
├── eslint.config.js
├── prettier.config.js
├── commitlint.config.js
└── README.md
```

## 3. FRONTEND --- Next.js application

**Suggested stack:** Next.js App Router, React, TypeScript, Tailwind
CSS.

``` text
frontend/
│
├── public/
│   ├── images/
│   ├── icons/
│   ├── logos/
│   ├── illustrations/
│   ├── avatars/
│   ├── fonts/
│   └── assets/
│
├── src/
│   │
│   ├── app/                           # Next.js routing layer
│   │   ├── (marketing)/
│   │   │   ├── page.tsx
│   │   │   ├── about/
│   │   │   ├── contact/
│   │   │   ├── pricing/
│   │   │   ├── careers/
│   │   │   └── layout.tsx
│   │   │
│   │   ├── (auth)/
│   │   │   ├── login/
│   │   │   ├── register/
│   │   │   ├── forgot-password/
│   │   │   ├── reset-password/
│   │   │   ├── verify-email/
│   │   │   ├── onboarding/
│   │   │   └── layout.tsx
│   │   │
│   │   ├── (platform)/
│   │   │   ├── dashboard/
│   │   │   ├── jobs/
│   │   │   ├── learn/
│   │   │   ├── connect/
│   │   │   ├── communities/
│   │   │   ├── marketplace/
│   │   │   ├── events/
│   │   │   ├── projects/
│   │   │   ├── messages/
│   │   │   ├── notifications/
│   │   │   ├── search/
│   │   │   ├── profile/
│   │   │   ├── organizations/
│   │   │   └── layout.tsx
│   │   │
│   │   ├── (settings)/
│   │   │   ├── account/
│   │   │   ├── profile/
│   │   │   ├── security/
│   │   │   ├── privacy/
│   │   │   ├── notifications/
│   │   │   ├── billing/
│   │   │   ├── preferences/
│   │   │   └── layout.tsx
│   │   │
│   │   ├── api/                       # Next.js route handlers, if needed
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── loading.tsx
│   │   ├── error.tsx
│   │   ├── not-found.tsx
│   │   └── global-error.tsx
│   │
│   ├── features/                      # Feature-specific UI and client logic
│   │   ├── authentication/
│   │   ├── onboarding/
│   │   ├── dashboard/
│   │   ├── identity/
│   │   ├── profiles/
│   │   ├── organizations/
│   │   ├── jobs/
│   │   ├── learning/
│   │   ├── connections/
│   │   ├── communities/
│   │   ├── marketplace/
│   │   ├── events/
│   │   ├── projects/
│   │   ├── messaging/
│   │   ├── notifications/
│   │   ├── search/
│   │   ├── payments/
│   │   ├── subscriptions/
│   │   ├── reviews/
│   │   ├── bookmarks/
│   │   ├── moderation/
│   │   └── analytics/
│   │
│   ├── components/                    # Globally reusable frontend components
│   │   ├── ui/
│   │   ├── forms/
│   │   ├── navigation/
│   │   ├── layouts/
│   │   ├── data-display/
│   │   ├── feedback/
│   │   ├── overlays/
│   │   ├── media/
│   │   └── providers/
│   │
│   ├── hooks/
│   │   ├── auth/
│   │   ├── data/
│   │   ├── forms/
│   │   ├── navigation/
│   │   └── ui/
│   │
│   ├── lib/
│   │   ├── api/
│   │   ├── auth/
│   │   ├── analytics/
│   │   ├── storage/
│   │   ├── formatting/
│   │   ├── validation/
│   │   ├── permissions/
│   │   └── utilities/
│   │
│   ├── store/
│   │   ├── auth/
│   │   ├── user/
│   │   ├── preferences/
│   │   └── ui/
│   │
│   ├── providers/
│   ├── config/
│   ├── constants/
│   ├── styles/
│   ├── types/
│   └── instrumentation.ts
│
├── next.config.ts
├── middleware.ts
├── tsconfig.json
├── package.json
└── README.md
```

### 3.1 Standard internal structure for every frontend feature

Use a consistent structure for feature folders. The exact folders can be
smaller or larger depending on the feature's complexity.

``` text
features/
└── jobs/
    ├── components/
    │   ├── job-card/
    │   ├── job-list/
    │   ├── job-details/
    │   ├── job-filters/
    │   ├── job-search/
    │   ├── job-salary/
    │   ├── job-company/
    │   ├── job-requirements/
    │   └── job-status/
    │
    ├── forms/
    │   ├── create-job/
    │   ├── edit-job/
    │   ├── apply-job/
    │   └── report-job/
    │
    ├── hooks/
    │   ├── use-jobs.ts
    │   ├── use-job-details.ts
    │   ├── use-job-search.ts
    │   ├── use-job-filters.ts
    │   └── use-job-applications.ts
    │
    ├── api/
    │   ├── jobs.api.ts
    │   ├── applications.api.ts
    │   └── saved-jobs.api.ts
    │
    ├── schemas/
    │   ├── job.schema.ts
    │   └── application.schema.ts
    │
    ├── store/
    │   ├── job-filters.store.ts
    │   └── job-search.store.ts
    │
    ├── types/
    │   ├── job.types.ts
    │   └── application.types.ts
    │
    ├── utils/
    │   ├── job-formatters.ts
    │   └── job-helpers.ts
    │
    ├── constants/
    │   └── job.constants.ts
    │
    ├── index.ts
    └── README.md
```

Apply this convention to Learning, Connections, Communities,
Marketplace, Events, Projects, Messaging, and other substantial
features.

**Frontend rules:** - Route files should primarily compose pages and
layouts; feature implementation belongs in `features/`. - Keep
components focused and reusable. - Keep server components and client
components intentional; do not add `"use client"` everywhere. - Put API
calls behind typed client modules or hooks rather than scattering raw
fetch calls through components. - Do not put secrets or privileged
database access in frontend code. - Avoid a giant global store; use
local state or server-state tools where appropriate.

## 4. BACKEND --- NestJS application

**Suggested stack:** NestJS, TypeScript, REST API with versioning,
OpenAPI, Zod or class-validator where appropriate.

``` text
backend/
│
├── src/
│   ├── main.ts
│   │
│   ├── bootstrap/
│   │   ├── application.bootstrap.ts
│   │   ├── configuration.bootstrap.ts
│   │   ├── database.bootstrap.ts
│   │   └── telemetry.bootstrap.ts
│   │
│   ├── core/                          # Cross-cutting backend foundations
│   │   ├── decorators/
│   │   ├── exceptions/
│   │   ├── filters/
│   │   ├── guards/
│   │   ├── interceptors/
│   │   ├── middleware/
│   │   ├── pipes/
│   │   ├── policies/
│   │   ├── logging/
│   │   └── context/
│   │
│   ├── modules/                       # Business capabilities
│   │   ├── identity/
│   │   ├── authentication/
│   │   ├── authorization/
│   │   ├── profiles/
│   │   ├── organizations/
│   │   ├── jobs/
│   │   ├── learning/
│   │   ├── connections/
│   │   ├── communities/
│   │   ├── marketplace/
│   │   ├── events/
│   │   ├── projects/
│   │   ├── messaging/
│   │   ├── notifications/
│   │   ├── search/
│   │   ├── payments/
│   │   ├── subscriptions/
│   │   ├── reviews/
│   │   ├── bookmarks/
│   │   ├── moderation/
│   │   └── analytics/
│   │
│   ├── integrations/                  # Third-party adapters
│   │   ├── email/
│   │   ├── sms/
│   │   ├── payment-gateways/
│   │   ├── cloud-storage/
│   │   ├── search-engines/
│   │   ├── analytics-providers/
│   │   └── oauth-providers/
│   │
│   ├── infrastructure/                # Technical adapters
│   │   ├── database/
│   │   ├── cache/
│   │   ├── queue/
│   │   ├── event-bus/
│   │   ├── storage/
│   │   ├── search/
│   │   └── observability/
│   │
│   ├── api/
│   │   ├── rest/
│   │   │   ├── controllers/
│   │   │   ├── versioning/
│   │   │   ├── serializers/
│   │   │   └── documentation/
│   │   ├── graphql/
│   │   └── webhooks/
│   │
│   ├── events/
│   │   ├── publishers/
│   │   ├── subscribers/
│   │   └── definitions/
│   │
│   ├── jobs/
│   ├── schedulers/
│   ├── config/
│   ├── constants/
│   ├── types/
│   └── utils/
│
├── test/
│   ├── unit/
│   ├── integration/
│   ├── e2e/
│   ├── fixtures/
│   └── mocks/
│
├── nest-cli.json
├── tsconfig.json
├── package.json
└── README.md
```

### 4.1 Standard internal structure for every backend domain

Each substantial backend module should follow a domain-oriented
structure. This example uses Jobs.

``` text
modules/
└── jobs/
    ├── domain/
    │   ├── entities/
    │   ├── value-objects/
    │   ├── events/
    │   ├── repositories/              # Repository interfaces/ports
    │   ├── services/
    │   ├── policies/
    │   └── exceptions/
    │
    ├── application/
    │   ├── commands/
    │   │   ├── create-job/
    │   │   ├── update-job/
    │   │   ├── publish-job/
    │   │   └── close-job/
    │   ├── queries/
    │   │   ├── get-job/
    │   │   ├── list-jobs/
    │   │   └── search-jobs/
    │   ├── handlers/
    │   ├── workflows/
    │   ├── dto/
    │   └── interfaces/
    │
    ├── infrastructure/
    │   ├── persistence/
    │   ├── repositories/              # Repository implementations/adapters
    │   ├── external-services/
    │   ├── event-publishers/
    │   └── mappers/
    │
    ├── presentation/
    │   ├── controllers/
    │   ├── routes/
    │   ├── request-schemas/
    │   ├── response-dto/
    │   └── guards/
    │
    ├── tests/
    │   ├── unit/
    │   ├── integration/
    │   └── fixtures/
    │
    ├── jobs.module.ts
    └── index.ts
```

### 4.2 Backend dependency direction

Prefer dependencies flowing inward:

``` text
Presentation → Application → Domain
Infrastructure → Application/Domain interfaces
```

-   **Domain:** business rules, entities, value objects, policies,
    domain events.
-   **Application:** use cases, commands, queries, orchestration,
    transaction boundaries.
-   **Infrastructure:** database adapters, queues, storage, external
    service implementations.
-   **Presentation:** HTTP controllers, request parsing, response
    mapping, API documentation.

Keep controllers thin. Domain rules should not depend on NestJS, HTTP, a
database ORM, or a vendor SDK.

## 5. DATABASE --- PostgreSQL organization

**Suggested stack:** PostgreSQL, Supabase initially if its managed
services fit the product, and Prisma or Drizzle as the data access/ORM
choice.

``` text
database/
│
├── schema/
│   ├── core/
│   │   ├── users.sql
│   │   ├── accounts.sql
│   │   ├── sessions.sql
│   │   ├── roles.sql
│   │   ├── permissions.sql
│   │   └── organizations.sql
│   │
│   ├── profiles/
│   │   ├── user_profiles.sql
│   │   ├── student_profiles.sql
│   │   ├── professional_profiles.sql
│   │   ├── skills.sql
│   │   └── experiences.sql
│   │
│   ├── jobs/
│   │   ├── jobs.sql
│   │   ├── job_categories.sql
│   │   ├── job_skills.sql
│   │   ├── job_applications.sql
│   │   ├── saved_jobs.sql
│   │   └── interview_processes.sql
│   │
│   ├── learning/
│   │   ├── courses.sql
│   │   ├── lessons.sql
│   │   ├── enrollments.sql
│   │   ├── learning_progress.sql
│   │   ├── certificates.sql
│   │   └── assessments.sql
│   │
│   ├── connections/
│   │   ├── connections.sql
│   │   ├── connection_requests.sql
│   │   └── followers.sql
│   │
│   ├── communities/
│   │   ├── communities.sql
│   │   ├── memberships.sql
│   │   ├── posts.sql
│   │   ├── comments.sql
│   │   └── reactions.sql
│   │
│   ├── marketplace/
│   │   ├── products.sql
│   │   ├── services.sql
│   │   ├── orders.sql
│   │   ├── transactions.sql
│   │   └── reviews.sql
│   │
│   ├── events/
│   │   ├── events.sql
│   │   ├── registrations.sql
│   │   └── attendance.sql
│   │
│   ├── projects/
│   │   ├── projects.sql
│   │   ├── project_members.sql
│   │   ├── tasks.sql
│   │   └── submissions.sql
│   │
│   ├── messaging/
│   │   ├── conversations.sql
│   │   ├── participants.sql
│   │   └── messages.sql
│   │
│   ├── notifications/
│   ├── payments/
│   ├── subscriptions/
│   ├── moderation/
│   ├── search/
│   └── analytics/
│
├── migrations/
│   ├── 000001_initial_setup/
│   ├── 000002_identity/
│   ├── 000003_profiles/
│   ├── 000004_organizations/
│   ├── 000005_jobs/
│   ├── 000006_learning/
│   └── ...
│
├── seeds/
│   ├── development/
│   ├── staging/
│   └── reference-data/
│
├── functions/
│   ├── triggers/
│   ├── procedures/
│   └── utility-functions/
│
├── policies/
│   ├── row-level-security/
│   ├── access-control/
│   └── storage-policies/
│
├── views/
├── indexes/
├── extensions/
├── backups/                           # Policies/scripts, not committed backup dumps
├── scripts/
│
├── prisma/                            # Only if Prisma is selected
│   └── schema.prisma
│
├── database.config.ts
└── README.md
```

### 5.1 Database ownership and migration rules

-   Each domain owns its tables, constraints, indexes, and migration
    changes.
-   Use foreign keys and database constraints to protect data integrity.
-   Add indexes based on measured query patterns.
-   Use Row Level Security (RLS) where appropriate, especially for
    direct client-accessible data.
-   Never expose database service-role credentials to the browser.
-   Keep production backups outside source control, in protected backup
    storage.
-   Never use development seed data in production.
-   Apply schema changes through reviewed, version-controlled
    migrations.
-   Test migrations against realistic data volumes before production
    rollout.
-   Define retention, deletion, privacy, and recovery policies for
    sensitive data.

**Important distinction:** `schema/` documents or organizes the intended
database structure; `migrations/` records executable changes over time.
Choose one authoritative migration workflow and avoid maintaining
conflicting schema definitions manually. If Prisma or Drizzle is
selected, adapt this layout to that tool's canonical migration workflow.

## 6. ADMIN --- Separate internal application

**Suggested stack:** A separate Next.js application using shared
contracts and approved design-system packages.

``` text
admin/
│
├── public/
│   ├── images/
│   ├── icons/
│   └── logos/
│
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── login/
│   │   │   ├── forgot-password/
│   │   │   └── mfa/
│   │   │
│   │   ├── (admin)/
│   │   │   ├── dashboard/
│   │   │   ├── users/
│   │   │   ├── organizations/
│   │   │   ├── jobs/
│   │   │   ├── learning/
│   │   │   ├── communities/
│   │   │   ├── marketplace/
│   │   │   ├── events/
│   │   │   ├── projects/
│   │   │   ├── messages/
│   │   │   ├── payments/
│   │   │   ├── subscriptions/
│   │   │   ├── moderation/
│   │   │   ├── reports/
│   │   │   ├── analytics/
│   │   │   ├── support/
│   │   │   ├── audit-logs/
│   │   │   ├── roles-permissions/
│   │   │   ├── system-health/
│   │   │   └── settings/
│   │   │
│   │   ├── api/                       # Only admin-specific BFF routes if needed
│   │   ├── layout.tsx
│   │   └── error.tsx
│   │
│   ├── features/
│   │   ├── dashboard/
│   │   ├── user-management/
│   │   ├── organization-management/
│   │   ├── content-management/
│   │   ├── job-management/
│   │   ├── learning-management/
│   │   ├── payment-management/
│   │   ├── moderation-management/
│   │   ├── support-management/
│   │   ├── analytics-management/
│   │   ├── audit-management/
│   │   ├── access-management/
│   │   └── system-management/
│   │
│   ├── components/
│   │   ├── ui/
│   │   ├── tables/
│   │   ├── charts/
│   │   ├── navigation/
│   │   ├── filters/
│   │   ├── dialogs/
│   │   └── layouts/
│   │
│   ├── hooks/
│   ├── lib/
│   ├── providers/
│   ├── store/
│   ├── config/
│   ├── constants/
│   ├── styles/
│   └── types/
│
├── next.config.ts
├── middleware.ts
├── tsconfig.json
├── package.json
└── README.md
```

### 6.1 Admin security requirements

-   Use a dedicated admin authentication policy and enforce MFA.
-   Implement role-based access control (RBAC) and fine-grained
    permissions.
-   Enforce authorization on the server for every privileged action.
-   Record audit logs for sensitive reads and mutations where
    appropriate.
-   Support session expiration, revocation, and account suspension.
-   Use approval workflows for high-impact operations.
-   Restrict access to personal and financial information by job
    responsibility.
-   Protect admin APIs independently of the admin UI.
-   Never rely on hidden buttons or frontend route guards as
    authorization.

## 7. SHARED --- Reusable packages

``` text
shared/
│
├── ui/
│   ├── primitives/
│   ├── components/
│   ├── layouts/
│   ├── patterns/
│   ├── icons/
│   └── index.ts
│
├── design-system/
│   ├── tokens/
│   ├── colors/
│   ├── typography/
│   ├── spacing/
│   ├── shadows/
│   ├── radius/
│   └── themes/
│
├── contracts/
│   ├── auth/
│   ├── identity/
│   ├── profiles/
│   ├── organizations/
│   ├── jobs/
│   ├── learning/
│   ├── marketplace/
│   ├── events/
│   └── index.ts
│
├── validation/
│   ├── common/
│   ├── auth/
│   ├── users/
│   ├── jobs/
│   └── index.ts
│
├── types/
│   ├── common/
│   ├── api/
│   ├── user/
│   └── index.ts
│
├── api-client/
│   ├── client/
│   ├── generated/
│   ├── interceptors/
│   └── index.ts
│
├── config/
│   ├── eslint/
│   ├── typescript/
│   ├── prettier/
│   └── tailwind/
│
└── test-utils/
    ├── factories/
    ├── mocks/
    └── fixtures/
```

**Shared package rules:** - Share contracts, design tokens, UI
primitives, and safe generic utilities. - Do not share backend database
implementations with frontend or admin. - Do not put secrets, privileged
code, or server-only dependencies in browser-accessible packages. - Give
packages explicit exports and documented ownership. - Avoid creating
packages for code that is only used once.

## 8. INFRASTRUCTURE --- Deployment and operations

``` text
infrastructure/
│
├── docker/
│   ├── frontend/
│   ├── backend/
│   ├── admin/
│   ├── worker/
│   └── docker-compose.yml
│
├── environments/
│   ├── development/
│   ├── staging/
│   └── production/
│
├── deployment/
│   ├── frontend/
│   ├── backend/
│   ├── admin/
│   └── worker/
│
├── terraform/
│   ├── modules/
│   ├── environments/
│   └── providers/
│
├── ci-cd/
│   ├── build/
│   ├── testing/
│   ├── deployment/
│   └── security-scanning/
│
├── monitoring/
│   ├── dashboards/
│   ├── alerts/
│   └── health-checks/
│
├── security/
│   ├── secrets-management/
│   ├── policies/
│   └── certificates/
│
├── backup/
│   ├── database/
│   └── recovery/
│
└── README.md
```

Operational requirements: - Keep secrets in a managed secret store or
protected deployment environment, not in Git. - Separate development,
staging, and production configuration and credentials. - Use CI/CD to
lint, type-check, test, build, scan, and deploy. - Add health checks,
structured logs, metrics, traces, and actionable alerts. - Define backup
schedules and regularly test restoration. - Use infrastructure as code
for repeatable cloud resources when the infrastructure warrants it. -
Avoid committing real database backups or production data.

## 9. TESTS --- Cross-application testing

``` text
tests/
│
├── unit/
│   ├── frontend/
│   ├── backend/
│   ├── admin/
│   └── shared/
│
├── integration/
│   ├── api/
│   ├── database/
│   ├── authentication/
│   └── integrations/
│
├── e2e/
│   ├── authentication/
│   ├── onboarding/
│   ├── jobs/
│   ├── learning/
│   ├── marketplace/
│   ├── messaging/
│   └── admin/
│
├── contract/
│   ├── api/
│   └── domain/
│
├── performance/
│   ├── load/
│   ├── stress/
│   └── endurance/
│
├── security/
│   ├── authentication/
│   ├── authorization/
│   ├── api/
│   └── data-access/
│
├── fixtures/
├── factories/
└── README.md
```

Suggested testing tools: - Unit and integration tests: Vitest or Jest. -
Browser end-to-end tests: Playwright. - API contract tests: generated
OpenAPI checks and consumer/provider tests where useful. - Load tests:
k6 or an equivalent tool. - Security checks: dependency scanning, secret
scanning, static analysis, and targeted authorization tests.

Keep tests close to the code they validate when that improves
discoverability. Use the root `tests/` folder for cross-application and
end-to-end suites rather than duplicating every unit test there.

## 10. DOCUMENTATION --- Engineering knowledge

``` text
docs/
│
├── architecture/
│   ├── system-overview.md
│   ├── frontend-architecture.md
│   ├── backend-architecture.md
│   ├── database-architecture.md
│   ├── admin-architecture.md
│   └── security-architecture.md
│
├── adr/
│   ├── 0001-monorepo.md
│   ├── 0002-database-choice.md
│   ├── 0003-authentication.md
│   └── 0004-api-architecture.md
│
├── api/
├── database/
├── deployment/
├── security/
├── engineering/
├── onboarding/
├── coding-standards/
├── troubleshooting/
└── runbooks/
```

Use Architecture Decision Records (ADRs) to document important
decisions, context, alternatives, consequences, and the date of the
decision.

## 11. How the applications connect

``` text
                    RAFTER USER
                         │
                         ▼
                 ┌───────────────┐
                 │   FRONTEND    │
                 │  Next.js Web  │
                 └───────┬───────┘
                         │
                  HTTPS / API
                  Shared contracts
                         │
                         ▼
                 ┌───────────────┐
                 │    BACKEND    │
                 │   NestJS API  │
                 │               │
                 │ Authentication
                 │ Authorization
                 │ Business logic
                 │ Domain modules
                 └───────┬───────┘
                         │
                  Repository layer
                         │
                         ▼
                 ┌───────────────┐
                 │   DATABASE    │
                 │  PostgreSQL   │
                 │               │
                 │ Schemas       │
                 │ Migrations    │
                 │ Constraints   │
                 │ RLS policies  │
                 └───────────────┘

                 ┌───────────────┐
                 │     ADMIN     │
                 │  Next.js App  │
                 └───────┬───────┘
                         │
                  Authorized admin
                      API calls
                         │
                         ▼
                      BACKEND

       SHARED + INFRASTRUCTURE support all applications:
       contracts, design system, CI/CD, security, monitoring.
```

## 12. Suggested technology stack

  -----------------------------------------------------------------------
  Area                                Recommended technology
  ----------------------------------- -----------------------------------
  Web frontend                        Next.js + React

  Language                            TypeScript

  Styling                             Tailwind CSS

  UI foundation                       shadcn/ui + custom RAFTER design
                                      system

  Backend                             NestJS

  Database                            PostgreSQL

  Managed database/auth option        Supabase

  ORM                                 Prisma or Drizzle

  Validation                          Zod

  API                                 REST + OpenAPI

  Authentication                      Supabase Auth initially, or another
                                      selected identity provider

  Cache                               Redis when needed

  Background jobs                     Inngest, Trigger.dev, or a queue
                                      appropriate to the workload

  Search                              PostgreSQL initially; dedicated
                                      search engine when justified

  Monorepo                            pnpm workspaces

  Build orchestration                 Turborepo

  Testing                             Vitest + Playwright

  Error tracking                      Sentry

  Product analytics                   PostHog

  CI/CD                               GitHub Actions

  Infrastructure as code              Terraform when appropriate
  -----------------------------------------------------------------------

Choose one ORM and one migration authority. Avoid introducing multiple
overlapping tools before there is a clear need.

## 13. Development roadmap

Build the architecture in phases. Do not create hundreds of empty files
just to make the repository look large.

### Phase 1 --- Foundation

-   [ ] Root monorepo configuration
-   [ ] Frontend Next.js setup
-   [ ] Backend NestJS setup
-   [ ] Admin Next.js setup
-   [ ] Database connection
-   [ ] Shared package configuration

### Phase 2 --- Core platform

-   [ ] Authentication and authorization
-   [ ] Identity and user accounts
-   [ ] Profiles
-   [ ] Organizations
-   [ ] Onboarding
-   [ ] Dashboard

### Phase 3 --- Product modules

-   [ ] Rafter Jobs
-   [ ] Rafter Learn
-   [ ] Rafter Connect
-   [ ] Rafter Communities
-   [ ] Rafter Marketplace
-   [ ] Rafter Events
-   [ ] Rafter Projects

### Phase 4 --- Platform services

-   [ ] Messaging and notifications
-   [ ] Payments and subscriptions
-   [ ] Search and discovery
-   [ ] File storage
-   [ ] Analytics and moderation

### Phase 5 --- Production readiness

-   [ ] Automated testing
-   [ ] CI/CD pipelines
-   [ ] Security reviews
-   [ ] Monitoring and alerts
-   [ ] Backups and disaster recovery
-   [ ] Performance optimization

## 14. Root configuration responsibilities

  -----------------------------------------------------------------------
  File                                Responsibility
  ----------------------------------- -----------------------------------
  `package.json`                      Root scripts and shared development
                                      dependencies

  `pnpm-workspace.yaml`               Declares workspace package
                                      locations

  `turbo.json`                        Build, test, lint, and task
                                      dependency graph

  `tsconfig.base.json`                Shared TypeScript compiler defaults

  `eslint.config.js`                  Linting and architectural
                                      conventions

  `prettier.config.js`                Consistent formatting

  `commitlint.config.js`              Commit message conventions

  `.env.example`                      Documents required environment
                                      variable names without secrets

  `.github/workflows/`                CI/CD automation

  `.changeset/`                       Versioning and changelog workflow
                                      if used

  `.husky/`                           Local Git hooks if used

  `README.md`                         Repository setup and developer
                                      entry point
  -----------------------------------------------------------------------

## 15. Non-negotiable engineering rules

1.  **No circular dependencies.** Domains must not form dependency
    cycles.
2.  **No business logic in UI components.** UI handles presentation and
    interaction.
3.  **No direct database access from the browser.** All privileged
    access goes through secured server-side paths.
4.  **Domain ownership.** Each domain owns its business rules and data
    changes.
5.  **Controlled shared code.** Do not turn `shared/`, `common/`, or
    `utils/` into dumping grounds.
6.  **Server-side authorization.** Every protected operation checks
    permissions on the server.
7.  **Versioned migrations.** Database changes are reviewed and applied
    through one controlled workflow.
8.  **Automated quality gates.** Linting, type checks, tests, and builds
    run in CI.
9.  **Environment separation.** Development, staging, and production use
    separate configuration and credentials.
10. **Document important decisions.** Record architecture changes in
    ADRs.
11. **Observable production systems.** Collect useful logs, metrics,
    traces, and alerts.
12. **Extract services deliberately.** Do not adopt microservices merely
    for appearance or folder organization.

## 16. Final architecture recommendation

For RAFTER's current stage, use:

-   One pnpm monorepo with Turborepo.
-   Separate `frontend/`, `backend/`, `admin/`, and `database/` areas.
-   A modular NestJS backend with domain-oriented modules.
-   PostgreSQL with a single controlled migration workflow.
-   Shared contracts and design-system packages.
-   Independent build and deployment pipelines for frontend, backend,
    and admin.
-   Background workers only when asynchronous workloads require them.
-   A modular monolith initially, with the option to extract high-load
    domains into services later.

**The objective is not to create the maximum number of folders. It is to
create clear ownership, predictable dependencies, secure data
boundaries, testable business capabilities, and an architecture that can
evolve with RAFTER.**
