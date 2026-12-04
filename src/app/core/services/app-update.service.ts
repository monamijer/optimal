import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { SwUpdate } from '@angular/service-worker';

/**
 * Tells the app when the service worker has a newer version ready.
 * Without it, an update only applies on the second reload, which learners never discover.
 */
@Injectable({ providedIn: 'root' })
export class AppUpdateService {
  private sw = inject(SwUpdate);
  private doc = inject(DOCUMENT);
  private readonly _ready = signal(false);
  /** True once a new version is downloaded and waiting to be activated. */
  readonly ready = this._ready.asReadonly();

  constructor() {
    if (!this.sw.isEnabled) return;
    const sub = this.sw.versionUpdates.subscribe(e => {
      if (e.type === 'VERSION_READY') this._ready.set(true);
    });
    const unrecoverable = this.sw.unrecoverable.subscribe(() => this._ready.set(true));
    // The worker only checks at startup: also check when a long-lived tab comes back to the foreground.
    const onVisible = () => {
      if (this.doc.visibilityState === 'visible') this.sw.checkForUpdate().catch(() => undefined);
    };
    this.doc.addEventListener('visibilitychange', onVisible);
    inject(DestroyRef).onDestroy(() => {
      sub.unsubscribe();
      unrecoverable.unsubscribe();
      this.doc.removeEventListener('visibilitychange', onVisible);
    });
  }

  /** Activates the waiting version, then reloads so the page runs it. */
  async apply(): Promise<void> {
    try { await this.sw.activateUpdate(); } catch { /* reload anyway */ }
    this.doc.location.reload();
  }
}
