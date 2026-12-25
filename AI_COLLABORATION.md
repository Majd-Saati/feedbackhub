# AI Collaboration

A short working log, updated as the project progresses.

## 1. Tooling and division of labor

- **Tool:** Claude Code (Claude Opus 5.6).
- **AI:** compares options, drafts code and docs, runs checks.
- **Me:** make the final decisions, set the scope of each step, review the output.

## 2. Working method

Plan first, then build one full feature at a time (database, API, UI, tests).

For each step:
1. Agree on the plan before writing code.
2. Review and understand the code before accepting it.
3. Test the feature, especially permissions.
4. Commit in small steps and mark AI-heavy commits.
5. Log what was asked, changed or rejected.

**Context given to the model:** the full assignment brief, then focused questions on each technology before any file was created.

### Agreed plan

**Phase 1: Foundation**
1. Git repository and folder structure
2. Documentation files and initial decisions
3. PostgreSQL and Keycloak in Docker
4. Angular and NestJS projects

**Phase 2: Data and sign-in**

5. Database schema and seed data
6. Sign-in and token validation
7. Roles: user and admin
8. Single startup request for user and settings

**Phase 3: User features**

9. Request list: search, filter, sort, pagination
10. Create, edit and delete requests
11. Vote and withdraw vote
12. Comments
13. Profile, preferences and account deletion

**Phase 4: Admin features**

14. Status changes, pinning and moderation
15. Categories and statuses
16. Application settings and a feature flag
17. Email notifications

**Phase 5: Delivery**

18. Full Docker setup (first version after step 9)
19. Kubernetes manifests, tested locally
20. Security and UX review
21. Final docs and a clean-clone test

**If time runs short:** simplify email notifications and invite-only registration first. Never cut permissions, tests or documentation.

## 3. Worked examples

_To be added: three non-trivial parts, with prompt, output and changes._

## 4. Failures

- **Version mismatch:** the AI's first proposal named no exact framework versions. Checking `engines` before scaffolding showed that Angular 22 and NestJS 12 do not support the installed Node 22.14, so we used Angular 21 and NestJS 11.

## 5. Rejections

_None so far._
