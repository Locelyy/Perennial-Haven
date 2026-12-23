import { expect, open, test } from './fixtures';

/** Every page: right heading and title, images load, nothing wider than the screen, no console errors. */
const PAGES: { path: string; h1: string; title: string }[] = [
  { path: '/', h1: 'PerennialHaven', title: 'PerennialHaven' },
  { path: '/collections', h1: 'Collections', title: 'Collections | PerennialHaven' },
  { path: '/collections?category=bouquet', h1: 'Collections', title: 'Bouquet Collection | PerennialHaven' },
  { path: '/collections?category=unknown', h1: 'Collections', title: 'Collections | PerennialHaven' },
  { path: '/collections/whisper', h1: 'Whisper', title: 'Whisper | PerennialHaven' },
  { path: '/collections/korean-style', h1: 'Korean Style', title: 'Korean Style | PerennialHaven' },
  { path: '/collections/cup-and-flower', h1: 'Cup & Flower', title: 'Cup & Flower | PerennialHaven' },
  { path: '/collections/unknown', h1: 'Arrangement not found', title: 'Arrangement Not Found | PerennialHaven' },
  { path: '/3d', h1: '3D View: Whisper', title: '3D View: Whisper | PerennialHaven' },
  { path: '/3d/single', h1: '3D View: Single', title: '3D View: Single | PerennialHaven' },
  { path: '/3d/unknown', h1: '3D Experience', title: '3D Experience | PerennialHaven' },
  { path: '/gallery', h1: 'Gallery', title: 'Gallery | PerennialHaven' },
  { path: '/reviews', h1: 'Reviews', title: 'Reviews | PerennialHaven' },
  { path: '/about', h1: 'About PerennialHaven', title: 'About | PerennialHaven' },
  { path: '/contact', h1: 'Help & Contact', title: 'Help & Contact | PerennialHaven' },
  { path: '/contact?order=PH-TEST123-ABC', h1: 'Help & Contact', title: 'Help & Contact | PerennialHaven' },
  { path: '/studio', h1: 'Studio Admin', title: 'Studio Admin | PerennialHaven' },
  { path: '/checkout/whisper', h1: 'Checkout', title: 'Checkout: Whisper | PerennialHaven' },
  { path: '/checkout/bloombox', h1: 'Bloombox is made to order', title: 'Checkout: Bloombox | PerennialHaven' },
  { path: '/checkout/unknown', h1: 'Arrangement not found', title: 'Checkout | PerennialHaven' },
  { path: '/order/status', h1: 'Order not found', title: 'Order not found | PerennialHaven' },
  { path: '/no-such-page', h1: 'Page not found', title: 'Page Not Found | PerennialHaven' },
];

for (const { path, h1, title } of PAGES) {
  test(`${path} renders cleanly`, async ({ page }) => {
    await open(page, path);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText(h1);
    await expect(page).toHaveTitle(title);

    // Scroll through so lazy images load, then check every image actually decoded.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 500) {
        window.scrollTo(0, y);
        await new Promise((resolve) => setTimeout(resolve, 30));
      }
    });
    await expect
      .poll(() => page.evaluate(() => [...document.images].filter((img) => !img.complete).length))
      .toBe(0);
    const broken = await page.evaluate(() =>
      [...document.images].filter((img) => img.naturalWidth === 0).map((img) => img.getAttribute('src')),
    );
    expect(broken, 'images that failed to load').toEqual([]);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, 'horizontal overflow in px').toBeLessThanOrEqual(0);
  });
}

test('every page has unique ids and named controls', async ({ page }) => {
  test.setTimeout(120_000);
  for (const { path } of PAGES) {
    await open(page, path);
    const problems = await page.evaluate(() => {
      const found: string[] = [];
      const ids = [...document.querySelectorAll('[id]')].map((element) => element.id);
      ids.filter((id, index) => ids.indexOf(id) !== index).forEach((id) => found.push(`duplicate id "${id}"`));
      for (const element of document.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea')) {
        if (element.closest('[hidden]') || getComputedStyle(element).display === 'none') {
          continue;
        }
        const visible = (element.textContent ?? '').replace('↗', '').trim();
        const label = element.getAttribute('aria-label');
        const labelled =
          (element as HTMLInputElement).labels?.length || element.getAttribute('aria-labelledby');
        if (!label && !visible && !labelled) {
          found.push(`unnamed control ${element.outerHTML.slice(0, 80)}`);
        }
        // WCAG 2.5.3: the accessible name includes the visible label, so voice control works.
        if (label && visible && !label.toLowerCase().includes(visible.toLowerCase())) {
          found.push(`"${label}" doesn't include the visible text "${visible}"`);
        }
      }
      return found;
    });
    expect(problems, path).toEqual([]);
  }
});
