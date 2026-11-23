(function (S) {
  'use strict';
  S.base = new URL(document.body.dataset.root || './', location.href);
  S.role = document.body.dataset.role || 'public';
  S.page = document.body.dataset.page || 'home';
  S.query = new URLSearchParams(location.search);
  S.views = {};
  S.escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  S.e = S.escape;
  // HTML pattern, modern tarayıcıların Unicode v kipinde de geçerlidir.
  S.phonePattern = String.raw`\+?[0-9\s\(\)\-]{10,20}`;
  S.url = path => {
    if (document.body.dataset.routing === 'controller') {
      path = path.replace(/^pages\/(customer|employee|admin)\/([a-z-]+)\.html(?=[?#]|$)/, '$1/$2')
        .replace(/^index\.html(?=[?#]|$)/, '')
        .replace(/^(login|register)\.html(?=[?#]|$)/, '$1');
    }
    return new URL(path, S.base).href;
  };
  S.route = (role, page, query = '') => S.url(`pages/${role}/${page}.html${query ? '?' + query : ''}`);
  S.image = (name, alt, className = '', extra = '') => `<img src="${S.url(name?.startsWith('media/profile/') ? name : 'images/' + (name || 'facial.jpg'))}" alt="${S.e(alt)}" class="${className}" ${extra} loading="lazy">`;
  S.icon = name => `<i class="bi bi-${name}" aria-hidden="true"></i>`;
  S.money = value => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 }).format(Number(value) || 0);
  S.date = (value, options = {}) => value ? new Date(value + 'T12:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', ...options }) : '—';
  S.shortDate = value => S.date(value, { day: '2-digit', month: 'short', year: undefined });
  S.initials = name => name.split(' ').map(part => part[0]).slice(0, 2).join('');
  S.avatar = (name, image = '', size = '') => image ? S.image(image, name + ' için temsili fotoğraf', `avatar ${size}`) : `<span class="avatar ${size}">${S.e(S.initials(name || '?'))}</span>`;
  S.brand = () => `<a href="${S.url('index.html')}" class="brand" aria-label="Lumière ana sayfa"><span class="brand-mark">ℒ</span><span><span class="brand-name">lumière</span><small>BEAUTY & WELLNESS</small></span></a>`;
  S.statusClass = status => ({ 'Onay Bekliyor': 'pending', 'Onaylandı': 'confirmed', 'Müşteri Bekleniyor': 'waiting', 'İşlem Başladı': 'progress', 'İşlem Tamamlandı': 'done', 'Tamamlandı': 'done', 'İptal Edildi': 'cancel', 'Aktif': 'confirmed', 'Pasif': 'inactive', 'Ödendi': 'done', 'Bekliyor': 'pending', 'İade Edildi': 'inactive', 'Kritik Stok': 'cancel' }[status] || 'inactive');
  S.badge = status => `<span class="badge status-${S.statusClass(status)}">${S.e(status)}</span>`;
  S.heading = (title, subtitle, action = '') => `<div class="page-heading"><div><nav aria-label="İçerik yolu"><ol class="breadcrumb"><li class="breadcrumb-item">${S.role === 'customer' ? 'Müşteri' : S.role === 'employee' ? 'Uzman' : 'Yönetim'} Paneli</li><li class="breadcrumb-item active" aria-current="page">${S.e(title)}</li></ol></nav><h1>${S.e(title)}</h1><p>${S.e(subtitle)}</p></div>${action}</div>`;
  S.stat = (label, value, icon, foot = '', color = '') => `<div class="stat-card ${color}"><div class="stat-top"><span>${S.e(label)}</span><span class="stat-icon">${S.icon(icon)}</span></div><div class="stat-value">${S.e(value)}</div><div class="stat-foot">${foot || 'Kayıtlardan hesaplanır'}</div></div>`;
  S.stats = (items, cols = 4) => `<div class="row g-3 mb-4">${items.map((item, i) => `<div class="col-6 col-xl-${12 / cols}">${S.stat(...item)}</div>`).join('')}</div>`;
  S.empty = (text, link = '') => `<div class="empty-state">${S.icon('flower1')}<p>${S.e(text)}</p>${link}</div>`;
  S.table = (headers, rows, empty = 'Seçiminize uygun kayıt bulunamadı.') => `<div class="table-responsive"><table class="table"><thead><tr>${headers.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.length ? rows.join('') : `<tr><td colspan="${headers.length}">${S.empty(empty)}</td></tr>`}</tbody></table></div><div class="table-footer"><span>${rows.length} kayıt gösteriliyor</span><span>Lumière • Salon yönetimi</span></div>`;
  S.iconButton = (action, id, icon, title, extra = '') => `<button type="button" class="icon-btn ${action === 'delete' ? 'danger' : ''}" data-action="${action}" data-id="${S.e(id)}" aria-label="${S.e(title)}" title="${S.e(title)}" ${extra}>${S.icon(icon)}</button>`;
  S.actionLink = (role, page, id, title = 'Detay') => `<a class="icon-btn" href="${S.route(role, page, 'id=' + encodeURIComponent(id))}" aria-label="${S.e(title)}" title="${S.e(title)}">${S.icon('arrow-up-right')}</a>`;
  S.search = (placeholder = 'Kayıtlarda ara...', id = 'search') => `<div class="search-field">${S.icon('search')}<input class="form-control" id="${id}" type="search" placeholder="${S.e(placeholder)}" aria-label="${S.e(placeholder)}"></div>`;
  S.select = (id, label, values, selected = '') => `<select id="${id}" class="form-select" aria-label="${S.e(label)}"><option value="">${S.e(label)}</option>${values.map(v => { const [value, text] = Array.isArray(v) ? v : [v, v]; return `<option value="${S.e(value)}" ${value === selected ? 'selected' : ''}>${S.e(text)}</option>`; }).join('')}</select>`;
  S.match = (value, search) => String(value || '').toLocaleLowerCase('tr-TR').includes(search.toLocaleLowerCase('tr-TR'));
  S.onFilters = function (selector, callback) { document.querySelectorAll(selector).forEach(el => el.addEventListener(el.tagName === 'SELECT' || el.type === 'date' || el.type === 'time' ? 'change' : 'input', callback)); };
  S.toast = function (message, error = false) {
    const container = document.getElementById('toast-region');
    const element = document.createElement('div'); element.className = 'toast'; element.setAttribute('role', error ? 'alert' : 'status');
    element.innerHTML = `<div class="toast-body d-flex align-items-center gap-3">${S.icon(error ? 'exclamation-circle' : 'check-circle')}<span class="flex-grow-1">${S.e(message)}</span><button type="button" class="btn-close" data-bs-dismiss="toast" aria-label="Kapat"></button></div>`;
    container.append(element); const toast = new bootstrap.Toast(element, { delay: 4500 });
    element.addEventListener('hidden.bs.toast', () => element.remove()); toast.show();
  };
  S.modal = function (title, body, onSubmit = null, submitLabel = 'Kaydet', large = false) {
    const el = document.getElementById('app-modal');
    el.querySelector('.modal-dialog').className = `modal-dialog modal-dialog-centered modal-dialog-scrollable${large ? ' modal-lg' : ''}`;
    el.querySelector('.modal-content').innerHTML = `<form id="modal-form"><div class="modal-header"><h2 class="modal-title" id="modal-title">${S.e(title)}</h2><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Kapat"></button></div><div class="modal-body">${body}</div><div class="modal-footer"><button type="button" class="btn btn-light" data-bs-dismiss="modal">${onSubmit ? 'Vazgeç' : 'Kapat'}</button>${onSubmit ? `<button type="submit" class="btn btn-primary">${S.e(submitLabel)}</button>` : ''}</div></form>`;
    const modal = bootstrap.Modal.getOrCreateInstance(el); modal.show();
    el.querySelector('form').addEventListener('submit', async event => {
      event.preventDefault(); const submit = event.target.querySelector('[type=submit]');
      if (!onSubmit || submit?.disabled) return;
      if (submit) submit.disabled = true;
      try { if (await onSubmit(new FormData(event.target), event.target) !== false) modal.hide(); }
      catch (error) { S.toast(error.message || 'İşlem tamamlanamadı.', true); }
      finally { if (submit) submit.disabled = false; }
    });
    el.addEventListener('shown.bs.modal', () => el.querySelector('input,select,textarea,button')?.focus(), { once: true });
    return el;
  };
  S.confirm = (title, text, callback, label = 'Onayla') => S.modal(title, `<p class="mb-0">${S.e(text)}</p>`, () => callback(), label);
  S.field = function (field, value = '') {
    const id = 'field-' + field.key, required = field.required !== false, attrs = `id="${id}" name="${field.key}" ${required ? 'required' : ''}`;
    let control;
    if (field.type === 'select' || field.type === 'multi') {
      control = `<select class="form-select" ${attrs} ${field.type === 'multi' ? 'multiple size="4"' : ''}>${field.type === 'multi' ? '' : '<option value="">Seçiniz</option>'}${(typeof field.options === 'function' ? field.options() : field.options).map(option => { const [v, t] = Array.isArray(option) ? option : [option, option]; return `<option value="${S.e(v)}" ${(Array.isArray(value) ? value.includes(v) : String(value) === String(v)) ? 'selected' : ''}>${S.e(t)}</option>`; }).join('')}</select>`;
    } else if (field.type === 'textarea') {
      control = `<textarea class="form-control" ${attrs} maxlength="2000">${S.e(value)}</textarea>`;
    } else {
      control = `<input class="form-control" ${attrs} type="${field.type || 'text'}" value="${S.e(value)}" ${field.type === 'number' ? `min="${field.min ?? 0}" step="${field.step || 1}" ${field.max !== undefined ? `max="${field.max}"` : ''}` : 'maxlength="180"'} ${field.type === 'tel' ? `pattern="${S.phonePattern}"` : ''}>`;
    }
    return `<div class="${field.wide ? 'col-12' : 'col-md-6'}"><label class="form-label" for="${id}">${S.e(field.label)} ${required ? '<span class="required">*</span>' : ''}</label>${control}${field.hint ? `<div class="note mt-1">${S.e(field.hint)}</div>` : ''}</div>`;
  };
  S.formValues = (formData, fields) => Object.fromEntries(fields.map(field => [field.key, field.type === 'multi' ? formData.getAll(field.key) : field.type === 'number' ? Number(formData.get(field.key)) : (formData.get(field.key) || '').trim()]));
  S.serviceCard = function (service, publicView = false) {
    if (S.role === 'employee' && !publicView) {
      return `<div class="service-card"><div class="service-image">${S.image(service.image, service.name + ' temsili hizmet görseli', 'service-photo')}</div><div class="service-card-body"><span class="tag">${S.e(service.category)}</span><h3>${S.e(service.name)}</h3><p>${S.e(service.description)}</p><div class="service-meta"><span>${S.icon('clock')} ${service.duration} dakika</span><strong class="price">${S.money(service.price)}</strong></div><div class="inline-info">${S.icon('person-check')} Bu hizmete atanmış uzmansınız.</div></div></div>`;
    }
    return `<div class="service-card"><div class="service-image">${S.image(service.image, service.name + ' temsili hizmet görseli', 'service-photo')}<button class="favorite-btn ${S.db.favorites.includes(service.id) ? 'selected' : ''}" data-action="favorite-service" data-id="${service.id}" aria-label="${S.e(service.name)} favorisini değiştir" aria-pressed="${S.db.favorites.includes(service.id)}">${S.icon(S.db.favorites.includes(service.id) ? 'heart-fill' : 'heart')}</button></div><div class="service-card-body"><span class="tag">${S.e(service.category)}</span><h3>${S.e(service.name)}</h3><p>${S.e(service.description)}</p><div class="service-meta"><span>${S.icon('clock')} ${service.duration} dakika</span><strong class="price">${S.money(service.price)}</strong></div><a class="btn btn-outline-primary w-100" href="${S.route('customer', 'booking', 'service=' + service.id)}">Randevu Al ${S.icon('arrow-up-right')}</a></div></div>`;
  };
  S.expertCard = expert => `<div class="expert-card">${S.image(expert.image, expert.name + ' için temsili uzman fotoğrafı')}<div class="expert-content"><h3>${S.e(expert.name)}</h3><p class="text-sage">${S.e(expert.specialty)}</p><p class="bio">${S.e(expert.bio)}</p><div class="d-flex gap-2"><a class="btn btn-outline-primary flex-grow-1" href="${S.route('customer', 'booking', 'expert=' + expert.id)}">Randevu Al ${S.icon('arrow-up-right')}</a><button class="icon-btn favorite-btn ${S.db.favoriteExperts.includes(expert.id) ? 'selected' : ''}" style="height:42px;width:42px" data-action="favorite-expert" data-id="${expert.id}" aria-label="${S.e(expert.name)} favorisini değiştir" aria-pressed="${S.db.favoriteExperts.includes(expert.id)}">${S.icon(S.db.favoriteExperts.includes(expert.id) ? 'heart-fill' : 'heart')}</button></div></div></div>`;
  S.customerId = S.db.currentUser?.role === 'customer' ? S.db.currentUser.personId : '';
  S.employeeId = S.db.currentUser?.role === 'employee' ? S.db.currentUser.personId : '';
  S.csrfField = () => `<input type="hidden" name="${S.e(document.querySelector?.('meta[name="_csrf_parameter"]')?.content || '_csrf')}" value="${S.e(document.querySelector?.('meta[name="_csrf"]')?.content || '')}">`;
  S.logout = () => { const form = document.createElement('form'); form.method = 'post'; form.action = S.url('logout'); form.innerHTML = S.csrfField(); document.body.append(form); form.submit(); };
  S.newAppointmentId = () => 'RND-' + new Date().getFullYear() + '-' + (globalThis.crypto?.randomUUID?.() || (Date.now().toString(36) + Math.random().toString(36).slice(2, 10))).slice(0, 12).toUpperCase();
  S.canManageAppointment = a => ['Onay Bekliyor', 'Onaylandı', 'Müşteri Bekleniyor'].includes(a.status) && a.date >= S.dateISO();
  S.appointmentInfo = a => ({ service: S.find('services', a.serviceId) || { name: 'Kaldırılmış hizmet', category: '—', image: 'facial.jpg' }, expert: S.find('employees', a.employeeId) || { name: 'Atanmamış uzman', image: '' }, customer: S.find('customers', a.customerId) || { name: 'Kaldırılmış müşteri', email: '—', phone: '—' } });
  S.appointmentRows = function (appointments, mode = 'customer') {
    return appointments.map(a => {
      const { service, expert, customer } = S.appointmentInfo(a);
      const actions = `${S.actionLink(S.role, 'appointment-detail', a.id)}${S.canManageAppointment(a) ? S.iconButton('reschedule', a.id, 'calendar2-week', 'Saat değiştir') + S.iconButton('cancel-appointment', a.id, 'x-lg', 'Randevuyu iptal et') : ''}`;
      if (mode === 'employee') return `<tr><td><strong>${a.time}</strong><br><small class="text-muted">${S.shortDate(a.date)}</small></td><td>${S.e(a.id)}</td><td><div class="name-cell">${S.avatar(customer.name)}<strong>${S.e(customer.name)}</strong></div></td><td>${S.e(service.name)}</td><td>${a.duration} dk</td><td>${S.badge(a.status)}</td><td>${S.actionLink('employee', 'appointment-detail', a.id, 'İşlem ekranını aç')}</td></tr>`;
      if (mode === 'admin') return `<tr><td><a href="${S.route('admin', 'appointment-detail', 'id=' + a.id)}">${S.e(a.id)}</a></td><td><div class="name-cell">${S.avatar(customer.name)}<strong>${S.e(customer.name)}</strong></div></td><td>${S.e(service.name)}</td><td>${S.e(expert.name)}</td><td>${S.shortDate(a.date)}<br><small class="text-muted">${a.time}</small></td><td>${S.money(a.price)}</td><td>${S.badge(a.status)}</td><td><div class="table-actions">${S.actionLink('admin', 'appointment-detail', a.id)}${S.iconButton('edit-appointment', a.id, 'pencil', 'Düzenle / Çalışan ata / Durum değiştir')}${S.iconButton('appointment-menu', a.id, 'three-dots', 'Diğer işlemler')}</div></td></tr>`;
      return `<tr><td><a href="${S.route('customer', 'appointment-detail', 'id=' + a.id)}">${S.e(a.id)}</a></td><td><strong>${S.e(service.name)}</strong><br><small class="text-muted">${a.duration} dakika</small></td><td><div class="name-cell">${S.avatar(expert.name, expert.image)}<span>${S.e(expert.name)}</span></div></td><td>${S.shortDate(a.date)}<br><small class="text-muted">${a.time}</small></td><td>${S.money(a.price)}</td><td>${S.badge(a.status)}${a.reminder ? '<br><small class="text-muted">Hatırlatma gönderildi</small>' : ''}</td><td><div class="table-actions">${actions}</div></td></tr>`;
    });
  };
  S.headers = {
    customer: ['Randevu No', 'Hizmet / Süre', 'Uzman', 'Tarih & Saat', 'Ücret', 'Durum', 'İşlem'],
    employee: ['Saat', 'Randevu No', 'Müşteri', 'Hizmet', 'Süre', 'Durum', 'İşlem'],
    admin: ['Randevu No', 'Müşteri', 'Hizmet', 'Uzman', 'Tarih & Saat', 'Ücret', 'Durum', 'İşlem']
  };
  S.sorted = list => [...list].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  S.exportCSV = function (name, headers, rows) {
    const cell = value => { let v = String(value ?? ''); if (/^[=+@-]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
    const blob = new Blob(['\uFEFF' + [headers, ...rows].map(row => row.map(cell).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
})(window.Salon);
