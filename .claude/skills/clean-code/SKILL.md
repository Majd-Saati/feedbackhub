---
name: clean-code
description: Coding standards for FeedbackHub (NestJS 11, Prisma, PostgreSQL, Angular 21). Use whenever creating, editing, refactoring or reviewing backend or frontend code, including modules, controllers, services, DTOs, queries, migrations, components, stores, routes and tests.
---

# FeedbackHub Clean Code

## Before writing
1. Read `DECISIONS.md` and the current step in `plan.md`. Never contradict a decision silently; raise the conflict first.
2. Read a similar existing file and follow its style.
3. Reuse existing code before adding a helper or a dependency.
4. Build only what the step needs.

## Files and functions
- **One responsibility per file.** If describing it needs "and", consider splitting it.
- Over about 200 lines, check whether the file has several responsibilities. Do not split cohesive code just to reduce lines.
- Keep functions short, with early returns instead of deep nesting.
- Name files after their content. Avoid `utils.ts`, `helpers.ts` and `misc.ts`.
- Extract shared code when the duplication represents the same rule, not merely similar lines.
- No `any`, dead code, commented-out code or unexplained constants.
- Comments explain why, not what.

## Backend (NestJS)

One folder per business area, directly under `src/`. Create only the files needed:

```text
src/requests/
├── requests.module.ts
├── requests.controller.ts   # HTTP only
├── requests.service.ts      # use cases and data access
├── request-rules.ts         # pure business rules
├── request-rules.spec.ts
└── dto/                     # one input or response shape per file
```

- **Controllers:** receive input, call one service method, return a response DTO. No Prisma and no business rules.
- **Services:** business operations, ownership checks and Prisma queries. Split by use case when they grow, e.g. `votes.service.ts`.
- **Pure rules:** put non-trivial logic in functions without NestJS or Prisma.
- **Boundaries:** use another module only through its exported services, never its tables. Avoid circular imports and `forwardRef`.
- Do not add repositories, interfaces or mappers that only forward calls.

### Security and errors
- Validate all input with DTOs. Set maximum lengths, page sizes and allowed sort fields.
- Routes require sign-in by default. Mark public and admin routes with the existing decorators in `src/auth`.
- Check ownership in the service. Take the user ID from the token, never from the request body.
- Use the shared error format in `src/common/errors`. Never expose internal or database errors.
- Never log tokens, passwords or personal data. Never commit secrets.
- Document endpoints with OpenAPI.

### Database and performance
- Enforce critical rules with database constraints. Handle constraint violations instead of relying on "check, then insert".
- Select only the fields needed. Never return raw Prisma records.
- No queries inside loops (N+1). Use relations, `_count` or batched queries.
- Paginate every growing list, with a stable order that includes a unique field.
- Add indexes for real query patterns, and check important queries with `EXPLAIN ANALYZE`.
- Use a transaction when several writes must succeed together. Keep network calls outside it.
- Use parameterized raw SQL only.
- Never edit an applied migration; create a new one.

## Frontend (Angular)

```text
src/app/
├── core/               # auth, interceptors, guards, startup, layout
├── shared/             # reusable UI with no business logic
└── features/requests/
    ├── requests.routes.ts
    ├── pages/          # route components, connect data to UI
    ├── components/     # display through inputs and outputs
    └── data-access/    # API service, store, models
```

- Features never import another feature's internals. `shared` and `core` never import features.
- **Pages** coordinate. **Components** display and emit events. **API services** make HTTP calls. **Stores** manage state.
- Components never call `HttpClient` directly.
- Use a store only when state is shared or complex; otherwise use local signals.

### Angular style
- Standalone components, `inject()`, `input()`, `output()`, `@if` and `@for`.
- Set `ChangeDetectionStrategy.OnPush` explicitly.
- Use `signal` for state and `computed` for derived values. Do not use `effect` to copy state.
- Expose store state as read-only and change it through named methods.
- Use typed reactive forms.
- Clean up manual subscriptions with `takeUntilDestroyed`.
- Keep list filters, sorting and page number in the URL.

### Performance and user experience
- Lazy-load feature routes, especially admin.
- Track `@for` items by a stable ID.
- Debounce search and cancel outdated requests with `switchMap`.
- Do not call expensive functions from templates.
- Load startup data with the single startup request, not a chain.
- Handle loading, empty, error and success states.
- Roll back optimistic updates, such as votes, when they fail.
- Use semantic HTML, labels, visible focus and full keyboard access.
- Guards and hidden buttons are for UX only. The API enforces permissions.

## Tests
- Unit-test pure rules, stores and important branches.
- Use e2e tests with real PostgreSQL for permissions, constraints and main journeys.
- For protected endpoints, cover: no token, wrong role, non-owner and success.
- Test behavior, not implementation details.
- Fix the cause of a failing test. Never weaken or skip it to make it pass.

## Performance judgment
Always apply the basics: pagination, indexes, no N+1 and lazy loading. Measure before adding caching, denormalization or other complexity.

## Before finishing
1. Review the diff and remove unrelated changes.
2. Run the relevant checks and fix failures:
   - Backend: `npm run lint`, `npm run build`, `npm test`, and `npm run test:e2e` when API or data behavior changes.
   - Frontend: `npm run build` and `npm test -- --watch=false`.
3. Update the documentation if behavior, setup or a decision changed.
4. Report what changed, what was verified and what was not. Never claim a check passed without running it.
