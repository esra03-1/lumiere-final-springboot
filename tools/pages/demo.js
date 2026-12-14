/* Bu dosya yalnızca GitHub Pages çıktısına eklenir. */
(function (S) {
  const panels = [['customer','Müşteri','Randevu al ve değerlendir'],['employee','Çalışan','Haftalık takvimi incele'],['admin','Yönetici','Randevuları ve gelirleri yönet']];
  const message = 'Demo sürümünde hesap, e-posta ve dosya işlemleri kapalıdır.';
  const url = S.url;
  S.url = path => url(['login','register.html','logout'].includes(path) ? 'login.html' : path);
  S.logout = () => location.assign(S.url('login.html'));
  S.authPage = () => {
    document.getElementById('app').innerHTML = S.authShell('Bir panel seçin',
      'Şifre gerekmez. Örnek verilerle çalışın, kişisel bilgi girmeyin. Değişiklikler yalnızca bu sekmede kalır.',
      '<div class="d-grid gap-3">' + panels.map(([role,name,hint]) =>
        `<a class="btn btn-light justify-content-between p-3" href="${S.route(role,'dashboard')}"><strong>${name}</strong><span>${hint} →</span></a>`
      ).join('') + '<button id="reset-demo" class="btn btn-link">Örnek verileri sıfırla</button></div>');
    document.querySelector('#reset-demo').onclick = () => {
      sessionStorage.removeItem(S.demoKey);
      location.reload();
    };
  };
  const nav = S.publicNav;
  S.publicNav = () => nav().replace(/<a class="btn btn-light btn-sm"[^>]*>Kayıt Ol<\/a>/,'')
    .replace('Giriş Yap','Demo panelleri');
  const banner = document.createElement('div');
  banner.style.cssText = 'background:#571a49;color:white;padding:6px 12px;text-align:center;font-size:12px';
  banner.className = S.role === 'public' ? '' : 'app-main-demo';
  banner.innerHTML = `Demo · Gerçek randevu oluşturulmaz. <a style="color:white;text-decoration:underline" href="${S.url('login.html')}">Panel seç</a> · <a style="color:white" href="https://github.com/esra03-1/lumiere-final-springboot">GitHub ↗</a>`;
  document.body.prepend(banner);
  S.save = async () => {
    try {
      S.db.revision++;
      sessionStorage.setItem(S.demoKey, JSON.stringify(S.db));
      return true;
    } catch {
      S.toast('Tarayıcı depolaması kapalı. Değişiklik kaydedilemedi.', true);
      return false;
    }
  };
  S.loadSlots = async (...args) => S.timeSlots(...args);
  S.request = async () => { throw Error(message); };
  S.accountAccess = () => S.toast(message,true);
  const setStatus = S.setStatus;
  S.setStatus = (item,status) => {
    setStatus(item,status);
    const payment = S.db.payments.find(p=>p.appointmentId===item.id);
    if (status==='Tamamlandı' && !payment) S.db.payments.push({id:S.uid('ODM-'),appointmentId:item.id,amount:item.price,method:'Belirtilmedi',date:'',status:'Bekliyor'});
    if (payment?.status==='Bekliyor' && status==='İptal Edildi') payment.status='İptal Edildi';
  };
  document.querySelector('#booking-form').onsubmit = async event => {
    event.preventDefault();
    const item = Object.fromEntries(new FormData(event.target));
    const service = S.find('services',item.serviceId);
    if (!service || !S.available(item.employeeId,item.date,item.time,service.duration)) return;
    const discount = S.discountFor(item.code,item.serviceId,item.date);
    Object.assign(item,{id:S.newAppointmentId(),customerId:S.customerId,price:service.price-discount,
      discount,duration:service.duration,status:'Onay Bekliyor',created:S.dateISO(),reminder:false});
    S.db.appointments.push(item);
    if (await S.save()) { window.SalonBookedAppointmentId=item.id; S.render(); }
  };
  const profile = S.views.profile;
  S.views.profile = () => {
    profile();
    document.querySelector('#password-form')?.remove();
    document.querySelector('#profile-photo')?.setAttribute('disabled','');
  };
})(window.Salon);
