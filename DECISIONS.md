# Decisions

The technical decisions behind FeedbackHub, and why we made them.

Each section starts with the **decision**, followed by its context, the options, the reasons and the trade-offs.

| # | Area | Decision | Main reason |
|---|---|---|---|
| [1](#1-backend-nodejs-and-nestjs) | Backend | Node.js and NestJS 11 | One language, clear structure |
| [2](#2-architecture-modular-monolith) | Architecture | Modular monolith | Simple to run, with clear boundaries |
| [3](#3-frontend-angular-21) | Frontend | Angular 21 | Required; version fits our Node.js |
| [4](#4-database-postgresql) | Database | PostgreSQL | Relational data, search and `JSONB` |
| [5](#5-orm-prisma) | ORM | Prisma | Readable schema, strong types |
| [6](#6-authentication-keycloak) | Authentication | Keycloak | No authentication code of our own |
| [7](#7-local-environment-docker) | Local environment | Docker, infrastructure first | Reproducible, with fast development |
| [8](#8-data-model) | Data model | Rules enforced by the database | Correct even if the code has a bug |
| [9](#9-settings-and-startup) | Settings | One startup request, resolved by the API | Fast start, rules in one place |
| [10](#10-user-features) | User features | Limits, approval, deletion and email | Rules hold even when requests overlap |
| [11](#11-security-review) | Security | Permissions tested for every route | A forgotten rule fails a test |
| [12](#12-ui-stack-tailwind-css-and-spartan-ui) | UI stack | Tailwind CSS and Spartan UI | Ready components whose code we own |
| [13](#13-web-app-foundation) | Web app foundation | `keycloak-js`, tokens in memory | Small, official and hard to leak |
| [14](#14-user-screens) | User screens | State in the address, forms that keep text | Links work, and nothing is lost by accident |
| [15](#15-admin-screens-and-icons) | Admin screens and icons | One admin area, Lucide icons | Daily work stays close, and actions look the same everywhere |
| [16](#16-deployment-kubernetes) | Deployment | Kubernetes with Kustomize | Plain manifests, with the differences between environments in one place |
| [17](#17-caching) | Caching | In the browser only, no Redis | Fast enough, and changes apply at once |
| [18](#18-request-limits-and-scripts) | Request limits and scripts | Limits for each user, and a browser check | Stops floods and simple scripts without another service |
| [19](#19-languages-and-colors) | Languages and colors | `angular-i18next`, and two colors chosen by the user | The language changes without a reload, and text stays readable in any color |

All of them are in use. The [README](README.md) describes the current status, and [SCOPE.md](SCOPE.md) what was simplified or left out.

---

## 1. Backend: Node.js and NestJS

> **Decision:** Node.js (22.12+ in the 22.x line, or 24+) with NestJS 11.

**Context:** The brief prefers Node.js. We need clear module boundaries and authorization enforced on the server.

### Why Node.js

| Platform | Strength | Why not here |
|---|---|---|
| .NET (ASP.NET Core) | Fast, mature, strong typing | Second language next to Angular |
| Java (Spring Boot) | Mature enterprise ecosystem | Second language, more setup than we need |
| Python (Django, FastAPI) | Quick to build, strong for data and AI | Second language, no data or AI work here |

- **One language:** TypeScript on both sides means less context switching and shared tooling.
- **Fits the workload:** the API mostly waits on the database and network, which Node.js handles efficiently.
- **Matches the brief:** no requirement justifies choosing something else.

### Why NestJS

| Framework | Strength | Weakness |
|---|---|---|
| Express | Minimal and flexible | We would invent our own structure and conventions |
| Fastify | Faster than Express | Same structural gap |
| **NestJS** | Modules, guards and validation included | More boilerplate |

- **Modules** map directly to our architecture (decision 2).
- **Guards** give authorization one consistent, testable place.
- **Familiar style:** dependency injection and decorators work much like Angular's.

### Why not the latest versions

| Framework | Required Node.js version |
|---|---|
| Angular 22 and NestJS 12 (latest) | `^22.22.3`, `^24.15.0` or `>=26` |
| Angular 21 | `^20.19`, `^22.12` or `>=24` |

Our development environment runs Node.js 22.14. Angular 21 and NestJS 11 avoid a forced upgrade and work on more reviewer machines.

### Trade-offs

- More boilerplate than Express, in exchange for consistency.
- Node.js is weaker for CPU-heavy work, which we do not have.
- Both frameworks are one major version behind. Moving up requires upgrading Node.js first.

---

## 2. Architecture: modular monolith

> **Decision:** One NestJS application, split into modules with clear boundaries.

**Context:** One small domain with strongly related data.

### Options

| Option | Strength | Weakness |
|---|---|---|
| Microservices | Independent scaling and deployment | Network calls, distributed consistency, more operations work |
| Unstructured monolith | Fastest to start | Boundaries erode quickly |
| **Modular monolith** | One deployment with explicit boundaries | Modules cannot scale independently |

### Modules

| Module | Owns |
|---|---|
| `users` | Local profiles and preferences |
| `requests` | Feedback requests and votes |
| `comments` | Discussion and moderation |
| `taxonomy` | Categories and statuses |
| `settings` | Application settings and feature flags |
| `notifications` | Email notifications |

`bootstrap`, `moderation` and `account` own no data. They only combine the modules above.

**Boundary rule:** a module uses another module only through its exported services, never through its tables.

### Why

- **Simple:** one application to run, test, debug and deploy.
- **Consistent data:** one database transaction can cover a whole operation.
- **Clear ownership:** each module owns its data and logic, mirroring the frontend features.
- **Testable:** business rules live in services, independent of HTTP.

### Trade-offs

- Modules cannot be scaled independently, which is acceptable at this size.
- Boundaries rely on discipline and review, since all modules share one process.
- If we ever split, `notifications` goes first because its work is asynchronous.

---

## 3. Frontend: Angular 21

> **Decision:** Angular 21, with standalone components, signals and one folder per feature.

**Context:** The brief requires Angular; the version is our choice. Version 22 does not support our Node.js version (see [decision 1](#why-not-the-latest-versions)).

### Why this structure

- **Easy to navigate:** each product area maps to one folder.
- **Lighter for users:** the admin area is lazy-loaded and guarded, so regular users do not download it. The API still enforces authorization.
- **Testable:** data access is separate from UI, so each is tested in isolation.
- **Simple state:** signals cover what we need; NgRx would add ceremony without a clear benefit.
- **Few dependencies:** the router, forms and HTTP client are built in.

### Trade-offs

- Without NgRx, keeping state organized depends on our own conventions.

---

## 4. Database: PostgreSQL

> **Decision:** PostgreSQL.

**Context:** Users, requests, votes and comments are relational. The request list combines filtering, sorting, text search and pagination.

### Options

| Need | **PostgreSQL** | MySQL | MongoDB |
|---|---|---|---|
| One vote per user per request | Composite primary key | Composite primary key | Unique index |
| Referential integrity | Foreign keys | Foreign keys | Mostly application code |
| Partial-word search | `pg_trgm` index | ngram full-text index | Depends on hosting |
| Flexible settings | Indexable `JSONB` | JSON, less direct indexing | Native |
| Schema changes in a transaction | Mostly supported | Not across statements | Not applicable |

### Why

- **Safe rules:** the database itself enforces one vote per user, even under concurrent requests.
- **One data store:** it covers relational data, search and flexible settings.
- **Over MySQL:** both would work, but its search and `JSONB` support fit better.
- **Over MongoDB:** schema flexibility solves a problem we mostly do not have.

### Trade-offs

- Schema changes require migrations.
- A dedicated search engine may be needed if the data grows far beyond this scope.

---

## 5. ORM: Prisma

> **Decision:** Prisma.

**Context:** Most of our work is CRUD, filtering and sorting.

### Options

| Option | Strength | Weakness |
|---|---|---|
| **Prisma** | Readable schema, strong types, reviewable SQL migrations | Some PostgreSQL features need raw SQL |
| Drizzle | Close to SQL, strong for complex queries | More manual NestJS setup |
| TypeORM | Official NestJS integration | Weaker type safety |

### Why

- **Self-documenting:** one schema file describes the whole data model.
- **Early errors:** many mistakes appear at compile time instead of runtime.

### Trade-offs

- Features such as `pg_trgm` indexes need hand-written SQL in migrations.

---

## 6. Authentication: Keycloak

> **Decision:** Keycloak handles accounts, passwords, social sign-in and tokens. Our API handles permissions.

**Context:** The brief requires an open-source identity solution with email/password and a social provider, and forbids implementing authentication primitives.

### How it works

1. Angular sends the user to Keycloak to sign in (Authorization Code flow with PKCE).
2. Keycloak issues a token, which Angular sends with each API request.
3. The API validates the token with an established library: signature (JWKS), `iss`, `aud` and `exp`.
4. The API checks the user's role and ownership before doing anything.

### Access rules

- **Closed by default:** every route requires sign-in unless it is explicitly marked public.
- **Registration policy:** the API applies it at the first sign-in, when it creates the local profile. Existing users are not affected by later changes.
- **Exceptions:** admins can always join, so a strict policy cannot lock them out. An invitation works under any policy.
- **Email:** it must be confirmed. Accounts are matched by Keycloak ID, never by email, so a new owner of an address cannot take over an old account.

### Why

- **No password handling:** we store only the Keycloak user ID (`sub`), profile and preferences.
- **Real enforcement:** permissions are checked in the API; the UI only reflects them.
- **Reproducible:** realm configuration will be versioned and imported at startup.

### The look of the sign-in pages

- A small Keycloak theme in `infra/keycloak/themes/feedbackhub` gives them the font, colors and dark mode of the app. It adds only CSS, fonts and texts to Keycloak's own theme.
- **Why not our own page:** passwords would pass through our app. This way, forms, security checks and updates stay with Keycloak.
- **Why not our own HTML:** it would have to be compared with Keycloak's after every update.
- They are in English and Arabic, and open in the language that the app shows. The theme adds the Arabic texts that Keycloak lacks on these pages.
- Signing out opens the sign-in page directly. A page of our own appears only when sign-in fails, because trying again automatically could repeat forever.
- On Kubernetes, the theme is split into two ConfigMaps, because `kubectl apply` refuses one of more than 256 KB.

### Trade-offs

- The sign-in pages show the default colors, and follow the light or dark mode of the computer. Keycloak does not know a user's choices before sign-in.
- The default colors exist twice, in the app and in the theme.

- One more service to run, with noticeable memory use and initial configuration.
- Social provider secrets must be supplied separately, because they stay outside Git.
- Someone refused by the policy still has a Keycloak account, but cannot use the API.
- A removed admin role takes effect when the current token expires, within five minutes.

---

## 7. Local environment: Docker

> **Decision:** Run PostgreSQL and Keycloak in Docker from the start. Containerize Angular and NestJS once the first full feature works.

**Context:** The whole system must eventually start with documented commands, but development needs fast feedback.

### Why

- **Reproducible:** everyone uses the same infrastructure versions.
- **Fast development:** Angular and NestJS run directly on the host, with quick reload and easy debugging.

### The images

- **Two images from one Dockerfile:** `migrate` updates the database and stops, and `api` starts only after that succeeds. When several copies of the API run, the update still happens once.
- **Small attack surface:** the API image has no build tools or source code. It runs as a regular user with a read-only file system.
- **Separate start:** the API and the web app belong to the `app` profile, so the daily `docker compose up` still starts the infrastructure only.
- **Two Keycloak addresses:** tokens carry the address the browser uses, while containers call Keycloak directly.

### Trade-offs

- Container networking problems could surface late, so we build application images early rather than at the end.
- The migration image is large, because it contains the development tools that also load the sample data.

---

## 8. Data model

> **Decision:** PostgreSQL enforces the important rules itself, and derived values are calculated instead of stored.

**Context:** Validation in the API can be bypassed by a bug or by two requests arriving together. The database cannot.

### Main choices

| Topic | Choice | Trade-off |
|---|---|---|
| Voting | The key is user + request, so a second vote is impossible | None significant |
| Vote and comment counts | Calculated when needed, so they are always correct | Slower on very large data; can be stored later |
| Removing a category or status | Retired, not deleted, once it is in use | Retired values still exist in the table |
| Keeping requests possible | One category always stays active, and the default status cannot be retired. Admins' changes are processed one at a time | A short wait when two admins act together |
| Deleting a request | Permanent, with its votes and comments | Cannot be undone, and no longer counts toward the submission limit |
| Deleting an account | Requests and comments stay as "Deleted user"; votes and personal data are removed | Some vote counts go down |
| Application settings | Only changed values are stored; defaults live in code | Reading a setting needs both places |

### Consequences

- Prisma cannot express every rule, so some are written as SQL in the migration.
- Rules are covered by tests that run against a real PostgreSQL database.

---

## 9. Settings and startup

> **Decision:** One request loads everything the frontend needs to start, with settings already resolved by the API.

**Context:** Settings come from several places, and the app should not wait for a chain of requests before it opens.

### Where settings live

| Kind | Location | Changed by |
|---|---|---|
| Infrastructure (addresses, credentials) | Environment variables | Deployment |
| Application settings | Code default, then `app_settings` | Admin |
| Personal preferences | `user_preferences` | User |

### How a preference is resolved

1. The user's own choice, if there is one.
2. Otherwise the value set by an admin.
3. Otherwise the default in code.

### Why

- **One place for the rules:** the API resolves values, so the frontend does not repeat the logic.
- **Clear origin:** `customized` lists what the user chose, so the interface can show what follows the application default.
- **Fast:** the API reads all parts in parallel.
- **Limited exposure:** admin-only settings, such as allowed email domains, are not included.

### Changing settings

- A change applies from the next request, because the API reads settings from the database and does not cache them.
- Combinations that would block everyone are refused: limiting registration to domains requires at least one domain.
- Users can submit 5 requests within 24 hours by default. Admins can change the limit.

### Feature flag: voting

Voting was chosen because switching it off has a visible effect. The API refuses new votes, not only the interface. Existing votes can still be withdrawn.

### Trade-offs

- If one part fails, the whole startup request fails, and the frontend must offer a retry.
- An invalid stored setting causes an error instead of silently using the default, which could open registration by mistake.
- Changes by an admin reach open pages after a reload.

---

## 10. User features

> **Decision:** The API enforces every limit and permission itself, and slow side effects never block the user.

**Context:** Several requests can arrive together, and Keycloak or the mail server can be unavailable.

### Main choices

| Topic | Choice | Trade-off |
|---|---|---|
| Request list | Pinned first, then the chosen order. Pages use page numbers | New requests can shift items between pages |
| Submission limit | Counted over the last 24 hours, one submission at a time for each user | Deleting a request frees a place |
| Own content | Only the author can edit it. Admins can delete, but not rewrite someone's words | An admin cannot fix a typo |
| Editing a comment | With approval on, an edited comment waits again, so approved text cannot be swapped | Small corrections also wait |
| Comments by admins | Do not wait for approval | None significant |

### Deleting an account

1. The API deletes the Keycloak account first. If that fails, nothing changes.
2. One database transaction then removes personal data, preferences, votes and the invitation. Requests and comments stay as "Deleted user".

- The last token stays valid for up to five minutes, so the API checks with Keycloak before it creates a profile. Otherwise that token could bring the account back.
- The API has its own Keycloak client, which can only manage users. Its secret comes from the environment.
- First sign-in and account deletion need Keycloak to be reachable. Everything else keeps working for signed-in users.

### Email

| Email | Sent to | When |
|---|---|---|
| New comment | The author of the request | Someone else's comment becomes visible to everyone |
| New vote | The author of the request | Someone else votes, at most once per hour for each request |
| New status | The author of the request | Someone else changes it to a different status |
| Account deleted | The old address | After the account is gone |

- **Choices:** each email has its own switch in the profile. Admins set the default for people who have not chosen, and all are on at first.
- **Votes:** someone could vote and withdraw again and again to fill an inbox. The request stores when its author was last told, so the limit also holds with several copies of the API. The email shows the number of votes, but not who voted.
- **Deleted account:** the address, language and choice are read before the deletion, because nothing personal is left after it. The email warns a user who did not delete the account. Someone who took over the account could switch it off first. I accept that, because deletion is the user's own choice and the switch was wanted.
- `comments`, `requests` and `account` announce what happened and `notifications` listens, so nobody waits for the mail server.
- A failed email is logged and not repeated. A stored queue would fix that, but is more than this scope needs.
- An approved comment that is edited and approved again sends a second email.

---

## 11. Security review

> **Decision:** Every route is listed in one permission test, and known limits are written down instead of hidden.

**Context:** Before building the web app, we reviewed sign-in, permissions, input, logs, secrets and dependencies.

### Found and fixed

| Problem | Fix |
|---|---|
| An author could change a waiting comment just before an admin approved it, so unread text went public | The admin approves the version they read. A changed comment is refused with `COMMENT_CHANGED` |
| Prisma puts query values, such as email addresses, into error messages, which reached the logs | Only the error code and the stack are logged for database errors |
| Prisma's tools depended on two packages with known vulnerabilities | `overrides` in `package.json` selects the fixed versions, until Prisma does |

### Known limits

- Only submissions and comments are limited. [Section 18](#18-request-limits-and-scripts) explains why there is no general limit.
- Avatars load from an address the user chose, so that server can see who views them. Hosting images ourselves would avoid it. [SCOPE.md](SCOPE.md#uploading-profile-pictures) explains why we do not, and how it could be added.
- Some development tools, such as Jest, still have reported vulnerabilities. They are not part of the running application.
- The local Keycloak has a client for API tests that accepts passwords directly. It must not exist in a deployed environment.

---

## 12. UI stack: Tailwind CSS and Spartan UI

> **Decision:** Tailwind CSS 4 for styling, and Spartan UI 1.11 for components.

**Context:** The web app needs accessible, consistent components quickly, without being locked into a ready-made look.

### Options

| Option | Strength | Weakness |
|---|---|---|
| **Tailwind CSS and Spartan UI** | Accessible behavior is ready, and we own the styled code | More packages, and copied code to maintain |
| Angular Material | Mature, made by the Angular team | Strong Material look that is hard to change |
| Our own components | Fewest dependencies | Slow to build, and accessibility is easy to get wrong |

### How it is set up

- **Two layers:** `@spartan-ng/brain` provides behavior as a package. The styled part is copied into `frontend/src/app/shared/ui`, where we adapt it.
- **Plain CSS:** global styles moved from SCSS to CSS, because Tailwind 4 does not support Sass.
- **Fixed versions:** `brain` is pinned to the version the components were copied from. Angular CDK stays on 21 and `@ng-icons` on 32, because newer versions do not fit Angular 21 or Spartan.
- **No generator in the project:** Spartan's CLI installs all of Nx. Components were created once from the CLI's own templates, so nobody else has to install it.

### Trade-offs

- We added more dependencies than decision 3 aimed for, in exchange for tested keyboard and focus behavior.
- Fixes to Spartan's styled components do not reach us automatically.
- Spartan's website lists Angular 21 support until November 2026. Later versions may require upgrading Angular and Node.js first.

---

## 13. Web app foundation

> **Decision:** Sign in with `keycloak-js`, keep tokens in memory only, and check access before downloading a page.

**Context:** Every page depends on sign-in, startup data, errors and forms, so each of these is solved once.

### Sign-in library

| Option                     | Strength                             | Weakness                                                 |
| -------------------------- | ------------------------------------ | -------------------------------------------------------- |
| `keycloak-js`              | Official, small, PKCE included       | Works with Keycloak only                                 |
| `keycloak-angular`         | Ready Angular guards and interceptor | One more package around code we can write in a few lines |
| `angular-auth-oidc-client` | Works with any provider              | More settings than we need                               |

- **Tokens in memory:** a script or extension cannot read them from browser storage later. After a reload, Keycloak signs the user in again without a password.
- **Only our API gets the token:** the address is parsed and compared, so a look-alike address does not receive it.
- **Ended session:** the page stays open and offers to sign in again, so typed text is not lost.

### Pages and access

- Guards wait for sign-in and the startup data, then decide. The admin check runs before the admin code is downloaded.
- A refused or failed page keeps its address, so a reload tries it again.
- Guards only improve the experience. The API checks every permission.

### Errors and forms

- **Errors:** one interceptor shows the API's message as a toast, except field errors, which belong to the form, and 401, which belongs to sign-in.
- **Forms:** `ngx-valdemort` 15 decides which message to show. All messages are in one component that every field uses. Version 16 requires Angular 22.
- **Theme and language:** the ones saved in the account win over the ones saved in the browser.

### Trade-offs

- A reload takes a short trip through Keycloak.
- `keycloak-js` needs HTTPS everywhere except on `localhost`.
- The first download is about 494 kB (135 kB compressed). Pages are loaded separately, and the build warns above 500 kB.

---

## 14. User screens

> **Decision:** The address holds the state of the request list, and no action loses the user's text without asking.

**Context:** People share links, press Back, and write long texts on unreliable connections.

### Main choices

| Topic | Choice | Trade-off |
|---|---|---|
| Request list | Search, filters, sorting and page are in the address | The address is longer |
| Saved filters | Apply when the list is opened from the menu. **Clear filters** shows everything | A saved filter can hide new requests, so the filters are always visible |
| My requests | The same page as the full list, with its own API route, `GET /api/users/me/requests`. The API takes the user from the token and refuses any other author. Saved filters do not apply, because they could hide some of the user's requests | One page serves two lists, so it has to know which one it shows |
| New and edited requests | A dialog over the page, so the user keeps their place. It asks before written text is lost | A request form has no address of its own. Old links open the page behind it |
| Page size | 10, 20, 50 or 100, kept in the address. Changing it stays at the same place in the list | The choice is not remembered after opening the list from the menu |
| Filters | One category and one status at a time, although the API accepts several | Comparing two categories takes two searches |
| Returning to the list | Shows the last result at once, then refreshes it | It can be out of date for a moment |
| Voting | Shown at once, and undone if the API refuses | The count can change twice |
| Comments | **Show more** instead of page numbers, because a discussion reads from top to bottom | Long discussions need several clicks |
| Deleting | Always asks first, and the safe button has the focus | One more step |
| Preferences | Only changed ones are sent, so the others keep following the application default | The value of the default is shown only while the user follows it |

### Trade-offs

- Categories, statuses and settings are loaded once at startup, so changes by an admin appear after a reload. The API still refuses anything that is no longer allowed.
- Text is kept while the page is open, but not after a reload. The browser warns first.

---

## 15. Admin screens and icons

> **Decision:** Admins manage a request on its own page, and everything else in one admin area. All icons come from Lucide.

**Context:** Admins read requests like everyone else, but also approve comments and change lists and settings that affect everybody.

### Main choices

| Topic | Choice | Trade-off |
|---|---|---|
| Status, pin, delete | On the request page, next to the text that the decision is about | Many requests cannot be changed at once |
| Changing the status and pin | One dialog with **Save changes**, because saving at once would also save every status the arrow keys pass. Only what changed is sent | One more click |
| Approving a comment | Sends the version that was read, so the API can refuse a text that changed since | The admin sometimes has to read it again |
| Categories and statuses | One page for both, because only the color and the default differ | The page has to know which one it shows |
| Order | Buttons to move up and down instead of dragging. They work with a keyboard and on phones | Slow for long lists |
| Settings | Only changed settings are sent, so two admins do not undo each other's work | For the same setting, the last save wins |
| Icons | Lucide, one icon for each meaning, next to text | Each new meaning has to be added to the `ui-ux` skill |

### Trade-offs

- A change by another admin appears after a reload. If it conflicts, the API refuses the change and the list is loaded again.
- Invitations send no email, and the page says so.

---

## 16. Deployment: Kubernetes

> **Decision:** Describe the deployment with Kustomize. `base` holds our app and is the same everywhere. `local` adds everything else that one computer needs.

**Context:** The deployment has to be containerized, configured by the environment and ready for an orchestrator. A local cluster is enough.

### Options considered

| Question | Chosen | Alternatives |
|---|---|---|
| Manifests | **Kustomize**: plain YAML, part of `kubectl` | Plain files repeat values for each environment. Helm templates are harder to read, and we do not publish a package |
| Local cluster | **Docker Desktop (kind)**: already installed | k3d and minikube also run the same manifests in principle, but were not tested |
| Routing | **Traefik**, inside the overlay | ingress-nginx is retired |
| Database and Keycloak | In the `local` overlay only | In `base`, every environment would have to run its own. In production they are usually managed services |

### How it works

- **One image for every environment:** the web app loads `settings.js` before it starts. nginx writes it from environment variables, together with the security policy that lists the allowed addresses.
- **Settings and secrets are apart:** addresses are in a ConfigMap, passwords in a Secret. `base` names the Secret but does not contain it. The local one is created from a file that Git ignores.
- **A changed setting restarts the app:** the names of ConfigMaps and Secrets contain a hash of their content.
- **The database first:** one job updates the tables. Each new copy of the API waits until they are up to date, while the old copies keep working.
- **No interruption:** the web app and the API run twice. A new copy has to be ready before an old one stops, and an old one finishes its open requests.
- **Health:** a copy that cannot reach the database gets no requests, but is not restarted, because that would not help.
- **Few rights:** the cluster enforces its strictest security level. Nothing runs as root, and our own containers cannot change their files.
- **One address:** the web app and the API share a host, so the browser needs no extra permission to call the API.

### Trade-offs

- Old and new copies run together during a release, so a change to the database has to work with both.
- Every API copy also needs the large migration image, to check the tables.
- The local Keycloak runs in development mode without a certificate, and contains the client for API tests.
- PostgreSQL runs once and without backups. That is only for local use.

---

## 17. Caching

> **Decision:** Cache in the browser, and do not cache data in the API. There is no Redis.

**Context:** A cache makes pages faster, but can show old data, or data that belongs to someone else.

### What is cached

| What | Where | Why |
|---|---|---|
| User, preferences, settings, categories and statuses | Memory of the web app (signals) | One request at startup serves every page |
| The last list of requests | Memory of the web app | Going back shows the same place at once, while a new list loads |
| Theme, language and chosen colors | `localStorage` | The page looks right before the account is loaded |
| Scripts, styles and fonts | Browser, for one year | Their names contain a hash, so a new version has new names |
| `index.html` and `settings.js` | Checked on every visit | A new release arrives at once |
| Keycloak's public keys | Memory of the API | Tokens are checked without calling Keycloak each time |

### Why the API does not cache data

- **Fast enough:** listing and searching took less than 30 ms in the database, measured with 20,000 requests.
- **Changes apply at once:** when an admin switches voting off, the next request already follows it.
- **Answers differ for each user:** votes and waiting comments depend on who asks, so a mistake in a shared cache could reveal data.
- **Simpler to run:** Redis would be one more service to deploy and watch.

### Protecting personal data

- API answers carry `Cache-Control: private, no-cache`. No proxy may keep them, and the browser asks again before it reuses one.
- Tokens and API data are never written to `localStorage`.

### Trade-offs

- Every page view reaches the database. If measurements show a problem, settings and taxonomy come first, because they are read often and rarely change.
- Categories, statuses and settings stay as they were at startup until the page is reloaded.

---

## 18. Request limits and scripts

> **Decision:** Limit what each user can write, and refuse requests that do not come from a web browser.

**Context:** One account or script could flood the board. Each visible comment also sends an email to the author of the request.

### Limits

| What | Limit | Answer when reached |
|---|---|---|
| New requests | 5 in 24 hours for each user. Admins can change it | 429 `SUBMISSION_LIMIT_REACHED` |
| New comments | 10 per minute for each user, fixed in code | 429 `COMMENT_LIMIT_REACHED` |
| Wrong passwords | Keycloak pauses the account for a while | Keycloak's sign-in page |

- **Counted in the database:** the limit stays correct with several copies of the API, and needs no Redis.
- **One at a time for each user:** requests sent together cannot slip past the limit.
- **For each user, not each address:** people in one office often share an internet address.

### Browser check

- Every current browser adds the header `Sec-Fetch-Site` by itself, and code on a page cannot change it. Without it, the API answers 403 `BROWSER_REQUIRED`.
- **Why not** `User-Agent`**:** many scripts already send the name of a browser there.
- `BROWSERS_ONLY` switches the check. It is on by default, in Docker and on Kubernetes. `.env.example` switches it off for development with Node.js, so tools such as curl can call the API.
- Health checks are not affected, because Docker and Kubernetes are not browsers.

**This is a filter, not protection.** A script can add the header, and an automated real browser sends it too. Sign-in, permissions and the limits above protect the data.

### Trade-offs

- Deleting a request or comment frees a place, so posting and deleting in turns avoids the limit.
- Browsers send the header only over HTTPS or on `localhost`, so a deployment needs HTTPS. Browsers from before 2023, such as Safari 16.3, are refused.
- Another program that should use the API would need the check to be off.
- There is no general request limit. It belongs in the proxy in front of the API, with numbers based on real use.

---

## 19. Languages and colors

> **Decision:** Translate the web app into English and Arabic with `angular-i18next`, and let each user choose a main and a secondary color.

**Context:** The account could already store Arabic, but only emails used it. Arabic also needs a right-to-left layout and six plural forms.

### Library

| Option             | Strengths                                                                                                  | Why not                                                      |
| ------------------ | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `angular-i18next`  | Changes the language without a reload, plural rules for every language, based on the widely used `i18next` | Chosen                                                       |
| Angular's own i18n | Official, no extra code                                                                                    | Needs one build for each language, and a reload to change it |
| Own service        | Smallest                                                                                                   | We would write and maintain the plural rules ourselves       |

- **Versions:** `angular-i18next` 21 with `i18next` 25. Version 22 requires Angular 22.
- **Cost:** about 50 kB more in the first download before compression, so the warning limit of the build went from 500 to 600 kB.

### Language

- A menu in the header and the preferences in the profile change the same setting. Both work at once, without a save button. The choice is saved in `localStorage` and in the account, and also used for emails.
- **The account wins** when the app starts. If a change cannot be saved in the account, the previous language comes back with a message.
- **After the session ended**, a theme or language chosen in the header stays in this browser. The next sign-in brings back the one in the account.
- English is part of the app. The Arabic texts are a separate file, downloaded only by people who use them.
- **Complete:** the compiler refuses a missing Arabic text. Tests check the plural forms, and fail when a page uses a key without a text.
- **Errors from the API** stay in English there. The web app translates them by their stable `code`, or by the name of the field. An unknown code shows the English message.
- Dates use the browser's `Intl`, because Angular's date pipe keeps the language that the app started with.

### Colors

- Users choose them in the profile. They are saved in the account, in `user_preferences`, so they follow the user to every browser. `localStorage` keeps a copy, so the page starts in the right colors.
- **One request for each choice:** the color picker reports every color that the pointer passes. The app shows each one at once, and sends only the last one after a pause of 0.4 seconds.
- **The account wins**, as with the language. If a color cannot be saved, the one in the account comes back with a message.
- **Empty means default:** the default colors stay in the styles, so they can change without touching the database.
- **Main color:** main buttons, links and the current page. **Secondary color:** other buttons, initials and highlighted rows.
- **Readable:** CSS keeps the chosen color but limits its lightness for each theme. We calculated 4,096 colors: text always has a contrast of at least 4.5:1.
- Only values like `#2563eb` are accepted: by the API, by a rule in the database, and when reading `localStorage`, which can be edited by hand.

### Trade-offs

- Requests, comments, categories and statuses appear in the language they were written in.
- A very light or dark color appears in a different shade than the one chosen.
- Another browser that is already open shows new colors after a reload.
