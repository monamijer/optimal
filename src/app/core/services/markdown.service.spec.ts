import { TestBed } from '@angular/core/testing';

import { MarkdownService } from './markdown.service';

describe('MarkdownService', () => {
  let service: MarkdownService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(MarkdownService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('wraps a table in a focusable, labelled region so it scrolls instead of widening the page', () => {
    const html = service.parse('| a | b |\n|---|---|\n| 1 | 2 |');
    const host = document.createElement('div');
    host.innerHTML = html;
    const wrap = host.querySelector('div.table-wrap');
    expect(wrap).not.toBeNull();
    expect(wrap!.getAttribute('role')).toBe('region');
    expect(wrap!.getAttribute('tabindex')).toBe('0');
    expect(wrap!.getAttribute('aria-label')).toBeTruthy();
    expect(wrap!.querySelector('table')).not.toBeNull();
  });
});
