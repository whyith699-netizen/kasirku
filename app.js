/* KasirKu — POS logic. Semua uang integer rupiah. */
'use strict';

// ---------- storage ----------
const DB = {
  get(k, d){ try{ const v = localStorage.getItem('kasirku_'+k); return v ? JSON.parse(v) : d; }catch(e){ return d; } },
  set(k, v){ localStorage.setItem('kasirku_'+k, JSON.stringify(v)); }
};

const SEED = [
  {id:1, nama:'Kopi Susu Gula Aren', kategori:'Minuman', harga:18000, stok:50},
  {id:2, nama:'Americano', kategori:'Minuman', harga:15000, stok:50},
  {id:3, nama:'Matcha Latte', kategori:'Minuman', harga:22000, stok:30},
  {id:4, nama:'Croissant Butter', kategori:'Pastry', harga:20000, stok:20},
  {id:5, nama:'Roti Bakar Cokelat', kategori:'Pastry', harga:15000, stok:25},
  {id:6, nama:'Nasi Goreng Kampung', kategori:'Makanan', harga:25000, stok:15},
  {id:7, nama:'Mie Goreng Spesial', kategori:'Makanan', harga:23000, stok:15},
  {id:8, nama:'Kentang Goreng', kategori:'Snack', harga:18000, stok:30},
  {id:9, nama:'Air Mineral 600ml', kategori:'Minuman', harga:5000, stok:100},
  {id:10, nama:'Es Teh Manis', kategori:'Minuman', harga:6000, stok:80},
];

let products   = DB.get('products', null) || (()=>{ DB.set('products', SEED); return SEED; })();
let txs        = DB.get('txs', []);
let expenses   = DB.get('expenses', []);  // {id, tanggal, desc, amount, type: keluar|masuk}
let cart       = DB.get('cart', []);           // [{id, qty}]
let diskonType = DB.get('diskonType', 'persen');
let diskonVal  = DB.get('diskonVal', 0);
const PPN      = 0.11;

const rp = n => 'Rp ' + Math.round(n).toLocaleString('id-ID');
const $  = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function saveAll(){
  DB.set('products', products); DB.set('txs', txs); DB.set('expenses', expenses);
  DB.set('cart', cart); DB.set('diskonType', diskonType); DB.set('diskonVal', diskonVal);
}

// ---------- perhitungan ----------
function cartLines(){
  return cart.map(c => {
    const p = products.find(x => x.id === c.id);
    return p ? {...c, product: p} : null;
  }).filter(Boolean);
}
function calc(){
  const lines = cartLines();
  const subtotal = lines.reduce((s,l) => s + l.product.harga * l.qty, 0);
  let diskon = 0;
  if(diskonType === 'persen') diskon = Math.round(subtotal * Math.min(Math.max(diskonVal,0),100) / 100);
  else diskon = Math.min(Math.max(diskonVal,0), subtotal);
  const afterDiskon = subtotal - diskon;
  const pajak = Math.round(afterDiskon * PPN);
  const total = afterDiskon + pajak;
  return {lines, subtotal, diskon, pajak, total};
}

// ---------- render: produk ----------
function renderProducts(){
  const q = ($('#search').value || '').toLowerCase();
  const list = products.filter(p =>
    p.aktif !== false && (
    p.nama.toLowerCase().includes(q) || p.kategori.toLowerCase().includes(q)));
  $('#product-list').innerHTML = list.map(p => `
    <div class="product-card ${p.stok<=0?'out':''}" data-id="${p.id}" title="${esc(p.nama)}">
      ${p.stok<=0?'<span class="badge-out">Habis</span>':''}
      <div class="p-kat">${esc(p.kategori)}</div>
      <div class="p-nama">${esc(p.nama)}</div>
      <div class="p-harga">${rp(p.harga)}</div>
      <div class="p-stok ${p.stok<5?'low':''}">Stok: ${p.stok}</div>
    </div>`).join('') || '<div class="cart-empty" style="grid-column:1/-1">Tidak ada produk cocok.</div>';
}

function renderProdukTable(){
  $('#produk-table tbody').innerHTML = products.map(p => `
    <tr>
      <td>${esc(p.nama)}</td>
      <td>${esc(p.kategori)}</td>
      <td>${rp(p.harga)}</td>
      <td>
        <button class="stok-btn" data-act="stok-minus" data-id="${p.id}">−</button>
        ${p.stok}
        <button class="stok-btn" data-act="stok-plus" data-id="${p.id}">+</button>
      </td>
      <td><span class="status-pill ${p.aktif===false?'nonaktif':'aktif'}" data-act="toggle" data-id="${p.id}">${p.aktif===false?'Nonaktif':'Aktif'}</span></td>
      <td><div class="aksi">
        <button class="edit" data-id="${p.id}">Edit</button>
        <button class="del" data-id="${p.id}">Hapus</button>
      </div></td>
    </tr>`).join('');
}

// ---------- render: cart ----------
function renderCart(){
  const {lines, subtotal, diskon, pajak, total} = calc();
  $('#cart-items').innerHTML = lines.length ? lines.map(l => `
    <div class="cart-item">
      <div class="ci-info">
        <div class="ci-nama">${esc(l.product.nama)}</div>
        <div class="ci-sub">${rp(l.product.harga)} × ${l.qty}</div>
      </div>
      <div class="ci-qty">
        <button data-act="minus" data-id="${l.id}">−</button>
        <span>${l.qty}</span>
        <button data-act="plus" data-id="${l.id}">+</button>
      </div>
      <div class="ci-harga">${rp(l.product.harga*l.qty)}</div>
      <button class="ci-del" data-act="del" data-id="${l.id}" aria-label="Hapus">×</button>
    </div>`).join('')
    : '<div class="cart-empty">Keranjang kosong.<br>Klik produk untuk menambahkan.</div>';

  $('#sum-subtotal').textContent = rp(subtotal);
  $('#sum-diskon').textContent   = '− ' + rp(diskon);
  $('#sum-pajak').textContent    = rp(pajak);
  $('#sum-total').textContent    = rp(total);
  $('#btn-pay').disabled = lines.length === 0;
}

function renderRiwayat(){
  const d = $('#riwayat-date').value;
  const list = txs.filter(t => !d || t.tanggal === d).sort((a,b) => b.id - a.id);
  $('#riwayat-list').innerHTML = list.map(t => `
    <div class="riwayat-item" data-id="${t.id}">
      <div class="rw-id">#${String(t.id).padStart(5,'0')}</div>
      <div class="rw-info">
        <div class="rw-n">${t.lines.length} item · ${t.lines.reduce((s,l)=>s+l.qty,0)} pcs</div>
        <div class="rw-t">${t.tanggal} ${t.jam}</div>
      </div>
      <div class="rw-total">${rp(t.total)}</div>
    </div>`).join('') || '<div class="cart-empty">Belum ada transaksi.</div>';
}

function renderLaporan(){
  const today = new Date().toISOString().slice(0,10);
  const list = txs.filter(t => t.tanggal === today);
  const omzet = list.reduce((s,t)=>s+t.total, 0);
  const expToday = expenses.filter(e=>e.tanggal===today);
  const pengeluaran = expToday.filter(e=>e.type==='keluar').reduce((s,e)=>s+e.amount,0);
  const pemasukanLain = expToday.filter(e=>e.type==='masuk').reduce((s,e)=>s+e.amount,0);
  const bersih = omzet - pengeluaran + pemasukanLain;
  const item  = list.reduce((s,t)=>s+t.lines.reduce((a,l)=>a+l.qty,0), 0);
  $('#laporan').innerHTML = `
    <div class="lap-card"><div class="lap-label">Transaksi Hari Ini</div><div class="lap-val">${list.length}</div></div>
    <div class="lap-card"><div class="lap-label">Item Terjual</div><div class="lap-val">${item}</div></div>
    <div class="lap-card"><div class="lap-label">Omzet Hari Ini</div><div class="lap-val green">${rp(omzet)}</div></div>
    <div class="lap-card"><div class="lap-label">Pengeluaran Hari Ini</div><div class="lap-val red">${rp(pengeluaran)}</div></div>
    <div class="lap-card"><div class="lap-label">Laba Bersih Hari Ini</div><div class="lap-val ${bersih>=0?'green':'red'}">${rp(bersih)}</div></div>
    <div class="lap-card"><div class="lap-label">Total Produk</div><div class="lap-val">${products.length}</div></div>`;
}

// ---------- admin: keuangan ----------
function renderFinance(){
  const today = new Date().toISOString().slice(0,10);
  const pengeluaran = expenses.filter(e=>e.type==='keluar').reduce((s,e)=>s+e.amount,0);
  const pemasukanLain = expenses.filter(e=>e.type==='masuk').reduce((s,e)=>s+e.amount,0);
  const omzet = txs.reduce((s,t)=>s+t.total,0);
  $('#finance-cards').innerHTML = `
    <div class="fin-card"><div class="f-label">Total Omzet</div><div class="f-val green">${rp(omzet)}</div></div>
    <div class="fin-card"><div class="f-label">Total Pengeluaran</div><div class="f-val red">${rp(pengeluaran)}</div></div>
    <div class="fin-card"><div class="f-label">Saldo Bersih</div><div class="f-val ${omzet-pengeluaran+pemasukanLain>=0?'green':'red'}">${rp(omzet-pengeluaran+pemasukanLain)}</div></div>`;
  const rows = expenses.slice().sort((a,b)=>b.id-a.id).map(e => `
    <tr>
      <td>${e.tanggal}</td>
      <td>${esc(e.desc)}</td>
      <td>${rp(e.amount)}</td>
      <td><span class="tx-type ${e.type}">${e.type==='keluar'?'Keluar':'Masuk'}</span></td>
      <td><div class="aksi"><button class="del-exp" data-id="${e.id}">Hapus</button></div></td>
    </tr>`).join('');
  $('#expense-table tbody').innerHTML = rows || '<tr><td colspan="5" style="color:var(--muted)">Belum ada catatan.</td></tr>';
}

let editExpId = null;
function openExpenseModal(e){
  editExpId = e ? e.id : null;
  $('#expense-modal-title').textContent = e ? 'Edit Catatan' : 'Tambah Pengeluaran';
  $('#e-type').value = e ? e.type : 'keluar';
  $('#e-desc').value = e ? e.desc : '';
  $('#e-amount').value = e ? e.amount : '';
  $('#modal-expense').classList.add('open');
  setTimeout(()=>$('#e-desc').focus(), 50);
}
function saveExpense(){
  const desc = $('#e-desc').value.trim();
  const amount = parseInt($('#e-amount').value, 10);
  const type = $('#e-type').value;
  if(!desc){ toast('Keterangan wajib diisi', 'err'); return; }
  if(isNaN(amount) || amount <= 0){ toast('Jumlah tidak valid', 'err'); return; }
  if(editExpId){
    const e = expenses.find(x=>x.id===editExpId);
    Object.assign(e, {desc, amount, type});
  } else {
    expenses.push({id: expenses.length ? Math.max(...expenses.map(x=>x.id))+1 : 1,
      tanggal: new Date().toISOString().slice(0,10), desc, amount, type});
  }
  saveAll(); $('#modal-expense').classList.remove('open');
  renderFinance(); renderLaporan(); toast('Catatan tersimpan', 'ok');
}
function deleteExpense(id){
  expenses = expenses.filter(x=>x.id!==id);
  saveAll(); renderFinance(); renderLaporan(); toast('Catatan dihapus', 'ok');
}

function renderAdminTx(){
  const d = $('#admin-date').value;
  const list = txs.filter(t=>!d || t.tanggal===d).sort((a,b)=>b.id-a.id);
  $('#admin-tx-table tbody').innerHTML = list.map(t => `
    <tr>
      <td>#${String(t.id).padStart(5,'0')}</td>
      <td>${t.tanggal} ${t.jam}</td>
      <td>${t.lines.map(l=>`${esc(l.nama)} ×${l.qty}`).join(', ')}</td>
      <td>${rp(t.total)}</td>
      <td>${rp(t.bayar)}</td>
      <td>${rp(t.kembali)}</td>
      <td><div class="aksi"><button class="view-tx" data-id="${t.id}">Struk</button></div></td>
    </tr>`).join('') || '<tr><td colspan="7" style="color:var(--muted)">Belum ada transaksi.</td></tr>';
}

// ---------- cart actions ----------
function addToCart(id){
  const p = products.find(x => x.id === id);
  if(!p) return;
  const line = cart.find(c => c.id === id);
  const cur = line ? line.qty : 0;
  if(cur + 1 > p.stok){ toast(`Stok ${p.nama} tinggal ${p.stok}`, 'err'); return; }
  line ? line.qty++ : cart.push({id, qty:1});
  persistRender();
}
function cartAct(act, id){
  const line = cart.find(c => c.id === id);
  if(!line) return;
  const p = products.find(x => x.id === id);
  if(act === 'plus'){
    if(line.qty + 1 > p.stok){ toast(`Stok ${p.nama} tinggal ${p.stok}`, 'err'); return; }
    line.qty++;
  } else if(act === 'minus'){
    line.qty--;
    if(line.qty <= 0) cart = cart.filter(c => c.id !== id);
  } else if(act === 'del'){
    cart = cart.filter(c => c.id !== id);
  }
  persistRender();
}
function persistRender(){ saveAll(); renderCart(); renderProducts(); }

// ---------- pembayaran ----------
let payTotal = 0;
function openPay(){
  const {total} = calc();
  if(!calc().lines.length) return;
  payTotal = total;
  $('#pay-total').textContent = rp(total);
  $('#pay-amount').value = '';
  $('#pay-kembali').textContent = 'Rp 0';
  $('#modal-pay').classList.add('open');
  setTimeout(()=>$('#pay-amount').focus(), 50);
}
function updateKembali(){
  const v = parseInt($('#pay-amount').value, 10);
  const k = isNaN(v) ? 0 : v - payTotal;
  const el = $('#pay-kembali');
  el.textContent = rp(Math.max(k,0));
  el.style.color = k < 0 ? 'var(--red)' : 'var(--green)';
}
function confirmPay(){
  const v = parseInt($('#pay-amount').value, 10);
  if(isNaN(v) || v < 0){ toast('Masukkan uang diterima yang valid', 'err'); return; }
  if(v < payTotal){ toast('Uang diterima kurang dari total', 'err'); return; }
  // commit: kurangi stok + simpan transaksi
  const {lines, subtotal, diskon, pajak} = calc();
  const now = new Date();
  const tx = {
    id: (txs.length ? Math.max(...txs.map(t=>t.id)) : 0) + 1,
    tanggal: now.toISOString().slice(0,10),
    jam: now.toLocaleTimeString('id-ID', {hour:'2-digit',minute:'2-digit',second:'2-digit'}),
    lines: lines.map(l => ({id:l.id, nama:l.product.nama, harga:l.product.harga, qty:l.qty})),
    subtotal, diskon, pajak, total: payTotal,
    bayar: v, kembali: v - payTotal,
  };
  lines.forEach(l => { const p = products.find(x=>x.id===l.id); if(p) p.stok -= l.qty; });
  txs.push(tx);
  cart = []; diskonVal = 0; $('#diskon-val').value = 0;
  saveAll();
  $('#modal-pay').classList.remove('open');
  renderAll();
  showStruk(tx);
  toast('Transaksi #' + String(tx.id).padStart(5,'0') + ' sukses', 'ok');
}

// ---------- struk ----------
function showStruk(tx){
  const rows = tx.lines.map(l =>
    `<tr><td>${esc(l.nama)}<br><small>&nbsp;&nbsp;${l.qty} × ${rp(l.harga)}</small></td><td>${rp(l.harga*l.qty)}</td></tr>`).join('');
  $('#struk-content').innerHTML = `
    <div class="struk-head"><h4>KasirKu</h4><small>Terima kasih telah berbelanja</small></div>
    <div>#${String(tx.id).padStart(5,'0')} · ${tx.tanggal} ${tx.jam}</div>
    <table>${rows}</table>
    <div class="struk-total">
      <table>
        <tr><td>Subtotal</td><td>${rp(tx.subtotal)}</td></tr>
        <tr><td>Diskon</td><td>− ${rp(tx.diskon)}</td></tr>
        <tr><td>PPN 11%</td><td>${rp(tx.pajak)}</td></tr>
        <tr><td>Total</td><td>${rp(tx.total)}</td></tr>
        <tr><td>Bayar</td><td>${rp(tx.bayar)}</td></tr>
        <tr><td>Kembali</td><td>${rp(tx.kembali)}</td></tr>
      </table>
    </div>
    <div class="struk-foot">=== Barang yang sudah dibeli tidak dapat dikembalikan ===</div>`;
  $('#modal-struk').classList.add('open');
}

// ---------- produk CRUD ----------
let editId = null;
function openProductModal(p){
  editId = p ? p.id : null;
  $('#product-modal-title').textContent = p ? 'Edit Produk' : 'Tambah Produk';
  $('#p-nama').value = p ? p.nama : '';
  $('#p-kategori').value = p ? p.kategori : '';
  $('#p-harga').value = p ? p.harga : '';
  $('#p-stok').value = p ? p.stok : '';
  $('#modal-product').classList.add('open');
  setTimeout(()=>$('#p-nama').focus(), 50);
}
function saveProduct(){
  const nama = $('#p-nama').value.trim();
  const kategori = $('#p-kategori').value.trim() || 'Lainnya';
  const harga = parseInt($('#p-harga').value, 10);
  const stok = parseInt($('#p-stok').value, 10);
  if(!nama){ toast('Nama produk wajib diisi', 'err'); return; }
  if(isNaN(harga) || harga < 0){ toast('Harga tidak valid', 'err'); return; }
  if(isNaN(stok) || stok < 0){ toast('Stok tidak valid', 'err'); return; }
  if(editId){
    const p = products.find(x=>x.id===editId);
    Object.assign(p, {nama, kategori, harga, stok, aktif: p.aktif === false ? false : true});
    // buang dari cart jika stok berkurang di bawah qty cart
    const c = cart.find(c=>c.id===editId);
    if(c && c.qty > stok) c.qty = stok;
    cart = cart.filter(c => c.qty > 0 && products.some(x=>x.id===c.id));
  } else {
    products.push({id: products.length ? Math.max(...products.map(x=>x.id))+1 : 1, nama, kategori, harga, stok});
  }
  saveAll(); $('#modal-product').classList.remove('open');
  renderAll(); toast('Produk tersimpan', 'ok');
}
function deleteProduct(id){
  const p = products.find(x=>x.id===id);
  if(!p) return;
  if(!confirm(`Hapus produk "${p.nama}"?`)) return;
  products = products.filter(x=>x.id!==id);
  cart = cart.filter(c=>c.id!==id);   // cart bersih otomatis
  saveAll(); renderAll(); toast('Produk dihapus', 'ok');
}

// ---------- tabs ----------
function switchView(name){
  $$('.tab').forEach(t => t.classList.toggle('active', t.dataset.view === name));
  $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-'+name));
  if(name === 'riwayat') renderRiwayat();
  if(name === 'laporan') renderLaporan();
  if(name === 'admin'){ renderProdukTable(); renderFinance(); renderAdminTx(); }
}
function renderAll(){ renderProducts(); renderCart(); renderLaporan(); renderProdukTable(); }

// ---------- toast ----------
let toastTimer;
function toast(msg, type){
  const t = $('#toast');
  t.textContent = msg;
  t.className = 'toast show ' + (type||'');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>t.classList.remove('show'), 2200);
}

// ---------- clock ----------
function tick(){
  const n = new Date();
  $('#clock').textContent = n.toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'})
    + ' · ' + n.toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
}

// ---------- events ----------
document.addEventListener('click', e => {
  const card = e.target.closest('.product-card');
  if(card && !card.classList.contains('out')) addToCart(+card.dataset.id);

  const sb = e.target.closest('[data-act="stok-minus"],[data-act="stok-plus"]');
  if(sb){
    const p = products.find(x=>x.id===+sb.dataset.id);
    if(sb.dataset.act==='stok-plus') p.stok++;
    else if(p.stok>0) p.stok--;
    saveAll(); renderProdukTable(); renderProducts(); renderLaporan();
  }
  const tg = e.target.closest('[data-act="toggle"]');
  if(tg){
    const p = products.find(x=>x.id===+tg.dataset.id);
    p.aktif = p.aktif === false ? true : false;
    saveAll(); renderProdukTable(); renderProducts();
    toast(p.aktif===false ? 'Menu dinonaktifkan' : 'Menu diaktifkan', 'ok');
  }
  const de = e.target.closest('.del-exp');
  if(de) deleteExpense(+de.dataset.id);
  const vt = e.target.closest('.view-tx');
  if(vt){ const tx = txs.find(x=>x.id===+vt.dataset.id); if(tx) showStruk(tx); }

  const cb = e.target.closest('[data-act]');
  if(cb && !sb && !tg) cartAct(cb.dataset.act, +cb.dataset.id);

  const t = e.target.closest('.tab');
  if(t) switchView(t.dataset.view);

  const rw = e.target.closest('.riwayat-item');
  if(rw){ const tx = txs.find(x=>x.id===+rw.dataset.id); if(tx) showStruk(tx); }

  const ed = e.target.closest('.edit');
  if(ed) openProductModal(products.find(x=>x.id===+ed.dataset.id));

  const dl = e.target.closest('.del');
  if(dl) deleteProduct(+dl.dataset.id);

  const cash = e.target.closest('[data-cash]');
  if(cash){
    $('#pay-amount').value = cash.dataset.cash === 'exact' ? payTotal : cash.dataset.cash;
    updateKembali();
  }
});
$('#search').addEventListener('input', renderProducts);
$('#diskon-type').addEventListener('change', e => { diskonType = e.target.value; persistRender(); });
$('#diskon-val').addEventListener('input', e => {
  const v = parseInt(e.target.value,10);
  diskonVal = isNaN(v) || v < 0 ? 0 : v;
  if(diskonType==='persen' && diskonVal>100){ diskonVal=100; e.target.value=100; }
  persistRender();
});
$('#clear-cart').addEventListener('click', () => {
  if(cart.length && confirm('Kosongkan keranjang?')){ cart=[]; persistRender(); }
});
$('#btn-pay').addEventListener('click', openPay);
$('#btn-add-product').addEventListener('click', ()=>openProductModal(null));
$('#btn-add-expense').addEventListener('click', ()=>openExpenseModal(null));
$('#e-cancel').addEventListener('click', ()=>$('#modal-expense').classList.remove('open'));
$('#e-save').addEventListener('click', saveExpense);
$('#admin-date').addEventListener('change', renderAdminTx);
$('#pay-cancel').addEventListener('click', ()=>$('#modal-pay').classList.remove('open'));
$('#pay-confirm').addEventListener('click', confirmPay);
$('#pay-amount').addEventListener('input', updateKembali);
$('#p-cancel').addEventListener('click', ()=>$('#modal-product').classList.remove('open'));
$('#p-save').addEventListener('click', saveProduct);
$('#struk-close').addEventListener('click', ()=>$('#modal-struk').classList.remove('open'));
$('#struk-print').addEventListener('click', ()=>window.print());
$('#riwayat-date').addEventListener('change', renderRiwayat);
document.addEventListener('keydown', e => {
  if(e.key === 'Escape') $$('.modal.open').forEach(m=>m.classList.remove('open'));
});
// restore diskon UI
$('#diskon-type').value = diskonType;
$('#diskon-val').value = diskonVal;
$('#riwayat-date').value = new Date().toISOString().slice(0,10);
renderAll(); tick(); setInterval(tick, 1000);
