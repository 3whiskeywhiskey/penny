import { test, expect } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';

// Focused acceptance for the Penny landing page (issue #61).
// These tests are deliberately self-contained: they mirror the observable
// content contract settled and independently reviewed under pantrybot #59/#60,
// without porting pantrybot route-precedence tests (the page is off the app).
//
// Each project (mobile-390, desktop-1280) runs the full file, so layout
// assertions exercise both required viewports.

// Required alpha-stage product / operator / privacy text — the content contract.
// Mirrors the observable copy settled under pantrybot #63 (alpha reposition),
// without porting pantrybot route-precedence tests (the page is off the app).
const REQUIRED = [
  'Penny',
  'Alpha · limited access',
  'in alpha',
  'not generally available',
  'productized service',
  'households',
  'compare grocery options and unit costs',
  'value-aware choices',
  'pantry and shopping context',
  'ongoing assistant relationship',
  'Ingles',
  'Kroger',
  'Walmart',
  'configured catalog sources',
  'unit price',
  'best value',
  'up to four',
  'text cards',
  'product link',
  'no product images',
  'Yoseatsume Shokai LLC',
  'shokai@whiskey.works',
  'no cookies',
  'pantry items',
  'prices',
  'order history',
];

// Forbidden content: connector/onboarding, affiliate, public-signup, scripts,
// forms, external resources, and the retired private-beta/single-household
// framing plus any prospective-alpha-user attribution. Matches the #63
// negative contract (extends #60).
const FORBIDDEN = [
  'connector',
  'connect',
  '/mcp',
  'OAuth',
  'Claude',
  'affiliate',
  'amazon',
  'get started',
  'waitlist',
  'sign up',
  '<script',
  '<form',
  'tel:',
  'private beta',
  'one household',
  'runbgp',
];

test.describe('Penny landing page', () => {
  test('content and public-readiness contract', async ({ page }) => {
    await page.goto('/');
    const html = await page.content();
    for (const want of REQUIRED) {
      expect(html, `body must contain ${JSON.stringify(want)}`).toContain(want);
    }
    const lower = html.toLowerCase();
    for (const bad of FORBIDDEN) {
      expect(
        lower,
        `body must not contain ${JSON.stringify(bad)}`,
      ).not.toContain(bad.toLowerCase());
    }
  });

  test('the only anchor is the approved mailto contact', async ({ page }) => {
    await page.goto('/');
    const hrefs = await page.$$eval('a', (as) =>
      as.map((a) => a.getAttribute('href')),
    );
    expect(hrefs.length, 'there is exactly one anchor').toBe(1);
    expect(hrefs[0]).toBe('mailto:shokai@whiskey.works');
  });

  test('no request leaves the local site (no external document resources)', async ({
    page,
  }) => {
    const requests = [];
    page.on('request', (req) => {
      const url = req.url();
      try {
        // Record http(s) URLs only; data: and mailto: don't parse to origins
        // and are not external document fetches.
        new URL(url);
        requests.push(url);
      } catch {
        // non-URL schemes (data:, mailto:) are not external document requests.
      }
    });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    // Resolve the page's own origin after navigation completes, then filter
    // any request whose origin differs from it.
    const here = new URL(page.url()).origin;
    const external = requests.filter((url) => new URL(url).origin !== here);
    expect(external, 'no external document requests').toEqual([]);
  });

  test('no color-contrast accessibility violations (axe)', async ({ page }) => {
    await page.goto('/');
    // Restrict to color-contrast: the page is a static declaration and the
    // only WCAG criterion in scope for this contract. Contrast is the named
    // acceptance; a full audit is not required.
    const results = await new AxeBuilder({ page })
      .withRules(['color-contrast'])
      .analyze();
    expect(results.violations, 'no color-contrast violations').toEqual([]);
  });

  test('the email link has visible keyboard focus', async ({ page }) => {
    await page.goto('/');
    const link = page.locator('a.contact');
    await expect(link).toHaveAttribute('href', 'mailto:shokai@whiskey.works');
    // Drive real keyboard focus with Tab, then assert the link is the active
    // element, matches :focus-visible, and paints a nonzero focus ring.
    // Programmatic el.focus() can satisfy :focus-visible even when the link
    // is removed from the tab order (tabindex=-1), so it cannot prove the
    // contract — the keyboard must reach the element itself.
    await page.keyboard.press('Tab');
    const focus = await link.evaluate((el) => {
      return {
        active: document.activeElement === el,
        focusVisible: el.matches(':focus-visible'),
        outlineWidth: parseFloat(window.getComputedStyle(el).outlineWidth),
        outlineStyle: window.getComputedStyle(el).outlineStyle,
        outlineColor: window.getComputedStyle(el).outlineColor,
      };
    });
    expect(focus.active, 'link is the active element after Tab').toBe(true);
    expect(focus.focusVisible, 'link matches :focus-visible').toBe(true);
    expect(
      focus.outlineWidth,
      'focus ring has nonzero width',
    ).toBeGreaterThan(0);
    expect(
      focus.outlineStyle,
      'focus ring is a real style, not none',
    ).not.toBe('none');
    expect(
      focus.outlineColor,
      'focus ring has a visible color',
    ).not.toBe('rgba(0, 0, 0, 0)');
  });

  test('no horizontal overflow or clipped content at this viewport', async ({
    page,
  }) => {
    await page.goto('/');
    // No horizontal scroll: document content must not exceed the viewport.
    const metrics = await page.evaluate(() => {
      const d = document.documentElement;
      return { scrollWidth: d.scrollWidth, clientWidth: d.clientWidth };
    });
    expect(
      metrics.scrollWidth,
      'no horizontal overflow: scrollWidth <= clientWidth',
    ).toBeLessThanOrEqual(metrics.clientWidth);

    // No clipped content: the body's right edge stays within the viewport.
    const [bodyRight, viewportWidth] = await page.evaluate(() => {
      const r = document.body.getBoundingClientRect();
      return [Math.ceil(r.right), window.innerWidth];
    });
    expect(bodyRight, 'body right edge within viewport').toBeLessThanOrEqual(
      viewportWidth,
    );
  });
});
