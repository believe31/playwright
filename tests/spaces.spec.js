const { test, expect } = require('@playwright/test');

test.use({ storageState: { cookies: [], origins: [] } });

test('sign in to Cisco Spaces and open the dnaqamse tenant', async ({ page }, testInfo) => {
  test.setTimeout(240_000);

  const email = process.env.DNASPACES_EMAIL;
  const password = process.env.DNASPACES_PASSWORD;

  if (!email || !password) {
    throw new Error(
      'Set DNASPACES_EMAIL and DNASPACES_PASSWORD in the environment before running this test.'
    );
  }

  await page.goto('https://qa-dnaspaces.io/');

  await page.locator('#email_input').fill(email);
  await page.locator('input[value="Continue"]').click();

  const passwordField = page.locator('input[type="password"]');
  await expect(passwordField).toBeVisible({ timeout: 15_000 });

  const acceptCookies = page.locator('#onetrust-accept-btn-handler');
  const cookieButtonVisible = await acceptCookies
    .waitFor({ state: 'visible', timeout: 5_000 })
    .then(() => true, () => false);

  if (cookieButtonVisible) {
    await acceptCookies.click();
  }

  await passwordField.fill(password);
  await page.getByRole('button', { name: 'Verify' }).click();

  const tenantSearch = page.getByRole('searchbox').first();
  const serverError = page.getByText(/unsupported response from server/i);

  const result = await Promise.race([
    tenantSearch
      .waitFor({ state: 'visible', timeout: 60_000 })
      .then(() => 'tenant-picker'),
    serverError
      .waitFor({ state: 'visible', timeout: 60_000 })
      .then(() => 'server-error'),
  ]);


  await page.screenshot({
    path: testInfo.outputPath('after-verify.png'),
    fullPage: true,
  });

  await tenantSearch.fill('dnaqamse');
  await page.getByText('dnaqamse (465159920778)', { exact: true }).click();

  await expect(
    page.getByRole('heading', { name: 'Home' })
  ).toBeVisible({ timeout: 60_000 });

  await expect(
    page.getByRole('button', {
      name: /dnaqamse.*abhishekgupta3122@gmail\.com/i,
    })
  ).toBeVisible({ timeout: 60_000 });

  // Keep the dashboard open for one full minute after it is confirmed.
  await page.waitForTimeout(60_000);
});