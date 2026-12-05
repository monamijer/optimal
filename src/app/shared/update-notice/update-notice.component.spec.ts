import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { AppUpdateService } from '../../core/services/app-update.service';
import { UpdateNoticeComponent } from './update-notice.component';

describe('UpdateNoticeComponent', () => {
  function render(ready: boolean) {
    const apply = jasmine.createSpy('apply');
    TestBed.configureTestingModule({
      providers: [{ provide: AppUpdateService, useValue: { ready: signal(ready), apply } }],
    });
    const f = TestBed.createComponent(UpdateNoticeComponent);
    f.detectChanges();
    return { el: f.nativeElement as HTMLElement, apply };
  }

  it('is hidden when no update is waiting', () => {
    expect(render(false).el.querySelector('aside')).toBeNull();
  });

  it('shows a status notice and applies the update on click', () => {
    const { el, apply } = render(true);
    expect(el.querySelector('aside[role=status]')).not.toBeNull();
    (el.querySelector('button') as HTMLButtonElement).click();
    expect(apply).toHaveBeenCalledTimes(1);
  });
});
