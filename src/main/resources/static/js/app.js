/* Oturum ve rol bilgileri sunucudan gelir; erişim Spring Security ile denetlenir. */
(function (S) {
  'use strict';
  const menus = {
    customer: [['dashboard', 'Dashboard', 'grid'], ['booking', 'Randevu Oluştur', 'calendar2-plus'], ['appointments', 'Randevularım', 'calendar2-check'], ['services', 'Hizmetlerimiz', 'flower1'], ['favorites', 'Favorilerim', 'heart'], ['history', 'Randevu Geçmişim', 'clock-history'], ['reviews', 'Değerlendirmelerim', 'star'], ['profile', 'Profilim', 'person']],
    employee: [['dashboard', 'Dashboard', 'grid'], ['calendar', 'Takvimim', 'calendar2-week'], ['appointments', 'Randevularım', 'calendar2-check'], ['today', 'Bugünkü Randevular', 'calendar2-day'], ['customers', 'Müşteriler', 'people'], ['services', 'Hizmetlerim', 'flower1'], ['history', 'İşlem Geçmişim', 'clock-history'], ['profile', 'Profilim', 'person']],
    admin: [['dashboard', 'Dashboard', 'grid'], ['appointments', 'Randevu Yönetimi', 'calendar2-check'], ['customers', 'Müşteri Yönetimi', 'people'], ['employees', 'Çalışan / Uzman Yönetimi', 'person-badge'], ['services', 'Hizmet Yönetimi', 'flower1'], ['products', 'Ürün / Stok Yönetimi', 'box-seam'], ['campaigns', 'Kampanyalar', 'gift'], ['payments', 'Ödemeler', 'wallet2'], ['reports', 'Raporlar', 'bar-chart-line'], ['settings', 'Salon Ayarları', 'gear'], ['profile', 'Profil', 'person']]
  };
  S.shell = function () {
    const profile = S.db.profiles[S.role], roleLabel = { customer: 'Müşteri', employee: 'Salon Uzmanı', admin: 'Salon Yöneticisi' }[S.role];
    const items = menus[S.role];
    document.getElementById('app').innerHTML = `<a class="visually-hidden-focusable" href="#view">İçeriğe geç</a><button class="sidebar-shade" id="sidebar-shade" aria-label="Menüyü kapat"></button><aside class="app-sidebar" aria-label="Panel menüsü"><div class="sidebar-brand">${S.brand()}</div><div class="workspace-label">${S.role === 'customer' ? 'KİŞİSEL ALANINIZ' : S.role === 'employee' ? 'UZMAN ÇALIŞMA ALANI' : 'SALON YÖNETİMİ'}</div><nav class="sidebar-nav">${items.map(([page, label, icon]) => `<a href="${S.route(S.role, page)}" class="${S.page === page || (S.page === 'appointment-detail' && page === 'appointments') ? 'active' : ''}" ${S.page === page ? 'aria-current="page"' : ''}>${S.icon(icon)}<span>${label}</span>${page === 'appointments' ? `<span class="nav-count">${S.db.appointments.filter(a => a.status === 'Onay Bekliyor' && (S.role === 'admin' || (S.role === 'customer' ? a.customerId === S.customerId : a.employeeId === S.employeeId))).length}</span>` : ''}</a>`).join('')}<div class="workspace-label mt-3">HESABIM</div><a href="${S.url('index.html')}">${S.icon('house')}<span>Salona Dön</span></a><a href="${S.url('logout')}" data-action="logout">${S.icon('box-arrow-right')}<span>Çıkış</span></a></nav><div class="sidebar-bottom"><div class="sidebar-help">${S.icon('flower1')}<strong class="d-block mt-2 mb-1">Güzel bir gün dileriz.</strong><span class="text-muted">Her küçük bakım, kendinize bir iyilik.</span></div><div class="small text-muted text-center" style="font-size:9px">Lumière v1.0 · Final Sürümü</div></div></aside><main class="app-main"><header class="app-topbar"><div class="d-flex align-items-center gap-3"><button class="icon-btn mobile-toggle" id="sidebar-toggle" aria-label="Panel menüsünü aç" aria-controls="panel-navigation" aria-expanded="false">${S.icon('list')}</button><a class="topbar-search" href="${S.route(S.role, 'appointments')}">${S.icon('search')} Randevularda ara... <kbd class="ms-4 bg-light text-muted border">↗</kbd></a></div><div class="topbar-right"><span class="topbar-date">${S.icon('calendar3')} <span class="ms-1">${S.date(S.dateISO(), { weekday: 'long' })}</span></span><span class="tag">${S.e(roleLabel)}</span><button class="topbar-bell" data-action="notifications" aria-label="Bildirimleri görüntüle">${S.icon('bell')}</button><a class="topbar-user" href="${S.route(S.role, 'profile')}">${S.avatar(profile.firstName + ' ' + profile.lastName, profile.image || (S.role === 'employee' ? S.find('employees', S.employeeId)?.image || '' : ''))}<span><strong>${S.e(profile.firstName + ' ' + profile.lastName)}</strong><small>${roleLabel}</small></span>${S.icon('chevron-down')}</a></div></header><div class="app-content"><div id="view" class="fade-in" tabindex="-1"></div><footer class="app-footer"><span>© 2026 Lumière Beauty Studio. Kendinize iyi bakın.</span><span>Veriler sunucudaki veritabanında saklanır.</span></footer></div></main>`;
    document.querySelector('.sidebar-nav').id = 'panel-navigation';
    const toggle = () => { const open = document.body.classList.toggle('sidebar-open'); document.getElementById('sidebar-toggle').setAttribute('aria-expanded', open); };
    document.getElementById('sidebar-toggle').onclick = toggle;
    document.getElementById('sidebar-shade').onclick = toggle;
  };
  S.render = function () {
    S.refreshTable = null; S.charts.forEach(chart => chart.destroy()); S.charts = [];
    if (S.role === 'public') { if (S.page === 'home') S.publicHome(); else if (S.page === 'reset-password') S.resetPasswordPage(); else S.authPage(S.page === 'register'); return; }
    S.shell();
    if (S.page === 'dashboard') S[`${S.role}Dashboard`]();
    else if (S.role === 'admin' && S.schemas[S.page]) S.entityView(S.page);
    else if (S.role === 'employee' && S.page === 'customers') S.employeeCustomers();
    else if (S.role === 'employee' && S.page === 'history') S.employeeHistory();
    else if (S.page === 'today') S.views.appointments();
    else if (S.views[S.page]) S.views[S.page]();
  };
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && document.body.classList.contains('sidebar-open')) { document.body.classList.remove('sidebar-open'); document.getElementById('sidebar-toggle')?.setAttribute('aria-expanded', 'false'); } });
  document.addEventListener('click', async event => {
    const button = event.target.closest('[data-action]'); if (!button) return;
    const action = button.dataset.action, id = button.dataset.id, collection = button.dataset.collection;
    if (action === 'logout') { event.preventDefault(); S.logout(); return; }
    if (action === 'account-access') { S.accountAccess(collection, id); return; }
    if (action === 'favorite-service' || action === 'favorite-expert') {
      if (!S.db.currentUser) { location.href = S.url('login'); return; }
      if (S.db.currentUser.role !== 'customer') { S.toast('Favoriler müşteri hesabından yönetilir.', true); return; }
      const key = action === 'favorite-service' ? 'favorites' : 'favoriteExperts', added = !S.db[key].includes(id);
      S.db[key] = added ? [...S.db[key], id] : S.db[key].filter(value => value !== id); if (!await S.save()) return false;
      if (S.page === 'favorites') S.render(); else { button.classList.toggle('selected', added); button.innerHTML = S.icon(added ? 'heart-fill' : 'heart'); button.setAttribute('aria-pressed', added); }
      S.toast(added ? 'Favorilerinize eklendi.' : 'Favorilerinizden çıkarıldı.');
    }
    if (action === 'review') S.reviewModal(id);
    if (action === 'reschedule') S.reschedule(S.find('appointments', id));
    if (action === 'cancel-appointment') {
      const a = S.find('appointments', id);
      S.confirm('Randevuyu İptal Et', `${S.appointmentInfo(a).service.name} randevusunu iptal etmek istiyor musunuz?`, async () => { S.setStatus(a, 'İptal Edildi'); a.reminder = false; if (!await S.save()) return false; S.refresh(); S.toast('Randevunuz iptal edildi.'); }, 'İptali Onayla');
    }
    if (action === 'entity-new') S.entityModal(collection);
    if (action === 'entity-edit') S.entityModal(collection, id);
    if (action === 'entity-detail') S.entityDetail(collection, id);
    if (action === 'entity-toggle') { const item = S.find(collection, id); item.status = item.status === 'Aktif' ? 'Pasif' : 'Aktif'; if (!await S.save()) return false; S.refresh(); S.toast('Kayıt durumu güncellendi.'); }
    if (action === 'delete') S.deleteEntity(collection, id);
    if (action === 'new-appointment') S.editAppointment();
    if (action === 'edit-appointment') S.editAppointment(id);
    if (action === 'appointment-menu') {
      const a = S.find('appointments', id);
      S.modal('Randevu İşlemleri', `<p class="note">${S.e(id)}</p><div class="d-flex flex-column gap-2"><button type="button" class="btn btn-light" data-action="edit-appointment" data-id="${id}">${S.icon('pencil')} Düzenle / Çalışan Ata / Durum Değiştir</button>${S.isActive(a) ? `<button type="button" class="btn btn-light" data-action="cancel-appointment" data-id="${id}">${S.icon('x-circle')} İptal Et</button>` : ''}<button type="button" class="btn btn-outline-danger" data-action="delete-appointment" data-id="${id}">${S.icon('trash3')} Randevuyu Sil</button></div>`);
    }
    if (action === 'delete-appointment') {
      if (S.db.payments.some(p => p.appointmentId === id)) { S.modal('Ödeme Kaydı Bulunuyor', '<p>Bu randevu bir ödeme kaydına bağlı. Geçmiş verileri korumak için randevuyu silemezsiniz; durumunu düzenleyebilirsiniz.</p>'); return; }
      S.confirm('Randevuyu Sil', 'Bu randevu ve varsa ilişkili değerlendirmesi silinsin mi?', async () => { S.db.appointments = S.db.appointments.filter(a => a.id !== id); S.db.reviews = S.db.reviews.filter(r => r.appointmentId !== id); if (!await S.save()) return false; S.refresh(); S.toast('Randevu silindi.'); }, 'Sil');
    }
    if (action === 'add-stock') {
      const product = S.find('products', id);
      S.modal('Stok Ekle', `<h3>${S.e(product.name)}</h3><p class="note">Mevcut stok: ${product.stock} adet · Minimum: ${product.minimum} adet</p><label class="form-label" for="stock-quantity">Eklenecek miktar</label><input id="stock-quantity" name="quantity" type="number" class="form-control" min="1" max="100000" step="1" value="10" required>`, async fd => { product.stock += Number(fd.get('quantity')); if (!await S.save()) return false; S.render(); S.toast('Stok bilgisi güncellendi.'); }, 'Stok Ekle');
    }
    if (action === 'payment-edit') {
      const payment = S.find('payments', id);
      const fields = [{ key: 'method', label: 'Ödeme türü', type: 'select', options: ['Nakit', 'Kredi Kartı', 'Havale', 'Belirtilmedi'] }, { key: 'status', label: 'Kayıt durumu', type: 'select', options: ['Ödendi', 'Bekliyor', 'İptal Edildi', 'İade Edildi'] }, { key: 'date', label: 'Kayıt tarihi', type: 'date', required: false }];
      S.modal('Ödeme Kaydı', `<div class="demo-note mb-3">Salonda gerçekleşen ödeme veya iadeyi kaydedin.</div><p class="note">${S.e(payment.id)} · ${S.money(payment.amount)}</p><div class="row g-3">${fields.map(f => S.field(f, payment[f.key])).join('')}</div>`, async fd => { const values = S.formValues(fd, fields); if (values.status === 'Ödendi' && !values.date) { S.toast('Ödendi kaydı için tarih seçin.', true); return false; } Object.assign(payment, values); if (!await S.save()) return false; S.render(); S.toast('Ödeme kaydı güncellendi.'); }, 'Kaydı Güncelle');
    }
    if (action === 'calendar-detail') {
      const a = S.find('appointments', id), { customer, service } = S.appointmentInfo(a);
      S.modal('Takvim Randevu Detayı', `<p class="eyebrow">${S.e(a.id)}</p><h3>${S.e(customer.name)}</h3><p class="note">${S.e(customer.phone)} · ${S.e(customer.email)}</p><div class="summary-line"><span>Hizmet</span><strong>${S.e(service.name)}</strong></div><div class="summary-line"><span>Tarih / Saat</span><strong>${S.date(a.date)} · ${a.time}</strong></div><div class="summary-line"><span>Süre</span><strong>${a.duration} dakika</strong></div><div class="summary-line"><span>Durum</span>${S.badge(a.status)}</div><a class="btn btn-primary w-100 mt-3" href="${S.route('employee', 'appointment-detail', 'id=' + id)}">İşlem Ekranını Aç ${S.icon('arrow-up-right')}</a>`);
    }
    if (action === 'customer-history') {
      const customer = S.find('customers', id), items = S.sorted(S.db.appointments.filter(a => a.customerId === id && a.employeeId === S.employeeId)).reverse();
      S.modal(customer.name + ' — Bakım Geçmişi', items.map(a => `<div class="appointment-mini"><div class="flex-grow-1"><h3>${S.e(S.appointmentInfo(a).service.name)}</h3><p>${S.date(a.date)} · ${a.time}</p><p class="mt-2">${S.e(a.preferences || a.note || 'Not eklenmedi.')}</p></div>${S.actionLink('employee', 'appointment-detail', a.id)}</div>`).join('') || S.empty('Bakım geçmişi bulunmuyor.'));
    }
    if (action === 'notifications') {
      const list = S.db.appointments.filter(a => S.isActive(a) && (S.role === 'admin' || (S.role === 'customer' ? a.customerId === S.customerId : a.employeeId === S.employeeId)));
      S.modal('Bildirimler', list.length ? list.slice(0, 5).map(a => `<div class="notification-item"><span class="stat-icon">${S.icon('calendar2-heart')}</span><div><strong class="small">${S.e(S.appointmentInfo(a).service.name)}</strong><p class="note mb-2">${S.shortDate(a.date)} · ${a.time} · ${S.e(a.status)}</p><a class="small" href="${S.route(S.role, 'appointment-detail', 'id=' + a.id)}">Randevuya Git ${S.icon('arrow-up-right')}</a></div></div>`).join('') : S.empty('Şu an yeni bir bildiriminiz yok.'));
    }
    if (action === 'privacy') S.modal('Kullanım Bilgilendirmesi', '<p>Kayıt ve randevu bilgileriniz salon hizmetlerinin yönetimi için sunucuda saklanır.</p><p>Hesabınızdan profil ve randevu bilgilerinizi yönetebilirsiniz. Ödeme ekranı salonda alınan ödemelerin kaydını tutar.</p><p class="mb-0">Bu metin ders projesinin kullanım açıklamasıdır; gerçek işletme için ayrıca uygun bilgilendirme metni hazırlanmalıdır.</p>');
    if (action === 'social') S.modal(button.dataset.network, `<p class="mb-0">Lumière hayali bir demo salonudur. ${S.e(button.dataset.network)} hesabı bağlı değildir.</p>`);
    if (action === 'show-password') { const input = document.getElementById(button.dataset.target); const shown = input.type === 'password'; input.type = shown ? 'text' : 'password'; button.innerHTML = S.icon(shown ? 'eye-slash' : 'eye'); button.setAttribute('aria-label', shown ? 'Şifreyi gizle' : 'Şifreyi göster'); }
  });
  S.render();
  if (window.SalonSchedule?.notice) S.toast(window.SalonSchedule.notice);
  if (window.SalonSchedule?.error) {
    S.toast(window.SalonSchedule.error, true);
    const draft = window.SalonSchedule.draft;
    const appointment = draft && S.find('appointments', draft.id);
    if (appointment && S.canManageAppointment(appointment)) S.reschedule(appointment, draft);
  }
})(window.Salon);
