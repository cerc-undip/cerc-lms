# Contributing to CERC LMS

Thank you for contributing to **CERC LMS**! This guide outlines our development setup, branching workflow, code conventions, and security standards for engineering staff and collaborators.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript 5
- **Runtime / Package Manager:** Bun
- **Database & ORM:** PostgreSQL + Prisma 7 (`@prisma/adapter-pg`)
- **Authentication:** Better Auth (`better-auth`)
- **Security & Rate Limiting:** Arcjet (`@arcjet/next`)
- **Storage:** S3-compatible object storage (`@aws-sdk/client-s3`)
- **UI & Styling:** Tailwind CSS v4, Radix UI / shadcn/ui, TipTap v3, Zod

---

## Local Development Setup

### 1. Prerequisites
- [Bun](https://bun.sh/) installed
- PostgreSQL database instance
- S3-compatible bucket & Arcjet API key (contact the project lead for dev credentials)

### 2. Install Dependencies
```bash
bun install
```

### 3. Configure Environment Variables
Create a `.env` file in the repository root (never commit `.env*` files). All required variables are validated at runtime via `lib/env.ts`:

```env
DATABASE_URL=
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=http://localhost:3000
ARCJET_KEY=
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_ENDPOINT_URL_S3=
AWS_ENDPOINT_URL_IAM=
AWS_REGION=
NEXT_PUBLIC_S3_BUCKET_NAME_IMAGES=
```

### 4. Initialize Prisma & Database
The Prisma client is generated into `lib/generated/prisma` (gitignored). Generate it and apply migrations before running the app:

```bash
bunx prisma generate
bunx prisma migrate dev
```

*(Optional)* Seed initial data if a local seed script is present:
```bash
bunx prisma db seed
```

### 5. Start the Development Server
```bash
bun run dev
```

---

## Git & Pull Request Workflow

1. **Always branch from `main`** — never commit or push directly to `main`.
   - Features: `feat/<short-description>` (e.g., `feat/submission-filter`)
   - Bug / security fixes: `fix/<short-description>` (e.g., `fix/s3-access-control`)
   - Refactoring / maintenance: `refactor/<short-description>` or `chore/<short-description>`
2. **Pick an assigned Issue** before starting work so teammates do not edit the same files simultaneously.
3. **Use Conventional Commits** for commit messages:
   - `feat(scope): ...`
   - `fix(scope): ...`
   - `refactor(scope): ...`
   - `docs(scope): ...`
   - `chore(scope): ...`
4. **Follow the Pull Request Standard:**
   - Every PR automatically loads the template from `.github/pull_request_template.md` — fill in all sections before requesting review.
   - **PR Title:** Follow `<type>(<scope>): <imperative summary>` (e.g., `fix(s3): enforce division ownership check on delete`).
   - **Scope:** Keep each PR focused on a single issue or domain; avoid mixing unrelated formatting changes.
   - **Issue Linking:** Reference the related issue with `Closes #<issue-number>` (or `Fixes #<issue-number>`).
   - **Review & Merge:** At least 1 approval from the project lead/reviewer is required before merging into `main`. Always resolve all review comments and confirm CI/local checks pass.
   - **Merge Strategy:** Prefer **Squash and merge** (for messy WIP commits) or **Merge commit** (when commits are already clean and atomic).

---

## Pre-PR Verification Checklist

Before opening or updating a Pull Request, run all checks locally and ensure they pass with zero errors:

```bash
# 1. TypeScript type checking
bunx tsc --noEmit

# 2. ESLint
bun run lint

# 3. Production build check (includes prisma generate)
bun run build
```

---

## Codebase Conventions & Security Guidelines

Please follow these standards on every change:

### Directory Structure
- `app/data/` — Server-only data fetching helpers (`import "server-only";`).
- `app/**/actions.ts` — Next.js Server Actions (`"use server";`).
- `app/api/` — Route Handlers (Auth, S3 presigned upload/delete/file proxy).
- `lib/prisma/selects.ts` — Shared Prisma `select` definitions (keep queries DRY).
- `lib/access-control.ts` & `lib/constants.ts` — Role hierarchy (`GUEST < USER < MEMBER < MENTOR < ADMIN`) and division helpers.
- `lib/generated/prisma/` & `components/ui/` — Generated/UI primitive directories (do not edit generated Prisma files manually).

### Security & Reliability Rules
1. **Authentication & Session Guards:**
   - Call `await requireSession(...)` (from `app/data/auth/require-session.ts`) **outside** `try/catch` blocks so Next.js `NEXT_REDIRECT` errors are never swallowed.
   - Always enforce both **role** (`minRole`) and **division isolation** (`checkDivisionAccess` or `user.role === "ADMIN"` checks) on the server—never rely solely on hiding UI buttons.
2. **Input Validation:**
   - Validate all Server Action and API route inputs with `zod` before querying or mutating the database.
   - When accepting user-submitted URLs, explicitly restrict allowed protocols to `http:` and `https:` to prevent `javascript:` / `data:` XSS payloads.
3. **Database Queries & Transactions:**
   - Never overwrite authorization filters when adding search filters—compose conditions with `AND: [...]` in Prisma `where` clauses.
   - Use `prisma.$transaction(...)` with atomic conditional updates (e.g., `updateMany` with status preconditions) for grading, enrollment, or state transitions to prevent race conditions.
   - Do not expose sensitive/locked content (e.g., locked lesson bodies) in layout/sidebar payloads sent to Client Components.
4. **Audit Logging:**
   - Record administrative and mentor mutations (course changes, user status/role changes, curriculum edits, submission grading) in `prisma.adminLog`.
5. **No Database Writes in GET Renders:**
   - Do not mutate database state during Server Component page renders; perform writes in Server Actions or Route Handlers.
