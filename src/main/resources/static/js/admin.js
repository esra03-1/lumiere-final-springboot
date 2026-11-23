(function (S) {
  'use strict';
  const activeOptions = ['Aktif', 'Pasif'];
  const serviceOptions = () => S.db.services.map(s => [s.id, s.name]);
  const expertOptions = () => S.db.employees.map(e => [e.id, e.name]);
  S.schemas = {
    customers: { title: 'Müşteri Yönetimi', singular: 'Müşteri', prefix: 'M', subtitle: 'Her müşterinizi tanıyın, kişisel bir deneyim sunun.', fields: [
      { key: 'name', label: 'Ad Soyad' }, { key: 'email', label: 'E-posta', type: 'email' }, { key: 'phone', label: 'Telefon', type: 'tel' }, { key: 'joined', label: 'Kayıt tarihi', type: 'date' }, { key: 'status', label: 'Durum', type: 'select', options: activeOptions }
    ], headers: ['ID', 'Ad Soyad', 'İletişim', 'Toplam Randevu', 'Son Randevu', 'Kayıt Tarihi', 'Durum', 'İşlem'], row: c => { const list = S.db.appointments.filter(a => a.customerId === c.id), recent = S.sorted(list).reverse()[0]; return [S.e(c.id), `<div class="name-cell">${S.avatar(c.name)}<strong>${S.e(c.name)}</strong></div>`, `${S.e(c.email)}<br><small class="text-muted">${S.e(c.phone)}</small>`, list.length, S.shortDate(recent?.date), S.shortDate(c.joined), S.badge(c.status)]; } },
    employees: { title: 'Çalışan / Uzman Yönetimi', singular: 'Çalışan', prefix: 'U', subtitle: 'Güzelliğe dokunan ekibinizi ve uzmanlıklarını yönetin.', fields: [
      { key: 'name', label: 'Ad Soyad' }, { key: 'specialty', label: 'Uzmanlık alanı' }, { key: 'phone', label: 'Telefon', type: 'tel' }, { key: 'email', label: 'E-posta', type: 'email' }, { key: 'categories', label: 'Uzmanlık kategorileri', type: 'multi', options: S.categories }, { key: 'days', label: 'Çalışma günleri' }, { key: 'bio', label: 'Kısa tanıtım', type: 'textarea', wide: true }, { key: 'status', label: 'Durum', type: 'select', options: activeOptions }
    ], headers: ['Çalışan', 'Uzmanlık Alanı', 'İletişim', 'Çalışma Günleri', 'Aktif Randevu', 'Tamamlanan', 'Durum', 'İşlem'], row: e => [
      `<div class="name-cell">${S.avatar(e.name, e.image)}<strong>${S.e(e.name)}</strong></div>`, S.e(e.specialty), `${S.e(e.phone)}<br><small class="text-muted">${S.e(e.email)}</small>`, S.e(e.days), S.db.appointments.filter(a => a.employeeId === e.id && S.isActive(a)).length, S.db.appointments.filter(a => a.employeeId === e.id && S.isFinished(a)).length, S.badge(e.status)
    ] },
    services: { title: 'Hizmet Yönetimi', singular: 'Hizmet', prefix: 'H', subtitle: 'Bakım menünüzü, süreleri ve hizmet bedellerini düzenleyin.', fields: [
      { key: 'name', label: 'Hizmet adı' }, { key: 'category', label: 'Kategori', type: 'select', options: S.categories }, { key: 'duration', label: 'Süre (dakika)', type: 'number', min: 15, max: 480, step: 15 }, { key: 'price', label: 'Ücret (TL)', type: 'number', step: '0.01' }, { key: 'experts', label: 'Atanabilir uzmanlar', type: 'multi', options: expertOptions, hint: 'Birden fazla seçim için Ctrl / Command tuşunu kullanın.' }, { key: 'status', label: 'Durum', type: 'select', options: activeOptions }, { key: 'description', label: 'Açıklama', type: 'textarea', wide: true }
    ], headers: ['Hizmet Kodu', 'Hizmet Adı', 'Kategori', 'Süre', 'Ücret', 'Atanabilir Uzmanlar', 'Durum', 'İşlem'], row: s => [S.e(s.id), `<div class="name-cell">${S.image(s.image, s.name, 'avatar')}<strong>${S.e(s.name)}</strong></div>`, S.e(s.category), `${s.duration} dk`, S.money(s.price), s.experts.map(id => S.e(S.find('employees', id)?.name || '—')).join('<br>'), S.badge(s.status)] },
    products: { title: 'Ürün / Stok Yönetimi', singular: 'Ürün', prefix: 'P', subtitle: 'Bakım ürünlerinizi takip edin, ihtiyaçları zamanında fark edin.', fields: [
      { key: 'name', label: 'Ürün adı' }, { key: 'category', label: 'Kategori' }, { key: 'brand', label: 'Marka' }, { key: 'stock', label: 'Mevcut stok', type: 'number' }, { key: 'minimum', label: 'Minimum stok', type: 'number' }, { key: 'price', label: 'Birim fiyat (TL)', type: 'number', step: '0.01' }, { key: 'expiry', label: 'Son kullanma tarihi', type: 'date' }, { key: 'status', label: 'Durum', type: 'select', options: activeOptions }
    ], headers: ['Ürün Kodu', 'Ürün Adı', 'Kategori / Marka', 'Mevcut Stok', 'Minimum', 'Birim Fiyat', 'Son Kullanma', 'Durum', 'İşlem'], row: p => [S.e(p.id), `<strong>${S.e(p.name)}</strong>`, `${S.e(p.category)}<br><small class="text-muted">${S.e(p.brand)}</small>`, `<strong class="${p.stock <= p.minimum ? 'text-danger-soft' : ''}">${p.stock}</strong> adet`, p.minimum, S.money(p.price), S.date(p.expiry), `${S.badge(p.status)}${p.stock <= p.minimum ? '<br><span class="badge status-cancel mt-1">Kritik Stok</span>' : ''}${p.expiry < S.dateISO() ? '<br><span class="badge status-cancel mt-1">Süresi Dolmuş</span>' : ''}`] },
    campaigns: { title: 'Kampanyalar', singular: 'Kampanya', prefix: 'K', subtitle: 'Müşterilerinize küçük ayrıcalıklar, güzel bakım fırsatları sunun.', fields: [
      { key: 'name', label: 'Kampanya adı' }, { key: 'code', label: 'İndirim kodu' }, { key: 'type', label: 'İndirim türü', type: 'select', options: ['Yüzde', 'Tutar'] }, { key: 'value', label: 'İndirim oranı veya tutarı', type: 'number', min: 1, step: '0.01' }, { key: 'services', label: 'İlgili hizmetler', type: 'multi', options: serviceOptions }, { key: 'status', label: 'Durum', type: 'select', options: activeOptions }, { key: 'start', label: 'Başlangıç tarihi', type: 'date' }, { key: 'end', label: 'Bitiş tarihi', type: 'date' }, { key: 'description', label: 'Açıklama', type: 'textarea', wide: true }
    ] }
  };
  S.entityView = function (collection) {
    const schema = S.schemas[collection];
    document.getElementById('view').innerHTML = S.heading(schema.title, schema.subtitle, `<button class="btn btn-primary" data-action="entity-new" data-collection="${collection}">${S.icon('plus-lg')} ${collection === 'customers' ? 'Müşteri Ekle' : 'Yeni ' + schema.singular}</button>`) + `${collection === 'products' ? `<div class="alert border mb-4" style="background:#fbf1e6;color:#a78358">${S.icon('exclamation-circle')} <strong>${S.db.products.filter(p => p.stock <= p.minimum).length} ürün kritik stok seviyesinde.</strong> Stok Ekle butonuyla envanteri güncelleyebilirsiniz.</div>` : ''}<div class="panel"><div class="table-tools">${S.search(schema.singular + ' adı veya kodu ara...')}${S.select('entity-status', 'Tüm durumlar', collection === 'products' ? [...activeOptions, 'Kritik Stok'] : collection === 'campaigns' ? [...activeOptions, 'Süresi Dolmuş', 'Planlandı'] : activeOptions)}</div><div id="entity-content"></div></div>`;
    const update = () => {
      const search = document.getElementById('search').value, filter = document.getElementById('entity-status').value;
      const items = S.db[collection].filter(item => S.match(Object.values(item).flat().join(' '), search) && (!filter || (filter === 'Kritik Stok' ? item.stock <= item.minimum : filter === 'Süresi Dolmuş' ? item.end < S.dateISO() : filter === 'Planlandı' ? item.start > S.dateISO() : item.status === filter)));
      const controls = item => `<div class="table-actions">${S.iconButton('entity-detail', item.id, 'eye', 'Görüntüle', `data-collection="${collection}"`)}${['customers', 'employees'].includes(collection) ? S.iconButton('account-access', item.id, 'key', 'Hesap Erişimi', `data-collection="${collection}"`) : ''}${collection === 'products' ? S.iconButton('add-stock', item.id, 'box-seam', 'Stok Ekle') : ''}${S.iconButton('entity-edit', item.id, 'pencil', 'Düzenle', `data-collection="${collection}"`)}${S.iconButton('entity-toggle', item.id, item.status === 'Aktif' ? 'toggle-on' : 'toggle-off', 'Aktif / Pasif', `data-collection="${collection}"`)}${S.iconButton('delete', item.id, 'trash3', 'Sil', `data-collection="${collection}"`)}</div>`;
      if (collection === 'campaigns') {
        document.getElementById('entity-content').innerHTML = `<div class="row g-3">${items.length ? items.map(c => { const expired = c.end < S.dateISO(), planned = c.start > S.dateISO(); return `<div class="col-md-6 col-xl-4"><article class="campaign-card ${expired ? 'expired' : ''}"><div class="d-flex justify-content-between"><span class="eyebrow">ÖZEL BİR AYRICALIK</span>${S.badge(expired ? 'Süresi Dolmuş' : planned ? 'Planlandı' : c.status)}</div><div class="campaign-discount">${c.type === 'Yüzde' ? '%' + c.value : S.money(c.value)}</div><h3>${S.e(c.name)}</h3><p class="note">${S.e(c.description)}</p><span class="promo-code">${S.e(c.code)}</span><p class="note mt-3">${S.shortDate(c.start)} – ${S.shortDate(c.end)}</p><div class="campaign-badges mb-3">${c.services.map(id => `<span class="tag">${S.e(S.find('services', id)?.name || '—')}</span>`).join('')}</div>${controls(c)}</article></div>`; }).join('') : S.empty('Kampanya bulunamadı.')}</div>`;
      } else document.getElementById('entity-content').innerHTML = S.table(schema.headers, items.map(item => `<tr>${schema.row(item).map(value => `<td>${value}</td>`).join('')}<td>${controls(item)}</td></tr>`));
    };
    S.onFilters('#search,#entity-status', update); S.refreshTable = update; update();
  };
  S.entityModal = function (collection, id = '') {
    const schema = S.schemas[collection], item = S.find(collection, id), defaults = { status: 'Aktif', joined: S.dateISO(), start: S.dateISO(), end: S.dateISO(30), days: 'Pazartesi – Cumartesi', stock: 0, minimum: 5, duration: 60, price: 0 };
    S.modal((item ? 'Düzenle: ' : 'Yeni ') + schema.singular, `<div class="row g-3">${schema.fields.map(field => S.field(field, item?.[field.key] ?? defaults[field.key] ?? '')).join('')}</div>`, async fd => {
      const values = S.formValues(fd, schema.fields);
      if (schema.fields.some(f => f.required !== false && typeof values[f.key] === 'string' && !values[f.key])) { S.toast('Lütfen zorunlu alanları doldurun.', true); return false; }
      if (values.email && S.db[collection].some(x => x.id !== id && x.email.toLowerCase() === values.email.toLowerCase())) { S.toast('Bu e-posta adresi zaten kayıtlı.', true); return false; }
      if (collection === 'campaigns') {
        values.code = values.code.toLocaleUpperCase('tr-TR').replace(/\s/g, '');
        if (values.end < values.start || (values.type === 'Yüzde' && values.value > 100) || S.db.campaigns.some(c => c.id !== id && c.code === values.code)) { S.toast('Tarih aralığını, benzersiz kodu ve indirim oranını kontrol edin.', true); return false; }
      }
      if (item) Object.assign(item, values); else S.db[collection].push({ id: S.uid(schema.prefix), ...(['services', 'employees'].includes(collection) ? { image: collection === 'services' ? 'facial.jpg' : '' } : {}), ...values });
      if (item && ((collection === 'customers' && id === S.customerId) || (collection === 'employees' && id === S.employeeId))) {
        const profile = S.db.profiles[collection === 'customers' ? 'customer' : 'employee'];
        const parts = item.name.trim().split(/\s+/);
        Object.assign(profile, { firstName: parts.slice(0, -1).join(' ') || parts[0], lastName: parts.length > 1 ? parts.at(-1) : '', email: item.email, phone: item.phone });
      }
      if (!await S.save()) return false; S.render(); S.toast(schema.singular + (item ? ' başarıyla güncellendi.' : ' kaydı oluşturuldu.'));
    }, 'Kaydet', true);
  };
  S.entityDetail = function (collection, id) {
    const schema = S.schemas[collection], item = S.find(collection, id); if (!item) return;
    S.modal(schema.singular + ' Detayı', `<p class="eyebrow">${S.e(item.id)}</p><dl class="detail-info">${schema.fields.map(field => { let value = item[field.key]; if (Array.isArray(value)) { const options = typeof field.options === 'function' ? field.options() : field.options; value = value.map(id => { const option = options.find(o => Array.isArray(o) ? o[0] === id : o === id); return Array.isArray(option) ? option[1] : option || id; }).join(', '); } return `<div class="${field.wide ? 'grid-wide' : ''}"><dt>${S.e(field.label)}</dt><dd>${S.e(value ?? '—')}</dd></div>`; }).join('')}</dl>`);
  };
  S.deleteEntity = function (collection, id) {
    const item = S.find(collection, id); if (!item) return;
    const refKey = ({ customers: 'customerId', employees: 'employeeId', services: 'serviceId' })[collection];
    const referenced = refKey && S.db.appointments.some(a => a[refKey] === id) || (collection === 'employees' && S.db.services.some(s => s.experts.includes(id))) || (collection === 'services' && S.db.campaigns.some(c => c.services.includes(id)));
    if (referenced) { S.modal('İlişkili Kayıt Bulunuyor', `<p>${S.e(item.name)} ilişkili kayıtlarda kullanılıyor. Geçmiş bilgilerini korumak için önce ilişkili kayıtları düzenleyebilir veya bu kaydı pasif yapabilirsiniz.</p>`); return; }
    S.confirm('Kaydı Sil', `${item.name} kaydı veritabanından silinsin mi?`, async () => { S.db[collection] = S.db[collection].filter(x => x.id !== id); if (!await S.save()) return false; S.render(); S.toast('Kayıt silindi.'); }, 'Sil');
  };
  S.editAppointment = function (id = '') {
    const item = S.find('appointments', id), values = item || { date: S.dateISO(), time: '10:00', status: 'Onay Bekliyor' };
    const fields = [
      { key: 'customerId', label: 'Müşteri', type: 'select', options: () => S.db.customers.filter(c => c.status === 'Aktif' || c.id === item?.customerId).map(c => [c.id, c.name]) },
      { key: 'serviceId', label: 'Hizmet', type: 'select', options: () => S.db.services.filter(s => s.status === 'Aktif' || s.id === item?.serviceId).map(s => [s.id, s.name]) },
      { key: 'employeeId', label: 'Çalışan ata', type: 'select', options: expertOptions }, { key: 'date', label: 'Tarih', type: 'date' }, { key: 'time', label: 'Saat', type: 'time' },
      { key: 'status', label: 'Durum değiştir', type: 'select', options: S.statuses }, { key: 'note', label: 'Randevu notu', type: 'textarea', wide: true, required: false }
    ];
    const el = S.modal(item ? 'Randevuyu Düzenle / Çalışan Ata' : 'Yeni Randevu', `<div class="row g-3">${fields.map(field => S.field(field, values[field.key] || '')).join('')}</div><div id="appointment-availability" class="note mt-3"></div><label class="form-check d-flex gap-2 mt-3"><input class="form-check-input" type="checkbox" name="reminder" ${item?.reminder ? 'checked' : ''}> E-posta hatırlatması gönder / gönderildi</label>`, async fd => {
      const next = S.formValues(fd, fields), service = S.find('services', next.serviceId), expert = S.find('employees', next.employeeId);
      if (!service || !expert || !service.experts.includes(expert.id)) { S.toast('Hizmete atanabilir bir uzman seçin.', true); return false; }
      const scheduleChanged = !item || ['date', 'time', 'employeeId', 'serviceId'].some(key => item[key] !== next[key]);
      const reactivating = item?.status === 'İptal Edildi' && next.status !== 'İptal Edildi';
      const duration = item && item.serviceId === next.serviceId ? item.duration : service.duration;
      const pricing = item && item.serviceId === next.serviceId && item.date !== next.date ? S.appointmentPriceAt(item, next.date) : null;
      if ((scheduleChanged || reactivating) && next.status !== 'İptal Edildi' && !S.available(next.employeeId, next.date, next.time, duration, id)) { S.toast('Uzman bu tarih veya saatte uygun değil.', true); return false; }
      if (item && item.serviceId !== next.serviceId && S.db.payments.some(p => p.appointmentId === id && ['Ödendi', 'İade Edildi'].includes(p.status))) { S.toast('Ödeme geçmişi bulunan randevunun hizmeti değiştirilemez.', true); return false; }
      if (pricing && pricing.price !== item.price && S.db.payments.some(p => p.appointmentId === id && ['Ödendi', 'İade Edildi'].includes(p.status))) { S.toast('Ödeme geçmişi bulunan randevunun tutarı değiştirilemez.', true); return false; }
      if (pricing) Object.assign(item, pricing);
      if (item) { const expertChanged = item.employeeId !== next.employeeId, serviceChanged = item.serviceId !== next.serviceId; Object.assign(item, next, { reminder: fd.has('reminder') }); if (serviceChanged) Object.assign(item, { price: service.price, duration: service.duration, discount: 0, code: '' }); S.setStatus(item, next.status);  }
      else { const a = { id: S.newAppointmentId(), ...next, price: service.price, duration: service.duration, created: S.dateISO(), reminder: fd.has('reminder') }; S.db.appointments.push(a); S.setStatus(a, a.status);  }
      if (!await S.save()) return false; S.refresh(); S.toast(item ? 'Randevu başarıyla güncellendi.' : 'Randevu talebi oluşturuldu.');
    }, 'Randevuyu Kaydet', true);
    const serviceInput = el.querySelector('[name=serviceId]'), expertInput = el.querySelector('[name=employeeId]');
    const availability = () => { const service = S.find('services', serviceInput.value), expert = S.find('employees', expertInput.value); const date = el.querySelector('[name=date]').value, time = el.querySelector('[name=time]').value; el.querySelector('#appointment-availability').textContent = service && expert ? `${service.duration} dk · ${S.money(service.price)} · ${S.available(expert.id, date, time, service.duration, id) ? 'Seçili saat uygun' : 'Saat uygun değil veya geçmiş bir tarih seçili'}` : 'Önce hizmet ve uzman seçin.'; };
    const experts = () => { const selected = expertInput.value, service = S.find('services', serviceInput.value); expertInput.innerHTML = '<option value="">Uzman seçiniz</option>' + S.db.employees.filter(e => (e.status === 'Aktif' || e.id === item?.employeeId) && service?.experts.includes(e.id)).map(e => `<option value="${e.id}" ${e.id === selected ? 'selected' : ''}>${S.e(e.name)}</option>`).join(''); availability(); };
    serviceInput.onchange = experts; ['employeeId', 'date', 'time'].forEach(name => el.querySelector(`[name=${name}]`).onchange = availability); experts();
  };
  S.accountAccess = (collection, id) => {
    const person = S.find(collection, id); if (!person) return;
    S.modal('Hesap Erişimi', `<p class="note">${S.e(person.name)} · ${S.e(person.email)}</p><label class="form-label" for="account-password">İlk / yeni şifre</label><input id="account-password" name="password" class="form-control" type="password" autocomplete="new-password" minlength="8" maxlength="72" required><p class="note mt-3">Hesap varsa şifre yenilenir. Kayıt pasifse giriş yapılamaz.</p>`, async fd => {
      await S.request('api/admin/accounts', { role: collection === 'customers' ? 'customer' : 'employee', personId: id, password: fd.get('password') });
      S.sync(await S.request('api/state')); S.toast('Hesap erişimi kaydedildi.');
    }, 'Kaydet');
  };
  S.views.payments = function () {
    const paid = S.db.payments.filter(p => p.status === 'Ödendi').reduce((sum, p) => sum + p.amount, 0), waiting = S.db.payments.filter(p => p.status === 'Bekliyor').reduce((sum, p) => sum + p.amount, 0);
    document.getElementById('view').innerHTML = S.heading('Ödeme Yönetimi', 'Salonda alınan ödemeleri ve bekleyen tutarları takip edin.') + S.stats([['Toplam Ödenen', S.money(paid), 'wallet2', 'Ödeme kayıtları'], ['Bekleyen Tutar', S.money(waiting), 'hourglass-split', 'Salon ödeme kaydı bekleniyor', 'peach'], ['Ödeme Kayıtları', S.db.payments.length, 'receipt', 'Tüm durumlar'], ['İade Edilen', S.db.payments.filter(p => p.status === 'İade Edildi').length, 'arrow-return-left', 'İade kayıtları', 'lilac']]) + `<div class="demo-note mb-4">Salonda alınan ödeme ve iadelerin kayıtlarını bu ekrandan yönetin.</div><div class="panel"><div class="table-tools">${S.search('Ödeme, müşteri veya randevu ara...')}${S.select('payment-status', 'Tüm durumlar', ['Ödendi', 'Bekliyor', 'İptal Edildi', 'İade Edildi'])}</div><div id="payment-table"></div></div>`;
    const update = () => { const search = document.getElementById('search').value, status = document.getElementById('payment-status').value; const rows = S.db.payments.filter(p => { const a = S.find('appointments', p.appointmentId); return (!status || p.status === status) && S.match([p.id, p.appointmentId, a ? S.appointmentInfo(a).customer.name : ''].join(' '), search); }).map(p => { const a = S.find('appointments', p.appointmentId), info = a ? S.appointmentInfo(a) : null; return `<tr><td>${S.e(p.id)}</td><td>${S.e(p.appointmentId)}</td><td>${S.e(info?.customer.name || '—')}</td><td>${S.e(info?.service.name || '—')}</td><td>${S.money(p.amount)}</td><td>${S.e(p.method)}</td><td>${S.date(p.date)}</td><td>${S.badge(p.status)}</td><td>${S.iconButton('payment-edit', p.id, 'pencil', 'Ödeme kaydını düzenle')}</td></tr>`; }); document.getElementById('payment-table').innerHTML = S.table(['Ödeme No', 'Randevu No', 'Müşteri', 'Hizmet', 'Tutar', 'Ödeme Türü', 'Ödeme Tarihi', 'Durum', 'İşlem'], rows); };
    S.onFilters('#search,#payment-status', update); S.refreshTable = update; update();
  };
  S.views.settings = function () {
    const settings = S.db.settings, fields = [{ key: 'name', label: 'Salon adı', wide: true }, { key: 'address', label: 'Adres', wide: true, type: 'textarea' }, { key: 'phone', label: 'Telefon', type: 'tel' }, { key: 'email', label: 'E-posta', type: 'email' }, { key: 'opening', label: 'Açılış saati', type: 'time' }, { key: 'closing', label: 'Kapanış saati', type: 'time' }];
    document.getElementById('view').innerHTML = S.heading('Salon Ayarları', 'Salonunuzun iletişim bilgilerini ve çalışma saatlerini düzenleyin.') + `<div class="row g-4"><div class="col-lg-8"><div class="panel"><form id="settings-form"><h3 class="mb-4">Salon & İletişim Bilgileri</h3><div class="row g-3">${fields.map(f => S.field(f, settings[f.key])).join('')}</div><p class="note mt-3">Çalışma günleri: Pazartesi – Cumartesi. Pazar günleri kapalıdır.</p><button class="btn btn-primary mt-3">Ayarları Kaydet</button></form></div></div><div class="col-lg-4"><div class="panel h-auto"><h3>Salon Bilgileri</h3><p class="note mt-3">Çalışma saatleri randevu uygunluğunu belirler. Kişi ve randevu kayıtları ilgili yönetim ekranlarından düzenlenir.</p><div class="inline-info mt-4">Kayıtlar veritabanında korunur.</div></div></div></div>`;
    document.getElementById('settings-form').onsubmit = async e => { e.preventDefault(); const values = S.formValues(new FormData(e.target), fields); if (values.closing <= values.opening || S.minutes(values.closing) - S.minutes(values.opening) < 60) { S.toast('Kapanış saati açılıştan en az bir saat sonra olmalı.', true); return; } Object.assign(settings, values); if (!await S.save()) return false; S.toast('Salon ayarları güncellendi.'); };
  };
})(window.Salon);
