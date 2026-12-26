import { describe, expect, it } from 'vitest';
import * as sass from 'sass';

function reducedMotionStyles(stylesheet: string): string {
  const result = sass.compile(stylesheet);
  const reducedMotionBlock = result.css.match(
    /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*)\}\s*$/,
  );

  expect(reducedMotionBlock).not.toBeNull();

  return reducedMotionBlock?.[1] ?? '';
}

describe('Reduced motion styles', () => {
  it('disables transitions and hover transforms when reduced motion is preferred', () => {
    const styles = reducedMotionStyles('src/app/pages.scss');

    expect(styles).toContain('app-root .main-nav a');
    expect(styles).toContain('app-root .login-link');
    expect(styles).toContain('transition: none');
    expect(styles).toContain('app-root .button:hover');
    expect(styles).toContain('transform: none');
  });

  it('disables transitions and hover transforms of the home feature cards', () => {
    const styles = reducedMotionStyles('src/app/pages/home/home.page.scss');

    expect(styles).toContain('.feature-card');
    expect(styles).toContain('transition: none');
    expect(styles).toContain('.feature-card:hover');
    expect(styles).toContain('transform: none');
  });
});
