---
name: ui-ux
description: UI and UX rules for the FeedbackHub frontend. Use whenever creating, styling or reviewing a screen or component in frontend/, including responsive layout, long text, colors, themes, typography, spacing, shadows, motion, workflow, interface text, empty states and accessibility.
---

# FeedbackHub UI and User Experience

The interface is a calm, clear work tool. Content comes first, and every element must help the user complete a task.

## Responsive layout
- Build mobile-first. Check at 375, 768, 1024 and 1440px, and at 200% browser zoom.
- The page never scrolls horizontally. Use flexible grids, `minmax(0, 1fr)` and `max-width` instead of fixed widths.
- Limit page content to about 1200px and long text to about 70 characters per line.
- On small screens, navigation collapses, filters move into a panel and tables become stacked lists. Never hide a necessary action.
- Touch targets are at least 44×44px. Nothing depends on hover alone.
- On touch screens, fields and select lists use at least 16px text. Otherwise iPhones zoom in.
- Use logical properties such as `margin-inline-start`, so right-to-left languages work.

## Long and missing text
- Test with a very long title, a long word or URL, a long name, large numbers and empty values.
- User text uses `overflow-wrap: anywhere`. Flex and grid children that hold text use `min-width: 0`.
- In lists, clamp titles to 2 lines and descriptions to 3. The details page always shows the full text.
- Preserve line breaks in descriptions and comments with `white-space: pre-line`.
- Avoid fixed heights on text containers. Buttons and labels must survive longer translations.

## Colors
- Define all colors once as CSS variables in the global styles. Components never contain raw color values.
- Name variables by role, using Spartan's names so there is only one set: `--background`, `--foreground`, `--card`, `--popover`, `--muted`, `--muted-foreground`, `--accent`, `--primary`, `--destructive`, `--border`, `--input`, `--ring`. We add `--primary-hover`, `--primary-soft`, `--success` and `--warning`.
- `--border` only separates content. Controls use `--input`, which has enough contrast.
- Do not use see-through colors, such as `bg-primary/80`, for text, controls or focus rings. Their contrast depends on what is behind them.
- Use neutral colors for most of the interface and one primary color for main actions, links and selection.
- Every color has a light and a dark value. Contrast is at least 4.5:1 for text and 3:1 for control borders, icons and focus rings.
- Users can choose the main and secondary color. `src/styles/custom-colors.css` makes the shades and keeps the contrast, so use `--primary`, `--secondary` and `--accent` by role, and check a new use with an unusual color in both themes.
- Never communicate by color alone. Statuses always show their name.

## Typography
- One font family everywhere: **IBM Plex Sans**, with **IBM Plex Sans Arabic** for Arabic. Self-host it, load only the weights used, set `font-display: swap` and keep a system fallback.
- Use only these sizes, defined as variables in `rem`:

| Use | Size | Weight | Line height |
|---|---|---|---|
| Page title | 1.5rem | 600 | 1.3 |
| Section title | 1.125rem | 600 | 1.4 |
| Body and fields | 1rem | 400 | 1.6 |
| Labels and buttons | 0.875rem | 500 | 1.4 |
| Dates and secondary details | 0.8125rem | 400 | 1.4 |

- Create hierarchy with size, weight and spacing before adding color.
- No all-caps text and no weights below 400.

## Spacing, borders and shadows
- Use one spacing scale: 4, 8, 12, 16, 24, 32, 48px.
- Use one or two corner radius values throughout the app.
- Separate content with spacing first, then a thin border. Do not put cards inside cards.
- Only floating elements, such as menus, dialogs and toasts, get a shadow, and it stays soft.
- No gradients, glass effects or glows.

## Motion
- Animate only to explain a change: opening, closing or state feedback.
- Keep it between 120 and 200ms, using `opacity` and small `transform` changes.
- No bouncing, looping decoration, scroll effects or page entrance animations. Loading indicators are the exception.
- Respect `prefers-reduced-motion`.

## Clear workflow
- Each screen has one purpose, a clear title and one primary action.
- The user can always tell where they are, what happened and what to do next.
- Use the same name for an action everywhere. Buttons say what they do: "Submit request", not "OK".
- Give feedback for every action. Disable or mark a button as busy while it works, without shifting the layout.
- Returning from a request keeps the list's filters, page and scroll position.
- Empty states explain why and offer the next step. "No requests yet" and "No results for these filters" are different states.
- Confirm only destructive actions, and name exactly what will be deleted.
- Show an action only to users who may use it. If it is temporarily unavailable, explain why.

## Icons
- Use [Lucide](https://lucide.dev/icons) only, through `@ng-icons/lucide`. Never mix icon sets, and never use emoji as icons.
- Import only the icons a component uses, with `provideIcons`, so the others are not downloaded.
- One meaning has one icon in the whole app:

| Meaning | Icon | Meaning | Icon |
|---|---|---|---|
| Add | `Plus` | Vote | `ThumbsUp` |
| Edit | `Pencil` | Comment | `MessageSquare` |
| Delete | `Trash2` | Pinned, unpin | `Pin`, `PinOff` |
| Search, no results | `Search`, `SearchX` | Waiting for approval | `Clock` |
| Filters | `SlidersHorizontal` | Approve | `Check` |
| Clear, close | `X` | Retire, restore | `Archive`, `ArchiveRestore` |
| Try again | `RotateCw` | Default | `Star` |
| Back | `ArrowLeft` | Move up, move down | `ArrowUp`, `ArrowDown` |
| Previous, next | `ChevronLeft`, `ChevronRight` | Sign in, sign out | `LogIn`, `LogOut` |
| Admin area | `ShieldCheck` | Settings | `Settings` |
| Categories | `Tag` | Statuses | `CircleDot` |
| Invitations | `Mail` | More actions | `EllipsisVertical` |
| Language | `Languages` | Back to the defaults | `RotateCcw` |
| My requests | `ClipboardList` | | |

- Add a new meaning to this table before using a new icon.
- An icon stands before its text, and has `aria-hidden="true"`. Only "next" stands after it.
- Icons take the text color and the size of the component: 16px in buttons and links.
- Use icons for actions, navigation, states and empty screens. Headings, form labels, Save and Cancel need none.
- Icons that point left or right get `rtl:-scale-x-100`, so they turn around in Arabic.

## No clutter
- Remove any text, icon, badge or border that does not help a decision or an action.
- No marketing headlines, invented statistics, decorative images or text that repeats the title.
- Icons support text. Icon-only buttons need an accessible name and a familiar meaning. Use them only where space is short, such as moving items in a list.
- Show common options first and put advanced ones behind a clear control.

## Accessibility
- Use semantic HTML, an ordered heading structure and visible focus on every interactive element.
- Every flow works with the keyboard alone. Dialogs trap focus, close with Escape and return focus to the element that opened them.
- Opening another page moves the focus to it and names it. `Shell` does this for every page. Changing filters or the page number does not move it there.
- Use a dialog for a short task that belongs to the page behind it, such as a new request, editing it, or its status and pin. Small changes inside a list, such as editing a comment, stay in place. A long task gets its own page.
- A dialog with a form never loses text silently: Escape, Cancel, the close button and the browser's Back button ask first. Clicking outside does nothing.
- Enter saves a form in a dialog from every field, and Shift + Enter starts a new line. On a touch screen, Enter starts a new line in long text.
- Long lists show the range (`21–40 of 41`) and let the user choose the page and how many items it shows.

## Before finishing
Review each changed screen in the browser: mobile and desktop widths, both themes, both languages, keyboard only, long text, and loading, empty and error states. Fix problems, then report what was checked and what was not.
