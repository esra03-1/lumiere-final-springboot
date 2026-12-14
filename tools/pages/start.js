(() => {
  const role = document.body.dataset.role;
  const key = 'lumiere-demo-v1';
  let db;
  try { db = JSON.parse(sessionStorage.getItem(key)); } catch {}
  if (!db || db.seedDate !== Salon.dateISO()) {
    db = Salon.seed();
    db.seedDate = Salon.dateISO();
    db.revision = 0;
  }
  const ids = {customer:'M001',employee:'U001',admin:'ADMIN'};
  db.currentUser = role === 'public' ? null : {role, personId:ids[role],id:role};
  Salon.demoKey = key;
  window.SalonBootstrap = db;
})();
