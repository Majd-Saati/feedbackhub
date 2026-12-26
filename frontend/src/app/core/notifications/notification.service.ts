import { Injectable } from '@angular/core';

/** Errors stay longer, because they usually need to be read and acted on. */
const ERROR_DURATION_MS = 8000;

/**
 * The only place that shows toasts. Messages are plain text, and also the ID, so
 * repeating one does not stack equal toasts.
 */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  success(message: string): void {
    void loadToast().then((toast) => toast.success(message, { id: message }));
  }

  error(message: string): void {
    void loadToast().then((toast) =>
      toast.error(message, { id: message, duration: ERROR_DURATION_MS }),
    );
  }
}

/** Kept out of the first download. The app root loads it right after startup. */
async function loadToast() {
  return (await import('@spartan-ng/brain/sonner')).toast;
}
