import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { LEARNING_STORE } from '../../core/storage/learning-store';
import { MemoryLearningStore } from '../../core/storage/memory-learning-store';
import { ProgressService } from '../../core/services/progress.service';
import { Course } from '../../features/courses/models/course.model';
import { CourseCardComponent } from './course-card.component';

describe('CourseCardComponent states', () => {
  const course = { id: 'a', title: 'Algo', description: 'd', accessLevel: 'free', category: 'X', chapters: ['one.md', 'two.md', 'three.md'] } as Course;

  async function render() {
    await TestBed.configureTestingModule({
      imports: [CourseCardComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting(), { provide: LEARNING_STORE, useValue: new MemoryLearningStore() }],
    }).compileComponents();
    const progress = TestBed.inject(ProgressService);
    await progress.ready;
    const fixture = TestBed.createComponent(CourseCardComponent);
    fixture.componentRef.setInput('course', course);
    fixture.detectChanges();
    const text = () => { fixture.detectChanges(); return (fixture.nativeElement as HTMLElement).querySelector('.meta')!.textContent!.replace(/\s+/g, ' '); };
    return { progress, text, fixture };
  }

  it('shows the chapter count before anything is read, even once the course was opened', async () => {
    const { progress, text } = await render();
    expect(text()).toContain('3 chapitres');
    progress.record('a', 0); // opening a course creates a record with 0 %
    expect(text()).toContain('3 chapitres');
  });

  it('shows reading progress, then completed chapters, then completed', async () => {
    const { progress, text, fixture } = await render();
    progress.record('a', 40);
    expect(text()).toContain('40 %');
    progress.toggleChapter('a', 'one');
    expect(text()).toContain('1 sur 3 chapitres');
    progress.toggleChapter('a', 'two');
    progress.toggleChapter('a', 'three');
    expect(text()).toContain('Terminé');
    expect((fixture.nativeElement as HTMLElement).querySelector('.read.is-done')).not.toBeNull();
    progress.toggleChapter('a', 'three');
    expect(text()).toContain('2 sur 3 chapitres');
  });
});
