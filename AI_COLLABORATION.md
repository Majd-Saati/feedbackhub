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

Skills are instruction files that the AI loads when a task needs them. I use them so that every session follows the same rules without repeating them in each prompt.

**How they are organized**

| Skill | Covers |
|---|---|
| [`clean-code`](.claude/skills/clean-code/SKILL.md) | General code rules, backend, database and tests |
| [`angular-frontend`](.claude/skills/angular-frontend/SKILL.md) | Frontend structure, routes, forms and API errors |
| [`ui-ux`](.claude/skills/ui-ux/SKILL.md) | Layout, colors, typography, workflow and accessibility |

Each skill has one subject, and `angular-frontend` points to the other two.

**How they were written**

1. **I set the requirements.** For code: clean, fast, scalable, with one responsibility per file. For the frontend: the agreed architecture, route guards, lazy loading for pages, code and images, and a shared folder for reusable components.
2. **The AI drafted the text** from these requirements, the decisions in [`DECISIONS.md`](DECISIONS.md) and the existing code.
3. **I reviewed the drafts** and asked for the changes below.

**What I added**

- One set of form fields used by every form, with a library for validation messages.
- A library that shows backend errors as toasts.
- Detailed UI/UX rules, barely covered in the first draft: all screen sizes, long text, consistent colors and fonts, no strong shadows or distracting motion, a clear workflow and no clutter.

**What I changed**

- The AI first put the UI/UX rules inside the frontend skill. I asked for them to be separate.
- It then split the frontend into four skills. I rejected that and kept one for the frontend and one for UI/UX.

**What was checked**

- Library versions were compared with npm. The latest `ngx-valdemort` needs Angular 22, so the skill pins version 15.1.
- The error format in the skill was taken from the API code, not assumed.
- After each reorganization, the old and new files were compared to make sure no rule was lost.

Building the sign-in and user screens showed gaps in the frontend skill, such as where validation messages are defined. The skill was updated each time.

### Frontend UI stack

For phase 6, the AI first planned to write the shared components and styles by hand. **I changed the plan to use Tailwind CSS and Spartan UI.**

| Choice | Why I chose it |
|---|---|
| Tailwind CSS | Fast development, flexible and responsive styling, consistent design and optimized CSS |
| Spartan UI | Reusable Angular components built on Angular CDK, with full control over their code |
| Lucide icons | One clear, consistent icon set, so actions are recognized faster |
| All together | Less development time, no rigid predefined design, and easier maintenance |

**Lucide icons came later.** Spartan UI had already added them for a few menus. After the user screens were finished, I asked the AI to use [Lucide](https://lucide.dev/icons) across the app and to add rules to the `ui-ux` skill: one icon for each meaning, always next to text, and only the icons in use are downloaded.

**Dialogs and pagination came from my review.** After using the screens, I asked for dialogs instead of full pages for a new request and for actions such as pinning, and for lists where the user chooses the page and the number of items. I also suggested FilePond for uploading pictures. The AI pointed out that the API only stores the address of a picture, and asked before changing it. I decided to leave the API alone, so there is no upload and FilePond was not added. Later I asked for the options to store pictures outside the database. The AI found that they were never in it, compared the options and named the cost. I found a folder in a Docker volume the best fit, but the details were still unclear to me, so I recorded it in `SCOPE.md` and may build it later.

**Enter submits the open dialog.** While using the new dialogs, I noticed that Enter did not send the form, and asked for it. The AI tried the real keys first: Enter worked in the title, but not in the category or the description. Now it works in every field, and Shift + Enter starts a new line. The AI kept Enter for new lines on touch screens, because phone keyboards have no Shift + Enter.

**Deployment started with my question.** I shared the deployment requirement and asked for the options before any work. The AI compared clusters, manifest tools and what should run in the cluster, and found that Docker Desktop already had one running. I chose its proposal: Docker Desktop, Kustomize and everything in the cluster. I also decided that the AI suggests commits and waits for my approval.

I also asked the AI to:

- review the existing project and its dependencies before integrating anything
- follow the recommended Angular setup of both tools, and keep existing functionality working
- use one design system on every page: clean, responsive and inspired by modern SaaS products such as Linear and Productboard

## 3. Worked examples

_To be added: three non-trivial parts, with prompt, output and changes._

## 4. Failures

- **Version mismatch:** the AI's first proposal named no exact framework versions. Checking `engines` before scaffolding showed that Angular 22 and NestJS 12 do not support the installed Node 22.14, so we used Angular 21 and NestJS 11.
- **Incomplete demo accounts:** the AI created the demo users without Keycloak's default role. Its automated checks passed, but I got an error on the account page while testing sign-in by hand. The AI traced it to a 401 and fixed the configuration. Lesson: a successful sign-in is not enough; also open what comes after it.

- **Wrong comment approved during a test:** while testing the admin screens, the AI's script clicked the first **Approve** button and published a sample comment instead of its own. It noticed this in the result, set that comment back in the local database and reported it. Lesson: test scripts must select their own data by name, not by position.
- **Dialog stayed open:** all tests passed, but in the browser the new request dialog stayed open after **Back** and **Leave page**, because the same list was still shown behind it. The AI found this while checking in the browser, fixed it and added a test. Lesson: tests only cover the cases someone thought of.
- **Overloaded computer:** the AI built an image while the cluster and Docker Compose were both running. My computer ran out of memory, and Docker stopped answering. The AI stopped its work, explained the cause and asked before restarting Docker. The build now uses fewer workers, and the README says what to stop first. Lesson: check the memory before running heavy tasks side by side.
- **Lost keyboard focus:** all tests passed, but the final review in the browser showed that opening another page dropped the focus, so screen readers said nothing. The AI fixed it for every page and added tests. Lesson: use the app with the keyboard alone before calling a screen done.

## 5. Rejections

- **Four frontend skills:** the AI split the frontend rules into architecture, errors, forms and UI. I rejected this and kept two, one for the frontend and one for UI/UX, because fewer files are easier to maintain and keep the skills simple. The AI merged errors and forms back into the frontend skill.
