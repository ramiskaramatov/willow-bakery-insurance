/**
 * Regenerates the README screenshots. Start the dev server (npm run dev), then run
 *   node docs/screenshots/capture.cjs        (URL=http://localhost:5181/ to point elsewhere)
 * It walks the whole journey on desktop (1440x900) and an iPhone 13, and saves policy.pdf;
 * 16-printed-policy.jpg is page 1 of that PDF.
 */
const { chromium, devices } = require('playwright');
const path = require('path');
const OUT = path.join(__dirname, '/');
const URL = process.env.URL || 'http://localhost:5173/';
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  const ctx = await b.newContext({ viewport:{width:1440,height:900}, deviceScaleFactor:1.25 });
  const p = await ctx.newPage();
  const closeToasts = async () => { for (const t of await p.locator('[aria-label^="Dismiss"], .toast button').all()) await t.click().catch(()=>{}); };
  const shot = async (n, w=700) => { await p.waitForTimeout(w); await p.screenshot({ path: OUT+n+'.jpg', type:'jpeg', quality:78 }); console.log('shot', n, await p.evaluate(()=>document.querySelector('h1')?.innerText)); };
  const fill = async () => { await p.getByRole('button',{name:'Fill with answers',exact:true}).click(); await p.waitForTimeout(250); };
  const cont = async () => { await p.getByRole('button',{name:/^Continue/}).click(); await p.waitForTimeout(500); };
  await p.goto(URL); await p.waitForTimeout(3500); await p.mouse.move(980,420); await shot('00-landing',800);
  await p.getByRole('button',{name:/Get a quote/}).first().click(); await p.getByRole('progressbar',{name:'Step 1 of 5'}).waitFor(); await p.waitForTimeout(2200);
  await cont(); await shot('03-validation');
  await fill(); 
  await cont(); await fill(); await cont(); await fill(); await cont();
  await fill(); await shot('05-question-details'); await cont();
  await shot('06-check-answers');
  await p.locator('.desk-art a, .desk-art button').first().click(); await p.waitForTimeout(900); await shot('01-start-screen');
  await p.getByRole('button',{name:/Continue your quote/}).click(); await p.waitForTimeout(800);
  await p.getByRole('button',{name:/Get my quote/}).click(); await shot('07-generating',1400);
  await p.getByRole('heading',{level:1,name:'Your quote is ready'}).waitFor({timeout:15000}); await shot('08-quote-65',1500);
  const sh=p.getByRole('dialog');
  await p.getByRole('button',{name:'Change answers'}).click(); await sh.getByLabel('Employees').fill('2.5'); await sh.getByRole('button',{name:'Update',exact:true}).click(); await shot('09-edit-employees');
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  await p.getByRole('button',{name:/^Demo/}).click(); await p.getByRole('switch',{name:/Fail the next reprice/}).check(); await shot('15-demo-panel',500); await p.getByRole('button',{name:/^Demo/}).click();
  await p.getByRole('button',{name:'Change answers'}).click(); await sh.getByLabel('Employees').fill('4'); await sh.getByRole('button',{name:'Update',exact:true}).click(); await p.waitForTimeout(4500); await closeToasts(); await shot('11-reprice-failed',800);
  await p.getByRole('button',{name:'Try repricing again'}).click(); await p.waitForTimeout(4500); await shot('10-quote-82',600);
  await closeToasts();
  await p.getByRole('button',{name:/Review and accept/}).click(); await p.getByRole('checkbox',{name:/accept this quote/}).check(); await shot('12-accept');
  await p.getByRole('button',{name:/Continue to checkout/}).click(); await p.getByRole('heading',{level:1,name:'Checkout'}).waitFor();
  await p.getByRole('button',{name:/0002/}).click(); await p.waitForTimeout(1300); await p.getByLabel('Name on card').fill('Alex Morgan');
  await p.locator('.btn-pay').click(); await p.waitForTimeout(4500); await shot('13-payment-declined');
  await p.getByRole('button',{name:/4242/}).click(); await p.waitForTimeout(1300); await p.locator('.btn-pay').click();
  await p.locator('h1',{hasText:/covered/}).waitFor({timeout:15000}); await closeToasts(); await shot('14-confirmation',1500);
  await p.emulateMedia({media:'print'}); await p.pdf({path:OUT+'policy.pdf',format:'A4',printBackground:true,preferCSSPageSize:true});
  await p.evaluate(()=>localStorage.clear());
  const m = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor:2 }); const q = await m.newPage();
  const ms = async n => { await q.waitForTimeout(900); await q.screenshot({path:OUT+n+'.jpg', type:'jpeg', quality:78}); console.log('shot',n); };
  await q.goto(URL); await q.waitForTimeout(3500); await ms('m1-landing');
  await q.getByRole('button',{name:/Get a quote/}).first().click(); await q.getByRole('progressbar',{name:'Step 1 of 5'}).waitFor(); await q.waitForTimeout(2200);
  for (let i=0;i<4;i++){ await q.getByRole('button',{name:/Fill with answers/}).first().click(); await q.waitForTimeout(300); if(i===0) await ms('m2-question'); await q.getByRole('button',{name:/^Continue/}).click(); await q.waitForTimeout(500);}
  await q.getByRole('button',{name:/Get my quote/}).click(); await q.getByRole('heading',{level:1,name:'Your quote is ready'}).waitFor({timeout:15000}); await ms('m3-quote');
  await q.evaluate(()=>localStorage.clear());
  await b.close(); })();
