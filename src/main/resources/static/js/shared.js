(function (S) {
  'use strict';
  S.views.services = function () {
    const root = document.getElementById('view');
    root.innerHTML = S.heading(S.role === 'employee' ? 'Hizmetlerim' : 'Hizmetlerimiz', S.role === 'employee' ? 'Uzmanlığınıza atanmış aktif bakım hizmetleri.' : 'Size iyi gelen bakımı keşfedin. Kendinize zaman ayırın.') + `<div class="table-tools">${S.search('Bir hizmet arayın...')}${S.select('category-filter', 'Tüm kategoriler', S.categories)}</div><div id="service-grid" class="row g-4"></div>`;
    const update = () => {
      const search = document.getElementById('search').value, category = document.getElementById('category-filter').value;
      const items = S.db.services.filter(s => s.status === 'Aktif' && S.match(s.name, search) && (!category || s.category === category) && (S.role !== 'employee' || s.experts.includes(S.employeeId)));
      document.getElementById('service-grid').innerHTML = items.length ? items.map(s => `<div class="col-md-6 col-xl-4">${S.serviceCard(s)}</div>`).join('') : S.empty('Bu aramada hizmet bulunamadı.');
    };
    S.onFilters('#search,#category-filter', update); update();
  };
  S.views.appointments = function () {
    const employee = S.role === 'employee', admin = S.role === 'admin', today = S.page === 'today';
    const title = today ? 'Bugünkü Randevular' : admin ? 'Randevu Yönetimi' : 'Randevularım';
    document.getElementById('view').innerHTML = S.heading(title, today ? 'Bugünün programını ve işlem durumlarını takip edin.' : 'Tüm randevularınız tek bir yerde, her şey kontrolünüz altında.', admin ? `<div class="d-flex gap-2"><a class="btn btn-light" href="${S.url('admin/randevular')}">Liste görünümü</a><button class="btn btn-primary" data-action="new-appointment"><i class="bi bi-plus-lg" aria-hidden="true"></i> Yeni Randevu</button></div>` : employee ? '' : `<a class="btn btn-primary" href="${S.route('customer', 'booking')}">${S.icon('plus-lg')} Randevu Oluştur</a>`) + `<div class="panel"><div class="table-tools">${S.search('Randevu, müşteri veya hizmet ara...')}${S.select('status-filter', 'Tüm durumlar', [...S.statuses, 'Hatırlatma Gönderildi'])}${admin ? S.select('expert-filter', 'Tüm uzmanlar', S.db.employees.map(x => [x.id, x.name])) + S.select('service-filter', 'Tüm hizmetler', S.db.services.map(x => [x.id, x.name])) : ''}<input id="date-filter" class="form-control" type="date" aria-label="Randevu tarihi" ${today ? `value="${S.dateISO()}"` : ''}>${admin ? '<div><label class="filter-label" for="time-from">Başlangıç saati</label><input id="time-from" class="form-control" type="time"></div><div><label class="filter-label" for="time-to">Bitiş saati</label><input id="time-to" class="form-control" type="time"></div>' : ''}<button class="btn btn-light" id="clear-filters">${S.icon('arrow-counterclockwise')} Sıfırla</button></div><div id="appointment-table"></div></div>`;
    const update = () => {
      const val = id => document.getElementById(id)?.value || '';
      let list = S.db.appointments.filter(a => admin || (employee ? a.employeeId === S.employeeId : a.customerId === S.customerId));
      list = list.filter(a => { const { service, expert, customer } = S.appointmentInfo(a); return S.match([a.id, service.name, customer.name, expert.name].join(' '), val('search')) && (!val('status-filter') || (val('status-filter') === 'Hatırlatma Gönderildi' ? a.reminder : a.status === val('status-filter'))) && (!val('date-filter') || a.date === val('date-filter')) && (!val('expert-filter') || a.employeeId === val('expert-filter')) && (!val('service-filter') || a.serviceId === val('service-filter')) && (!val('time-from') || a.time >= val('time-from')) && (!val('time-to') || a.time <= val('time-to')); });
      document.getElementById('appointment-table').innerHTML = S.table(S.headers[S.role], S.appointmentRows(S.sorted(list), S.role));
    };
    S.onFilters('.table-tools input,.table-tools select', update);
    document.getElementById('clear-filters').onclick = () => { document.querySelectorAll('.table-tools input,.table-tools select').forEach(el => el.value = ''); update(); };
    S.refreshTable = update; update();
  };
  S.views['appointment-detail'] = function () {
    const a = S.find('appointments', S.query.get('id'));
    const allowed = a && (S.role === 'admin' || (S.role === 'employee' ? a.employeeId === S.employeeId : a.customerId === S.customerId));
    if (!allowed) { document.getElementById('view').innerHTML = S.heading('Randevu bulunamadı', 'Listeden görüntüleyebileceğiniz bir randevu seçin.') + S.empty('Bu panelde görüntülenebilecek bir randevu bulunamadı.', `<a class="btn btn-primary" href="${S.route(S.role, 'appointments')}">Randevulara dön</a>`); return; }
    const { service, expert, customer } = S.appointmentInfo(a), payment = S.db.payments.find(p => p.appointmentId === a.id), employee = S.role === 'employee';
    const stages = ['Randevu Talebi Oluşturuldu', 'Randevu Onaylandı', 'Hatırlatma Gönderildi', 'Müşteri Salona Geldi', 'Hizmet Başladı', 'Hizmet Tamamlandı', 'Ödeme Alındı'];
    let stage = ({ 'Onay Bekliyor': 0, 'Onaylandı': a.reminder ? 2 : 1, 'Müşteri Bekleniyor': 2, 'İşlem Başladı': 4, 'İşlem Tamamlandı': 5, 'Tamamlandı': payment?.status === 'Ödendi' ? 6 : 5, 'İptal Edildi': -1 })[a.status];
    const actions = S.role === 'admin' ? `<button class="btn btn-primary" data-action="edit-appointment" data-id="${a.id}">${S.icon('pencil')} Randevuyu Düzenle</button>` : S.canManageAppointment(a) && !employee ? `<div class="d-flex gap-2"><button class="btn btn-light" data-action="cancel-appointment" data-id="${a.id}">İptal Et</button><button class="btn btn-primary" data-action="reschedule" data-id="${a.id}">${S.icon('calendar2-week')} Saat Değiştir</button></div>` : '';
    document.getElementById('view').innerHTML = S.heading('Randevu Detayı', 'Bakım yolculuğunuzun her adımı burada.', actions) + `<div class="detail-grid"><div><div class="panel mb-4"><div class="card-title-row"><div><div class="eyebrow mb-2">RANDEVU BİLGİLERİ</div><h2 class="detail-title">${S.e(a.id)}</h2></div>${S.badge(a.status)}</div>${a.status === 'İptal Edildi' ? '<div class="alert alert-light border">Bu randevu iptal edildi. Yeni bir randevu oluşturabilirsiniz.</div>' : ''}<dl class="detail-info"><div><dt>Hizmet</dt><dd>${S.e(service.name)}</dd></div><div><dt>Kategori</dt><dd>${S.e(service.category)}</dd></div><div><dt>Uzman</dt><dd>${S.e(expert.name)}</dd></div><div><dt>Tarih & Saat</dt><dd>${S.date(a.date)} · ${a.time}</dd></div><div><dt>Tahmini süre</dt><dd>${a.duration} dakika</dd></div><div><dt>Hizmet bedeli</dt><dd>${S.money(a.price)}</dd></div><div><dt>Oluşturulma tarihi</dt><dd>${S.date(a.created)}</dd></div><div><dt>İletişim tercihi</dt><dd>${S.e(a.contact || 'SMS')}</dd></div></dl></div><div class="panel mb-4"><h3>${employee ? 'Müşteri Bilgileri' : 'Randevu Notları'}</h3>${employee || S.role === 'admin' ? `<div class="d-flex align-items-center gap-3 my-3">${S.avatar(customer.name, '', 'lg')}<div><strong>${S.e(customer.name)}</strong><div class="note">${S.e(customer.email)} · ${S.e(customer.phone)}</div></div></div>` : ''}<div class="inline-info mt-3">${S.e(a.note || 'Bu randevuya not eklenmedi.')}</div></div>${employee ? S.processForm(a) : `<div class="panel"><h3>Ödeme Bilgisi</h3><div class="summary-line"><span>Hizmet tutarı</span><strong>${S.money(a.price)}</strong></div><div class="summary-line"><span>Ödeme durumu</span>${S.badge(payment?.status || 'Bekliyor')}</div><div class="summary-line"><span>Ödeme türü</span><strong>${S.e(payment?.method || 'Salonda belirlenecek')}</strong></div><p class="note mb-0">Salonda alınan ödemeler ve iadeler yönetici tarafından kaydedilir.</p></div>`}</div><div><div class="panel mb-4"><h3>Randevu Süreci</h3><p class="note">${a.status === 'İptal Edildi' ? 'Randevu iptal edildi; süreç durduruldu.' : 'Güncel durumunuzu adım adım takip edin.'}</p><ol class="timeline">${stages.map((label, i) => `<li class="${i < stage ? 'done' : i === stage ? 'current' : ''}"><span class="timeline-dot">${i < stage ? S.icon('check-lg') : i + 1}</span><div><strong>${label}</strong><small>${i < stage ? 'Tamamlandı' : i === stage ? 'Güncel aşama' : 'Henüz gerçekleşmedi'}</small></div></li>`).join('')}</ol></div><div class="panel mb-4"><div class="d-flex gap-3 align-items-center mb-3">${S.avatar(expert.name, expert.image, 'lg')}<div><h3 class="mb-1">${S.e(expert.name)}</h3><small class="text-muted">${S.e(expert.specialty || '')}</small></div></div><p class="note mb-0">${S.e(expert.bio || '')}</p></div><div class="panel"><h3>${S.icon('geo-alt')} Bizi Ziyaret Edin</h3><p class="note mt-3">${S.e(S.db.settings.address)}</p><p class="note">${S.e(S.db.settings.days)}<br>${S.db.settings.opening} – ${S.db.settings.closing}</p><a href="tel:${S.db.settings.phone.replace(/\D/g, '')}" class="small">${S.icon('telephone')} ${S.e(S.db.settings.phone)}</a></div></div></div>`;
    if (employee) S.bindProcessForm(a);
  };
  S.processForm = function (a) {
    const previous = S.sorted(S.db.appointments.filter(x => x.customerId === a.customerId && x.id !== a.id && x.date < a.date && x.status === 'Tamamlandı')).reverse();
    return `<div class="panel mb-4"><h3 class="mb-4">İşlem & Bakım Notları</h3><form id="process-form"><div class="row g-3">${[
      { key: 'processNote', label: 'İşlem notu', type: 'textarea', wide: true, required: false },
      { key: 'preferences', label: 'Müşteri tercihi / dikkat edilecekler', type: 'textarea', wide: true, required: false },
      { key: 'products', label: 'Kullanılan ürünler', required: false },
      { key: 'status', label: 'İşlem durumu', type: 'select', options: [...new Set(['Onaylandı', 'Müşteri Bekleniyor', 'İşlem Başladı', 'İşlem Tamamlandı', a.status])] },
      { key: 'completionNote', label: 'İşlem tamamlanma notu', type: 'textarea', wide: true, required: false },
      { key: 'nextSuggestion', label: 'Sonraki randevu önerisi', wide: true, required: false }
    ].map(f => S.field(f, a[f.key])).join('')}</div><div class="d-flex gap-2 flex-wrap mt-4"><button class="btn btn-light" type="submit">Notları Kaydet</button><button class="btn btn-primary" type="button" id="complete-process" ${!S.isActive(a) ? 'disabled' : ''}>${S.icon('check2-circle')} İşlemi Tamamla</button></div></form></div><div class="panel"><h3>Önceki Ziyaretler</h3>${previous.length ? previous.map(x => `<div class="appointment-mini"><div class="date-tile"><strong>${new Date(x.date + 'T12:00').getDate()}</strong>${S.date(x.date, { month: 'short', day: undefined, year: undefined })}</div><div><h3>${S.e(S.appointmentInfo(x).service.name)}</h3><p>${S.e(x.processNote || 'Bakım başarıyla tamamlandı.')}</p></div></div>`).join('') : '<p class="note mt-3 mb-0">Bu müşterinin önceki tamamlanan ziyareti yok.</p>'}</div>`;
  };
  S.bindProcessForm = function (a) {
    const form = document.getElementById('process-form');
    const save = async (complete = false) => {
      if (!form.reportValidity()) return;
      const values = new FormData(form); ['processNote', 'preferences', 'products', 'completionNote', 'nextSuggestion'].forEach(key => a[key] = values.get(key).trim());
      S.setStatus(a, complete ? 'İşlem Tamamlandı' : values.get('status')); if (!await S.save()) return false; S.toast(complete ? 'İşlem tamamlandı. Notlarınız kaydedildi.' : 'İşlem bilgileri güncellendi.'); S.render();
    };
    form.onsubmit = event => { event.preventDefault(); save(); };
    document.getElementById('complete-process').onclick = () => S.confirm('İşlemi tamamla', 'Bakım işlemini tamamlandı olarak kaydetmek istiyor musunuz?', () => save(true), 'İşlemi Tamamla');
  };
  S.views.profile = function () {
    const profile = S.db.profiles[S.role], fields = [{ key: 'firstName', label: 'Ad' }, { key: 'lastName', label: 'Soyad' }, { key: 'email', label: 'E-posta', type: 'email' }, { key: 'phone', label: 'Telefon', type: 'tel' }];
    document.getElementById('view').innerHTML = S.heading('Profilim', 'Kişisel bilgilerinizi ve bildirim tercihlerinizi düzenleyin.') + `<div class="row g-4"><div class="col-lg-8"><div class="panel"><form id="profile-form"><div class="profile-photo"><div id="profile-avatar">${S.avatar(profile.firstName + ' ' + profile.lastName, profile.image || '', 'xl')}</div><div><label class="btn btn-light btn-sm mb-2" for="profile-photo">${S.icon('camera')} Fotoğraf Değiştir</label><input class="visually-hidden" type="file" id="profile-photo" accept="image/jpeg,image/png"><p>JPG veya PNG · En fazla 2 MB</p></div></div><h3 class="mb-3">Kişisel Bilgiler</h3><div class="row g-3">${fields.map(f => S.field(f, profile[f.key])).join('')}</div><div class="divider"></div><h3 class="mb-3">Bildirim Tercihleri</h3><div class="form-check mb-2"><input class="form-check-input" type="checkbox" name="sms" id="sms" ${profile.sms ? 'checked' : ''}><label class="form-check-label" for="sms">SMS bildirim tercihi</label></div><div class="form-check mb-4"><input class="form-check-input" type="checkbox" name="emailNotice" id="emailNotice" ${profile.emailNotice ? 'checked' : ''}><label class="form-check-label" for="emailNotice">E-posta ile kampanya ve bakım önerileri</label></div><button class="btn btn-primary">Değişiklikleri Kaydet</button></form></div></div><div class="col-lg-4"><div class="panel h-auto"><h3 class="mb-3">Şifre Değiştir</h3><form id="password-form"><label for="old-password" class="form-label">Mevcut şifre</label><input id="old-password" name="oldPassword" type="password" class="form-control mb-3" autocomplete="current-password" maxlength="72" required><label for="new-password" class="form-label">Yeni şifre</label><input id="new-password" name="password" type="password" class="form-control mb-3" autocomplete="new-password" minlength="8" maxlength="72" required><label for="repeat-password" class="form-label">Yeni şifre tekrar</label><input id="repeat-password" name="repeatPassword" type="password" class="form-control mb-3" autocomplete="new-password" minlength="8" maxlength="72" required><button class="btn btn-outline-primary w-100" type="submit">Şifreyi Değiştir</button></form><p class="note mt-4">Şifre değişikliğinden sonra yeniden giriş yapmanız gerekir.</p></div></div></div>`;
    document.getElementById('profile-form').onsubmit = async event => {
      event.preventDefault(); const fd = new FormData(event.target), values = S.formValues(fd, fields);
      if (!values.firstName || !values.lastName || !values.phone) { S.toast('Ad, soyad ve telefon boş bırakılamaz.', true); return; }
      Object.assign(profile, values, { sms: fd.has('sms'), emailNotice: fd.has('emailNotice') });
      if (!await S.save()) return false; S.render(); S.toast('Profil bilgileri kaydedildi.');
    };
    document.getElementById('password-form').onsubmit = async event => {
      event.preventDefault(); const form = event.target, fd = new FormData(form), button = form.querySelector('[type=submit]');
      if (fd.get('password') !== fd.get('repeatPassword')) { S.toast('Yeni şifreler eşleşmiyor.', true); return; }
      if (button.disabled) return; button.disabled = true;
      try { await S.request('api/account/password', Object.fromEntries(fd)); form.reset(); location.href = S.url('login?passwordChanged'); }
      catch (error) { S.toast(error.message, true); } finally { button.disabled = false; }
    };
    document.getElementById('profile-photo').onchange = async event => {
      const file = event.target.files[0]; if (!file) return;
      if (!['image/jpeg', 'image/png'].includes(file.type) || file.size > 2 * 1024 * 1024) { S.toast('En fazla 2 MB boyutunda JPG veya PNG seçin.', true); return; }
      const form = new FormData(); form.set('photo', file); event.target.disabled = true;
      try {
        const response = await fetch(S.url('api/account/photo'), { method: 'POST', headers: { 'Accept': 'application/json', [document.querySelector('meta[name="_csrf_header"]').content]: document.querySelector('meta[name="_csrf"]').content }, body: form });
        const result = await response.json(); if (!response.ok) throw new Error(result.message || 'Fotoğraf kaydedilemedi.');
        S.sync(result); S.render(); S.toast('Profil fotoğrafı kaydedildi.');
      } catch (error) { S.toast(error.message, true); event.target.disabled = false; }
    };
  };
  S.reschedule = function (a, draft) {
    if (!S.isActive(a)) { S.toast('Tamamlanan veya iptal edilen randevunun saati değiştirilemez.', true); return; }
    const initialDate = draft?.date || (a.date < S.dateISO() ? S.dateISO() : a.date);
    const el = S.modal('Randevu Saatini Değiştir', `<p class="note">${S.e(S.appointmentInfo(a).service.name)} · ${a.duration} dakika · ${S.e(S.appointmentInfo(a).expert.name)}</p><label class="form-label" for="res-date">Yeni tarih</label><input class="form-control mb-3" id="res-date" name="date" type="date" min="${S.dateISO()}" value="${S.e(initialDate)}" required><label class="form-label" for="res-time">Uygun saatler</label><select class="form-select" id="res-time" name="time" required></select><div class="note mt-3">Dolu saatler listelenmez. Pazar günleri salonumuz kapalıdır.</div><div id="res-price" class="inline-info mt-3"></div>${S.csrfField()}<input type="hidden" name="revision" value="${S.db.revision}"><input type="hidden" name="origin" value="${S.e(S.page)}">`, (fd, form) => {
      if (!S.available(a.employeeId, fd.get('date'), fd.get('time'), a.duration, a.id)) { S.toast('Seçtiğiniz saat uygun değil.', true); return false; }
      const pricing = S.appointmentPriceAt(a, fd.get('date'));
      if (pricing.price !== a.price && S.db.payments.some(p => p.appointmentId === a.id && ['Ödendi', 'İade Edildi'].includes(p.status))) { S.toast('Ödeme geçmişi bulunan randevunun tutarı değiştirilemez.', true); return false; }
      form.method = 'post';
      form.action = S.url('customer/appointments/' + encodeURIComponent(a.id) + '/schedule');
      form.submit();
      return false;
    }, 'Değişikliği Onayla');
    const update = async () => {
      const date = el.querySelector('#res-date').value, select = el.querySelector('#res-time'), submit = el.querySelector('[type=submit]');
      select.innerHTML = '<option value="">Uygun saatler yükleniyor...</option>'; submit.disabled = true;
      el.querySelector('#res-price').textContent = 'Yeni hizmet tutarı: ' + S.money(S.appointmentPriceAt(a, date).price);
      try { const options = (await S.loadSlots(a.employeeId, date, a.duration, a.id, a.serviceId)).filter(x => x.available);
        if (el.querySelector('#res-date').value !== date) return;
        const preferredTime = date === draft?.date ? draft.time : a.time;
        select.innerHTML = options.length ? options.map(x => `<option ${x.time === preferredTime ? 'selected' : ''}>${x.time}</option>`).join('') : '<option value="">Bu tarihte uygun saat yok</option>'; submit.disabled = !options.length;
      } catch (error) { select.innerHTML = '<option value="">Uygun saatler alınamadı</option>'; S.toast(error.message, true); }
    };
    el.querySelector('#res-date').onchange = update; update();
  };
  S.refresh = () => {
    if (S.refreshTable) {
      S.refreshTable();
      const counter = document.querySelector('.sidebar-nav .nav-count');
      if (counter) counter.textContent = S.db.appointments.filter(a => a.status === 'Onay Bekliyor' && (S.role === 'admin' || (S.role === 'customer' ? a.customerId === S.customerId : a.employeeId === S.employeeId))).length;
    } else S.render();
  };
})(window.Salon);
