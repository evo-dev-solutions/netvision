// Regenerates README screenshots and the social card (run `npm run build` first).
import { readFileSync } from 'node:fs';
import { launch, openPage, startServer } from '../tests/e2e/harness';

const { server, url } = await startServer();
const browser = await launch();
try {
  const { page } = await openPage(browser, url, { width: 1600, height: 900 });
  await page.click('#url-form button');
  await page.click('#btn-play');
  for (let i = 0; i < 11; i++) await page.click('#btn-next');
  await page.waitForTimeout(2600);
  await page.screenshot({ path: 'docs/screenshot-tls.jpg', type: 'jpeg', quality: 86 });
  await page.click('[data-sc="wifi"]');
  await page.click('#btn-play');
  const lost = await page.evaluate(() =>
    (
      window as unknown as { __netvision: { journey: { steps: { lostAt: number | null }[] } } }
    ).__netvision.journey.steps.findIndex((s) => s.lostAt !== null),
  );
  await page.click('#btn-restart');
  for (let i = 0; i < Math.max(0, lost); i++) await page.click('#btn-next');
  await page.waitForTimeout(2600);
  await page.screenshot({ path: 'docs/screenshot-loss.jpg', type: 'jpeg', quality: 86 });
  await page.close();

  const shot = readFileSync('docs/screenshot-tls.jpg').toString('base64');
  const card = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await card.setContent(`<!doctype html><html><body style="margin:0;width:1200px;height:630px;overflow:hidden;background:#fbfaf6;font-family:Inter,system-ui,sans-serif;color:#1d1b16">
    <div style="position:absolute;inset:0;background:radial-gradient(circle at 1px 1px,#e4e0d4 1px,transparent 0) 0 0/22px 22px"></div>
    <div style="position:absolute;left:64px;top:70px;width:470px">
      <div style="font:700 15px ui-monospace,Menlo,monospace;letter-spacing:.18em;color:#db2777;text-transform:uppercase">Evo Dev Solutions</div>
      <div style="font-size:72px;font-weight:800;letter-spacing:-.03em;margin:18px 0 10px">NetVision</div>
      <div style="font-size:31px;line-height:1.2;font-weight:600">How the Internet<br>actually works.</div>
      <div style="font-size:19px;line-height:1.45;color:#6f6a5c;margin-top:22px">Every packet of a page load, step by step: DNS, TCP, TLS and HTTP across routers, firewalls and load balancers.</div>
      <div style="margin-top:28px;display:flex;gap:8px;font:700 13px ui-monospace,Menlo,monospace;color:#fff">
        <span style="background:#0f9d8a;padding:6px 10px;border-radius:999px">DNS</span><span style="background:#3b5bdb;padding:6px 10px;border-radius:999px">TCP</span><span style="background:#d97706;padding:6px 10px;border-radius:999px">TLS</span><span style="background:#db2777;padding:6px 10px;border-radius:999px">HTTP</span>
      </div>
    </div>
    <img src="data:image/jpeg;base64,${shot}" style="position:absolute;left:575px;top:84px;width:820px;border-radius:14px;border:1px solid #c9c3b2;box-shadow:0 30px 80px rgba(40,30,10,.18)">
  </body></html>`);
  await card.screenshot({ path: 'public/social-card.jpg', type: 'jpeg', quality: 88 });
  await card.close();
} finally {
  await browser.close();
  server.close();
}
