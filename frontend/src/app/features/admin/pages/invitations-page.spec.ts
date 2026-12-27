import { environment } from '../../../../environments/environment';
import { Invitation } from '../data-access/invitations.api';
import { openAdmin } from '../testing/open-admin';

describe('InvitationsPage', () => {
  const url = `${environment.apiUrl}/admin/invitations`;
  const invitation: Invitation = {
    id: 'invitation-1',
    email: 'new@example.test',
    createdAt: '2026-01-02T10:00:00.000Z',
    acceptedAt: null,
  };
  let page: Awaited<ReturnType<typeof openAdmin>>;

  const answer = async (items: Invitation[]) => {
    page.server
      .expectOne((request) => request.method === 'GET' && request.url === url)
      .flush({ items, total: items.length, page: 1, pageSize: 20 });
    await page.settle();
  };

  beforeEach(async () => {
    page = await openAdmin('/admin/invitations');
  });

  it('shows who joined', async () => {
    await answer([
      invitation,
      { ...invitation, id: 'invitation-2', acceptedAt: '2026-01-05T10:00:00.000Z' },
    ]);
    expect(page.text()).toContain('2 invitations');
    expect(page.text()).toContain('Not joined yet');
    expect(page.text()).toContain('Joined Jan 5, 2026');
  });

  it('checks the email before sending it', async () => {
    await answer([]);
    expect(page.text()).toContain('No invitations yet');
    page.fill('input', 'not an email');
    page.clickButton('Add invitation');
    await page.settle();
    page.server.expectNone({ method: 'POST', url });
    expect(page.text()).toContain('Enter an email address such as name@example.com.');
  });

  it('adds an invitation and loads the list again', async () => {
    await answer([]);
    page.fill('input', invitation.email);
    page.clickButton('Add invitation');
    const creation = page.server.expectOne({ method: 'POST', url });
    expect(creation.request.body).toEqual({ email: invitation.email });
    creation.flush(invitation);
    await page.settle();
    await answer([invitation]);
    expect(page.text()).toContain('1 invitation');
    expect(page.query<HTMLInputElement>('input')!.value).toBe('');
  });

  it('explains next to the field why someone cannot be invited', async () => {
    await answer([]);
    page.fill('input', invitation.email);
    page.clickButton('Add invitation');
    const message = 'This person already has an account.';
    page.server
      .expectOne({ method: 'POST', url })
      .flush(
        { status: 409, code: 'ALREADY_REGISTERED', message, errors: [{ field: 'email', message }] },
        { status: 409, statusText: 'Conflict' },
      );
    await page.settle();
    expect(page.query('app-invitation-form')!.textContent).toContain(message);
  });

  it('deletes an invitation after a confirmation', async () => {
    await answer([invitation]);
    const button = () =>
      page.query<HTMLButtonElement>('[aria-label="Delete the invitation for new@example.test"]')!;
    page.confirm.ask.mockResolvedValueOnce(false);
    button().click();
    await page.settle();
    page.server.expectNone(`${url}/invitation-1`);

    button().click();
    await page.settle();
    page.server
      .expectOne({ method: 'DELETE', url: `${url}/invitation-1` })
      .flush(null, { status: 204, statusText: '' });
    await page.settle();
    await answer([]);
    expect(page.notifications.success).toHaveBeenCalledWith('The invitation was deleted.');
  });
});
