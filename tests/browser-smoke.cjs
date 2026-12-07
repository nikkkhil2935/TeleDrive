const assert = require('node:assert/strict');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.stack || error.message));
    // No Telegram account or third-party network traffic is required for this test.
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      return url.hostname === '127.0.0.1' ? route.continue() : route.abort();
    });
    const response = await page.goto('http://127.0.0.1:4173/', {waitUntil:'domcontentloaded'});
    assert.equal(response.status(),200);
    try {
      await page.getByRole('heading', {name:'Your photos, in your own Telegram.'}).waitFor({state:'visible',timeout:15000});
    } catch (error) {
      console.error('Browser startup errors:', errors);
      console.error('Rendered body:', (await page.locator('body').innerText()).slice(0,2000));
      throw error;
    }
    await page.getByRole('button', {name:'Open Framely App',exact:true}).click();
    await page.locator('main').waitFor({state:'visible'});
    assert.deepEqual(errors,[]);
    console.log('Browser landing and library navigation passed.');
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
