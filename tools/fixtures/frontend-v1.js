/* Yalnızca frontend demosu. localStorage bir veritabanı değildir.
   Burada gerçek oturum, rol kontrolü, API isteği veya ödeme işlemi yapılmaz. */
window.Salon = window.Salon || {};
(function (S) {
  'use strict';
  S.dateISO = function (offset = 0) {
    const date = new Date(); date.setDate(date.getDate() + offset);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  };
  S.statuses = ['Onay Bekliyor', 'Onaylandı', 'Müşteri Bekleniyor', 'İşlem Başladı', 'İşlem Tamamlandı', 'Tamamlandı', 'İptal Edildi'];
  S.categories = ['Cilt Bakımı', 'El & Ayak Bakımı', 'Saç Tasarımı', 'Kaş & Kirpik', 'Makyaj', 'Epilasyon', 'Masaj & Bakım'];
  S.seed = function () {
    const customers = [
      { id: 'M001', name: 'Elif Yılmaz', email: 'elif@example.com', phone: '0532 123 45 67', joined: S.dateISO(-240), status: 'Aktif' },
      { id: 'M002', name: 'Zeynep Demir', email: 'zeynep@example.com', phone: '0533 234 56 78', joined: S.dateISO(-220), status: 'Aktif' },
      { id: 'M003', name: 'Ayşe Kaya', email: 'ayse@example.com', phone: '0534 345 67 89', joined: S.dateISO(-210), status: 'Aktif' },
      { id: 'M004', name: 'Melis Arslan', email: 'melis@example.com', phone: '0535 456 78 90', joined: S.dateISO(-200), status: 'Pasif' }
    ];
    const employees = [
      { id: 'U001', name: 'Ece Aydın', specialty: 'Cilt Bakımı Uzmanı', categories: ['Cilt Bakımı', 'Kaş & Kirpik', 'Epilasyon', 'Masaj & Bakım'], email: 'ece@example.com', phone: '0532 111 22 33', days: 'Pazartesi – Cumartesi', status: 'Aktif', image: 'ece.jpg', bio: '8 yıllık deneyimiyle cildinizin ihtiyaçlarına özel, özenli bakım ritüelleri sunar.' },
      { id: 'U002', name: 'Derya Şahin', specialty: 'Manikür ve Pedikür Uzmanı', categories: ['El & Ayak Bakımı'], email: 'derya@example.com', phone: '0532 222 33 44', days: 'Pazartesi – Cumartesi', status: 'Aktif', image: 'derya.jpg', bio: 'Kusursuz detaylar ve sağlıklı tırnaklar için kişisel bakım deneyiminizi tasarlar.' },
      { id: 'U003', name: 'Merve Koç', specialty: 'Saç Tasarım Uzmanı', categories: ['Saç Tasarımı'], email: 'merve@example.com', phone: '0532 333 44 55', days: 'Pazartesi – Cumartesi', status: 'Aktif', image: 'merve.jpg', bio: 'Yüz hatlarınıza ve tarzınıza uygun doğal, modern saç tasarımları oluşturur.' },
      { id: 'U004', name: 'Selin Yalçın', specialty: 'Makyaj Uzmanı', categories: ['Makyaj', 'Kaş & Kirpik'], email: 'selin@example.com', phone: '0532 444 55 66', days: 'Pazartesi – Cumartesi', status: 'Aktif', image: 'selin.jpg', bio: 'Özel günlerinizde doğal güzelliğinizi vurgulayan zarif dokunuşlar yapar.' }
    ];
    const services = [
      { id: 'H001', name: 'Cilt Bakımı', category: 'Cilt Bakımı', duration: 60, price: 1500, experts: ['U001'], status: 'Aktif', image: 'facial.jpg', description: 'Cildinizi yenileyen, derinlemesine temizlik ve yoğun nem bakımı.' },
      { id: 'H002', name: 'Manikür', category: 'El & Ayak Bakımı', duration: 45, price: 650, experts: ['U002'], status: 'Aktif', image: 'manicure.jpg', description: 'Bakımlı eller için özenli tırnak şekillendirme ve renk dokunuşu.' },
      { id: 'H003', name: 'Pedikür', category: 'El & Ayak Bakımı', duration: 60, price: 850, experts: ['U002'], status: 'Aktif', image: 'manicure.jpg', description: 'Ayaklarınıza rahatlık veren kapsamlı bakım ve nemlendirme.' },
      { id: 'H004', name: 'Saç Kesimi', category: 'Saç Tasarımı', duration: 45, price: 1100, experts: ['U003'], status: 'Aktif', image: 'hair.jpg', description: 'Kişisel tarzınıza uygun kesim, profesyonel şekillendirme.' },
      { id: 'H005', name: 'Profesyonel Makyaj', category: 'Makyaj', duration: 60, price: 2200, experts: ['U004'], status: 'Aktif', image: 'makeup.jpg', description: 'Işıltınızı öne çıkaran, özel günlere yakışan kalıcı bir görünüm.' },
      { id: 'H006', name: 'Kaş Tasarımı', category: 'Kaş & Kirpik', duration: 30, price: 450, experts: ['U001', 'U004'], status: 'Aktif', image: 'makeup.jpg', description: 'Yüzünüzün doğal ifadesini tamamlayan ölçülü kaş tasarımı.' },
      { id: 'H007', name: 'Kirpik Lifting', category: 'Kaş & Kirpik', duration: 60, price: 1250, experts: ['U001', 'U004'], status: 'Aktif', image: 'makeup.jpg', description: 'Doğal kirpiklerinizde belirgin, kıvrımlı ve canlı bir etki.' },
      { id: 'H008', name: 'Bölgesel Epilasyon', category: 'Epilasyon', duration: 30, price: 700, experts: ['U001'], status: 'Aktif', image: 'facial.jpg', description: 'Cildinizin ihtiyacına göre planlanan bölgesel bakım uygulaması.' },
      { id: 'H009', name: 'Aromaterapi Masajı', category: 'Masaj & Bakım', duration: 60, price: 1800, experts: ['U001'], status: 'Aktif', image: 'massage.jpg', description: 'Bitkisel yağlar ve yumuşak dokunuşlarla kendinize bir mola verin.' }
    ];
    const appointments = [
      ['00121', 'M002', 'H001', 'U001', 0, '09:30', 'Tamamlandı'],
      ['00122', 'M003', 'H006', 'U001', 0, '11:00', 'İşlem Başladı'],
      ['00123', 'M001', 'H001', 'U001', 0, '14:00', 'Onaylandı'],
      ['00124', 'M002', 'H002', 'U002', 0, '13:00', 'Müşteri Bekleniyor'],
      ['00125', 'M001', 'H007', 'U004', 2, '11:00', 'Onay Bekliyor'],
      ['00126', 'M003', 'H004', 'U003', 0, '15:30', 'Onaylandı'],
      ['00127', 'M004', 'H005', 'U004', 1, '10:00', 'Onay Bekliyor'],
      ['00128', 'M001', 'H002', 'U002', -12, '13:00', 'Tamamlandı'],
      ['00129', 'M001', 'H004', 'U003', -24, '15:00', 'Tamamlandı'],
      ['00130', 'M003', 'H003', 'U002', -8, '14:00', 'Tamamlandı'],
      ['00131', 'M001', 'H006', 'U001', -5, '10:30', 'İptal Edildi'],
      ['00132', 'M002', 'H009', 'U001', 1, '12:00', 'Onaylandı']
    ].map(([id, customerId, serviceId, employeeId, day, time, status]) => {
      const date = S.dateISO(day), sunday = new Date(date + 'T12:00').getDay() === 0;
      return { id: `RND-2026-${id}`, customerId, serviceId, employeeId, date: sunday ? S.dateISO(day + (day > 0 ? 1 : -1)) : date, time, status, price: services.find(x => x.id === serviceId).price, duration: services.find(x => x.id === serviceId).duration, created: S.dateISO(day - 3), note: customerId === 'M001' ? 'Hassas cildim için uygun ürün tercih ediyorum.' : 'Özel bir not eklenmedi.', reminder: id === '00123', processNote: '', preferences: '', products: '', completionNote: '', nextSuggestion: '', contact: 'SMS', discount: 0 };
    });
    // Raporların geçmiş dönemlerini de gerçek demo kayıtlarından hesaplayabilmek için.
    for (let month = 1; month <= 5; month++) {
      for (let visit = 0; visit < 6; visit++) {
        const date = new Date(); date.setMonth(date.getMonth() - month, 3 + visit * 3);
        if (date.getDay() === 0) date.setDate(date.getDate() - 1);
        const service = services[(month + visit) % services.length];
        const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        appointments.push({ id: `RND-2026-00${200 + month * 10 + visit}`, customerId: customers[visit % customers.length].id, serviceId: service.id, employeeId: service.experts[0], date: iso, time: '10:00', duration: service.duration, price: service.price, status: visit === 5 ? 'İptal Edildi' : 'Tamamlandı', created: iso, note: 'Önceki dönem demo bakım kaydı.', reminder: true, contact: 'SMS' });
      }
    }
    appointments.filter(a => a.status === 'Tamamlandı').forEach(a => {
      const category = services.find(s => s.id === a.serviceId).category;
      a.processNote = 'Bakım planına uygun uygulama yapıldı.';
      a.completionNote = 'Müşteriye bakım sonrası öneriler paylaşıldı.';
      a.products = category === 'Cilt Bakımı' ? 'Cilt bakım serumu, Nemlendirici maske' : category === 'El & Ayak Bakımı' ? 'Oje — nude koleksiyon, Tek kullanımlık eldiven' : category === 'Saç Tasarımı' ? 'Saç bakım kremi' : category === 'Epilasyon' ? 'Ağda ürünü, Tek kullanımlık eldiven' : 'Tek kullanımlık eldiven';
    });
    return {
      version: 1, customers, employees, services, appointments,
      favorites: ['H001', 'H002'], favoriteExperts: ['U001', 'U004'],
      reviews: [{ id: 'D001', appointmentId: 'RND-2026-00128', stars: 5, comment: 'Derya Hanım çok özenliydi, çok memnun kaldım.', date: S.dateISO(-11) }],
      products: [
        { id: 'P001', name: 'Cilt bakım serumu', category: 'Cilt Bakımı', brand: 'Pure Botanics', stock: 8, minimum: 10, price: 480, expiry: '2027-05-01', status: 'Aktif' },
        { id: 'P002', name: 'Nemlendirici maske', category: 'Cilt Bakımı', brand: 'Skin Ritual', stock: 24, minimum: 8, price: 220, expiry: '2027-06-15', status: 'Aktif' },
        { id: 'P003', name: 'Oje — nude koleksiyon', category: 'Tırnak', brand: 'OPI', stock: 4, minimum: 6, price: 350, expiry: '2028-01-01', status: 'Aktif' },
        { id: 'P004', name: 'Saç bakım kremi', category: 'Saç', brand: 'Lumi Hair', stock: 18, minimum: 5, price: 420, expiry: '2027-08-01', status: 'Aktif' },
        { id: 'P005', name: 'Tek kullanımlık eldiven', category: 'Sarf Malzeme', brand: 'Medicare', stock: 120, minimum: 50, price: 4, expiry: '2029-01-01', status: 'Aktif' },
        { id: 'P006', name: 'Ağda ürünü', category: 'Epilasyon', brand: 'Soft Touch', stock: 3, minimum: 5, price: 190, expiry: '2027-03-01', status: 'Aktif' }
      ],
      campaigns: [
        { id: 'K001', name: 'Kendine bir iyilik yap', description: 'Cilt bakım ritüelinizde %15 indirim.', code: 'ISILTI15', type: 'Yüzde', value: 15, services: ['H001'], start: S.dateISO(-15), end: S.dateISO(20), status: 'Aktif' },
        { id: 'K002', name: 'Bakım molası', description: 'Manikür ve pedikürde 100 TL indirim.', code: 'BAKIM100', type: 'Tutar', value: 100, services: ['H002', 'H003'], start: S.dateISO(-5), end: S.dateISO(30), status: 'Aktif' },
        { id: 'K003', name: 'Yaza veda', description: 'Saç kesiminde özel fırsat.', code: 'YAZ20', type: 'Yüzde', value: 20, services: ['H004'], start: S.dateISO(-60), end: S.dateISO(-10), status: 'Pasif' }
      ],
      payments: appointments.filter(a => a.status === 'Tamamlandı' || a.id === 'RND-2026-00123').map((a, i) => ({ id: `ODM-00${i + 1}`, appointmentId: a.id, amount: a.price, method: i % 2 ? 'Nakit' : 'Kredi Kartı', date: a.status === 'Tamamlandı' ? a.date : '', status: a.status === 'Tamamlandı' ? 'Ödendi' : 'Bekliyor' })),
      profiles: {
        customer: { firstName: 'Elif', lastName: 'Yılmaz', email: 'elif@example.com', phone: '0532 123 45 67', sms: true, emailNotice: true },
        employee: { firstName: 'Ece', lastName: 'Aydın', email: 'ece@example.com', phone: '0532 111 22 33', sms: true, emailNotice: true },
        admin: { firstName: 'Defne', lastName: 'Arslan', email: 'defne@example.com', phone: '0532 555 66 77', sms: false, emailNotice: true }
      },
      settings: { name: 'Lumière Beauty Studio', address: 'Teşvikiye Mah. Vali Konağı Cad. No: 42, Nişantaşı / İstanbul', phone: '0212 234 56 78', email: 'merhaba@lumiere.example', opening: '09:00', closing: '19:00', days: 'Pazartesi – Cumartesi' }
    };
  };
  S.storageKey = 'lumiere.frontend.v1';
  S.storageAvailable = true;
  try { const saved = JSON.parse(localStorage.getItem(S.storageKey)); S.db = saved?.version === 1 ? saved : S.seed(); }
  catch (_) { S.db = S.seed(); S.storageAvailable = false; }
  S.save = function () { try { localStorage.setItem(S.storageKey, JSON.stringify(S.db)); } catch (_) { S.storageAvailable = false; } };
  S.find = (collection, id) => S.db[collection].find(item => item.id === id);
  S.uid = prefix => `${prefix}${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
  S.isFinished = a => a.status === 'Tamamlandı';
  S.isActive = a => !['İşlem Tamamlandı', 'Tamamlandı', 'İptal Edildi'].includes(a.status);
  S.minutes = time => { const [h, m] = time.split(':').map(Number); return h * 60 + m; };
  S.available = function (employeeId, date, time, duration, excludeId = '') {
    const employee = S.find('employees', employeeId);
    const parsedDate = new Date(date + 'T12:00');
    if (!employee || employee.status !== 'Aktif' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsedDate.getTime()) || parsedDate.getDate() !== Number(date.slice(8, 10)) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time) || !Number.isFinite(Number(duration)) || Number(duration) <= 0 || date < S.dateISO()) return false;
    const start = S.minutes(time), open = S.minutes(S.db.settings.opening), close = S.minutes(S.db.settings.closing);
    if (!Number.isFinite(start) || start < open || start + Number(duration) > close || new Date(date + 'T12:00').getDay() === 0) return false;
    return !S.db.appointments.some(a => a.id !== excludeId && a.employeeId === employeeId && a.date === date && a.status !== 'İptal Edildi' && start < S.minutes(a.time) + Number(a.duration) && start + Number(duration) > S.minutes(a.time));
  };
  S.timeSlots = function (employeeId, date, duration, excludeId = '') {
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
    return campaign && service ? Math.min(price, campaign.type === 'Yüzde' ? price * campaign.value / 100 : campaign.value) : 0;
  };
  S.appointmentPriceAt = function (appointment, date) {
    if (!appointment.code) return { price: appointment.price, discount: appointment.discount || 0 };
    const basePrice = appointment.price + (appointment.discount || 0);
    const discount = S.discountFor(appointment.code, appointment.serviceId, date, basePrice);
    return { price: basePrice - discount, discount };
  };
  S.setStatus = function (appointment, status) {
    const previousStatus = appointment.status;
    appointment.status = status;
    if (previousStatus === 'İptal Edildi' && status !== 'İptal Edildi') {
      S.db.payments.filter(p => p.appointmentId === appointment.id && p.status === 'İptal Edildi').forEach(p => p.status = 'Bekliyor');
    }
    if (status === 'İptal Edildi') {
      appointment.reminder = false;
      S.db.payments.filter(p => p.appointmentId === appointment.id && p.status === 'Bekliyor').forEach(p => p.status = 'İptal Edildi');
    }
    S.db.payments.filter(p => p.appointmentId === appointment.id && p.status === 'Bekliyor').forEach(p => p.amount = appointment.price);
    if (status === 'Tamamlandı' && !S.db.payments.some(p => p.appointmentId === appointment.id)) {
      S.db.payments.push({ id: S.uid('ODM-'), appointmentId: appointment.id, amount: appointment.price, method: 'Belirtilmedi', date: '', status: 'Bekliyor' });
    }
    S.save();
  };
})(window.Salon);
