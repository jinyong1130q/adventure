/**
 * Electron 실제 실행 점검 (Playwright 필요: npm i -D playwright 또는 전역 설치)
 *   빌드 후:  node tests/e2e/electron-smoke.cjs
 *   설치 파일 속 app.asar 점검:  APP=경로/resources/app.asar node tests/e2e/electron-smoke.cjs
 *   Linux 화면 없는 환경:  xvfb-run -a node tests/e2e/electron-smoke.cjs
 * 확인 항목: file:// 로딩, preload 격리, 첫 실행, 닫기 확인 창, 저장·재시작 유지,
 *           저장 파일 손상 복구(백업/둘 다 손상), 전체 화면, 새 창 차단, 콘솔 오류 없음
 * 주의: 이 PC 사용자 데이터 폴더의 WordAdventure/save.json 을 지우고 다시 만듭니다.
 */
const { _electron: electron } = require('playwright');
const fs = require('fs');
const path = require('path');

const app = path.resolve(__dirname, '..', '..');
const exe = require(require.resolve('electron', { paths: [app] })); // OS에 맞는 Electron 실행 파일 경로
const shots = path.join(require('os').tmpdir(), 'word-adventure-e2e');
fs.mkdirSync(shots, { recursive: true });
const results = [];
const check = (name, ok, info = '') => { results.push({ name, ok: !!ok, info: String(info).slice(0, 200) }); };

async function launch(label) {
  const ea = await electron.launch({ executablePath: exe, args: [process.env.APP || app, '--no-sandbox'], cwd: app });
  const win = await ea.firstWindow();
  const errors = [];
  win.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  win.on('pageerror', (e) => errors.push(String(e)));
  await win.waitForLoadState('domcontentloaded');
  await win.waitForTimeout(1800);
  const userData = await ea.evaluate(({ app }) => app.getPath('userData'));
  await win.screenshot({ path: path.join(shots, label + '.png') });
  return { ea, win, errors, userData, label };
}
async function hardQuit(r) {
  const p = r.ea.process();
  try { await r.ea.evaluate(({ app }) => setTimeout(() => app.exit(0), 50)); } catch (e) {}
  await new Promise((res) => { if (p.exitCode !== null) return res(); p.once('exit', res); setTimeout(() => { try { p.kill('SIGKILL'); } catch (e) {} res(); }, 5000); });
}
const text = (r) => r.win.evaluate(() => document.body.innerText);

(async () => {
  // 0) find userData and clean
  let r = await launch('0-probe');
  const ud = r.userData;
  check('userData is fixed WordAdventure folder', path.basename(ud) === 'WordAdventure', ud);
  check('loaded over file://', r.win.url().startsWith('file://'), r.win.url());
  await hardQuit(r);
  for (const f of ['save.json', 'save.backup.json', 'save.corrupt.json']) { try { fs.unlinkSync(path.join(ud, f)); } catch (e) {} }

  // 1) fresh start -> first run -> choose elem
  r = await launch('1-fresh');
  check('fresh start shows first-run', (await text(r)).includes('누가 함께 탐험할까요'));
  check('preload bridge', await r.win.evaluate(() => !!window.wordAdventure?.isElectron));
  check('no node globals in renderer', await r.win.evaluate(() => typeof require === 'undefined' && typeof process === 'undefined'));
  await r.win.getByText('초등학생 친구').click();
  await r.win.waitForTimeout(1200);
  const t1 = await text(r);
  check('home after first run', t1.includes('게임 시작'), t1.slice(0, 120).replace(/\n/g, ' '));
  await r.win.screenshot({ path: path.join(shots, '1-home.png') });

  // close-confirm flow: ask window to close -> modal -> "계속 놀래요" keeps app open
  await r.ea.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close());
  await r.win.waitForTimeout(800);
  check('close shows confirm modal', (await text(r)).includes('정말 그만할까요'));
  await r.win.screenshot({ path: path.join(shots, '1-close-confirm.png') });
  await r.win.getByText('계속 놀래요').click();
  await r.win.waitForTimeout(400);
  const stillOpen = await r.ea.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length);
  check('"계속 놀래요" keeps window', stillOpen === 1 && !(await text(r)).includes('정말 그만할까요'));
  // now confirm quit via UI
  await r.ea.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close());
  await r.win.waitForTimeout(600);
  const proc = r.ea.process();
  const exited = new Promise((res) => { proc.once('exit', (c) => res(c)); setTimeout(() => res('timeout'), 6000); });
  await r.win.getByText('그만할래요').click().catch(() => {});
  const code = await exited;
  check('"그만할래요" quits app', code !== 'timeout', 'exit=' + code);
  check('no console errors run1', r.errors.length === 0, r.errors.join(' | '));

  const savePath = path.join(ud, 'save.json');
  check('save.json written', fs.existsSync(savePath));
  let saved = {};
  try { saved = JSON.parse(fs.readFileSync(savePath, 'utf8')); } catch (e) {}
  check('saved age = elem', JSON.stringify(saved).includes('"elem"'), JSON.stringify(saved).slice(0, 160));

  // 2) restart -> persisted (no first-run)
  r = await launch('2-restart');
  const t2 = await text(r);
  check('restart skips first-run (persisted)', t2.includes('게임 시작') && !t2.includes('누가 함께 탐험할까요'));
  check('no console errors run2', r.errors.length === 0, r.errors.join(' | '));
  await hardQuit(r);
  check('backup exists after 2 runs', fs.existsSync(path.join(ud, 'save.backup.json')));

  // 3) corrupt main, keep backup -> silently restored from backup
  fs.writeFileSync(savePath, '{"version":1, "broken": ');
  r = await launch('3-corrupt-main');
  const t3 = await text(r);
  check('corrupt main -> restored from backup', t3.includes('게임 시작') && !t3.includes('누가 함께 탐험할까요'));
  check('corrupt copy kept', fs.existsSync(path.join(ud, 'save.corrupt.json')));
  check('no crash/console errors run3', r.errors.length === 0, r.errors.join(' | '));
  await hardQuit(r);

  // 4) corrupt both -> fresh start with notice, no crash
  fs.writeFileSync(savePath, 'garbage!!');
  fs.writeFileSync(path.join(ud, 'save.backup.json'), '<<<not json');
  r = await launch('4-corrupt-both');
  const t4 = await text(r);
  check('both corrupt -> notice shown', t4.includes('저장 파일을 읽지 못했어요'), t4.slice(0, 120).replace(/\n/g, ' '));
  check('both corrupt -> first-run usable', t4.includes('누가 함께 탐험할까요'));
  await r.win.screenshot({ path: path.join(shots, '4-notice.png') });
  await r.win.getByRole('button', { name: '확인' }).click().catch(() => {});
  await r.win.waitForTimeout(300);
  await r.ea.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close());
  await r.win.waitForTimeout(600);
  check('close on first-run screen shows confirm', (await text(r)).includes('정말 그만할까요'));
  check('no console errors run4', r.errors.length === 0, r.errors.join(' | '));
  await hardQuit(r);

  // 4b) single instance: a second launch exits, first keeps running
  {
    const first = await launch('4b-first');
    if ((await text(first)).includes('저장 파일')) await first.win.getByRole('button', { name: '확인' }).click().catch(() => {});
    const { spawn } = require('child_process');
    const second = spawn(exe, [process.env.APP || app, '--no-sandbox'], { stdio: 'ignore' });
    const secondCode = await new Promise((res) => { second.once('exit', (c) => res(c)); setTimeout(() => { try { second.kill('SIGKILL'); } catch (e) {} res('timeout'); }, 8000); });
    const firstAlive = await first.ea.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length);
    check('second instance exits, first stays', secondCode !== 'timeout' && firstAlive === 1, 'second exit=' + secondCode);

    // 4c) save failure: quit is refused with a warning, app stays open
    await first.win.getByText('유치원 친구').click().catch(() => {});
    await first.win.waitForTimeout(600);
    const tmp = path.join(ud, 'save.json.tmp');
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) {}
    fs.mkdirSync(tmp); // 임시 파일 자리를 폴더로 막아 쓰기 실패를 만듭니다
    await first.ea.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close());
    await first.win.waitForTimeout(600);
    await first.win.getByText('그만할래요').click();
    await first.win.waitForTimeout(1200);
    const t4c = await text(first);
    const aliveAfterFail = await first.ea.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length);
    check('save failure shows warning and keeps app', t4c.includes('저장하지 못했어요') && aliveAfterFail === 1);
    fs.rmSync(tmp, { recursive: true, force: true });
    const p4 = first.ea.process();
    const exited4 = new Promise((res) => { p4.once('exit', (c) => res(c)); setTimeout(() => res('timeout'), 6000); });
    await first.win.getByText('다시 저장하기').click().catch(() => {});
    check('retry save then quits', (await exited4) !== 'timeout');
    check('no console errors run4b', first.errors.filter((e) => !e.includes('저장')).length === 0, first.errors.join(' | '));
  }

  // 4d) hung renderer: window still closes (no ack within 1.5s)
  {
    const h = await launch('4d-hang');
    const ph = h.ea.process();
    void h.win.evaluate(() => { const end = Date.now() + 20000; while (Date.now() < end) {} }).catch(() => {});
    await new Promise((r) => setTimeout(r, 300));
    const exitedH = new Promise((res) => { ph.once('exit', (c) => res(c)); setTimeout(() => res('timeout'), 8000); });
    await h.ea.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close());
    const codeH = await exitedH;
    check('hung screen: X still closes app', codeH !== 'timeout', 'exit=' + codeH);
    if (codeH === 'timeout') await hardQuit(h);
  }

  // 5) F11 fullscreen toggle via IPC bridge
  r = await launch('5-fullscreen');
  await r.win.evaluate(() => window.wordAdventure.setFullscreen(true));
  await r.win.waitForTimeout(800);
  const fs1 = await r.win.evaluate(() => window.wordAdventure.isFullscreen());
  await r.win.evaluate(() => window.wordAdventure.setFullscreen(false));
  await r.win.waitForTimeout(800);
  const fs2 = await r.win.evaluate(() => window.wordAdventure.isFullscreen());
  check('fullscreen on/off', fs1 === true && fs2 === false, `${fs1}/${fs2}`);
  const popup = await r.win.evaluate(() => { const w = window.open('https://example.com'); return w === null; });
  check('window.open denied', popup);
  await hardQuit(r);

  // 6) English voice files: the game plays a bundled mp3, and a file name with spaces loads
  r = await launch('6-voice');
  if ((await text(r)).includes('저장 파일')) await r.win.getByRole('button', { name: '확인' }).click().catch(() => {});
  if ((await text(r)).includes('누가 함께 탐험할까요')) await r.win.getByText('초등학생 친구').click();
  await r.win.evaluate(() => {
    window.__played = [];
    const orig = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      const rec = { src: this.currentSrc || this.src, state: 'pending', duration: 0 };
      window.__played.push(rec);
      this.addEventListener('playing', () => { rec.state = 'playing'; rec.duration = this.duration; }, { once: true });
      this.addEventListener('error', () => { rec.state = 'error'; }, { once: true });
      return orig.call(this);
    };
  });
  await r.win.getByText('보호자').first().click();
  const q = await r.win.locator('.gate__q').innerText();
  const [qa, qb] = q.match(/\d+/g).map(Number);
  for (const d of String(qa + qb)) await r.win.locator('.gate__key', { hasText: new RegExp('^' + d + '$') }).click();
  await r.win.locator('.gate__key--ok').click();
  await r.win.getByRole('tab', { name: '설정' }).click();
  const help = await text(r);
  check('parent settings shows bundled English voice count', /영어 2\d\d개/.test(help), (help.match(/게임에 들어 있는 녹음[^.]*/) || [''])[0]);
  await r.win.getByRole('button', { name: '영어 음성 확인' }).click();
  await r.win.waitForTimeout(1500);
  const played = await r.win.evaluate(() => window.__played);
  const mp3 = played.filter((p) => /\/assets\/apple-[^/]+\.mp3$/.test(decodeURI(p.src)));
  check('English voice check plays bundled apple.mp3', mp3.length > 0 && mp3.every((p) => p.state === 'playing' && p.duration > 0.2),
    JSON.stringify(played.map((p) => [decodeURI(p.src).split('/').pop(), p.state, Number(p.duration).toFixed(2)])));
  const assetsDir = path.join(process.env.APP || app, 'dist', 'assets');
  const spaced = fs.existsSync(assetsDir) ? fs.readdirSync(assetsDir).find((f) => f.endsWith('.mp3') && f.includes(' ')) : null;
  const spacedOk = spaced && await r.win.evaluate((name) => new Promise((res) => {
    const a = new Audio('./assets/' + name);
    a.addEventListener('canplaythrough', () => res(a.duration > 0.3), { once: true });
    a.addEventListener('error', () => res(false), { once: true });
    setTimeout(() => res(false), 5000);
  }), spaced);
  check('voice file with spaces in name loads', spacedOk, spaced);
  check('no console errors run6', r.errors.length === 0, r.errors.join(' | '));
  await hardQuit(r);

  for (const x of results) console.log((x.ok ? 'PASS' : 'FAIL') + '  ' + x.name + (x.info ? '  — ' + x.info : ''));
  console.log(results.filter((x) => !x.ok).length === 0 ? 'ALL PASS' : 'SOME FAILED');
})().catch((e) => { console.error(e); for (const x of results) console.log((x.ok ? 'PASS' : 'FAIL') + '  ' + x.name); process.exit(1); });
