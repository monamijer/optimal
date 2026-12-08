import { scrollBehavior } from './motion';

describe('scrollBehavior', () => {
  const original = window.matchMedia;
  afterEach(() => { window.matchMedia = original; });

  it('is smooth by default', () => {
    window.matchMedia = (() => ({ matches: false }) as MediaQueryList) as typeof window.matchMedia;
    expect(scrollBehavior()).toBe('smooth');
  });

  it('is instant when reduced motion is requested', () => {
    window.matchMedia = (() => ({ matches: true }) as MediaQueryList) as typeof window.matchMedia;
    expect(scrollBehavior()).toBe('auto');
  });
});
