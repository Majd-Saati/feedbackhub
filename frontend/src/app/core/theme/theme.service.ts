import { DOCUMENT, Injectable, computed, effect, inject, signal } from '@angular/core';

/** The same values as the API, so a preference needs no conversion. */
export const themes = ['LIGHT', 'DARK', 'SYSTEM'] as const;
export type Theme = (typeof themes)[number];

/** Also used by public/theme-init.js, which runs before Angular. */
const STORAGE_KEY = 'feedbackhub.theme';

/** Shows the chosen theme and remembers it for the next page load. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly systemDark = this.watchSystemTheme();
  private readonly chosen = signal<Theme>(readSavedTheme());

  readonly theme = this.chosen.asReadonly();
  readonly isDark = computed(() =>
    this.chosen() === 'SYSTEM' ? this.systemDark() : this.chosen() === 'DARK',
  );

  constructor() {
    effect(() => this.document.documentElement.classList.toggle('dark', this.isDark()));
  }

  use(theme: Theme): void {
    this.chosen.set(theme);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Storage can be blocked. The theme still works until the page reloads.
    }
  }

  private watchSystemTheme() {
    const query = matchMedia('(prefers-color-scheme: dark)');
    const isDark = signal(query.matches);
    query.addEventListener('change', (event) => isDark.set(event.matches));
    return isDark.asReadonly();
  }
}

function readSavedTheme(): Theme {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return themes.find((theme) => theme === saved) ?? 'SYSTEM';
  } catch {
    return 'SYSTEM';
  }
}
