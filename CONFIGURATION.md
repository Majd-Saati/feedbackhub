# Configuration

The API works out the final value of every setting, and the web app gets everything it needs to start with one request.

## Where it lives

| Kind | Location | Changed by |
|---|---|---|
| Addresses and secrets | Environment variables | Deployment |
| Default values | [`setting-definitions.ts`](backend/src/settings/setting-definitions.ts) | Developers |
| Application settings | `app_settings` table, only the changed values | Admin |
| Personal preferences | `user_preferences` table | User |

## How a value is resolved

**The user's choice → the admin's value → the default in code.** The first one that exists is used.

Example: the default theme is `SYSTEM`, and an admin sets `DARK`. Everyone sees `DARK`, except a user who chose `LIGHT`. Resetting a choice stores `null`, so the user follows the admin's value again.

The rule is in one place: [`preference-rules.ts`](backend/src/users/preference-rules.ts). Settings such as the submission limit have no user choice.

## How the web app gets it

1. The theme, language and colors saved in the browser are applied before the first paint.
2. Keycloak completes the sign-in, because the next request needs a token.
3. `GET /api/bootstrap` returns the user, preferences, public settings, categories and statuses. The API reads these parts [in parallel](backend/src/bootstrap/bootstrap.service.ts).
4. Angular does not wait for the answer to start: it shows a loading screen, and protected pages open when the data arrives.
5. The data stays in memory in [`startup.store.ts`](frontend/src/app/core/startup/startup.store.ts), and every page uses it.

If the account uses Arabic and the browser does not know it yet, the translation file is loaded after this request.

## Trade-offs

- If one part fails, the whole request fails, and the app offers a retry.
- A change by an admin reaches open pages after a reload, but the API follows it from the next request.

The reasons are in [DECISIONS.md](DECISIONS.md#9-settings-and-startup).
