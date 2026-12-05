import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright';
import type { Server } from 'node:http';
import { launch, openPage, startServer } from './harness';

let browser: Browser;
let server: Server;
let base: string;
before(async () => {
  ({ server, url: base } = await startServer());
  browser = await launch();
});
after(async () => {
  await browser.close();
  server.close();
});

type Hook = { __netvision: { journey: { steps: { kind: string }[]; ok: boolean } | null; index: number } };
const kinds = (page: Page): Promise<string[]> =>
  page.evaluate(() => (window as unknown as Hook).__netvision.journey!.steps.map((s) => s.kind));
const toEnd = async (page: Page): Promise<void> => {
  const n = (await kinds(page)).length;
  for (let i = 0; i < n; i++) await page.click('#btn-next', { force: true }).catch(() => undefined);
};

describe('NetVision', () => {
  test('step through a cold HTTPS page load packet by packet', async () => {
    const { page, errors } = await openPage(browser, base);
    assert.equal(await page.getAttribute('html', 'lang'), 'en');
    assert.match((await page.textContent('#explain')) ?? '', /Press Load page/);
    await page.click('#url-form button');
    await page.click('#btn-play'); // pause, then step manually
    await page.click('#btn-restart');
    assert.match((await page.textContent('#counter')) ?? '', /Packet 1 of 18/);
    assert.match((await page.textContent('#explain')) ?? '', /asks the ISP’s resolver/);
    assert.match((await page.textContent('#inspector')) ?? '', /shop\.example\.com A \?/);
    await toEnd(page);
    assert.match((await page.textContent('#counter')) ?? '', /Packet 18 of 18/);
    assert.match((await page.textContent('#explain')) ?? '', /Served by Web server [12]/);
    assert.match((await page.textContent('#waterfall')) ?? '', /DNS[\s\S]*TCP[\s\S]*TLS[\s\S]*Page HTML received after \d+ ms/);
    assert.deepEqual(errors, []);
    await page.close();
  });

  test('playback animates and advances on its own', async () => {
    const { page, errors } = await openPage(browser, base);
    await page.click('[data-speed="3"]');
    await page.click('#btn-play');
    await page.waitForFunction(() => (window as unknown as Hook).__netvision.index >= 3, null, { timeout: 20000 });
    assert.ok(await page.locator('#overlay .pk').count());
    assert.deepEqual(errors, []);
    await page.close();
  });

  test('scenarios: cached DNS, blocked HTTP, lossy Wi-Fi, backbone cut, proxy', async () => {
    const { page, errors } = await openPage(browser, base);
    await page.click('[data-sc="warm"]');
    assert.equal((await kinds(page))[0], 'dns-cache');
    await page.click('[data-sc="http"]');
    assert.equal(await page.inputValue('#url'), 'http://shop.example.com/cart');
    await toEnd(page);
    assert.match((await page.textContent('#explain')) ?? '', /Connection blocked/);
    assert.match((await page.textContent('#waterfall')) ?? '', /failed/);
    await page.click('[data-sc="wifi"]');
    assert.ok(
      await page.evaluate(() =>
        (
          window as unknown as { __netvision: { journey: { steps: { lostAt: number | null }[] } } }
        ).__netvision.journey.steps.some((s) => s.lostAt !== null),
      ),
    );
    await page.click('[data-sc="cut"]');
    assert.equal(await page.locator('[data-link="ix1-edge"] .lk.cut').count(), 1);
    await page.click('[data-sc="proxy"]');
    assert.ok((await kinds(page)).includes('proxy-connect'));
    assert.deepEqual(errors, []);
    await page.close();
  });

  test('clicking a link cuts it and routing changes; clicking again restores it', async () => {
    const { page, errors } = await openPage(browser, base);
    await page.click('[data-link="ix1-edge"] .lk-hit', { force: true });
    assert.equal(await page.locator('[data-link="ix1-edge"] .lk.cut').count(), 1);
    await page.waitForFunction(() => /cut/.test(document.querySelector('#toast')?.textContent ?? ''));
    await page.click('[data-link="ix1-edge"] .lk-hit', { force: true });
    assert.equal(await page.locator('[data-link="ix1-edge"] .lk.cut').count(), 0);
    await page.click('[data-link="laptop-wifi"] .lk-hit', { force: true });
    await page.click('#url-form button');
    await page.click('#btn-play');
    assert.equal(await page.evaluate(() => (window as unknown as Hook).__netvision.journey!.ok), false);
    assert.deepEqual(errors, []);
    await page.close();
  });

  test('English by default; French translates explanations and node names', async () => {
    const { page, errors } = await openPage(browser, base);
    await page.click('#btn-lang');
    assert.equal(await page.getAttribute('html', 'lang'), 'fr');
    assert.equal(await page.textContent('#url-form button'), 'Charger la page');
    assert.match((await page.textContent('#map')) ?? '', /Ton ordinateur[\s\S]*Pare-feu/);
    await page.click('#url-form button');
    await page.click('#btn-play');
    await page.click('#btn-restart');
    assert.match((await page.textContent('#explain')) ?? '', /résolveur du FAI/);
    await page.reload();
    assert.equal(await page.textContent('#btn-lang'), 'EN');
    await page.click('#btn-lang');
    assert.deepEqual(errors, []);
    await page.close();
  });

  test('onboarding, keyboard stepping and a phone-sized layout', async () => {
    const { page, errors } = await openPage(browser, base, { onboarding: true, width: 390, height: 844 });
    assert.equal(await page.isVisible('#onboard'), true);
    await page.click('#onboard-ok');
    await page.click('#btn-play');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    assert.ok((await page.evaluate(() => (window as unknown as Hook).__netvision.index)) >= 1);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(overflow <= 0, `overflow ${overflow}`);
    assert.deepEqual(errors, []);
    await page.close();
  });
});
