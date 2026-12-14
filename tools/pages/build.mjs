import {cpSync, mkdirSync, readFileSync, writeFileSync, readdirSync} from 'node:fs';

const source = 'src/main/resources';
const out = 'build/pages';
mkdirSync(out, {recursive:true});
cpSync(source + '/static', out, {recursive:true});
const read = file => readFileSync(file, 'utf8');
const write = (file, data) => writeFileSync(out + '/' + file, data);
const seed = read('tools/fixtures/frontend-v1.js');
const end = seed.indexOf('  S.storageKey =');
if (end < 0) throw Error('Demo verisi bulunamadı');
write('js/seed.js', seed.slice(0,end) + '})(window.Salon);');
for (const name of ['start','demo']) cpSync('tools/pages/'+name+'.js', out+'/js/'+name+'.js');
const scripts = ['vendor/bootstrap/bootstrap.bundle.min','vendor/chart/chart.umd',
  ...['seed','start','data','ui','shared','customer','employee','admin','reports','public','demo','app'].map(s=>'js/'+s)];
const template = read(source+'/templates/index.html');
const head = template.slice(0,template.indexOf('</head>'))
  .replace(/\s*<meta name="_csrf[^>]*>/g,'').replace(/\s+th:href="[^"]*"/g,'');
const dialogs = template.slice(template.indexOf('<div class="modal'),template.indexOf('<script src='));
for (const file of readdirSync(source+'/templates')) {
  const match = /^(customer|admin|employee)-(.+)\.html$/.exec(file);
  if (!match && !['index.html','login.html'].includes(file)) continue;
  const [,role,page] = match || [null,'public',file==='index.html'?'home':'login'];
  const root = match?'../../':'./';
  const title = match ? read(source+'/templates/'+file).match(/<title>(.*?)<\/title>/)[1]
    : page==='home'?'Lumière Beauty Studio':'Demo panelleri | Lumière';
  const dir = match?'pages/'+role+'/':'';
  mkdirSync(out+'/'+dir,{recursive:true});
  write(dir+(match?page+'.html':file),head.replaceAll('href="/','href="'+root).replace(/<title>.*?<\/title>/,'<title>'+title+'</title>')+`
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; connect-src 'none'; form-action 'none'; base-uri 'none'">
</head>
<body data-role="${role}" data-page="${page}" data-root="${root}">
  <div id="app"></div>
  <noscript>Demoyu açmak için JavaScript gereklidir.</noscript>
  <form hidden id="booking-form">${'serviceId employeeId date time note contact code consent revision'.split(' ').map(n=>'<input type="hidden" name="'+n+'">').join('')}</form>
  ${dialogs}
  ${scripts.map(path=>'<script defer src="'+root+path+'.js"></script>').join('\n  ')}
</body></html>`);
}

const adapt = (file, before, after) => {
  const text = read(out+'/js/'+file);
  if (!text.includes(before)) throw Error('Demo uyarlaması kontrol edilmeli: '+file);
  write('js/'+file,text.replace(before,()=>after));
};
adapt('app.js','Veriler sunucudaki veritabanında saklanır.','Demo verileri yalnızca bu sekmede saklanır.');
adapt('app.js','<span>Çıkış</span>','<span>Panel değiştir</span>');
adapt('shared.js','<a class="btn btn-light" href="${S.url(\'admin/randevular\')}">Liste görünümü</a>','');
adapt('shared.js','form.submit();',`Object.assign(a, pricing, {date:fd.get('date'),time:fd.get('time'),status:'Onay Bekliyor',reminder:false});
      return S.save().then(ok => { if (ok) S.render(); return ok; });`);
