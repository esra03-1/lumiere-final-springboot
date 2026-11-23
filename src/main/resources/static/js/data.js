/* Veriler Thymeleaf Model üzerinden gelir; değişiklikler Java controller ve JPA ile kaydedilir. */
window.Salon = window.Salon || {};
(function (S) {
  'use strict';
  S.dateISO = function (offset = 0) {
    const date = new Date(); date.setDate(date.getDate() + offset);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  };
  S.statuses = ['Onay Bekliyor', 'Onaylandı', 'Müşteri Bekleniyor', 'İşlem Başladı', 'İşlem Tamamlandı', 'Tamamlandı', 'İptal Edildi'];
  S.categories = ['Cilt Bakımı', 'El & Ayak Bakımı', 'Saç Tasarımı', 'Kaş & Kirpik', 'Makyaj', 'Epilasyon', 'Masaj & Bakım'];
  if (!window.SalonBootstrap) throw new Error('Uygulamayı Spring Boot sunucusundan açın.');
  S.db = window.SalonBootstrap;
  const clone = value => JSON.parse(JSON.stringify(value));
  let committed = clone(S.db);
  const arrays = ['customers', 'employees', 'services', 'appointments', 'products', 'campaigns', 'payments', 'reviews'];
  S.sync = state => {
    for (const key of arrays) {
      const existing = new Map(S.db[key].map(item => [item.id, item]));
      S.db[key] = state[key].map(item => Object.assign(existing.get(item.id) || {}, item));
    }
    for (const [role, profile] of Object.entries(state.profiles)) Object.assign(S.db.profiles[role] ||= {}, profile);
    for (const role of Object.keys(S.db.profiles)) if (!state.profiles[role]) delete S.db.profiles[role];
    Object.assign(S.db.settings, state.settings);
    S.db.favorites = [...state.favorites]; S.db.favoriteExperts = [...state.favoriteExperts]; S.db.revision = state.revision;
    S.db.currentUser = state.currentUser || null; S.slotCache?.clear();
    committed = clone(S.db);
  };
  S.request = async (path, values) => {
    const response = await fetch(new URL(path, S.base), {
      method: values === undefined ? 'GET' : 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', [document.querySelector?.('meta[name="_csrf_header"]')?.content || 'X-CSRF-TOKEN']: document.querySelector?.('meta[name="_csrf"]')?.content || '' },
      ...(values === undefined ? {} : { body: JSON.stringify(values) })
    });
    const result = await response.json();
    if (!response.ok) { if (response.status === 401) location.href = S.url('login?expired'); const error = new Error(result.message || 'İşlem kaydedilemedi.'); error.status = response.status; throw error; }
    return result;
  };
  S.save = async function () {
    if (S.saving) { S.toast('Önceki işlemin tamamlanmasını bekleyin.', true); return false; }
    const changes = [];
    for (const key of arrays) {
      const before = new Map(committed[key].map(item => [item.id, item]));
      for (const item of S.db[key]) {
        if (JSON.stringify(before.get(item.id)) !== JSON.stringify(item)) changes.push({ collection: key, id: item.id, operation: 'upsert', value: item });
        before.delete(item.id);
      }
      for (const id of before.keys()) changes.push({ collection: key, id, operation: 'delete' });
    }
    for (const key of ['favorites', 'favoriteExperts']) {
      for (const id of S.db[key]) if (!committed[key].includes(id)) changes.push({ collection: key, id, operation: 'upsert' });
      for (const id of committed[key]) if (!S.db[key].includes(id)) changes.push({ collection: key, id, operation: 'delete' });
    }
    for (const [role, profile] of Object.entries(S.db.profiles)) if (JSON.stringify(profile) !== JSON.stringify(committed.profiles[role])) changes.push({ collection: 'profiles', id: S.db.currentUser.id, operation: 'upsert', value: profile });
    if (JSON.stringify(S.db.settings) !== JSON.stringify(committed.settings)) changes.push({ collection: 'settings', id: 'salon', operation: 'upsert', value: S.db.settings });
    if (!changes.length) return true;
    S.saving = true; document.body.classList.add('is-saving');
    try { S.sync(await S.request('api/changes', { revision: committed.revision, changes })); return true; }
    catch (error) {
      S.sync(committed);
      if (error.status === 409) { try { S.sync(await S.request('api/state')); } catch (_) {} }
      S.toast(error.message || 'Sunucuya ulaşılamadı. Değişiklik kaydedilmedi.', true); S.refresh?.(); return false;
    } finally { S.saving = false; document.body.classList.remove('is-saving'); }
  };
  S.slotCache = new Map();
  S.loadSlots = async (employeeId, date, duration, excludeId = '', serviceId = '') => {
    const query = new URLSearchParams({ employeeId, date, serviceId, excludeId });
    const result = await S.request('api/availability?' + query);
    S.slotCache.set([employeeId, date, duration, excludeId].join('|'), result); return result;
  };
  S.find = (collection, id) => S.db[collection].find(item => item.id === id);
  S.uid = prefix => `${prefix}${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
  S.isFinished = a => a.status === 'Tamamlandı';
  S.isActive = a => !['İşlem Tamamlandı', 'Tamamlandı', 'İptal Edildi'].includes(a.status);
  S.minutes = time => { const [h, m] = time.split(':').map(Number); return h * 60 + m; };
  S.available = function (employeeId, date, time, duration, excludeId = '') {
    const cached = S.slotCache.get([employeeId, date, duration, excludeId].join('|'));
    if (cached) return cached.some(slot => slot.time === time && slot.available);
    const employee = S.find('employees', employeeId);
    const parsedDate = new Date(date + 'T12:00');
    if (!employee || employee.status !== 'Aktif' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsedDate.getTime()) || parsedDate.getDate() !== Number(date.slice(8, 10)) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time) || !Number.isFinite(Number(duration)) || Number(duration) <= 0 || date < S.dateISO()) return false;
    const start = S.minutes(time), open = S.minutes(S.db.settings.opening), close = S.minutes(S.db.settings.closing);
    if (!Number.isFinite(start) || start < open || start + Number(duration) > close || new Date(date + 'T12:00').getDay() === 0) return false;
    return !S.db.appointments.some(a => a.id !== excludeId && a.employeeId === employeeId && a.date === date && a.status !== 'İptal Edildi' && start < S.minutes(a.time) + Number(a.duration) && start + Number(duration) > S.minutes(a.time));
  };
  S.timeSlots = function (employeeId, date, duration, excludeId = '') {
    const cached = S.slotCache.get([employeeId, date, duration, excludeId].join('|')); if (cached) return cached;
    const slots = [];
    for (let m = S.minutes(S.db.settings.opening); m + Number(duration) <= S.minutes(S.db.settings.closing); m += 30) {
      const time = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
      slots.push({ time, available: S.available(employeeId, date, time, duration, excludeId) });
    }
    return slots;
  };
  S.discountFor = function (code, serviceId, date, basePrice = null) {
    const campaign = S.db.campaigns.find(c => c.code.toLocaleUpperCase('tr-TR') === code.trim().toLocaleUpperCase('tr-TR') && c.status === 'Aktif' && c.start <= date && c.end >= date && c.services.includes(serviceId));
    const service = S.find('services', serviceId);
    const price = basePrice === null ? service?.price : basePrice;
    if (!campaign || !service) return 0;
    const priceCents = Math.round(price * 100);
    const discountCents = campaign.type === 'Yüzde'
      ? Math.round(priceCents * Math.round(campaign.value * 100) / 10000)
      : Math.round(campaign.value * 100);
    return Math.min(priceCents, discountCents) / 100;
  };
  S.appointmentPriceAt = function (appointment, date) {
    if (!appointment.code || date === appointment.date) return { price: appointment.price, discount: appointment.discount || 0 };
    const basePrice = appointment.price + (appointment.discount || 0);
    const discount = S.discountFor(appointment.code, appointment.serviceId, date, basePrice);
    return { price: (Math.round(basePrice * 100) - Math.round(discount * 100)) / 100, discount };
  };
  S.setStatus = function (appointment, status) {
    appointment.status = status;
    if (status === 'İptal Edildi') appointment.reminder = false;
  };
})(window.Salon);
