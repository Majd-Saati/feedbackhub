import { DEFAULT_DIALOG_CONFIG, Dialog, DialogConfig } from '@angular/cdk/dialog';
import { Injectable, Injector, OnDestroy, Type, ViewContainerRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { BrnDialogRef, BrnDialogService } from '@spartan-ng/brain/dialog';
import { hlmDialogOverlayClass } from '@spartan-ng/helm/dialog';
import { firstValueFrom } from 'rxjs';

/**
 * Opens a form above a page. Provide it in the page, which also uses `hasUnsavedChanges` for
 * its guard. The dialog can use the other services of that page, and never outlives it.
 */
@Injectable()
export class FormDialogs implements OnDestroy {
  private readonly viewContainer = inject(ViewContainerRef);
  private readonly dialogs = createDialogService(inject(Injector));
  private current?: BrnDialogRef;
  private isChanged = () => false;

  constructor() {
    const router = inject(Router);
    // Back can lead to the same page with other choices. That page is not destroyed.
    router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      const isBack = router.currentNavigation()?.trigger === 'popstate';
      if (event instanceof NavigationEnd && isBack) this.current?.forceClose();
    });
  }

  /** Resolves with the result of the form, or with undefined if it was cancelled. */
  async open<R>(content: Type<unknown>): Promise<R | undefined> {
    if (this.current) return undefined;
    this.isChanged = () => false;
    const dialog = this.dialogs.open<object, R>(content, this.viewContainer, undefined, {
      role: 'dialog',
      backdropClass: hlmDialogOverlayClass.split(' '),
      // FormDialog closes itself, because it has to ask first.
      disableClose: true,
    });
    this.current = dialog;
    const result = await firstValueFrom(dialog.closed$);
    this.current = undefined;
    return result ?? undefined;
  }

  /** Called by the open dialog. */
  watch(isChanged: () => boolean): void {
    this.isChanged = isChanged;
  }

  hasUnsavedChanges(): boolean {
    return Boolean(this.current) && this.isChanged();
  }

  ngOnDestroy(): void {
    this.current?.forceClose();
  }
}

/** By default, the Back button removes a dialog at once, before anyone can ask about the text. */
function createDialogService(parent: Injector): BrnDialogService {
  const config = Object.assign(new DialogConfig(), { closeOnNavigation: false });
  return Injector.create({
    parent,
    providers: [
      { provide: DEFAULT_DIALOG_CONFIG, useValue: config },
      { provide: Dialog },
      { provide: BrnDialogService },
    ],
  }).get(BrnDialogService);
}
