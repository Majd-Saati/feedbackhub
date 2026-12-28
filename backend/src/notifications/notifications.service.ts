import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Observable, Subscription } from 'rxjs';
import { AccountEvents } from '../account/account-events';
import type { DeletedAccount } from '../account/account-events';
import { CommentEvents } from '../comments/comment-events';
import type { PublishedComment } from '../comments/comment-events';
import { Environment } from '../config/environment';
import { MailerService } from '../mail/mailer.service';
import { RequestEvents } from '../requests/request-events';
import type { NewVote, StatusChange } from '../requests/request-events';
import { RequestsService } from '../requests/requests.service';
import type { EmailPreference } from '../users/preference-rules';
import { PreferencesService } from '../users/preferences.service';
import { UsersService } from '../users/users.service';
import { emails } from './emails';

@Injectable()
export class NotificationsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(NotificationsService.name);
  private subscriptions: Subscription[] = [];

  constructor(
    private readonly commentEvents: CommentEvents,
    private readonly requestEvents: RequestEvents,
    private readonly accountEvents: AccountEvents,
    private readonly requests: RequestsService,
    private readonly users: UsersService,
    private readonly preferences: PreferencesService,
    private readonly mailer: MailerService,
    private readonly config: ConfigService<Environment, true>,
  ) {}

  onModuleInit(): void {
    this.subscriptions = [
      this.listen('a comment', this.commentEvents.published, (comment) =>
        this.emailAboutComment(comment),
      ),
      this.listen('a vote', this.requestEvents.voted, (vote) =>
        this.emailAboutVote(vote),
      ),
      this.listen(
        'a status change',
        this.requestEvents.statusChanged,
        (change) => this.emailAboutStatus(change),
      ),
      this.listen('a deleted account', this.accountEvents.deleted, (account) =>
        this.emailAboutDeletion(account),
      ),
    ];
  }

  onModuleDestroy(): void {
    this.subscriptions.forEach((subscription) => subscription.unsubscribe());
  }

  private listen<T>(
    subject: string,
    events: Observable<T>,
    send: (event: T) => Promise<void>,
  ): Subscription {
    return events.subscribe((event) => {
      // Runs after the change is saved, so a failure must not reach the user.
      send(event).catch((error: { code?: string }) => {
        const code = error.code ?? 'unknown reason';
        this.logger.error(`No email was sent about ${subject}: ${code}`);
      });
    });
  }

  private async emailAboutComment(comment: PublishedComment): Promise<void> {
    const { requestId, authorId: commenterId, body } = comment;
    const [receiver, commenters] = await Promise.all([
      this.findReceiver(requestId, commenterId, 'notifyOnComment'),
      this.users.getAuthors([commenterId]),
    ]);
    const commenter = commenters.get(commenterId)?.displayName;
    if (!receiver || !commenter) return;
    const { to, language, requestTitle, link } = receiver;
    const details = { commenter, requestTitle, body, link };
    await this.mailer.send({ to, ...emails[language].comment(details) });
  }

  private async emailAboutVote({ requestId, voterId }: NewVote) {
    const receiver = await this.findReceiver(
      requestId,
      voterId,
      'notifyOnVote',
    );
    if (!receiver || !(await this.requests.claimVoteEmail(requestId))) return;
    const { to, language, ...details } = receiver;
    await this.mailer.send({ to, ...emails[language].vote(details) });
  }

  private async emailAboutStatus(change: StatusChange): Promise<void> {
    const { requestId, statusName, changedById } = change;
    const receiver = await this.findReceiver(
      requestId,
      changedById,
      'notifyOnStatusChange',
    );
    if (!receiver) return;
    const { to, language, requestTitle, link } = receiver;
    const details = { requestTitle, statusName, link };
    await this.mailer.send({ to, ...emails[language].statusChange(details) });
  }

  private async emailAboutDeletion(account: DeletedAccount): Promise<void> {
    const { email, language, wantsEmail } = account;
    if (!wantsEmail) return;
    await this.mailer.send({
      to: email,
      ...emails[language].accountDeletion(),
    });
  }

  /** The author, unless they did it themselves or do not want this email. */
  private async findReceiver(
    requestId: string,
    actorId: string,
    preference: EmailPreference,
  ) {
    const request = await this.requests.getForEmail(requestId);
    if (!request || request.authorId === actorId) return null;

    const [to, preferences] = await Promise.all([
      this.users.getEmail(request.authorId),
      this.preferences.getEffective(request.authorId),
    ]);
    // Deleted accounts have no email address.
    if (!to || !preferences[preference]) return null;

    const webOrigin = this.config.get('WEB_ORIGIN', { infer: true });
    return {
      to,
      language: preferences.language,
      requestTitle: request.title,
      voteCount: request.voteCount,
      link: new URL(`/requests/${requestId}`, webOrigin).href,
    };
  }
}
