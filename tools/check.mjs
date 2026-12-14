import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';
const root = resolve('src/main/resources/static');
let checks = 0;
function verify(label, callback) { callback(); checks++; console.log('✓ ' + label); }
const memory = new Map();
const context = vm.createContext({ window: {}, URL, URLSearchParams, Intl, Date, Math, Number, String, Object, Array, Set, console, localStorage: { getItem: key => memory.get(key) || null, setItem: (key, value) => memory.set(key, value) }, location: { href: 'http://localhost/admin/dashboard', search: '' }, document: { body: { dataset: { root: '/', routing: 'controller', role: 'admin', page: 'dashboard' }, classList: { add() {}, remove() {} } } } });
vm.runInContext(await readFile(resolve('tools/fixtures/frontend-v1.js'), 'utf8'), context);
context.window.SalonBootstrap = context.window.Salon.seed(); context.window.SalonBootstrap.revision = 0;
context.window.SalonBootstrap.currentUser = { id: 'TEST-ADMIN', role: 'admin', personId: '' };
for (const file of ['data', 'ui', 'shared', 'customer', 'employee', 'admin', 'reports', 'public']) vm.runInContext(await readFile(resolve(root, 'js', file + '.js'), 'utf8'), context, { filename: file + '.js' });
const S = context.window.Salon;
verify('Demo kayıtları ilişkili, kimlikleri benzersiz ve durum adları tutarlı', () => {
  for (const collection of ['customers', 'employees', 'services', 'appointments', 'products', 'campaigns', 'payments']) assert.equal(new Set(S.db[collection].map(x => x.id)).size, S.db[collection].length);
  for (const a of S.db.appointments) { assert(S.find('customers', a.customerId)); assert(S.find('employees', a.employeeId)); assert(S.find('services', a.serviceId)); assert(S.statuses.includes(a.status)); }
  for (const p of S.db.payments) assert(S.find('appointments', p.appointmentId));
});
verify('Demo ziyaretleri kayıt tarihinden sonra ve açık günlerde oluşturulur', () => {
  for (const a of S.db.appointments) {
    assert(a.date >= S.find('customers', a.customerId).joined);
    if (a.status !== 'İptal Edildi') assert.notEqual(new Date(a.date + 'T12:00').getDay(), 0);
    assert(a.created <= a.date);
  }
});
verify('Telefon deseni Unicode v kipinde harfli ve kısa girdileri reddeder', () => {
  const pattern = new RegExp('^(?:' + S.phonePattern + ')$', 'v');
  assert(pattern.test('0532 123 45 67'));
  assert(pattern.test('+90 (532) 123-4567'));
  assert(!pattern.test('abcdefghijk'));
  assert(!pattern.test('123'));
});
verify('Çalışan hizmet kartı müşteriye ait randevu ve favori işlemlerini göstermez', () => {
  const role = S.role; S.role = 'employee';
  const card = S.serviceCard(S.db.services[0]);
  assert(!card.includes('data-action="favorite-service"'));
  assert(!card.includes('/pages/customer/booking.html'));
  S.role = role;
});
verify('Controller bağlantıları, sorgu / bölüm parametreleri ve uygulama kökü korunur', () => {
  const base = S.base, dataset = context.document.body.dataset;
  delete dataset.routing;
  assert.equal(S.route('customer', 'booking'), new URL('pages/customer/booking.html', base).href);
  dataset.routing = 'controller';
  for (const prefix of ['/', '/salon/']) {
    S.base = new URL(prefix, 'http://localhost');
    assert.equal(S.route('customer', 'appointment-detail', 'id=RND-2026-00123'), 'http://localhost' + prefix + 'customer/appointment-detail?id=RND-2026-00123');
    assert.equal(S.route('employee', 'calendar'), 'http://localhost' + prefix + 'employee/calendar');
    assert.equal(S.route('admin', 'reports'), 'http://localhost' + prefix + 'admin/reports');
    assert.equal(S.url('index.html#hizmetler'), 'http://localhost' + prefix + '#hizmetler');
    assert.equal(S.url('login.html'), 'http://localhost' + prefix + 'login');
    assert.equal(S.url('register.html'), 'http://localhost' + prefix + 'register');
    assert.equal(S.url('images/facial.jpg'), 'http://localhost' + prefix + 'images/facial.jpg');
  }
  S.base = base;
  assert.equal(S.url('login.html'), new URL('login', base).href);
});
verify('Tamamlanan işlemler aktif randevu sayılmaz', () => {
  for (const status of ['İşlem Tamamlandı', 'Tamamlandı', 'İptal Edildi']) assert.equal(S.isActive({ status }), false);
  assert.equal(S.isActive({ status: 'Onaylandı' }), true);
});
let day = S.dateISO(10); while (new Date(day + 'T12:00').getDay() === 0) { const d = new Date(day + 'T12:00'); d.setDate(d.getDate() + 1); day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
const fixture = { id: 'TEST-BOOKING', employeeId: 'U001', serviceId: 'H001', customerId: 'M001', date: day, time: '10:00', duration: 60, price: 1500, status: 'Onaylandı' };
S.db.appointments.push(fixture);
verify('Saat çakışmaları ve bitiş sınırı kontrolü', () => {
  assert.equal(S.available('U001', day, '09:30', 60), false);
  assert.equal(S.available('U001', day, '10:30', 60), false);
  assert.equal(S.available('U001', day, '09:00', 60), true);
  assert.equal(S.available('U001', day, '11:00', 60), true);
  assert.equal(S.available('U002', day, '10:00', 60), true);
  assert.equal(S.available('U001', day, '18:30', 60), false);
  assert.equal(S.available('U001', day, '10:00', 60, fixture.id), true);
});
verify('Geçmiş tarihler, pazar ve hatalı girdiler engellenir', () => {
  assert.equal(S.available('U001', S.dateISO(-1), '10:00', 60), false);
  assert.equal(S.available('U001', '2027-01-03', '10:00', 60), false);
  assert.equal(S.available('U001', 'hatalı', '10:00', 60), false);
  assert.equal(S.available('U001', day, 'hatalı', 60), false);
  assert.equal(S.available('U001', day, '10:00', -1), false);
  assert.equal(S.available('yok', day, '10:00', 60), false);
  assert.equal(S.available('U001', '2027-02-31', '10:00', 60), false);
  assert.equal(S.available('U001', '2027-02-03', '10:99', 60), false);
});
verify('Kampanya kapsamı, tarihleri ve indirim tutarı doğrulanır', () => {
  assert.equal(S.discountFor('ISILTI15', 'H001', S.dateISO()), 225);
  assert.equal(S.discountFor('BAKIM100', 'H002', S.dateISO()), 100);
  assert.equal(S.discountFor('ISILTI15', 'H002', S.dateISO()), 0);
  assert.equal(S.discountFor('YAZ20', 'H004', S.dateISO()), 0);
  assert.equal(S.discountFor('ISILTI15', 'H001', S.dateISO(90)), 0);
});
verify('Tarih değişikliğinde geçersizleşen kampanya fiyatı yeniden hesaplanır', () => {
  const appointment = { serviceId: 'H001', price: 1275, discount: 225, code: 'ISILTI15' };
  assert.equal(S.appointmentPriceAt(appointment, S.dateISO()).price, 1275);
  assert.equal(S.appointmentPriceAt(appointment, S.dateISO(90)).price, 1500);
  assert.equal(S.appointmentPriceAt(appointment, S.dateISO(90)).discount, 0);
  const fixed = { ...appointment, code: 'ESKI', date: S.dateISO() };
  assert.equal(S.appointmentPriceAt(fixed, fixed.date).price, 1275);
  assert.equal(S.discountFor('ISILTI15', 'H001', S.dateISO(), 10.10), 1.52);
});
verify('Durum değişikliği ödeme üretmez; ödemeyi sunucu yönetir', () => {
  const count = S.db.payments.length;
  S.setStatus(fixture, 'Tamamlandı'); S.setStatus(fixture, 'Tamamlandı');
  assert.equal(fixture.status, 'Tamamlandı');
  S.setStatus(fixture, 'İptal Edildi');
  assert.equal(S.available('U001', day, '10:00', 60), true);
  assert.equal(S.db.payments.length, count);
});
{
  let posted;
  S.toast = () => {}; S.refresh = () => {};
  context.fetch = async (url, options) => {
    posted = { url: url.href, body: JSON.parse(options.body) };
    return { ok: true, json: async () => JSON.parse(JSON.stringify({ ...S.db, revision: S.db.revision + 1 })) };
  };
  S.db.products[0].stock += 10;
  assert.equal(await S.save(), true);
  verify('Değişiklikler controller API uçlarına gönderilir; localStorage ve şifre kullanılmaz', () => {
    assert.equal(posted.url, 'http://localhost/api/changes');
    assert.equal(posted.body.revision, 0);
    assert(posted.body.changes.some(c => c.collection === 'products' && c.operation === 'upsert'));
    assert(!/password|şifre|repeatPassword/i.test(JSON.stringify(posted.body)));
    assert.equal(memory.size, 0);
  });
  const stock = S.db.products[0].stock;
  context.fetch = async () => ({ ok: false, status: 400, json: async () => ({ message: 'Reddedildi' }) });
  S.db.products[0].stock = -1;
  assert.equal(await S.save(), false);
  verify('Sunucunun reddettiği değişiklik geri alınır', () => assert.equal(S.db.products[0].stock, stock));
}
verify('Dinamik metinler HTML olarak kaçışlanır', () => { assert.equal(S.escape('<img src=x onerror="alert(1)">'), '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;'); });
verify('Raporlar demo kayıtlardan tutarlı hesaplanır', () => {
  const a = S.analytics(); assert.equal(a.appointments.length, S.db.appointments.length); assert.equal(a.revenue, S.db.payments.filter(p => p.status === 'Ödendi').reduce((sum, p) => sum + p.amount, 0));
  assert(S.analytics('2099-01-01', '2099-12-31').appointments.length === 0);
});
async function files(path) { const result = []; for (const entry of await readdir(path, { withFileTypes: true })) result.push(...(entry.isDirectory() ? await files(resolve(path, entry.name)) : [resolve(path, entry.name)])); return result; }
const templateRoot = resolve('src/main/resources/templates');
const all = await files(root), htmlFiles = (await files(templateRoot)).filter(file =>
  dirname(file) === templateRoot && file.endsWith('.html') && !['initial', 'footer', 'randevular', 'randevu-ekle', 'randevu-guncelle'].some(name => file === resolve(templateRoot, name + '.html')));
for (const file of htmlFiles) {
  const html = await readFile(file, 'utf8'); assert(html.includes('lang="tr"')); assert(html.includes('id="app"'));
  assert(html.includes('window.SalonBootstrap'));
  for (const [, asset] of html.matchAll(/(?<![:\w-])(?:src|href)="([^"]+)"/g)) {
    if (/^(https?:|#)/.test(asset)) continue;
    const info = await stat(asset.startsWith('/') ? resolve(root, asset.slice(1)) : resolve(dirname(file), asset)); assert(info.isFile()); assert(info.size > 0);
  }
}
verify('34 Thymeleaf sayfasının yerel CSS, JS, ikon ve görsel bağlantıları geçerli', () => assert.equal(htmlFiles.length, 34));
for (const file of all.filter(file => file.endsWith('.js') && !file.includes('vendor'))) execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
verify('Tüm uygulama JavaScript dosyalarının sözdizimi geçerli', () => {});
for (const asset of ['vendor/bootstrap/bootstrap.min.css', 'vendor/bootstrap/bootstrap.bundle.min.js', 'vendor/icons/bootstrap-icons.min.css', 'vendor/icons/fonts/bootstrap-icons.woff2', 'vendor/chart/chart.umd.js', ...['facial','manicure','hair','makeup','massage','ece','derya','merve','selin'].map(name => 'images/' + name + '.jpg')]) assert((await stat(resolve(root, asset))).size > 100);
console.log(`\n${checks} kontrol geçti. ${htmlFiles.length} sayfa hazır.`);
