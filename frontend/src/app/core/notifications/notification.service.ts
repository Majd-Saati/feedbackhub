import { Injectable } from '@angular/core';
import { toast } from '@spartan-ng/brain/sonner';

/** Errors stay longer, because they usually need to be read and acted on. */
const ERROR_DURATION_MS = 8000;

/** The only place that shows toasts. Messages are plain text. */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  success(message: string): void {
    toast.success(message, { id: message });
  }

  // The message is also the ID, so repeating it does not stack equal toasts.
  error(message: string): void {
    toast.error(message, { id: message, duration: ERROR_DURATION_MS });
  }
}
