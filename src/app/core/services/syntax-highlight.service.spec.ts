import { TestBed } from '@angular/core/testing';
import { SyntaxHighlightService } from './syntax-highlight.service';

describe('SyntaxHighlightService', () => {
  function block(lang: string, code: string): HTMLElement {
    const root = document.createElement('div');
    const pre = document.createElement('pre');
    const el = document.createElement('code');
    el.className = `language-${lang}`;
    el.textContent = code;
    pre.appendChild(el);
    root.appendChild(pre);
    document.body.appendChild(root);
    return root;
  }

  afterEach(() => document.body.querySelectorAll('div:has(> pre)').forEach(n => n.remove()));

  it('colors C code without changing the text', async () => {
    const code = '#include <stdio.h>\nint main(void) { return 0; /* done */ }\n';
    const root = block('c', code);
    await TestBed.inject(SyntaxHighlightService).highlight(root);
    const el = root.querySelector('code')!;
    expect(el.querySelector('.hljs-keyword')).not.toBeNull();
    expect(el.querySelector('.hljs-comment')).not.toBeNull();
    expect(el.textContent).toBe(code);
  });

  it('colors SQL and bash', async () => {
    const service = TestBed.inject(SyntaxHighlightService);
    const sql = block('sql', "SELECT name FROM customers WHERE country = 'BE';");
    const sh = block('bash', 'echo "hi" # note');
    await service.highlight(sql);
    await service.highlight(sh);
    expect(sql.querySelector('.hljs-keyword')).not.toBeNull();
    expect(sh.querySelector('.hljs-comment')).not.toBeNull();
  });

  it('leaves unknown languages and plain text untouched', async () => {
    const root = block('text', 'ping 10.0.0.1');
    const before = root.innerHTML;
    await TestBed.inject(SyntaxHighlightService).highlight(root);
    expect(root.innerHTML).toBe(before);
  });

  it('never turns code text into markup', async () => {
    const root = block('html', '<img src=x onerror="alert(1)">');
    await TestBed.inject(SyntaxHighlightService).highlight(root);
    expect(root.querySelector('img')).toBeNull();
    expect(root.querySelector('code')!.textContent).toBe('<img src=x onerror="alert(1)">');
  });

  it('is idempotent', async () => {
    const root = block('c', 'int x = 1;');
    const service = TestBed.inject(SyntaxHighlightService);
    await service.highlight(root);
    const once = root.innerHTML;
    await service.highlight(root);
    expect(root.innerHTML).toBe(once);
  });
});
