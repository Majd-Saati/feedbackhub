import { TestBed } from '@angular/core/testing';
import { ColorService } from './color.service';

describe('ColorService', () => {
  const STORAGE_KEY = 'feedbackhub.colors';
  const page = document.documentElement;
  const shown = (name: string) => [
    page.hasAttribute(`data-${name}-color`),
    page.style.getPropertyValue(`--chosen-${name}`),
  ];

  const createService = () => {
    const service = TestBed.inject(ColorService);
    TestBed.tick();
    return service;
  };

  beforeEach(() => localStorage.clear());

  afterEach(() => {
    localStorage.clear();
    TestBed.inject(ColorService).reset();
    TestBed.tick();
  });

  it('leaves the default colors to the styles', () => {
    expect(createService().colorOf('main')).toBe('#0f6674');
    expect(shown('main')).toEqual([false, '']);
  });

  it('shows and remembers a chosen color, and leaves the other one alone', () => {
    createService().use('main', '#7c3aed');
    TestBed.resetTestingModule();

    expect(createService().colorOf('main')).toBe('#7c3aed');
    expect(shown('main')).toEqual([true, '#7c3aed']);
    expect(shown('secondary')).toEqual([false, '']);
  });

  it('goes back to the default colors', () => {
    const service = createService();
    service.use('secondary', '#b45309');
    service.reset();
    TestBed.tick();
    expect(shown('secondary')).toEqual([false, '']);
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it.each(['not json', 'null', '[]', '{"main":"red;}body{display:none"}', '{"main":5}'])(
    'ignores an invalid saved value: %s',
    (saved) => {
      localStorage.setItem(STORAGE_KEY, saved);
      expect(createService().colorOf('main')).toBe('#0f6674');
      expect(shown('main')).toEqual([false, '']);
    },
  );
});
