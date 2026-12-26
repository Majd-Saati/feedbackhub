import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Subscription } from 'rxjs';
import { CommentEvents } from '../comments/comment-events';
import type { PublishedComment } from '../comments/comment-events';
import { Environment } from '../config/environment';
import { MailerService } from '../mail/mailer.service';
import { RequestsService } from '../requests/requests.service';
import { PreferencesService } from '../users/preferences.service';
import { UsersService } from '../users/users.service';
import { writeCommentEmail } from './comment-email';

@Injectable()
export class CommentNotificationsService
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(CommentNotificationsService.name);
  private subscription?: Subscription;

  constructor(
    private readonly events: CommentEvents,
    private readonly requests: RequestsService,
    private readonly users: UsersService,
    private readonly preferences: PreferencesService,
    private readonly mailer: MailerService,
    private readonly config: ConfigService<Environment, true>,
  ) {}

  onModuleInit(): void {
    this.subscription = this.events.published.subscribe((comment) => {
      void this.notify(comment);
    });
  }

  onModuleDestroy(): void {
    this.subscription?.unsubscribe();
  }

  /** Runs after the comment is saved, so a failure must not reach the user. */
  private async notify(comment: PublishedComment): Promise<void> {
    try {
      await this.emailRequestAuthor(comment);
    } catch (error) {
      const code = (error as { code?: string }).code ?? 'unknown reason';
      this.logger.error(
        `No email was sent for a comment on request ${comment.requestId}: ${code}`,
      );
    }
  }

  private async emailRequestAuthor(comment: PublishedComment): Promise<void> {
    const { requestId, authorId: commenterId, body } = comment;
    const request = await this.requests.getAuthorAndTitle(requestId);
    if (!request || request.authorId === commenterId) return;

    const [to, preferences, commenters] = await Promise.all([
      this.users.getEmail(request.authorId),
      this.preferences.getEffective(request.authorId),
      this.users.getAuthors([commenterId]),
    ]);
    const commenter = commenters.get(commenterId);
    // Deleted accounts have no email address.
    if (!to || !commenter || !preferences.notifyOnComment) return;

    const webOrigin = this.config.get('WEB_ORIGIN', { infer: true });
    const text = writeCommentEmail(preferences.language, {
      commenter: commenter.displayName,
      requestTitle: request.title,
      body,
      link: new URL(`/requests/${requestId}`, webOrigin).href,
    });
    await this.mailer.send({ to, ...text });
  }
}
