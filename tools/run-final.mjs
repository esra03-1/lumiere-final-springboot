import { spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
const env = { ...process.env };
if (!env.JAVA_HOME && process.platform === 'win32') {
  for (const base of ['C:/Program Files/Android/openjdk', 'C:/Program Files/Microsoft', 'C:/Program Files/Eclipse Adoptium', join(env.USERPROFILE || '', '.jdks')]) {
    if (!existsSync(base)) continue;
    const name = readdirSync(base).sort().reverse().find(name => /(?:^|[-_])(?:21|22|23|24|25)(?:[._-]|$)/.test(name) && existsSync(join(base, name, 'bin/java.exe')));
    if (name) { env.JAVA_HOME = join(base, name); break; }
  }
}
const local = process.argv.includes('--local');
if (process.argv.slice(2).some(arg => arg !== '--local')) throw Error('Kullanım: node tools/run-final.mjs [--local]');
env.SPRING_PROFILES_ACTIVE = local ? 'demo' : (env.SPRING_PROFILES_ACTIVE || 'sqlserver');
const packaged = !existsSync('build/libs/lumiere-salon-1.0.0.jar') && existsSync('calistir/lumiere-salon-1.0.0.jar');
const jar = packaged ? 'calistir/lumiere-salon-1.0.0.jar' : 'build/libs/lumiere-salon-1.0.0.jar';
if (!existsSync(jar)) {
  console.error('Önce npm run build komutuyla uygulamayı derleyin.'); process.exit(1);
}
const native = packaged ? 'calistir/native' : 'build/native';
const java = env.JAVA_HOME ? join(env.JAVA_HOME, 'bin', process.platform === 'win32' ? 'java.exe' : 'java') : 'java';
console.log(`Lumière final · ${env.SPRING_PROFILES_ACTIVE} · http://127.0.0.1:${env.PORT || 8080}`);
const child = spawn(java, ['-Dfile.encoding=UTF-8', '-Djava.library.path=' + resolve(native), '-jar', resolve(jar)], { env, stdio: 'inherit', windowsHide: true });
child.on('error', error => { console.error('Java 21 kurulumu / JAVA_HOME kontrol edilmeli. ' + error.message); process.exitCode = 1; });
child.on('exit', code => { process.exitCode = code ?? 1; });
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => { child.kill(signal); });
