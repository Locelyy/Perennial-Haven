import {
  SAMPLE_REVIEWS,
  expect,
  fakeReviews,
  fakeSubmitReview,
  isPath,
  manyReviews,
  open,
  test,
} from './fixtures';
import type { Page } from '@playwright/test';

const reviewList = (page: Page) => page.getByRole('list').filter({ has: page.locator('article') });
const publish = (page: Page) => page.getByRole('button', { name: 'Publish review' });

async function fillReview(page: Page, review = { stars: '4 stars', name: 'Ayu', message: 'Lovely bouquet, thank you!' }) {
  await page.getByRole('radio', { name: review.stars, exact: true }).check();
  await page.getByLabel('Your name').fill(review.name);
  await page.getByLabel('Your review').fill(review.message);
}

test.describe('reviews page', () => {
  test('lists reviews newest first with the rating summary', async ({ page }) => {
    await fakeReviews(page, SAMPLE_REVIEWS);
    await open(page, '/reviews');

    const items = reviewList(page).getByRole('listitem');
    await expect(items).toHaveCount(5);
    await expect(items.first().getByRole('heading')).toHaveText('Ayu Lestari');
    await expect(items.first().getByRole('img')).toHaveAccessibleName('5 out of 5 stars');
    await expect(items.first().locator('time')).toHaveText('20 December 2026');
    await expect(items.nth(2).getByRole('img')).toHaveAccessibleName('2 out of 5 stars');

    const summary = page.getByRole('complementary', { name: 'Rating summary' });
    await expect(summary).toContainText('3.8');
    await expect(summary).toContainText('Average 3.8 out of 5 stars, from 5 reviews');
    const byRating = summary.getByRole('list', { name: 'Reviews by rating' }).getByRole('listitem');
    await expect(byRating.first()).toContainText('5 stars: 2 reviews');
    await expect(byRating.last()).toContainText('1 star: 0 reviews');
    await expect(page.getByRole('button', { name: 'Show more reviews' })).toHaveCount(0);
  });

  test('loads more reviews a page at a time and moves focus to the first new one', async ({ page }) => {
    const { offsets } = await fakeReviews(page, manyReviews(13));
    await open(page, '/reviews');
    const items = reviewList(page).getByRole('listitem');
    await expect(items).toHaveCount(10);

    await page.getByRole('button', { name: 'Show more reviews' }).click();
    await expect(items).toHaveCount(13);
    await expect(items.nth(10)).toBeFocused();
    await expect(items.nth(10)).toContainText('Guest 11');
    await expect(page.getByRole('button', { name: 'Show more reviews' })).toHaveCount(0);
    expect(offsets).toEqual([0, 10]);
  });

  test('without reviews, it invites the first one', async ({ page }) => {
    await open(page, '/reviews');
    await expect(page.getByRole('heading', { name: 'No Reviews Yet' })).toBeVisible();
    await page.getByRole('link', { name: 'Write a review' }).click();
    await expect(page).toHaveURL('/reviews#write-review');
    await expect(page.getByRole('heading', { name: 'Write a Review' })).toBeInViewport();
  });

  test.describe('when reviews fail to load', () => {
    test.use({ ignoreConsole: /status of 503/ });

    test('says so and loads them on Try again', async ({ page }) => {
      let calls = 0;
      await page.route(isPath('/api/reviews'), async (route) => {
        calls += 1;
        await route.fulfill(
          calls === 1
            ? { status: 503, json: { error: 'Reviews can’t be loaded right now. Please try again later.' } }
            : { json: { reviews: SAMPLE_REVIEWS, summary: { count: 5, average: 3.8, breakdown: [] }, nextOffset: null } },
        );
      });
      await open(page, '/reviews');
      await expect(page.getByRole('alert')).toHaveText('Reviews can’t be loaded right now. Please try again later.');
      await page.getByRole('button', { name: 'Try again' }).click();
      await expect(reviewList(page).getByRole('listitem')).toHaveCount(5);
    });
  });
});

test.describe('writing a review', () => {
  test('an empty review shows each problem and focuses the rating first, without sending', async ({ page }) => {
    const requests = await fakeSubmitReview(page);
    await open(page, '/reviews');
    await publish(page).click();

    const oneStar = page.getByRole('radio', { name: '1 star', exact: true });
    await expect(oneStar).toBeFocused();
    await expect(oneStar).toHaveAttribute('aria-invalid', 'true');
    await expect(oneStar).toHaveAccessibleDescription('Choose a rating from 1 to 5 stars.');
    await expect(page.getByText('Enter your name.')).toBeVisible();
    await expect(page.getByText('Tell us how your flowers were.')).toBeVisible();
    expect(requests).toHaveLength(0);

    // Arrow keys move through the stars, as in any radio group.
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('radio', { name: '2 stars', exact: true })).toBeChecked();
    await expect(page.getByText('Choose a rating from 1 to 5 stars.')).toHaveCount(0);
  });

  test('publishes a review, shows it at the top and clears the form', async ({ page }) => {
    const { list } = await fakeReviews(page, [...SAMPLE_REVIEWS]);
    const requests = await fakeSubmitReview(page, { list });
    await open(page, '/reviews');
    await fillReview(page, { stars: '4 stars', name: 'Putri', message: 'Bloom was gorgeous.\nThank you!' });
    await publish(page).click();

    await expect(page.getByRole('status').filter({ hasText: 'Thank you, Putri!' })).toHaveText(
      'Thank you, Putri! Your review is now on this page.',
    );
    expect(requests).toEqual([{ rating: 4, name: 'Putri', message: 'Bloom was gorgeous.\nThank you!', website: '' }]);
    const first = reviewList(page).getByRole('listitem').first();
    await expect(first.getByRole('heading')).toHaveText('Putri');
    await expect(first.getByRole('img')).toHaveAccessibleName('4 out of 5 stars');
    // The summary is loaded again and counts the new review.
    await expect(page.getByRole('complementary', { name: 'Rating summary' })).toContainText('6 reviews');

    await expect(page.getByLabel('Your name')).toHaveValue('');
    await expect(page.getByLabel('Your review')).toHaveValue('');
    await expect(page.getByRole('radio', { name: '4 stars', exact: true })).not.toBeChecked();
  });

  test('review text is capped and counted', async ({ page }) => {
    await open(page, '/reviews');
    const text = page.getByLabel('Your review');
    await text.fill('x'.repeat(700));
    await expect(text).toHaveValue('x'.repeat(600));
    await expect(page.getByText('600/600')).toBeVisible();
  });

  test.describe('when the server refuses', () => {
    test.use({ ignoreConsole: /status of (400|429)/ });

    test('shows the field problems it found', async ({ page }) => {
      await fakeSubmitReview(page, {
        reply: { status: 400, body: { error: 'Some details need attention.', fields: { message: 'Leave links out of your review.' } } },
      });
      await open(page, '/reviews');
      await fillReview(page);
      await publish(page).click();
      await expect(page.getByRole('alert')).toHaveText('Some details need attention.');
      const message = page.getByLabel('Your review');
      await expect(message).toBeFocused();
      await expect(message).toHaveAttribute('aria-invalid', 'true');
      await expect(message).toHaveValue('Lovely bouquet, thank you!');
    });

    test('explains a rate limit without losing the review', async ({ page }) => {
      await fakeSubmitReview(page, { reply: { status: 429, contentType: 'text/html', body: '<h1>Too Many Requests</h1>' } });
      await open(page, '/reviews');
      await fillReview(page);
      await publish(page).click();
      await expect(page.getByRole('alert')).toHaveText(
        'That’s a lot of messages at once. Please wait a few minutes, then try again.',
      );
      await expect(page.getByLabel('Your name')).toHaveValue('Ayu');
      await expect(publish(page)).toBeEnabled();
    });
  });
});

test.describe('home page', () => {
  test('shows the latest three reviews and links to the rest', async ({ page }) => {
    await fakeReviews(page, SAMPLE_REVIEWS);
    await open(page, '/');
    const section = page.locator('section', { has: page.getByRole('heading', { name: 'Reviews', level: 2 }) });
    await section.scrollIntoViewIfNeeded();
    await expect(section).toContainText('Average 3.8 out of 5 stars, from 5 reviews');
    await expect(section.locator('article')).toHaveCount(3);
    await expect(section.locator('article').first()).toContainText('Ayu Lestari');
    await section.getByRole('link', { name: 'Read All Reviews' }).click();
    await expect(page).toHaveURL('/reviews');
    await expect(page.locator('h1')).toHaveText('Reviews');
  });

  test('leaves the section out while there are no reviews', async ({ page }) => {
    await open(page, '/');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(page.getByRole('heading', { name: 'About PerennialHaven', level: 2 })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Reviews', level: 2 })).toHaveCount(0);
  });
});
