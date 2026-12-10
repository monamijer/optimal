import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { CourseService } from '../../features/courses/services/course.service';
import { Explanation, ExplanationService } from './explanation.service';
import { ExplainLevel, parseExplain } from './explain-markdown';
import { MarkdownService } from './markdown.service';

/** One of the learner's own explanations with the question it answers (read from the chapter, in the active language). */
export interface ExplanationRow {
  key: string;
  courseId: string;
  chapterId: string;
  index: number;
  courseTitle: string;
  chapterTitle: string;
  prompt: string;
  text: string;
  level?: ExplainLevel;
  savedAt: string;
}

const plain = (s: string) => s.replace(/`/g, '');

/** Joins the saved explanations with the questions of their chapters (shared by the notebook and the weak-spots page). */
@Injectable({ providedIn: 'root' })
export class ExplanationListService {
  private http = inject(HttpClient);
  private courses = inject(CourseService);
  private markdown = inject(MarkdownService);
  private explanations = inject(ExplanationService);

  /** Rows for the given explanations (all of them by default), newest first. Entries whose chapter or block is gone are skipped. */
  async load(saved: Explanation[] = Object.values(this.explanations.all())): Promise<ExplanationRow[]> {
    await Promise.all([this.courses.ready, this.explanations.ready]);
    const files = new Map<string, string | null>();
    const rows: ExplanationRow[] = [];
    for (const e of saved) {
      const course = this.courses.getCourseById(e.courseId);
      const file = `${e.chapterId}.md`;
      if (!course?.chapters?.includes(file)) continue; // the course changed: skip a stale entry
      const path = this.courses.chapterPath(course, file);
      if (!files.has(path)) files.set(path, await firstValueFrom(this.http.get(path, { responseType: 'text' })).catch(() => null));
      const md = files.get(path);
      const block = md ? parseExplain(this.markdown.extractExplanations(md)[e.index] ?? '') : null;
      if (!md || !block) continue;
      rows.push({
        key: `${e.courseId}:${e.chapterId}:${e.index}`, courseId: e.courseId, chapterId: e.chapterId, index: e.index,
        courseTitle: course.title,
        chapterTitle: this.markdown.getHeadings(md).find(h => h.level === 1)?.text ?? e.chapterId,
        prompt: plain(block.prompt), text: e.text, level: e.level, savedAt: e.savedAt,
      });
    }
    return rows.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  }
}

/** Explanations the learner judged incomplete ("key ideas missing" or "partly"): worth writing again. */
export const toRevisit = (rows: ExplanationRow[]): ExplanationRow[] => rows.filter(r => r.level === 0 || r.level === 1);
