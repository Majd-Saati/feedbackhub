import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Navigation } from './navigation';
import { toInitials } from '../../shared/ui/user-avatar/user-avatar';

describe('Navigation', () => {
  it.each([
    [false, ['Requests', 'My requests', 'Profile']],
    [true, ['Requests', 'My requests', 'Profile', 'Admin']],
  ])('shows the links for isAdmin = %s', async (isAdmin, expected) => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(Navigation);
    fixture.componentRef.setInput('isAdmin', isAdmin);
    await fixture.whenStable();
    const links = (fixture.nativeElement as HTMLElement).querySelectorAll('a');
    expect([...links].map((link) => link.textContent.trim())).toEqual(expected);
  });
});

describe('toInitials', () => {
  it.each([
    ['Demo User', 'DU'],
    ['  maria del carmen lopez ', 'ML'],
    ['Sam', 'S'],
    ['', ''],
  ])('shortens "%s" to "%s"', (name, initials) => {
    expect(toInitials(name)).toBe(initials);
  });
});
