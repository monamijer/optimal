import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { SwUpdate } from '@angular/service-worker';
import { AppUpdateService } from './app-update.service';

describe('AppUpdateService', () => {
  function setup(enabled: boolean) {
    const versionUpdates = new Subject<{ type: string }>();
    const unrecoverable = new Subject<unknown>();
    const sw = { isEnabled: enabled, versionUpdates, unrecoverable, activateUpdate: jasmine.createSpy().and.resolveTo(true), checkForUpdate: jasmine.createSpy().and.resolveTo(false) };
    TestBed.configureTestingModule({ providers: [{ provide: SwUpdate, useValue: sw }] });
    return { service: TestBed.inject(AppUpdateService), versionUpdates, unrecoverable, sw };
  }

  it('is not ready at start', () => {
    expect(setup(true).service.ready()).toBeFalse();
  });

  it('becomes ready on VERSION_READY only', () => {
    const { service, versionUpdates } = setup(true);
    versionUpdates.next({ type: 'VERSION_DETECTED' });
    expect(service.ready()).toBeFalse();
    versionUpdates.next({ type: 'VERSION_READY' });
    expect(service.ready()).toBeTrue();
  });

  it('becomes ready when the worker is in an unrecoverable state', () => {
    const { service, unrecoverable } = setup(true);
    unrecoverable.next({});
    expect(service.ready()).toBeTrue();
  });

  it('stays inert when the service worker is disabled', () => {
    const { service, versionUpdates } = setup(false);
    versionUpdates.next({ type: 'VERSION_READY' });
    expect(service.ready()).toBeFalse();
  });
});
