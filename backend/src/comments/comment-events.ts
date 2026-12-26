import { Injectable } from '@nestjs/common';
import { Subject } from 'rxjs';

export interface PublishedComment {
  requestId: string;
  authorId: string;
  body: string;
}

/**
 * Tells other modules that everyone can now see a comment, so this module does
 * not need to know who listens.
 */
@Injectable()
export class CommentEvents {
  private readonly publishedSubject = new Subject<PublishedComment>();
  readonly published = this.publishedSubject.asObservable();

  publish(comment: PublishedComment): void {
    this.publishedSubject.next(comment);
  }
}
