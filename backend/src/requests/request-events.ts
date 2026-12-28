import { Injectable } from '@nestjs/common';
import { Subject } from 'rxjs';

export interface NewVote {
  requestId: string;
  voterId: string;
}

export interface StatusChange {
  requestId: string;
  statusName: string;
  changedById: string;
}

/** Tells other modules what happened to a request, without knowing them. */
@Injectable()
export class RequestEvents {
  private readonly votedSubject = new Subject<NewVote>();
  private readonly statusChangedSubject = new Subject<StatusChange>();
  readonly voted = this.votedSubject.asObservable();
  readonly statusChanged = this.statusChangedSubject.asObservable();

  publishVote(vote: NewVote): void {
    this.votedSubject.next(vote);
  }

  publishStatusChange(change: StatusChange): void {
    this.statusChangedSubject.next(change);
  }
}
