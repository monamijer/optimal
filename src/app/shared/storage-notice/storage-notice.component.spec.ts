import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { LEARNING_STORE } from '../../core/storage/learning-store';
import { StorageNoticeComponent } from './storage-notice.component';

describe('StorageNoticeComponent', () => {
  function render(volatile: boolean | undefined) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: LEARNING_STORE, useValue: volatile === undefined ? {} : { volatile: signal(volatile) } },
      ],
    });
    const f = TestBed.createComponent(StorageNoticeComponent);
    f.detectChanges();
    return f.nativeElement as HTMLElement;
  }

  it('is hidden when storage is persistent', () => {
    expect(render(false).querySelector('aside')).toBeNull();
  });

  it('is hidden when the store does not report volatility', () => {
    expect(render(undefined).querySelector('aside')).toBeNull();
  });

  it('warns and links to the backup page when data is volatile', () => {
    const el = render(true);
    expect(el.querySelector('aside[role=status]')).not.toBeNull();
    expect(el.querySelector('a')?.getAttribute('href')).toBe('/backup');
  });
});
