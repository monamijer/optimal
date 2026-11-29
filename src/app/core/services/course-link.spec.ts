import { courseLink } from './course-link';

describe('courseLink', () => {
  it('accepts links to a course, a chapter and a heading', () => {
    expect(courseLink('/courses/algorithms')).toBe('/courses/algorithms');
    expect(courseLink('/courses/algorithms#working-with-arrays')).toBe('/courses/algorithms#working-with-arrays');
    expect(courseLink('/courses/c_langage/pointers')).toBe('/courses/c_langage/pointers');
  });

  it('refuses everything else so the browser handles it as usual', () => {
    for (const href of ['https://example.com', '//evil.test/courses/x', '/notebook', '/courses/../x', 'javascript:alert(1)', '', null, undefined]) {
      expect(courseLink(href)).toBeNull();
    }
  });
});
