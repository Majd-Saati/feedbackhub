# AI Collaboration

A short working log, updated as the project progresses.

## 1. Tooling and division of labor

- **Tool:** Claude Code (Claude Opus 5.6).
- **AI:** compares options, drafts code and docs, runs checks, suggests commits and waits for my approval.
- **Me:** make the final decisions, set the scope of each step, review the output.

## 2. Your working method

I planned first, then generated code against the plan.

1. **Requirements:** I sent the full brief and asked focused questions about each technology.
2. **Plan:** the AI drafted it in phases. I moved the frontend to the end to prove the logic first, put admin features before user features, and added a Postman collection to test the API.
3. **Work:** we follow the approved [`plan.md`](plan.md) step by step.

### Project skills

Skills are instruction files that the AI loads when a task needs them, so every session follows the same rules.

| Skill | Covers |
|---|---|
| [`clean-code`](.claude/skills/clean-code/SKILL.md) | General code rules, backend, database and tests |
| [`angular-frontend`](.claude/skills/angular-frontend/SKILL.md) | Frontend structure, routes, forms and API errors. Points to the other two |
| [`ui-ux`](.claude/skills/ui-ux/SKILL.md) | Layout, colors, typography, workflow and accessibility |

- **My requirements:** clean, fast, scalable code with one responsibility per file. For the frontend: the agreed architecture, route guards, lazy loading for pages, code and images, and a shared folder for reusable components.
- **The AI drafted** the text from these, [`DECISIONS.md`](DECISIONS.md) and the existing code.
- **I added** one set of form fields for every form, libraries for validation messages and error toasts, and detailed UI/UX rules: all screen sizes, long text, consistent colors and fonts, no strong shadows or distracting motion, a clear workflow and no clutter.
- **I changed** the structure: UI/UX rules got their own file, and a split into four frontend skills was [rejected](#5-rejections).
- **Checked:** library versions against npm (the latest `ngx-valdemort` needs Angular 22, so 15.1 is pinned), the error format against the API code, and old against new files, so no rule was lost.
- **Kept up to date:** building the screens showed gaps, such as where validation messages are defined, and the skill was updated each time.

### My decisions along the way

| Topic | What I decided |
|---|---|
| UI stack | Tailwind CSS and Spartan UI: faster development, consistent responsive design, optimized CSS, and component code we control. The AI had to review the project first, use the recommended setup, keep everything working, and take Linear and Productboard as inspiration |
| Icons | [Lucide](https://lucide.dev/icons) across the app, with rules in the `ui-ux` skill: one icon for each meaning, always next to text, and only used icons are downloaded |
| Pictures | No upload for now. The AI compared the options and their cost. A folder in a Docker volume fits best, but details were still unclear to me, so it is recorded in [`SCOPE.md`](SCOPE.md) |
| Deployment | I asked for the options first. The AI compared clusters, manifest tools and what to run in the cluster. I chose its proposal: Docker Desktop, which already had a cluster running, Kustomize, and everything in the cluster |
| Languages and colors | English and Arabic with `angular-i18next`, a menu in the header, and two colors chosen by the user. The AI first kept the colors in the browser only, as I had asked. After trying it, I had them saved in the account, like the theme. The AI chose the version that fits Angular 21, wrote the texts, and proposed limiting the lightness of a color so text stays readable |
| Emails | A switch for each kind of email: comments, votes and account deletion. The AI added status changes, which [`SCOPE.md`](SCOPE.md) listed as missing, and proposed at most one vote email per hour for each request, so nobody can fill an inbox |
| Sign-in page | The look of the app, while Keycloak keeps doing the work. The AI compared three ways, and I chose the smallest: a theme with only CSS, fonts and texts. Its check found that the theme was too large for one Kubernetes ConfigMap, so it is split in two |

## 3. Worked examples

Prompts are shortened and reworded for clarity. The first three are the main examples.

### Example 1: Accounts and sign-in with Keycloak

- **Prompts:** "Carry out phase 1." Later: "Can we do it with Gmail?"
- **Output:** Docker Compose with PostgreSQL, Keycloak and a test mail server, two demo accounts, and optional GitHub sign-in.
- **Changed:** I asked for Google instead of GitHub, because company employees are more likely to have an account there. Signing in by hand, I also found an error on the account page that the AI's checks had missed ([details](#4-failures)).
- **Verified:** I created the Google keys and signed in with my own account.
- **Commits:** `861590b`, `4d4a1a8`, `262fc79`, `3cf3e6a`

### Example 2: Foundation of the web app

- **Prompt:** "Start step 22 only. The backend is the source of truth: do not guess or change the API. Before writing code, give me a short plan and wait for my approval."
- **Output:** a comparison of three sign-in libraries, which led to `keycloak-js`, and a plan with handwritten components and SCSS.
- **Changed:** I chose Tailwind CSS and Spartan UI instead. The AI tested the packages in a separate copy, then rewrote the plan.
- **Verified:** sign-in failed in my browser with a CORS error. The AI found our setup correct and suspected a browser extension. I turned it off and sign-in worked, so no code was changed.
- **Commits:** `9e10ba9`, `92fcb04`

### Example 3: Limits and simple scripts

- **Prompts:** "What about a rate limit?" Then: "Also add a way to keep bots and scripts out of the backend with a browser header."
- **Output:** the AI found that comments had no limit, although each one can send an email, and proposed 10 per minute for each user, counted in the database. For my idea it chose `Sec-Fetch-Site`, because scripts often fake `User-Agent`.
- **Changed:** the browser check was my addition. I accepted the code without edits. A script can still add the header, so `DECISIONS.md` calls it a filter, not protection.
- **Verified:** of 12 comments sent at once, 10 pass. `curl` was refused, and a real browser was accepted.
- **Commit:** `d86438f`

### More examples

**Dialogs and pagination** (`9c70939`, `9f54513`)

- **Prompt:** "Use pop-ups for actions like pin, and for a new request instead of an entire page. Let the user choose the page and its size. Use FilePond to upload images."
- **Output:** dialogs for new, edit and triage, and one pagination bar for every list. The AI warned that the API stores only the address of a picture.
- **Changed:** I left the API alone and dropped FilePond. I also noticed that Enter did not send the form. The AI tried real keys and found that it worked only in the title. Now it works in every field, and Shift + Enter starts a new line. On touch screens Enter still does, because phone keyboards have no Shift + Enter.
- **Verified:** the check in the browser found a bug that the tests had missed ([details](#4-failures)).

**Approving a comment that changed** (`31bdd51`)

- **Prompt:** "Carry out steps 19 and 20." Step 19 was the security review in my plan.
- **Output:** an author could change a waiting comment just before an admin approved it, so unread text went public. Now the admin approves the version they read, and a changed comment is refused.
- **Changed:** nothing. The AI found and fixed this. My part was planning the review and approving the commits.
- **Verified:** a test changes the comment before the approval and expects a refusal.

## 4. Failures

| What went wrong | How it was found and fixed | Lesson |
|---|---|---|
| **Versions:** the first proposal named no exact versions | Checking `engines` showed that Angular 22 and NestJS 12 do not support the installed Node 22.14, so we use Angular 21 and NestJS 11 | Check versions before scaffolding |
| **Demo accounts:** created without Keycloak's default role, while the automated checks passed | I got an error on the account page. The AI traced it to a 401 and fixed the configuration | Also open what comes after a sign-in |
| **Wrong comment approved:** a test script clicked the first **Approve** button and published a sample comment | The AI noticed it, set the comment back in the local database and reported it | Select test data by name, not by position |
| **Dialog stayed open** after **Back** and **Leave page**, while all tests passed | The AI found it in the browser, fixed it and added a test | Tests only cover the cases someone thought of |
| **Overloaded computer:** the AI built an image while the cluster and Docker Compose were running, and Docker stopped answering | It stopped, explained the cause and asked before restarting Docker. The build now uses fewer workers, and the README says what to stop first | Check the memory before heavy tasks |
| **Two languages at once:** two quick changes could leave texts in Arabic and dates in English | A test that failed by accident showed it. Changes now run one after the other, with a test | Look for the cause of a strange failure before correcting the test |
| **Theme went back to dark:** choosing Light in the header did nothing after the session had ended, because the refused save undid it silently | I reported it with a screenshot. The AI could not reproduce it until it noticed the "session ended" strip above the header. The choice now stays in the browser, with a test | Test every action after the session has ended, too |
| **Language did nothing:** choosing one in the profile changed nothing until the form was saved, unlike the menu in the header | I reported it with a screenshot. Language and theme in the profile now work and save at once, with a test | The same setting should behave the same everywhere |
| **Colors stayed in one browser:** they were kept in `localStorage`, as I had asked, but the theme next to them was saved in the account | I noticed that no request was sent. They are now saved in the account, and a pause turns many picks into one request | Ask early where a user's choice should be kept |
| **New email choices refused:** the page sent `notifyOnVote`, and the API answered "This field is not allowed" | The running API had kept its old build after a change. The AI tested the new code in a separate copy, and a restart fixed it | Check which build is running before searching the code |
| **Mixed commit:** the database change for the emails became part of the commit about colors (`922d84a`) | The AI had started the next feature before the last one was committed. It noticed this later, and the next commit message says so | Commit one feature before starting the next |
| **Lost keyboard focus:** opening a page told screen readers nothing, while all tests passed | Found in the final browser review, fixed for every page, with tests | Use the app with the keyboard alone |

## 5. Rejections

- **Four frontend skills:** the AI split the rules into architecture, errors, forms and UI. I kept two, one for the frontend and one for UI/UX, because fewer files are simpler and easier to maintain.
- **Frontend before the API:** the AI's plan built the screens early, and user features before admin ones. I moved the frontend to the end, to prove the logic first, and put admin features before user ones.
- **GitHub sign-in:** I replaced it with Google, because company employees are more likely to have an account there.
- **Handwritten components and SCSS:** I chose Tailwind CSS and Spartan UI, for faster development and a consistent design.
- **A full page for a new request:** I asked for a dialog instead, and for dialogs on actions like pin.
- **An API change for picture upload:** the AI asked to add it for FilePond. I kept the API as it was and dropped FilePond.
- **Keycloak's default sign-in page:** the AI had left it as it was. I asked for a new design with the look of the app, and kept Keycloak for the sign-in itself.
- **"You are signed out" page:** an extra step with no use. Signing out now opens the sign-in page directly.
