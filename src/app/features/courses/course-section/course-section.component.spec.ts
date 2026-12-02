import { Router, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CourseSectionComponent } from './course-section.component';

describe('CourseSectionComponent', () => {
  let component: CourseSectionComponent;
  let fixture: ComponentFixture<CourseSectionComponent>;

  beforeEach(async () => {
    localStorage.setItem('optimal_lang', 'fr');
    await TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
      imports: [CourseSectionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CourseSectionComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('section', { id: 'intro', title: 'Intro', content: '# Intro\n\nTexte.' });
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('code blocks', () => {
    const code = '```c\nint main(void)\n{\n    return 0;\n}\n```';
    let root: HTMLElement;
    beforeEach(() => {
      fixture.componentRef.setInput('section', { id: 'c', title: 'C', content: code });
      fixture.detectChanges();
      root = fixture.nativeElement;
    });

    it('puts one copy button, reachable by keyboard and named, on the block', () => {
      const buttons = root.querySelectorAll<HTMLButtonElement>('.code-block .code-copy');
      expect(buttons.length).toBe(1);
      expect(buttons[0].type).toBe('button');
      expect(buttons[0].getAttribute('aria-label')).toBe('Copier le code');
      expect(root.querySelector('.code-block pre')?.getAttribute('tabindex')).toBe('0');
    });

    it('copies exactly the code shown, then confirms and goes back', async () => {
      jasmine.clock().install();
      const write = spyOn(navigator.clipboard, 'writeText').and.resolveTo();
      const shown = root.querySelector('.code-block pre code')!.textContent;
      const button = root.querySelector<HTMLButtonElement>('.code-copy')!;
      button.click();
      await Promise.resolve(); await Promise.resolve();
      expect(write).toHaveBeenCalledOnceWith(shown!);
      expect(shown).toContain('    return 0;');
      expect(button.dataset['label']).toBe('Copié');
      expect(root.querySelector('.code-status')?.textContent).toBe('Copié');
      jasmine.clock().tick(2100);
      expect(button.dataset['label']).toBe('Copier');
      expect(root.querySelector('.code-status')?.textContent).toBe('');
      jasmine.clock().uninstall();
    });

    it('does not add the label to the page text', () => {
      expect(root.querySelector('.code-block')?.textContent).not.toContain('Copier');
    });
  });

  describe('quiz', () => {
    const quiz = '```quiz\nQuestion ?\n- [ ] faux\n- [x] vrai\n> Parce que.\n```';
    let root: HTMLElement;
    beforeEach(() => {
      fixture.componentRef.setInput('section', { id: 'q', title: 'Q', content: quiz });
      fixture.detectChanges();
      root = fixture.nativeElement;
    });
    const radios = () => Array.from(root.querySelectorAll<HTMLInputElement>('input[type=radio]'));
    const click = (sel: string) => { root.querySelector<HTMLElement>(sel)!.click(); fixture.detectChanges(); };

    it('asks to choose before checking', () => {
      click('.quiz-check');
      expect(root.querySelector('.quiz-feedback')?.textContent).toContain('Choisissez');
    });

    it('marks a right answer, shows the explanation, then can be retried', () => {
      radios()[1].checked = true;
      click('.quiz-check');
      expect(root.querySelector('.quiz-feedback')?.textContent).toContain('Correct. Parce que.');
      expect(radios().every(r => r.disabled)).toBeTrue();
      click('.quiz-retry');
      expect(radios().every(r => !r.disabled && !r.checked)).toBeTrue();
      expect(root.querySelector('.quiz-feedback')?.textContent).toBe('');
    });

    it('marks a wrong answer in text, not only colour', () => {
      radios()[0].checked = true;
      click('.quiz-check');
      expect(root.querySelector('.quiz-feedback')?.textContent).toContain('Pas tout à fait');
      expect(root.textContent).toContain('✗ incorrect');
      expect(root.textContent).toContain('✓ bonne réponse');
    });
  });
  describe('links to other courses', () => {
    const render = (md: string) => {
      fixture.componentRef.setInput('section', { id: 'l', title: 'L', content: md });
      fixture.detectChanges();
      return fixture.nativeElement as HTMLElement;
    };

    it('navigates inside the app instead of reloading the page', () => {
      const spy = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
      render('See [arrays](/courses/algorithms#what-is-an-array).').querySelector('a')!.click();
      expect(spy).toHaveBeenCalledWith('/courses/algorithms#what-is-an-array');
    });

    it('leaves external links to the browser', () => {
      const spy = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
      const a = render('[site](https://example.com)').querySelector('a')!;
      a.addEventListener('click', e => e.preventDefault());
      a.click();
      expect(spy).not.toHaveBeenCalled();
    });
  });
});
