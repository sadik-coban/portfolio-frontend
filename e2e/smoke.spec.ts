import { test, expect } from '@playwright/test';

const ROUTES = [
    '/',
    '/tr',
    '/projects/car-price',
    '/tr/projects/car-price',
    '/projects/car-price/dashboard',
    '/projects/car-price/predict',
    '/projects/car-price/report',
    '/projects/car-price/report/technical',
] as const;

for (const route of ROUTES) {
    test(`${route} loads`, async ({ page }) => {
        const response = await page.goto(route);
        expect(response?.status(), `${route} should answer 200`).toBe(200);
        await expect(page.locator('body')).toBeVisible();
    });

    test(`${route} does not scroll sideways`, async ({ page }) => {
        await page.goto(route);
        // Fonts and late layout shifts can widen the document after first paint.
        await page.waitForLoadState('networkidle');

        const { scrollWidth, innerWidth } = await page.evaluate(() => ({
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
        }));

        // 1px of slack: sub-pixel rounding on scaled viewports is not an overflow.
        expect(scrollWidth, `${route} overflows by ${scrollWidth - innerWidth}px`)
            .toBeLessThanOrEqual(innerWidth + 1);
    });
}

test('/about redirects to /#about', async ({ page }) => {
    await page.goto('/about');
    await expect(page).toHaveURL(/\/#about$/);
});

test('/tr/about redirects to /tr#about', async ({ page }) => {
    await page.goto('/tr/about');
    await expect(page).toHaveURL(/\/tr#about$/);
});
