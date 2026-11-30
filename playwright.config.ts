import { defineConfig, devices } from '@playwright/test';

// The repo had no test setup at all. This is the smallest config that is actually useful
// rather than ceremonial: it talks to the real dev server and it checks the site at a real
// phone viewport, because narrow-screen layout is where this project's bugs have actually been.
export default defineConfig({
    testDir: './e2e',
    // Run serially against next dev to avoid Turbopack concurrent-render module mismatches.
    fullyParallel: false,
    workers: 1,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    reporter: process.env.CI ? 'github' : 'list',

    use: {
        baseURL: 'http://localhost:3000',
        trace: 'on-first-retry',
    },

    projects: [
        { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
        // Real device emulation — 393x851, DPR 3, touch. Headless Chrome's --window-size does
        // not give you this: it lays out wider and crops, which is exactly the trap that made
        // an earlier manual check report a horizontal overflow that was not there.
        { name: 'mobile', use: { ...devices['Pixel 5'] } },
    ],

    // Attaches to a dev server that is already up; starts one only if nothing is listening.
    webServer: {
        command: 'npm run dev',
        url: 'http://localhost:3000',
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
    },
});
