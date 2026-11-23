(function (S) {
  'use strict';
  const myAppointments = () => S.db.appointments.filter(a => a.customerId === S.customerId);
  S.customerDashboard = function () {
    const appointments = myAppointments(), upcoming = S.sorted(appointments.filter(a => S.isActive(a) && a.date >= S.dateISO()));
    const completed = S.sorted(appointments.filter(S.isFinished)).reverse(), campaigns = S.db.campaigns.filter(c => c.status === 'Aktif' && c.start <= S.dateISO() && c.end >= S.dateISO());
    document.getElementById('view').innerHTML = S.heading(`Hoş geldiniz, ${S.db.profiles.customer.firstName} ☀`, 'Kendinize ayırdığınız güzel bir gün, küçük bir randevuyla başlar.', `<a class="btn btn-primary" href="${S.route('customer', 'booking')}">${S.icon('plus-lg')} Yeni Randevu Oluştur</a>`) + `<div class="welcome-banner"><div><div class="eyebrow">SİZE ÖZEL BİR BAKIM DENEYİMİ</div><h2 class="mt-2">Biraz yavaşlayın.<br>Şimdi sizin zamanınız.</h2><p>Sevdiğiniz uzmanlar, size iyi gelen bakımlar.<br>Bir sonraki güzellik molanızı birlikte planlayalım.</p><a href="${S.route('customer', 'services')}" class="btn btn-primary btn-sm">Hizmetleri Keşfet ${S.icon('arrow-up-right')}</a></div>${S.image('facial.jpg', 'Özenli bir cilt bakımından bir an')}</div>` + S.stats([
      ['Yaklaşan Randevularım', upcoming.length, 'calendar2-heart', 'Güzellik molanız yaklaşıyor'],
      ['Onay Bekleyen', appointments.filter(a => a.status === 'Onay Bekliyor').length, 'hourglass-split', 'Uzmanınızın onayı bekleniyor', 'peach'],
      ['Tamamlanan Randevular', completed.length, 'check2-circle', 'Birlikte güzelleşen anlar', 'lilac'],
      ['Kullanılabilir Kampanyalar', campaigns.length, 'gift', 'Size özel küçük ayrıcalıklar', 'blue']
    ]) + `<div class="dashboard-grid"><div><div class="panel no-pad mb-4"><div class="panel-heading"><h2>Yaklaşan Randevularım</h2><a class="link-arrow" href="${S.route('customer', 'appointments')}">Tümünü Gör ${S.icon('arrow-up-right')}</a></div>${S.table(S.headers.customer, S.appointmentRows(upcoming.slice(0, 3)))}</div><div class="panel"><div class="card-title-row"><h3>Son Ziyaretlerim</h3><a class="link-arrow" href="${S.route('customer', 'history')}">Geçmişim ${S.icon('arrow-up-right')}</a></div>${completed.length ? completed.slice(0, 2).map(a => { const { service, expert } = S.appointmentInfo(a); return `<div class="appointment-mini"><div class="date-tile"><strong>${new Date(a.date + 'T12:00').getDate()}</strong>${S.date(a.date, { month: 'short', day: undefined, year: undefined })}</div><div class="flex-grow-1"><h3>${S.e(service.name)}</h3><p>${S.e(expert.name)} · ${S.money(a.price)}</p></div><button class="btn btn-light btn-sm" data-action="review" data-id="${a.id}">${S.icon('star')} Değerlendir</button></div>`; }).join('') : S.empty('Henüz tamamlanan ziyaretiniz yok.')}</div></div><div><div class="panel mb-4"><div class="card-title-row"><h3>Size İyi Gelecek Bakımlar</h3>${S.icon('flower1')}</div>${S.db.services.filter(x => x.status === 'Aktif').slice(0, 3).map(s => `<div class="service-mini">${S.image(s.image, s.name)}<div><h3>${S.e(s.name)}</h3><p>${s.duration} dakika · ${S.money(s.price)}</p></div><a class="icon-btn" href="${S.route('customer', 'booking', 'service=' + s.id)}" aria-label="${S.e(s.name)} randevusu al">${S.icon('arrow-up-right')}</a></div>`).join('')}</div>${campaigns[0] ? `<div class="promo-card"><div class="eyebrow">KÜÇÜK BİR AYRICALIK</div><h3>${S.e(campaigns[0].name)}</h3><p>${S.e(campaigns[0].description)}</p><span class="promo-code">${S.e(campaigns[0].code)}</span><div class="mt-3"><a class="link-arrow" href="${S.route('customer', 'booking', 'service=' + campaigns[0].services[0])}">Kampanyayı Kullan ${S.icon('arrow-up-right')}</a></div><span class="promo-flower">✧</span></div>` : ''}</div></div>`;
  };
  S.views.favorites = function () {
    const services = S.db.services.filter(x => x.status === 'Aktif' && S.db.favorites.includes(x.id)), experts = S.db.employees.filter(x => x.status === 'Aktif' && S.db.favoriteExperts.includes(x.id));
    document.getElementById('view').innerHTML = S.heading('Favorilerim', 'Sevdiğiniz bakımlar ve güvendiğiniz uzmanlar, her zaman elinizin altında.') + `<h2 class="mb-4">Favori Hizmetlerim <span class="tag ms-2">${services.length}</span></h2><div class="row g-4 mb-5">${services.length ? services.map(s => `<div class="col-md-6 col-xl-4">${S.serviceCard(s)}</div>`).join('') : S.empty('Henüz favori hizmet eklemediniz.', `<a class="btn btn-outline-primary" href="${S.route('customer', 'services')}">Hizmetleri Keşfet</a>`)}</div><h2 class="mb-4">Favori Uzmanlarım <span class="tag ms-2">${experts.length}</span></h2><div class="row g-4">${experts.length ? experts.map(x => `<div class="col-md-6 col-xl-4">${S.expertCard(x)}</div>`).join('') : S.empty('Henüz favori uzman eklemediniz.')}</div>`;
  };
  S.views.history = function () {
    const list = S.sorted(myAppointments().filter(S.isFinished)).reverse();
    document.getElementById('view').innerHTML = S.heading('Randevu Geçmişim', 'Kendinize iyi baktığınız anları yeniden keşfedin.') + `<div class="panel no-pad">${S.table(['Randevu No', 'Hizmet', 'Uzman', 'Tarih', 'Ödenen Tutar', 'Durum', 'Değerlendirme', 'Detay'], list.map(a => {
      const { service, expert } = S.appointmentInfo(a), review = S.db.reviews.find(r => r.appointmentId === a.id), paid = S.db.payments.find(p => p.appointmentId === a.id && p.status === 'Ödendi');
      return `<tr><td>${S.e(a.id)}</td><td>${S.e(service.name)}</td><td>${S.e(expert.name)}</td><td>${S.shortDate(a.date)}</td><td>${S.money(paid?.amount || 0)}</td><td>${S.badge(a.status)}</td><td><button class="btn btn-light btn-sm" data-action="review" data-id="${a.id}">${review ? `<span class="star-color">${'★'.repeat(review.stars)}</span>` : S.icon('star') + ' Değerlendir'}</button></td><td>${S.actionLink('customer', 'appointment-detail', a.id)}</td></tr>`;
    }))}</div>`;
  };
  S.views.reviews = function () {
    const reviews = S.db.reviews.filter(r => myAppointments().some(a => a.id === r.appointmentId));
    document.getElementById('view').innerHTML = S.heading('Değerlendirmelerim', 'Deneyiminiz bizim için değerli. Görüşlerinizi paylaşın.') + `<div class="panel">${reviews.length ? reviews.map(r => { const a = S.find('appointments', r.appointmentId); return `<div class="review-card"><div class="d-flex justify-content-between align-items-center gap-3"><div><h3>${S.e(S.appointmentInfo(a).service.name)}</h3><span class="star-color">${'★'.repeat(r.stars)}${'☆'.repeat(5 - r.stars)}</span> <small class="text-muted ms-2">${S.date(r.date)}</small></div><button class="btn btn-light btn-sm" data-action="review" data-id="${a.id}">Düzenle</button></div><p class="small mt-3 mb-0">${S.e(r.comment)}</p></div>`; }).join('') : S.empty('Henüz bir değerlendirme yapmadınız.', `<a class="btn btn-primary" href="${S.route('customer', 'history')}">Geçmiş Randevularıma Git</a>`)}</div>`;
  };
  S.reviewModal = function (id) {
    const appointment = S.find('appointments', id);
    if (!appointment || appointment.customerId !== S.customerId || !S.isFinished(appointment)) return;
    const old = S.db.reviews.find(r => r.appointmentId === id); let stars = old?.stars || 5;
    const el = S.modal('Deneyiminizi Değerlendirin', `<p class="note">${S.e(S.appointmentInfo(appointment).service.name)} · ${S.date(appointment.date)}</p><label class="form-label">Puanınız</label><div class="review-stars mb-4" role="group" aria-label="1 ile 5 yıldız arasında puan verin">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-star="${n}" aria-label="${n} yıldız" aria-pressed="${n === stars}">${S.icon('star-fill')}</button>`).join('')}</div><label class="form-label" for="review-comment">Yorumunuz</label><textarea class="form-control" id="review-comment" name="comment" maxlength="1000" required>${S.e(old?.comment || '')}</textarea>`, async fd => { const values = { stars, comment: fd.get('comment').trim(), date: S.dateISO() }; if (!values.comment) return false; if (old) Object.assign(old, values); else S.db.reviews.push({ id: S.uid('D'), appointmentId: id, ...values }); if (!await S.save()) return false; S.render(); S.toast('Değerlendirmeniz kaydedildi. Teşekkür ederiz.'); }, 'Değerlendirmeyi Kaydet');
    const update = () => el.querySelectorAll('[data-star]').forEach(button => { button.classList.toggle('selected', Number(button.dataset.star) <= stars); button.setAttribute('aria-pressed', Number(button.dataset.star) === stars); });
    el.querySelectorAll('[data-star]').forEach(button => button.onclick = () => { stars = Number(button.dataset.star); update(); }); update();
  };
  S.views.booking = function () {
    const root = document.getElementById('view');
    const appointment = S.find('appointments', window.SalonBookedAppointmentId);
    if (appointment) {
      root.innerHTML = S.heading('Randevunuz için ilk adımı attınız.', 'Kendinize ayırdığınız bu güzel zamanı sabırsızlıkla bekliyoruz.') + `<div class="panel text-center py-5"><div class="avatar lg mx-auto mb-4">${S.icon('check2')}</div><div class="eyebrow mb-3">TALEBİNİZ ALINDI</div><h2>Randevu talebiniz oluşturuldu.</h2><p class="text-muted mt-3">${S.e(appointment.id)} · ${S.date(appointment.date)} · ${appointment.time}</p><p class="note">Uzmanınız onayladıktan sonra durumunu randevularınızdan takip edebilirsiniz.</p><div class="d-flex gap-3 justify-content-center flex-wrap mt-4"><a class="btn btn-primary" href="${S.route('customer', 'appointment-detail', 'id=' + encodeURIComponent(appointment.id))}">Randevuyu Görüntüle ${S.icon('arrow-up-right')}</a><a class="btn btn-light" href="${S.route('customer', 'dashboard')}">Panelime Dön</a></div></div>`;
      return;
    }
    const form = document.getElementById('booking-form');
    const errors = document.getElementById('booking-errors');
    const preferredService = S.find('services', S.query.get('service')), preferredExpert = S.find('employees', S.query.get('expert'));
    const draft = S.bookingDraft || { step: 1, category: '', serviceId: preferredService?.status === 'Aktif' ? preferredService.id : '', employeeId: preferredExpert?.status === 'Aktif' ? preferredExpert.id : '', date: S.dateISO(1), time: '', note: '', contact: 'SMS', code: '' };
    if (errors && !S.bookingDraft) {
      const value = name => form.elements.namedItem(name).value;
      const selected = S.find('services', value('serviceId'));
      const expert = S.find('employees', value('employeeId'));
      if (selected?.status === 'Aktif') { draft.serviceId = selected.id; draft.step = 2; }
      if (selected?.status === 'Aktif' && expert?.status === 'Aktif' && selected.experts.includes(expert.id)) {
        draft.employeeId = expert.id;
        draft.step = 3;
      }
      if (/^\d{4}-\d{2}-\d{2}$/.test(value('date'))) draft.date = value('date');
      if (draft.step === 3 && /^\d{2}:\d{2}$/.test(value('time'))) { draft.time = value('time'); draft.step = 4; }
      draft.note = value('note').slice(0, 1000);
      draft.code = value('code').slice(0, 30);
      if (['SMS', 'E-posta', 'Telefon'].includes(value('contact'))) draft.contact = value('contact');
    }
    S.bookingDraft = draft;
    root.innerHTML = S.heading('Yeni Randevu Oluştur', 'Kendinize ayıracağınız zamanı birkaç küçük adımda planlayın.') + `<div class="steps-row">${['Hizmet Seçimi', 'Uzman Seçimi', 'Tarih & Saat', 'Onay & Özet'].map((label, i) => `<div class="step-indicator ${draft.step === i + 1 ? 'active' : draft.step > i + 1 ? 'complete' : ''}"><span class="step-number">${draft.step > i + 1 ? S.icon('check-lg') : i + 1}</span><span>${label}</span></div>`).join('')}</div><div class="booking-grid"><div class="panel"><div id="booking-step"></div><div class="booking-bottom"><button class="btn btn-light" id="booking-prev" ${draft.step === 1 ? 'disabled' : ''}>${S.icon('arrow-left')} Geri</button><button class="btn btn-primary" id="booking-next">${draft.step === 4 ? 'Randevuyu Onayla' : 'Devam Et'} ${S.icon(draft.step === 4 ? 'check2' : 'arrow-right')}</button></div></div><aside class="panel booking-summary" id="booking-summary"></aside></div>`;
    const service = () => S.find('services', draft.serviceId), expert = () => S.find('employees', draft.employeeId);
    const summary = () => {
      const selected = service(), discount = selected && draft.code ? S.discountFor(draft.code, selected.id, draft.date) : 0;
      document.getElementById('booking-summary').innerHTML = `<h3 class="mb-4">Randevu Özeti</h3>${S.image(selected?.image || 'facial.jpg', 'Seçili bakımın temsili görseli', 'booking-summary-photo')}<h3 class="mt-4">${S.e(selected?.name || 'Bakımınızı seçin')}</h3><div class="summary-line"><span>Süre</span><strong>${selected ? selected.duration + ' dakika' : '—'}</strong></div><div class="summary-line"><span>Uzman</span><strong>${S.e(expert()?.name || 'Henüz seçilmedi')}</strong></div><div class="summary-line"><span>Tarih</span><strong>${S.date(draft.date)}</strong></div><div class="summary-line"><span>Saat</span><strong>${draft.time || 'Henüz seçilmedi'}</strong></div>${discount ? `<div class="summary-line"><span>Kampanya indirimi</span><strong>−${S.money(discount)}</strong></div>` : ''}<div class="summary-total"><span>Toplam Tutar</span><strong class="price">${selected ? S.money(selected.price - discount) : '—'}</strong></div><div class="inline-info mt-4">${S.icon('shield-check')} Ödeme salonumuzda yapılır.<br><small class="text-muted">Şimdi yalnızca randevu talebi oluşturulur.</small></div>`;
    };
    const area = document.getElementById('booking-step');
    if (draft.step === 1) {
      area.innerHTML = `<div class="eyebrow mb-2">ADIM 01</div><h2>Size nasıl iyi gelelim?</h2><p class="note mb-4">Bakımınıza uygun bir hizmet seçin.</p><div class="mb-4">${S.select('booking-category', 'Tüm hizmet kategorileri', S.categories, draft.category)}</div><div id="booking-services" class="d-flex flex-column gap-3"></div>`;
      const listServices = () => {
        const items = S.db.services.filter(s => s.status === 'Aktif' && (!draft.category || s.category === draft.category));
        document.getElementById('booking-services').innerHTML = items.map(s => `<label class="booking-option"><input type="radio" name="booking-service" value="${s.id}" ${s.id === draft.serviceId ? 'checked' : ''}>${S.image(s.image, s.name)}<span><strong>${S.e(s.name)}</strong><small>${S.e(s.category)} · ${s.duration} dk</small></span><span class="option-price">${S.money(s.price)}</span></label>`).join('') || S.empty('Bu kategoride aktif hizmet yok.');
        document.querySelectorAll('[name="booking-service"]').forEach(input => input.onchange = () => { draft.serviceId = input.value; if (!service().experts.includes(draft.employeeId)) draft.employeeId = ''; draft.time = ''; summary(); });
      };
      document.getElementById('booking-category').onchange = event => { draft.category = event.target.value; listServices(); }; listServices();
    } else if (draft.step === 2) {
      const experts = S.db.employees.filter(e => e.status === 'Aktif' && service()?.experts.includes(e.id));
      area.innerHTML = `<div class="eyebrow mb-2">ADIM 02</div><h2>Güvendiğiniz ellerdesiniz.</h2><p class="note mb-4">${S.e(service().name)} için uygun uzmanlarımız.</p><div class="d-flex flex-column gap-3">${experts.map(e => `<label class="booking-option"><input type="radio" name="booking-expert" value="${e.id}" ${e.id === draft.employeeId ? 'checked' : ''}>${S.avatar(e.name, e.image, 'lg')}<span><strong>${S.e(e.name)}</strong><small>${S.e(e.specialty)}</small><br><small>${S.e(e.bio)}</small></span></label>`).join('') || S.empty('Bu hizmet için şu anda uygun uzman bulunmuyor.')}</div>`;
      document.querySelectorAll('[name="booking-expert"]').forEach(input => input.onchange = () => { draft.employeeId = input.value; draft.time = ''; summary(); });
    } else if (draft.step === 3) {
      area.innerHTML = `<div class="eyebrow mb-2">ADIM 03</div><h2>Size uygun bir zaman seçin.</h2><p class="note mb-4">Dolu saatler pasif gösterilir. Salonumuz pazar günleri kapalıdır.</p><label class="form-label" for="booking-date">Randevu tarihi</label><input class="form-control mb-4" id="booking-date" type="date" min="${S.dateISO()}" value="${draft.date}" required><label class="form-label mb-3">Uygun saatler</label><div id="booking-slots" class="slots"></div><div class="mt-4 note"><span class="dot"></span> Uygun <span class="ms-3 text-muted">— Dolu / kapalı</span></div>`;
      const paint = items => {
        document.getElementById('booking-slots').innerHTML = items.map(slot => `<button type="button" class="slot ${slot.time === draft.time ? 'active' : ''}" ${!slot.available ? 'disabled' : ''} data-time="${slot.time}" aria-pressed="${slot.time === draft.time}">${slot.time}</button>`).join('');
        document.querySelectorAll('[data-time]').forEach(button => button.onclick = () => { draft.time = button.dataset.time; paint(items); summary(); });
      };
      const slots = async () => {
        const selectedDate = draft.date, next = document.getElementById('booking-next'); next.disabled = true;
        document.getElementById('booking-slots').textContent = 'Uygun saatler yükleniyor...';
        try { const items = await S.loadSlots(draft.employeeId, selectedDate, service().duration, '', draft.serviceId); if (draft.date === selectedDate && draft.step === 3) { paint(items); next.disabled = false; } }
        catch (error) { if (draft.date === selectedDate) document.getElementById('booking-slots').textContent = 'Uygun saatler alınamadı. Tarihi yeniden seçin.'; S.toast(error.message, true); }
      };
      document.getElementById('booking-date').onchange = event => { draft.date = event.target.value; draft.time = ''; slots(); summary(); }; slots();
    } else {
      area.innerHTML = `<div class="eyebrow mb-2">ADIM 04</div><h2>Küçük detaylar, size özel bakım.</h2><p class="note mb-4">Randevunuzu onaylamadan önce son bilgileri tamamlayın.</p><label class="form-label" for="booking-note">Ek notunuz <span class="text-muted">(isteğe bağlı)</span></label><textarea id="booking-note" class="form-control mb-4" maxlength="1000" placeholder="Uzmanınızın bilmesini istediğiniz bir şey var mı?">${S.e(draft.note)}</textarea><label class="form-label" for="booking-contact">İletişim tercihi</label><select id="booking-contact" class="form-select mb-4">${['SMS', 'E-posta', 'Telefon'].map(v => `<option ${v === draft.contact ? 'selected' : ''}>${v}</option>`).join('')}</select><label class="form-label" for="booking-code">Kampanya / indirim kodu</label><div class="input-group"><input id="booking-code" class="form-control" value="${S.e(draft.code)}" placeholder="Örn. ISILTI15" maxlength="30"><button class="btn btn-outline-primary" id="apply-code">Uygula</button></div><div id="code-feedback" class="note mt-2"></div><div class="inline-info mt-4 mb-3">${S.icon('info-circle')} Randevu talebiniz uzman onayından sonra kesinleşir.</div><label class="d-flex align-items-start gap-2 small"><input class="form-check-input" id="booking-consent" type="checkbox"> Randevu bilgilerini kontrol ettim ve onaylıyorum.</label>`;
      document.getElementById('booking-note').oninput = e => draft.note = e.target.value;
      document.getElementById('booking-contact').onchange = e => draft.contact = e.target.value;
      document.getElementById('booking-code').oninput = e => { if (e.target.value.trim() !== draft.code) { draft.code = ''; summary(); document.getElementById('code-feedback').textContent = 'Kod değiştirildi. Yeniden uygulayın.'; } };
      document.getElementById('apply-code').onclick = () => { const code = document.getElementById('booking-code').value.trim(); const discount = S.discountFor(code, draft.serviceId, draft.date); draft.code = discount ? code : ''; document.getElementById('code-feedback').textContent = discount ? `${S.money(discount)} indirim uygulandı.` : 'Kod bu hizmet veya tarih için geçerli değil.'; summary(); };
    }
    summary();
    if (errors) {
      const alert = errors.cloneNode(true);
      alert.removeAttribute('id');
      root.querySelector('.steps-row').before(alert);
    }
    document.getElementById('booking-prev').onclick = () => { if (draft.step > 1) { draft.step--; S.render(); } };
    document.getElementById('booking-next').onclick = event => {
      if (draft.step === 1 && !service()) { S.toast('Lütfen bir hizmet seçin.', true); return; }
      if (draft.step === 2 && (!expert() || !service().experts.includes(expert().id))) { S.toast('Lütfen uygun bir uzman seçin.', true); return; }
      if (draft.step >= 3 && !S.available(draft.employeeId, draft.date, draft.time, service().duration)) { S.toast('Lütfen uygun bir tarih ve saat seçin.', true); return; }
      if (draft.step < 4) { draft.step++; S.render(); return; }
      if (!document.getElementById('booking-consent').checked) { S.toast('Lütfen randevu bilgilerini onaylayın.', true); return; }
      for (const name of ['serviceId', 'employeeId', 'date', 'time', 'note', 'contact', 'code']) {
        form.elements.namedItem(name).value = draft[name];
      }
      form.elements.namedItem('consent').value = 'true';
      form.elements.namedItem('revision').value = S.db.revision;
      event.currentTarget.disabled = true;
      form.requestSubmit();
    };
  };
})(window.Salon);
