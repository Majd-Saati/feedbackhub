---
name: angular-frontend
description: Angular 21 architecture and code conventions for the FeedbackHub frontend. Use whenever creating, editing or reviewing code in frontend/, including folder structure, pages, reusable components, routes, guards, lazy loading, images, HTTP calls, error toasts, forms, fields, validation messages, stores and tests.
---

# FeedbackHub Angular Frontend

## Related skills
- `clean-code`: general code rules.
- `ui-ux`: layout, colors, typography and user experience. Use it for every visible change.

## Before writing
1. Read `DECISIONS.md` and the current step in `plan.md`.
2. Check `shared/` before creating a component or field.
3. Build only what the task needs. Do not create empty folders or future abstractions.

## Architecture

```text
src/app/
├── core/                # one-time, app-wide code
│   ├── auth/            # auth service, guards, token interceptor
│   ├── errors/          # error interceptors, API error model
│   ├── language/        # English and Arabic texts, language service, date pipe
│   ├── notifications/   # toast wrapper
│   ├── startup/         # user, settings and taxonomy loading
│   ├── theme/           # light, dark and system themes, chosen colors
│   ├── layout/          # shell, header, navigation
│   └── pages/           # sign-in failed, access denied, not found
├── shared/              # reusable, no business logic, no API calls
│   ├── ui/              # Spartan components: button, dialog, avatar, ...
│   └── forms/           # unified fields, default messages, server errors
└── features/
    ├── requests/
    │   ├── requests.routes.ts
    │   ├── pages/       # route components
    │   ├── components/  # used only by this feature
    │   └── data-access/ # API service, store, models
    ├── profile/
    └── admin/
```

- `features` may import `core` and `shared`. `shared` imports neither `core` nor `features`. `core` never imports `features`.
- Features never import each other's internals.
- **Page:** connects route, data and UI. **Component:** inputs and outputs only. **API service:** HTTP only. **Store:** state, when shared or complex.

### Where a component goes
- Used by one feature: keep it in that feature.
- Used by several features, with no business logic: move it to `shared/ui`.
- Form fields always live in `shared/forms`.
- Reusable components receive data through `input()` and report through `output()`. If one needs many boolean inputs, split it or use content projection.

## Angular style
- Standalone components, `inject()`, `input()`, `output()`, `@if`, `@for`.
- Explicit `ChangeDetectionStrategy.OnPush`.
- `signal` for state, `computed` for derived values. No `effect` to copy state.
- `takeUntilDestroyed` for manual subscriptions.
- No `any`, and no HTTP calls in components.

## Routes, guards and lazy loading
- Lazy-load every feature with `loadChildren` and every page with `loadComponent`.
- Never import a lazy page statically elsewhere; that puts it back in the main bundle.

```ts
export const routes: Routes = [
  {
    path: 'requests',
    canActivate: [authGuard],
    loadChildren: () =>
      import('./features/requests/requests.routes').then((m) => m.requestRoutes),
  },
  {
    path: 'admin',
    canMatch: [adminGuard],
    loadChildren: () =>
      import('./features/admin/admin.routes').then((m) => m.adminRoutes),
  },
];
```

| Guard | Type | Purpose |
|---|---|---|
| `authGuard` | `canActivate` | Starts sign-in and keeps the requested URL |
| `adminGuard` | `canMatch` | Checks sign-in and admin role before downloading admin code |
| `unsavedChangesGuard` | `canDeactivate` | Protects edited forms |

- Write functional guards. Redirect by returning a `UrlTree` or `RedirectCommand`, not by calling `navigate()`.
- Guards wait until the session and startup data are ready.
- **Guards are UX, not security.** The API enforces every permission.
- Include not-found and access-denied pages.
- Use `@defer` for heavy content below the fold, with a placeholder that reserves its space. Do not defer small components.

## UI components (Tailwind CSS and Spartan UI)
- Style with Tailwind utilities and the theme variables in `src/styles.css`. Global styles are plain CSS, because Tailwind 4 does not support Sass.
- `shared/ui` holds Spartan's styled code (`helm`), one folder per component. Import it as `@spartan-ng/helm/<name>`. Its behavior comes from `@spartan-ng/brain`.
- Look for a Spartan component before writing one. Add only those needed, in the `nova` style set in `components.json`.
- The copied code is ours: adapt it to `ui-ux`, such as touch size, focus ring and solid colors, and review it like any other code.
- Keep `@spartan-ng/brain` pinned to the version the components were copied from. Upgrade both together.
- `@angular/cdk` stays on 21 and `@ng-icons/*` on 32. Newer majors require Angular 22 or are not accepted by Spartan 1.11.

## Images
- Use `NgOptimizedImage` (`ngSrc`) with `width` and `height`, or `fill` in a sized, positioned parent. It lazy-loads by default.
- Add `priority` only to the main image visible on load.
- Use a normal `src` for base64 or blob images, which `ngSrc` does not support.
- Provide meaningful `alt`, or `alt=""` for decoration. Avatars fall back to initials.

## Libraries

`ngx-valdemort` stays on 15, because version 16 requires Angular 22. `angular-i18next` stays on 21 with `i18next` 25 for the same reason. Install a library only when it is first needed. Never use `--force` or `--legacy-peer-deps`. Record new libraries in `DECISIONS.md`.

## Texts and languages (angular-i18next)
- Never write a text in a component. Add it to `core/language/translations/en.ts` and `ar.ts`. Both need it, or the build fails.
- In templates use `{{ 'common.save' | i18nextEager }}`. In classes use `LanguageService.t()`, inside `computed` if the text stays on the page. `shared` uses the library directly, because it cannot import `core`.
- Plurals use `count`: `_one` and `_other` in English, all six forms in Arabic. Never join parts of a sentence.
- Route titles are translation keys. Dates use the `localDate` pipe.
- Text written by users gets `<bdi>` or `dir="auto"`, because it can be in the other language.
- Add an Arabic text to `apiErrors` for each new error code of the API.

## Backend errors and toasts (Spartan Sonner)

The API returns every error in this shape:

```ts
interface ApiError {
  status: number;
  code: string;      // stable: use for logic
  message: string;   // readable: use for display
  errors?: { field: string; message: string }[];
}
```

Render `<hlm-toaster />` once, at the app root.

One functional interceptor in `core/errors` decides what happens, then **always rethrows**:

| Error | Behavior |
|---|---|
| Has `errors[]` | No toast; the form shows them on its fields |
| `401` | Auth flow handles it; avoid redirect loops |
| Status `0` | Toast: cannot reach the server |
| Any other API error | Toast with `message` |
| Unknown body | Generic toast |

- Only `NotificationService` in `core/notifications` imports `toast` from `@spartan-ng/brain/sonner`.
- Components do not show a second toast for an error the interceptor handled.
- Use an `HttpContextToken` such as `SKIP_ERROR_TOAST` when the page shows the error itself, for example a failed page load with a retry button.
- Compare `code`, never message text.
- Pass toasts plain text only, and never show raw technical errors.

## Forms and validation (ngx-valdemort)

Use typed reactive forms everywhere. Do not mix in template-driven or signal forms.

### Unified fields
`shared/forms` holds the only fields used in the app: `app-text-field`, `app-textarea-field`, `app-select-field`, `app-checkbox-field`, `app-number-field`, `app-color-field`. Create each one when first needed.

```html
<app-text-field [label]="'requests.titleField' | i18nextEager" [control]="form.controls.title" />
```

- The fields extend `Field` and wrap Spartan's controls. `FieldLabel` and `FieldMessages` are shared by all of them.
- Features never use raw `<input>`, `<textarea>` or `<select>`, and never write their own error markup.
- Every field shares the same label, required mark, hint, error position, sizes and states.
- Each field handles a unique `id`, linked `<label>`, `aria-invalid` and `aria-describedby`.
- **OnPush:** touching or invalidating a control from outside does not refresh the field by itself. `FieldMessages` listens to `control.events` for this.

### Messages
Every validation message is defined once, in `shared/forms/field-messages.ts`:

```html
<val-errors [control]="control()" [label]="label()">
  <ng-template valError="required" let-label>
    {{ 'forms.required' | i18nextEager: { label } }}
  </ng-template>
  ...
</val-errors>
```

Add a message there for each new validator. A field shows one error at a time, after it is touched. Nothing is needed at the app root, which keeps forms out of the first download.

### Submitting
1. Use `<form [formGroup]="form" (appValidSubmit)="save()">` instead of `(ngSubmit)`. It runs only when the form is valid. Otherwise it shows every error and focuses the first invalid field.
2. Prevent double submission and show progress. Add `appWarnUnsaved` to the form, and `unsavedChangesGuard` to the route.
3. On success, show a short toast and navigate or reset.
4. Send through `submitForm` from `core/errors`. On failure it keeps the user's input and passes `errors[]` to the shared `applyServerErrors(form, errors)`.

`applyServerErrors` finds each control by `field`, sets `{ server: message }` and marks it touched. It returns errors that match no control, and the caller must display them. Editing a field clears its server error.

The API can use dots in field names, such as `registration.policy`. Nest the form groups the same way, so its errors find their fields.

Client validation mirrors the API limits but never replaces them.

## Data and performance
- Keep search, filters, sorting, page number and page size in the URL.
- Debounce search and cancel old requests with `switchMap`.
- Track `@for` by ID, and paginate on the server with `Pager`. `Page`, `toPageNumber` and `toPageSize` are in `core/http`.
- Open a form in a dialog with `FormDialogs` and `FormDialog` from `shared/ui/form-dialog`. Provide `FormDialogs` in the page, and use its `hasUnsavedChanges` for the page's guard.
- Load startup data with the single startup request.
- Every data view handles loading, empty, error and success. Use `toLoadable` from `core/http` and `app-load-failure`.
- Ask before deleting with `ConfirmService` from `shared/ui/confirm`.
- Optimistic updates, such as votes, roll back on failure.

## Tests (Vitest)
Test pages with `openPage` from `src/app/testing`, which signs in a user and fakes the API.

Cover guards, stores, the error interceptor (each row of its table, and that it always rethrows), `applyServerErrors` and the shared fields. Field errors must appear after `markAllAsTouched()` and after a server error.

## Before finishing
1. Run `npm run build` and `npm test -- --watch=false`.
2. Confirm new pages appear as lazy chunks in the build output.
3. Report what was verified and what was not.
