# Implementation Plan

**Order:** infrastructure → API foundation → admin API → user API → API hardening → frontend → delivery.

The API comes first so the business logic is proven before any UI depends on it. Each feature is tested in Postman before moving on.

| Phase | Focus | Status |
|---|---|---|
| 1 | Infrastructure | Done |
| 2 | API foundation | Done |
| 3 | Admin features (API) | Done |
| 4 | User features (API) | Done |
| 5 | API hardening | Done |
| 6 | Frontend | Done |
| 7 | Delivery | In progress |

Already done: repository, Angular and NestJS starter projects, and initial decisions.

## Phase 1: Infrastructure

1. Run PostgreSQL, Keycloak and a test mail server in Docker.
2. Set up environment variables, with an example file that contains no secrets.
3. Version the Keycloak configuration, with a demo user and a demo admin.

**Done when:** everything starts with one command.

## Phase 2: API foundation

4. Design the full database schema, with sample requests and comments.
5. Standardize input validation, error responses and API documentation (OpenAPI).
6. Validate tokens, roles and the registration policy.
7. Add a single startup request that returns the user, settings and taxonomy.
8. Create the Postman collection, with sign-in ready for the user and the admin.

**Done when:** requests without a token are rejected, and users cannot reach admin routes.

## Phase 3: Admin features (API)

9. Manage categories and statuses.
10. Change a request's status and pin it.
11. Moderate requests and comments.
12. Manage application settings: registration policy, comment approval, submission limit and a feature flag.

**Done when:** the full admin journey passes in Postman.

## Phase 4: User features (API)

13. List requests with search, filters, sorting and pagination.
14. Create, edit and delete own requests, with the submission limit applied.
15. Vote and withdraw a vote.
16. Add, edit and delete own comments, with comment approval applied.
17. Manage profile, preferences and account deletion.
18. Send email notifications.

**Done when:** the full user journey passes in Postman, and admin settings visibly take effect.

## Phase 5: API hardening

19. Review security and test every permission rule.
20. Export the final Postman collection, with an environment file that contains no secrets.
21. Run the API in Docker.

**Done when:** the whole Postman collection passes with one command.

## Phase 6: Frontend

22. Build the layout, theme, sign-in and shared components.

    Built in 8 parts, with one commit each:

    - [x] 1. Tailwind CSS and Spartan UI
    - [x] 2. Theme: colors, typography, spacing, and light, dark and system modes
    - [x] 3. Sign-in and sign-out with Keycloak
    - [x] 4. API errors shown as toasts
    - [x] 5. Startup data, with loading and retry states
    - [x] 6. App shell, lazy routes and guards
    - [x] 7. Shared components and form fields
    - [x] 8. Documentation and a full browser check

23. Build the user screens.

    Built in 6 parts, with one commit each:

    - [x] 1. Request list, with search, filters, sorting and pages
    - [x] 2. Request details and voting
    - [x] 3. Submit, edit and delete a request
    - [x] 4. Comments
    - [x] 5. Profile, preferences and account deletion
    - [x] 6. Documentation and a full browser check
    - [x] 7. My requests, with its own API route

24. Build the admin screens.

    Built in 8 parts:

    - [x] 1. Lucide icons across the app, with rules in the `ui-ux` skill
    - [x] 2. Triage on the request page: status, pin, delete
    - [x] 3. Admin area with its own navigation, and comment approval
    - [x] 4. Categories and statuses: add, edit, reorder, retire, restore, delete, default status
    - [x] 5. Invitations
    - [x] 6. Application settings
    - [x] 7. Documentation and a full browser check
    - [x] 8. After my review: forms and triage in dialogs, and a choice of page and page size

25. Review keyboard access, mobile layout, and loading, empty and error states.

    - [x] 1. Keyboard: a new page takes the focus and tells screen readers its name
    - [x] 2. Mobile: larger touch areas, no zoom on page choices, aligned admin forms
    - [x] 3. Loading, empty and error states, with the API paused and stopped
    - [x] 4. English and Arabic with a right-to-left layout, and a main and secondary color saved in the account

**Done when:** both journeys work in the browser.

## Phase 7: Delivery

26. Run the whole app on Kubernetes, with Kustomize and the cluster in Docker Desktop.

    - [x] 1. Web app image that reads its addresses when it starts
    - [x] 2. `base`: web app, API, database update, health checks and limits
    - [x] 3. `local`: PostgreSQL, Keycloak, Mailpit, routing and demo secrets
    - [x] 4. Test both journeys, an update and a restart in the cluster
    - [x] 5. Documentation, with steps for kind

27. Complete the documentation and test the project from a clean clone.

    - [x] 1. `SCOPE.md`: assumptions, simplifications and what was left out
    - [x] 2. Clean clone: Docker, Node.js with all tests, and Kubernetes, following the README
    - [x] 3. Worked examples in `AI_COLLABORATION.md`

**Done when:** a new clone runs using only the README.

## Ordering risks

- **Admin before user features:** admin work needs existing requests and comments, so it relies on the sample data from step 4. The submission limit and comment approval are configured in phase 3 and take effect in phase 4.
- **Frontend last:** UI time could be squeezed, and user experience is part of the evaluation. No new API features are added after phase 5.

## If time runs short

Simplify email notifications, invite-only registration and multiple languages first, and record it in `SCOPE.md`. Never cut permissions, tests or documentation.
