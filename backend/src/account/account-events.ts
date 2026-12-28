import { Injectable } from '@nestjs/common';
import { Subject } from 'rxjs';
import type { Language } from '../settings/setting-definitions';

/** Everything the email needs, because the account no longer has it. */
export interface DeletedAccount {
  email: string;
  language: Language;
  wantsEmail: boolean;
}

@Injectable()
export class AccountEvents {
  private readonly deletedSubject = new Subject<DeletedAccount>();
  readonly deleted = this.deletedSubject.asObservable();

  publishDeletion(account: DeletedAccount): void {
    this.deletedSubject.next(account);
  }
}
