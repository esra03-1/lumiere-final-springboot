(function (S) {
  'use strict';
  S.charts = [];
  S.analytics = function (from = '', to = '') {
    const appointments = S.db.appointments.filter(a => (!from || a.date >= from) && (!to || a.date <= to));
    const payments = S.db.payments.filter(p => p.status === 'Ödendi' && (!from || p.date >= from) && (!to || p.date <= to));
    const completed = appointments.filter(S.isFinished), revenue = payments.reduce((total, p) => total + p.amount, 0);
    const services = S.db.services.map(s => ({ name: s.name, count: appointments.filter(a => a.serviceId === s.id && a.status !== 'İptal Edildi').length })).sort((a, b) => b.count - a.count);
    const employees = S.db.employees.map(e => ({ ...e, total: appointments.filter(a => a.employeeId === e.id).length, completed: completed.filter(a => a.employeeId === e.id).length }));
    const categories = S.categories.map(name => ({ name, count: appointments.filter(a => S.appointmentInfo(a).service.category === name && a.status !== 'İptal Edildi').length }));
    const months = [];
    for (let offset = 5; offset >= 0; offset--) {
      const date = new Date(); date.setDate(1); date.setMonth(date.getMonth() - offset); const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      months.push({ label: date.toLocaleDateString('tr-TR', { month: 'short' }), count: appointments.filter(a => a.date.startsWith(key)).length, revenue: payments.filter(p => p.date.startsWith(key)).reduce((sum, p) => sum + p.amount, 0) });
    }
    return { appointments, payments, completed, revenue, services, employees, categories, months };
  };
  S.drawChart = function (id, type, labels, datasets, overrides = {}) {
    const canvas = document.getElementById(id); if (!canvas || typeof Chart === 'undefined') return;
    Chart.defaults.font.family = "'Segoe UI', Arial, sans-serif"; Chart.defaults.font.size = 10; Chart.defaults.color = '#73576c';
    const circular = type === 'doughnut';
    S.charts.push(new Chart(canvas, { type, data: { labels, datasets }, options: { responsive: true, maintainAspectRatio: false, animation: { duration: 500 }, plugins: { legend: { display: circular, position: 'bottom', labels: { usePointStyle: true, boxWidth: 6, padding: 17, font: { size: 9 } } }, tooltip: { backgroundColor: '#bc205d', padding: 12 } }, ...(circular ? { cutout: '76%' } : { scales: { x: { grid: { display: false }, border: { display: false } }, y: { beginAtZero: true, grid: { color: '#f8e4ee' }, border: { display: false }, ticks: { maxTicksLimit: 5, precision: 0 } } } }), ...overrides } }));
  };
  const chartPanel = (title, subtitle, id, small = false) => `<div class="panel"><div class="card-title-row"><div><h3>${title}</h3><p class="note mb-0 mt-1">${subtitle}</p></div>${S.icon('three-dots')}</div><div class="chart-box ${small ? 'small' : ''}"><canvas id="${id}" role="img" aria-label="${title}"></canvas></div></div>`;
  S.adminDashboard = function () {
    const a = S.analytics(), today = a.appointments.filter(x => x.date === S.dateISO()), critical = S.db.products.filter(p => p.stock <= p.minimum);
    const month = S.dateISO().slice(0, 7), monthRevenue = a.payments.filter(p => p.date.startsWith(month)).reduce((sum, p) => sum + p.amount, 0);
    document.getElementById('view').innerHTML = S.heading('Salona genel bir bakış.', `Hoş geldiniz, ${S.db.profiles.admin.firstName}. Bugün salonunuzda her şey yolunda.`, `<div class="d-flex gap-2"><a class="btn btn-light" href="${S.route('admin', 'reports')}">${S.icon('download')} Raporlar</a><button class="btn btn-primary" data-action="new-appointment">${S.icon('plus-lg')} Yeni Randevu</button></div>`) + `<div class="stats-compact">${S.stats([
      ['Bugünkü Randevular', today.length, 'calendar2-heart', 'Bugünün bakım programı'],
      ['Onay Bekleyen', a.appointments.filter(x => x.status === 'Onay Bekliyor').length, 'hourglass-split', 'Onayınızı bekleyen talepler', 'peach'],
      ['Bugün Gelen Müşteriler', new Set(today.filter(x => ['İşlem Başladı', 'İşlem Tamamlandı', 'Tamamlandı'].includes(x.status)).map(x => x.customerId)).size, 'people', 'İşlem durumu üzerinden', 'blue'],
      ['Tamamlanan İşlemler', today.filter(x => ['İşlem Tamamlandı', 'Tamamlandı'].includes(x.status)).length, 'check2-circle', 'Bugün tamamlanan bakımlar', 'lilac'],
      ['Aktif Çalışan Sayısı', S.db.employees.filter(e => e.status === 'Aktif').length, 'person-badge', 'Güzelliğe dokunan uzmanlar'],
      ['Kritik Stok Ürünü', critical.length, 'box-seam', `<a href="${S.route('admin', 'products')}">Stokları kontrol edin ${S.icon('arrow-right')}</a>`, 'peach'],
      ['Bekleyen Ödeme', S.money(S.db.payments.filter(p => p.status === 'Bekliyor').reduce((sum, p) => sum + p.amount, 0)), 'wallet2', 'Ödeme kayıtları', 'lilac'],
      ['Bu Ayki Gelir', S.money(monthRevenue), 'graph-up-arrow', `${S.date(S.dateISO(), { month: 'long', day: undefined, year: 'numeric' })}`, 'blue']
    ])}</div><div class="row g-4 mb-4"><div class="col-lg-8">${chartPanel('Randevu İstatistikleri', 'Son 6 ayın randevu sayıları', 'appointments-chart')}</div><div class="col-lg-4">${chartPanel('Randevu Durumları', 'Tüm randevuların dağılımı', 'status-chart')}</div></div><div class="dashboard-grid mb-4"><div class="panel no-pad"><div class="panel-heading"><h2>Bugünkü Randevular</h2><a class="link-arrow" href="${S.route('admin', 'appointments')}">Tümünü Gör ${S.icon('arrow-up-right')}</a></div>${S.table(S.headers.admin, S.appointmentRows(S.sorted(today), 'admin'))}</div><div class="panel"><div class="card-title-row"><h3>Stok Uyarıları</h3><span class="badge status-cancel">${critical.length} ürün</span></div>${critical.length ? critical.map(p => `<div class="appointment-mini"><span class="stat-icon" style="background:#fbf0e7;color:#b04218">${S.icon('box-seam')}</span><div class="flex-grow-1"><h3>${S.e(p.name)}</h3><p>${p.stock} adet kaldı · Alt sınır ${p.minimum}</p></div><button class="icon-btn" data-action="add-stock" data-id="${p.id}" aria-label="${S.e(p.name)} stok ekle">${S.icon('plus-lg')}</button></div>`).join('') : S.empty('Tüm stoklar yeterli seviyede.')}<a class="btn btn-light btn-sm w-100 mt-4" href="${S.route('admin', 'products')}">Stok Yönetimine Git ${S.icon('arrow-up-right')}</a></div></div><div class="row g-4"><div class="col-lg-4">${chartPanel('Aylık Gelir', 'Ödendi durumundaki kayıtlar', 'revenue-chart', true)}</div><div class="col-lg-4">${chartPanel('En Sevilen Hizmetler', 'İptal edilmeyen randevulara göre', 'services-chart', true)}</div><div class="col-lg-4">${chartPanel('Uzman Performansı', 'Tamamlanan randevu sayısı', 'employees-chart', true)}</div></div>`;
    S.renderAnalyticsCharts(a);
  };
  S.renderAnalyticsCharts = function (a) {
    S.drawChart('appointments-chart', 'line', a.months.map(m => m.label), [{ label: 'Randevu', data: a.months.map(m => m.count), borderColor: '#cd2768', backgroundColor: '#ed4c8625', fill: true, tension: .4, borderWidth: 2, pointRadius: 4, pointBackgroundColor: '#fff', pointBorderWidth: 2 }]);
    const statusCounts = S.statuses.map(status => a.appointments.filter(x => x.status === status).length), validStatuses = S.statuses.filter((_, i) => statusCounts[i]);
    S.drawChart('status-chart', 'doughnut', validStatuses, [{ data: statusCounts.filter(Boolean), backgroundColor: ['#ef9a3b', '#b92b6e', '#438dcc', '#9152c1', '#08a19c', '#b8205c', '#fd785d'].filter((_, i) => statusCounts[i]), borderWidth: 0, spacing: 3 }]);
    S.drawChart('revenue-chart', 'bar', a.months.map(m => m.label), [{ label: 'Gelir (TL)', data: a.months.map(m => m.revenue), backgroundColor: '#d93d77', borderRadius: 4, maxBarThickness: 22 }]);
    S.drawChart('services-chart', 'bar', a.services.slice(0, 5).map(s => s.name), [{ label: 'Randevu', data: a.services.slice(0, 5).map(s => s.count), backgroundColor: ['#d8397b', '#d83473', '#f9bdd7', '#d6c8b2', '#c7b7ce'], borderRadius: 4 }], { indexAxis: 'y' });
    S.drawChart('employees-chart', 'bar', a.employees.map(e => e.name.split(' ')[0]), [{ label: 'Tamamlanan', data: a.employees.map(e => e.completed), backgroundColor: ['#d93d77', '#d6c3a8', '#9958bd', '#418fc1'], borderRadius: 4, maxBarThickness: 25 }]);
  };
  S.views.reports = function () {
    const state = S.reportFilters || { from: '', to: '' }; S.reportFilters = state;
    document.getElementById('view').innerHTML = S.heading('Raporlar & Analizler', 'Randevulardan gelire, salonunuzun ritmini keşfedin.', '<button class="btn btn-primary" id="export-report"><i class="bi bi-download" aria-hidden="true"></i> CSV İndir</button>') + `<div class="panel mb-4 h-auto"><form id="report-filter" class="d-flex align-items-end gap-3 flex-wrap"><div><label class="form-label" for="report-from">Başlangıç tarihi</label><input type="date" id="report-from" class="form-control" value="${state.from}"></div><div><label class="form-label" for="report-to">Bitiş tarihi</label><input type="date" id="report-to" class="form-control" value="${state.to}"></div><button class="btn btn-primary">Raporu Göster</button><button class="btn btn-light" id="report-clear" type="button">Tüm Dönemler</button></form></div><div id="report-results"></div>`;
    const render = () => {
      S.charts.forEach(c => c.destroy()); S.charts = [];
      const a = S.analytics(state.from, state.to), canceled = a.appointments.filter(x => x.status === 'İptal Edildi').length;
      const best = [...a.employees].sort((x, y) => y.completed - x.completed)[0];
      document.getElementById('report-results').innerHTML = S.stats([
        ['Toplam Randevu', a.appointments.length, 'calendar2-week', 'Seçili dönemdeki tüm talepler'],
        ['Tamamlanan Randevular', a.completed.length, 'check2-circle', 'Tamamlandı durumundaki kayıtlar'],
        ['İptal Oranı', `${a.appointments.length ? Math.round(canceled / a.appointments.length * 100) : 0}%`, 'calendar2-x', `${canceled} iptal edilen randevu`, 'peach'],
        ['Toplam Gelir', S.money(a.revenue), 'wallet2', 'Ödendi durumundaki kayıtlar', 'blue']
      ]) + `<div class="row g-3 mb-4"><div class="col-6 col-xl-3"><div class="report-highlight"><small>En Çok Tercih Edilen Hizmet</small><strong>${S.e(a.services[0]?.count ? a.services[0].name : '—')}</strong></div></div><div class="col-6 col-xl-3"><div class="report-highlight"><small>En Yoğun Çalışan</small><strong>${S.e(best?.completed ? best.name : '—')}</strong></div></div><div class="col-6 col-xl-3"><div class="report-highlight"><small>Ortalama Randevu Ücreti</small><strong>${S.money(a.appointments.length ? a.appointments.reduce((sum, x) => sum + x.price, 0) / a.appointments.length : 0)}</strong></div></div><div class="col-6 col-xl-3"><div class="report-highlight"><small>Güncel Kritik Stok Ürünleri</small><strong>${S.db.products.filter(p => p.stock <= p.minimum).length} ürün</strong></div></div></div><div class="row g-4 mb-4"><div class="col-lg-8">${chartPanel('Aylık Randevu Raporu', 'Son 6 ay · seçili tarih aralığına göre', 'appointments-chart')}</div><div class="col-lg-4">${chartPanel('Hizmet Kategorileri', 'İptal edilmeyen randevular', 'categories-chart')}</div></div><div class="row g-4 mb-4"><div class="col-lg-6">${chartPanel('Aylık Gelir', 'Salonda ödendi olarak işaretlenen tutarlar', 'revenue-chart')}</div><div class="col-lg-6"><div class="panel no-pad"><div class="panel-heading"><h2>Çalışan Performansı</h2></div>${S.table(['Uzman', 'Toplam', 'Tamamlanan', 'Tamamlanma'], a.employees.map(e => `<tr><td><div class="name-cell">${S.avatar(e.name, e.image)}<strong>${S.e(e.name)}</strong></div></td><td>${e.total}</td><td>${e.completed}</td><td>${e.total ? Math.round(e.completed / e.total * 100) : 0}%</td></tr>`))}</div></div></div><div class="panel"><div class="card-title-row"><h3>En Çok Kullanılan Ürünler</h3><span class="tag">İşlem notlarından hesaplanır</span></div><div id="product-usage"></div></div><p class="chart-note">Tüm raporlar sunucudaki kayıtlardan hesaplanır. Stok göstergesi güncel envanteri yansıtır. CSV dosyası seçili dönemin randevularını içerir.</p>`;
      S.renderAnalyticsCharts(a);
      S.drawChart('categories-chart', 'doughnut', a.categories.filter(c => c.count).map(c => c.name), [{ data: a.categories.filter(c => c.count).map(c => c.count), backgroundColor: ['#dc4384', '#cbb799', '#8e53be', '#397dbe', '#d1c390', '#e95681', '#ff8fae'], borderWidth: 0 }]);
      const usage = S.db.products.map(p => ({ ...p, count: a.appointments.filter(x => x.products && S.match(x.products, p.name)).length })).filter(p => p.count).sort((x, y) => y.count - x.count);
      document.getElementById('product-usage').innerHTML = usage.length ? S.table(['Ürün', 'Kategori', 'İşlemde Kullanım'], usage.map(p => `<tr><td>${S.e(p.name)}</td><td>${S.e(p.category)}</td><td>${p.count}</td></tr>`)) : '<p class="note mb-0">Seçili dönemde ürün adı içeren işlem notu bulunmuyor. Çalışan işlem ekranındaki “Kullanılan ürünler” alanına ürün adlarını kaydederek bu raporu doldurabilirsiniz.</p>';
      document.getElementById('export-report').onclick = () => { S.exportCSV('lumiere-randevu-raporu.csv', ['Randevu No', 'Müşteri', 'Hizmet', 'Uzman', 'Tarih', 'Saat', 'Tutar (TL)', 'Durum'], a.appointments.map(x => { const { service, expert, customer } = S.appointmentInfo(x); return [x.id, customer.name, service.name, expert.name, x.date, x.time, x.price, x.status]; })); S.toast('Seçili dönem raporu indirildi.'); };
    };
    document.getElementById('report-filter').onsubmit = e => { e.preventDefault(); const from = document.getElementById('report-from').value, to = document.getElementById('report-to').value; if (from && to && from > to) { S.toast('Başlangıç tarihi bitişten sonra olamaz.', true); return; } state.from = from; state.to = to; render(); };
    document.getElementById('report-clear').onclick = () => { state.from = ''; state.to = ''; document.getElementById('report-from').value = ''; document.getElementById('report-to').value = ''; render(); }; render();
  };
})(window.Salon);
