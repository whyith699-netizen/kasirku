
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ executablePath: '/home/archgha/.local/bin/chromium', headless: true });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type()==='error' && !m.text().includes('404')) errors.push(m.text()); });
  const results = [];
  const check = (n,c) => results.push((c?'PASS':'FAIL')+' | '+n);
  await page.goto('http://127.0.0.1:8899/', {waitUntil:'networkidle'});

  await page.click('[data-view=admin]');
  await page.waitForTimeout(300);
  check('admin view render', await page.locator('#view-admin.active').count() === 1);
  check('produk table 10 baris', await page.locator('#produk-table tbody tr').count() === 10);
  check('finance cards 3', await page.locator('.fin-card').count() === 3);

  // stok +/-
  const stokBefore = await page.locator('#produk-table tbody tr').first().locator('td').nth(3).textContent();
  await page.locator('[data-act=stok-plus]').first().click();
  const stokAfter = await page.locator('#produk-table tbody tr').first().locator('td').nth(3).textContent();
  check('stok + jalan', stokAfter !== stokBefore);
  await page.locator('[data-act=stok-minus]').first().click();

  // toggle nonaktif -> hilang dari kasir
  await page.locator('[data-act=toggle]').first().click();
  check('toggle nonaktif', await page.locator('.status-pill.nonaktif').count() === 1);
  await page.click('[data-view=kasir]');
  check('nonaktif hilang dari kasir', await page.locator('.product-card').count() === 9);
  await page.click('[data-view=admin]');
  await page.locator('[data-act=toggle]').first().click();
  check('toggle aktif balik', await page.locator('.status-pill.aktif').count() === 10);

  // expense
  await page.click('#btn-add-expense');
  await page.selectOption('#e-type', 'keluar');
  await page.fill('#e-desc', 'Belanja kopi');
  await page.fill('#e-amount', '50000');
  await page.click('#e-save');
  await page.waitForTimeout(200);
  check('expense tampil', (await page.locator('#expense-table tbody').textContent()).includes('Belanja kopi'));
  const saldo = await page.locator('.fin-card').nth(2).textContent();
  check('saldo berkurang', saldo.includes('50.000') || !saldo.includes('Rp 0'));

  // expense invalid
  await page.click('#btn-add-expense');
  await page.fill('#e-desc', '');
  await page.click('#e-save');
  check('expense invalid ditolak', await page.locator('#modal-expense.open').count() === 1);
  await page.click('#e-cancel');

  // admin tx table
  check('admin tx table render', await page.locator('#admin-tx-table tbody').count() === 1);

  // transaksi baru via kasir -> laporan bersih
  await page.click('[data-view=kasir]');
  await page.locator('.product-card').nth(0).click();
  await page.click('#btn-pay');
  await page.fill('#pay-amount', '100000');
  await page.click('#pay-confirm');
  await page.waitForTimeout(200);
  await page.click('#struk-close');
  await page.click('[data-view=laporan]');
  const laporan = await page.locator('#laporan').textContent();
  check('laporan laba bersih', laporan.includes('Laba Bersih'));
  check('laporan pengeluaran', laporan.includes('Pengeluaran'));

  // refresh persist
  await page.reload({waitUntil:'networkidle'});
  await page.click('[data-view=admin]');
  await page.waitForTimeout(200);
  check('expense persist', (await page.locator('#expense-table tbody').textContent()).includes('Belanja kopi'));
  check('0 console error', errors.length === 0);
  console.log(results.join('\n'));
  if (errors.length) console.log('ERRORS:\n'+errors.join('\n'));
  await browser.close();
})().catch(e => { console.error('FATAL', e.message); process.exit(1); });
