# AI Collaboration

A short working log, updated as the project progresses.

## 1. Tooling and division of labor

- **Tool:** Claude Code (Claude Opus 5.6).
- **AI:** compares options, drafts code and docs, runs checks.
- **Me:** make the final decisions, set the scope of each step, review the output.

## 2. Your working method

I planned first, then generated code against the plan.

1. **Shared the requirements:** I sent the full assignment brief to the AI and asked focused questions about each technology.
2. **Asked for a plan:** the AI drafted a phased implementation plan.
3. **Changed the plan:**
   - Moved the frontend to the end, to prove the logic first.
   - Moved admin features before user features.
   - Added a Postman collection to test the API.
4. **Approved the plan:** the final version is in [`plan.md`](plan.md), and we follow it step by step.

### Project skills

Before building the frontend, I had the AI turn my requirements into reusable skills, so every session follows the same rules.

- **My requirements:** the architecture, guards, lazy loading, shared components, unified form fields, toasts for API errors, and the UI/UX rules.
- **AI's part:** drafted the text, and chose toast and validation libraries that support Angular 21.
- **My changes:** I added the UI/UX rules after the first draft, and rejected a four-file split in favor of one frontend skill and one UI/UX skill.

## 3. Worked examples

_To be added: three non-trivial parts, with prompt, output and changes._

## 4. Failures

- **Version mismatch:** the AI's first proposal named no exact framework versions. Checking `engines` before scaffolding showed that Angular 22 and NestJS 12 do not support the installed Node 22.14, so we used Angular 21 and NestJS 11.
- **Incomplete demo accounts:** the AI created the demo users without Keycloak's default role. Its automated checks passed, but I got an error on the account page while testing sign-in by hand. The AI traced it to a 401 and fixed the configuration. Lesson: a successful sign-in is not enough; also open what comes after it.

## 5. Rejections

_None so far._
