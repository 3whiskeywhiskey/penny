import { test, expect } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';

// Focused acceptance for the Penny landing page (issue #67).
// These tests are deliberately self-contained: they protect the durable
// product, privacy, and accessibility boundaries of the Penny landing page
// without porting pantrybot route-precedence tests (the page is off the app).
//
// The content contract is checked against RENDERED body text, so a hidden
// comment or serialized HTML may not satisfy a required-fact check. The tests
// deliberately do not lock the page to a canned marketing paragraph: they guard
// durable facts and safety boundaries and leave the editor room to write well.
// Each project (mobile-390, desktop-1280) runs the full file, so layout
// assertions exercise both required viewports.

// Durable visible facts the page must state. Two layers:
//   1. The personal-grocer hierarchy (issue #67): Penny as a personal grocer
//      with household memory, the pantry-to-basket walk, explicit approval,
//      and the orderer handoff.
//   2. Truthful catalog/privacy facts carried over from #64–#66: the
//      configured/available Ingles/Kroger/Walmart coverage, conditional unit
//      pricing, same-unit buyable best-value, the compact text-card format and
//      its absence of images, the Amazon-in-development note, and the
//      operator/contact and privacy facts.
// These are factual boundaries, not a phrase lock.
const REQUIRED = [
  // Personal-grocer hierarchy (must precede the catalog facts in render order).
  'personal grocer',
  'remembers',
  'the names people use',
  'rhythm',
  'blank list',
  'conversation',
  'confirm',
  'decline',
  'correct',
  'reads the assembled basket back',
  'rough total',
  'say yes',
  'prepare the handoff',
  // Catalog / product facts (supporting evidence, not the headline).
  'Penny',
  'Alpha · limited access',
  'household',
  'Ingles',
  'Kroger',
  'Walmart',
  'available',
  'unit price',
  'best value',
  'up to four',
  'text cards',
  'product link',
  'no product images',
  // Amazon status (secondary).
  'Amazon, in development',
  'application to Amazon’s affiliate program',
  'Amazon search and pricing are not live',
  // Privacy / operator / contact.
  'Yoseatsume Shokai LLC',
  'shokai@whiskey.works',
  'no cookies',
  'pantry items',
  'prices',
  'order history',
];

// Forbidden VISIBLE copy: internal strategy/positioning language, prospective
// affiliation, public-signup/enrollment, guarantees, testimonials/endorsements,
// legal/approval claims, connector/onboarding, unsupported-capability claims,
// and the retired private-beta/single-household framing. These are editorial
// safety boundaries, checked against rendered text.
const FORBIDDEN_COPY = [
  'moving toward',
  'productized service',
  'productized',
  'value-aware',
  'ongoing assistant',
  'assistant relationship',
  'service takes shape',
  'metered source',
  'deliberate price comparisons',
  'available and entitled',
  'service model',
  'product journey',
  'solution',
  'offering',
  'runbgp',
  'prospective user',
  'prospective',
  'testimonial',
  'endorsement',
  'enroll',
  'signup',
  'sign up',
  'waitlist',
  'wait list',
  'get started',
  'guaranteed savings',
  'savings guarantee',
  'guaranteed',
  'private beta',
  // Legal / approval claims: the page must not assert endorsement,
  // certification, partnership, or regulatory approval it does not have.
  'approved by',
  'officially approved',
  'certified',
  'licensed by',
  'partnered with',
  'in partnership with',
  'endorsed by',
  'backed by',
  'As an Amazon Associate',
  'affiliate approval',
  'approved for the Amazon affiliate program',
  'one household',
  'connector',
  'connect',
  '/mcp',
  'OAuth',
  'Claude',
  // Unsupported-capability claims: the page must not assert that Penny
  // autonomously initiates outreach, schedules the conversation, orders
  // automatically, or completes checkout on the shopper's behalf. The page
  // may (and does) state these as things Penny does NOT do; the affirmative
  // overclaim forms below must not appear.
  'autonomously',
  'unsolicited',
  'outreach',
  'schedules the conversation',
  'auto-order',
  'auto order',
  'automatically orders',
  'automatically order',
  'places the order automatically',
  'completes checkout automatically',
  'checkout complete',
  'order placed automatically',
  'universal retailer coverage',
  'guaranteed availability',
];

// Forbidden markup: the page must stay a self-contained static document with no
// client-side scripting, no forms, and no telephone link. Checked against the
// serialized HTML so an inline script or hidden form cannot slip through.
const FORBIDDEN_MARKUP = [
  '<script',
  '<form',
  'tel:',
];

// Markers for the required conceptual hierarchy order (issue #67). Each entry
// is a substring of rendered body text; the test asserts the index of each
// marker strictly increases in the listed order. The personal-grocer/memory
// story must lead, the basket-approval/handoff flow follows, the current
// Ingles/Kroger/Walmart comparison facts come next, and the Amazon-in-
// development note closes the hierarchy.
const HIERARCHY_ORDER = [
  'personal grocer',
  'blank list',
  'reads the assembled basket back',
  'prepare the handoff',
  'Ingles',
  'Amazon, in development',
];

test.describe('Penny landing page', () => {
  test('content and public-readiness contract', async ({ page }) => {
    await page.goto('/');
    // Assert against rendered body text: a serialized HTML comment or hidden
    // node must not satisfy a required-fact check, and editorial prohibitions
    // are about what a reader actually sees.
    const text = (await page.locator('body').innerText()).toLowerCase();
    for (const want of REQUIRED) {
      expect(text, `rendered text must contain ${JSON.stringify(want)}`).toContain(want.toLowerCase());
    }
    const lower = text;
    for (const bad of FORBIDDEN_COPY) {
      expect(
        lower,
        `rendered text must not contain ${JSON.stringify(bad)}`,
      ).not.toContain(bad.toLowerCase());
    }
    const html = (await page.content()).toLowerCase();
    for (const bad of FORBIDDEN_MARKUP) {
      expect(
        html,
        `document must not contain ${JSON.stringify(bad)}`,
      ).not.toContain(bad.toLowerCase());
    }
  });

  test('conceptual hierarchy order: grocer/memory precedes comparison precedes Amazon status', async ({ page }) => {
    await page.goto('/');
    const text = (await page.locator('body').innerText()).toLowerCase();
    // Every hierarchy marker must render; then they must appear in the
    // specified order — the personal-grocer story leads, the current-store
    // comparison facts support it, and the Amazon-in-development note closes.
    let prev = -1;
    for (const marker of HIERARCHY_ORDER) {
      const idx = text.indexOf(marker.toLowerCase());
      expect(
        idx,
        `hierarchy marker ${JSON.stringify(marker)} must render in body text`,
      ).toBeGreaterThan(-1);
      expect(
        idx,
        `${JSON.stringify(marker)} (idx ${idx}) must follow the prior hierarchy marker (idx ${prev})`,
      ).toBeGreaterThan(prev);
      prev = idx;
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
