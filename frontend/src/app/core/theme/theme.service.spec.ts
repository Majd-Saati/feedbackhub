import { TestBed } from '@angular/core/testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  let changeSystemTheme: (isDark: boolean) => void;

  const createService = () => {
    const service = TestBed.inject(ThemeService);
    TestBed.tick();
    return service;
  };
  const pageIsDark = () => document.documentElement.classList.contains('dark');

  beforeEach(() => {
    localStorage.clear();
    const systemTheme = new EventTarget();
    vi.stubGlobal('matchMedia', () => Object.assign(systemTheme, { matches: false }));
    changeSystemTheme = (matches) => {
      systemTheme.dispatchEvent(Object.assign(new Event('change'), { matches }));
      TestBed.tick();
    };
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.documentElement.classList.remove('dark');
  });

  it('follows the system until a theme is chosen', () => {
    const service = createService();
    expect(service.theme()).toBe('SYSTEM');
    expect(pageIsDark()).toBe(false);

    changeSystemTheme(true);
    expect(pageIsDark()).toBe(true);
  });

  it('keeps the chosen theme when the system changes', () => {
    createService().use('LIGHT');
    changeSystemTheme(true);
    expect(pageIsDark()).toBe(false);
  });

  it('remembers the chosen theme', () => {
    createService().use('DARK');
    TestBed.resetTestingModule();

    expect(createService().theme()).toBe('DARK');
    expect(pageIsDark()).toBe(true);
  });

  it('ignores an unknown saved value', () => {
    localStorage.setItem('feedbackhub.theme', 'PURPLE');
    expect(createService().theme()).toBe('SYSTEM');
  });

  it('still works when storage is blocked', () => {
    const blocked = () => {
      throw new DOMException('Blocked', 'SecurityError');
    };
    vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked });

    createService().use('DARK');
    TestBed.tick();
    expect(pageIsDark()).toBe(true);
  });
});
