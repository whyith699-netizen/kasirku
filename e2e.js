
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ executablePath: '/home/archgha/.local/bin/chromium', headless: true });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !m.text().includes('404')) errors.push('CONSOLE: ' + m.text()); });
  const results = [];
  const check = (name, cond) => results.push((cond ? 'PASS' : 'FAIL') + ' | ' + name);

  await page.goto('http://127.0.0.1:8899/', { waitUntil: 'networkidle' });
  check('load: 10 produk', await page.locator('.product-card').count() === 10);

  await page.click('[data-view=produk]');
  await page.click('#btn-add-product');
  await page.fill('#p-nama', 'Test Produk');
  await page.fill('#p-kategori', 'Test');
  await page.fill('#p-harga', '10000');
  await page.fill('#p-stok', '2');
  await page.click('#p-save');
  await page.waitForTimeout(300);
  check('CRUD tambah: 11 produk', await page.locator('#produk-table tbody tr').count() === 11);

  await page.click('[data-view=kasir]');
  await page.locator('.product-card', { hasText: 'Test Produk' }).click();
  await page.locator('.product-card', { hasText: 'Test Produk' }).click();
  await page.locator('.product-card', { hasText: 'Test Produk' }).click();
  check('stock block: toast muncul', (await page.locator('#toast').textContent()).includes('tinggal'));
  check('stock block: qty cuma 2', (await page.locator('.cart-item .ci-qty span').textContent()) === '2');

  await page.click('[data-view=produk]');
  page.on('dialog', d => d.accept());
  await page.locator('.del').last().click();
  await page.waitForTimeout(300);
  const cart = await page.evaluate(() => JSON.parse(localStorage.getItem('kasirku_cart')));
  check('hapus produk di cart: cart bersih', cart.length === 0);
  check('hapus produk: 10 produk', await page.evaluate(() => JSON.parse(localStorage.getItem('kasirku_products')).length) === 10);

  await page.locator('.edit').first().click();
  await page.fill('#p-harga', '20000');
  await page.click('#p-save');
  await page.waitForTimeout(200);
  const harga = await page.evaluate(() => JSON.parse(localStorage.getItem('kasirku_products'))[0].harga);
  check('edit produk: harga jadi 20000', harga === 20000);
  // restore harga
  await page.locator('.edit').first().click();
  await page.fill('#p-harga', '18000');
  await page.click('#p-save');
  await page.waitForTimeout(200);

  await page.click('[data-view=kasir]');
  await page.locator('.product-card').nth(0).click();
  await page.locator('.product-card').nth(1).click();
  await page.fill('#diskon-val', '10');
  const total = await page.locator('#sum-total').textContent();
  await page.click('#btn-pay');
  await page.fill('#pay-amount', '100000');
  check('bayar: kembalian tampil', (await page.locator('#pay-kembali').textContent()) !== 'Rp 0');
  await page.click('#pay-confirm');
  await page.waitForTimeout(200);
  check('bayar: struk muncul', await page.locator('#modal-struk.open').count() === 1);
  check('struk: total benar', (await page.locator('#struk-content').textContent()).includes(total.replace('Rp ','')));
  await page.click('#struk-close');
  const stok = await page.evaluate(() => JSON.parse(localStorage.getItem('kasirku_products'))[0].stok);
  check('stok berkurang', stok === 49);

  await page.locator('.product-card').nth(0).click();
  await page.click('#btn-pay');
  await page.fill('#pay-amount', '1');
  await page.click('#pay-confirm');
  check('underpay ditolak', await page.locator('#modal-pay.open').count() === 1);
  await page.click('#pay-cancel');

  await page.reload({ waitUntil: 'networkidle' });
  check('refresh: 10 produk', await page.locator('.product-card').count() === 10);
  check('refresh: txs persist', await page.evaluate(() => JSON.parse(localStorage.getItem('kasirku_txs')).length) === 1);

  await page.click('[data-view=riwayat]');
  check('riwayat: 1 trx', await page.locator('.riwayat-item').count() === 1);
  await page.locator('.riwayat-item').first().click();
  check('struk dari riwayat', await page.locator('#modal-struk.open').count() === 1);
  await page.click('#struk-close');
  await page.click('[data-view=laporan]');
  const laporan = await page.locator('#laporan').textContent();
  check('laporan: omzet ada', laporan.includes('Rp'));

  check('0 console error (kecuali favicon 404)', errors.length === 0);
  console.log(results.join('\n'));
  if (errors.length) console.log('ERRORS:\n' + errors.join('\n'));
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
