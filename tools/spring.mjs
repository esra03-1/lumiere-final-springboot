import { spawn, execFileSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';

const env = { ...process.env };
if (!env.JAVA_HOME && process.platform === 'win32') {
  const bases = ['C:/Program Files/Android/openjdk', 'C:/Program Files/Microsoft', 'C:/Program Files/Eclipse Adoptium', join(env.USERPROFILE || '', '.jdks')];
  for (const base of bases) {
    if (!existsSync(base)) continue;
    for (const name of readdirSync(base).sort().reverse()) {
      const candidate = join(base, name);
      if (!existsSync(join(candidate, 'bin/java.exe'))) continue;
      try { execFileSync(join(candidate, 'bin/java.exe'), ['-version'], { stdio: 'ignore' }); }
      catch (_) { continue; }
      if (/21|22|23|24/.test(name)) { env.JAVA_HOME = candidate; break; }
    }
    if (env.JAVA_HOME) break;
  }
}
env.GRADLE_USER_HOME ||= resolve('.tools/gradle-build-cache');
const tasks = process.argv.slice(2);
const executable = process.platform === 'win32' ? resolve('gradlew.bat') : 'sh';
const args = process.platform === 'win32' ? ['--console=plain', ...tasks] : [resolve('gradlew'), '--console=plain', ...tasks];
if (tasks.some(task => !/^[A-Za-z0-9:=-]+$/.test(task))) throw new Error('Geçersiz Gradle görevi.');
const child = process.platform === 'win32'
  ? spawn(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', '"' + [executable, ...args].map(value => '"' + value + '"').join(' ') + '"'], { env, stdio: 'inherit', windowsVerbatimArguments: true, windowsHide: true })
  : spawn(executable, args, { env, stdio: 'inherit' });
child.on('error', error => { console.error(error.message); process.exitCode = 1; });
child.on('exit', code => { process.exitCode = code ?? 1; });
