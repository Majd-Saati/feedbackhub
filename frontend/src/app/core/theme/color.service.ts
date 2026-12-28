import { DOCUMENT, Injectable, effect, inject, signal } from '@angular/core';

export const colorNames = ['main', 'secondary'] as const;
export type ColorName = (typeof colorNames)[number];
export type Colors = Record<ColorName, string>;

/** What the color pickers show until the user chooses. The shades are in styles/tokens.css. */
const defaultColors: Colors = { main: '#0f6674', secondary: '#566171' };

/** Also used by public/theme-init.js, which runs before Angular. */
const STORAGE_KEY = 'feedbackhub.colors';
const COLOR = /^#[0-9a-f]{6}$/i;

/**
 * Shows the user's colors and remembers them for the next page load. It only passes them to
 * styles/custom-colors.css, which makes readable shades of them for the light and dark theme.
 */
@Injectable({ providedIn: 'root' })
export class ColorService {
  private readonly document = inject(DOCUMENT);
  private readonly chosen = signal<Partial<Colors>>(readSavedColors());

  /** Without the names whose default color is used. */
  readonly colors = this.chosen.asReadonly();

  constructor() {
    effect(() => this.show(this.chosen()));
  }

  colorOf(name: ColorName): string {
    return this.chosen()[name] ?? defaultColors[name];
  }

  use(name: ColorName, color: string): void {
    this.replace({ ...this.chosen(), [name]: color });
  }

  reset(): void {
    this.replace({});
  }

  replace(colors: Partial<Colors>): void {
    this.chosen.set(colors);
    try {
      if (Object.keys(colors).length) localStorage.setItem(STORAGE_KEY, JSON.stringify(colors));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Storage can be blocked. The colors still work until the page reloads.
    }
  }

  private show(colors: Partial<Colors>): void {
    const { documentElement } = this.document;
    for (const name of colorNames) {
      const color = colors[name];
      documentElement.toggleAttribute(`data-${name}-color`, Boolean(color));
      if (color) documentElement.style.setProperty(`--chosen-${name}`, color);
      else documentElement.style.removeProperty(`--chosen-${name}`);
    }
  }
}

/** Ignores everything that is not a color, because anyone can edit the storage. */
function readSavedColors(): Partial<Colors> {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<Colors> | null;
    return Object.fromEntries(
      colorNames
        .map((name) => [name, saved?.[name]] as const)
        .filter(([, color]) => typeof color === 'string' && COLOR.test(color)),
    );
  } catch {
    return {};
  }
}
