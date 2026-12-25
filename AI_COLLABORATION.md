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

## 3. Worked examples

_To be added: three non-trivial parts, with prompt, output and changes._

## 4. Failures

- **Version mismatch:** the AI's first proposal named no exact framework versions. Checking `engines` before scaffolding showed that Angular 22 and NestJS 12 do not support the installed Node 22.14, so we used Angular 21 and NestJS 11.

## 5. Rejections

_None so far._
