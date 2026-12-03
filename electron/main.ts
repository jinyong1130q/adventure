import { app, BrowserWindow, ipcMain, Menu, session } from 'electron';
import * as fs from 'fs';
import * as path from 'path';

/**
 * 똑똑한 단어 탐험대 - Electron 메인 프로세스
 * - 외부 네트워크 통신을 차단합니다 (file:// 와 devtools 만 허용).
 * - 저장 데이터는 사용자 데이터 폴더의 JSON 파일로만 관리합니다.
 * - 창을 닫으려 하면 화면 안에서 한 번 더 확인합니다(어린이 실수 방지).
 */

const SAVE_FILE = 'save.json';
const BACKUP_FILE = 'save.backup.json';
const MAX_SAVE_BYTES = 2 * 1024 * 1024;

// 저장 폴더를 고정합니다: Windows %APPDATA%\WordAdventure
// (앱 이름에 기대지 않고 영문 폴더명을 써서, 실행 방식과 무관하게 항상 같은 곳에 저장)
app.setPath('userData', path.join(app.getPath('appData'), 'WordAdventure'));

let mainWindow: BrowserWindow | null = null;
let allowClose = false;
/** 화면이 닫기 확인 창을 띄울 수 있는 상태인지 (준비 전·화면 오류 시에는 바로 닫음) */
let closeUiReady = false;
let ackTimer: NodeJS.Timeout | null = null;

function savePath(name: string): string {
  return path.join(app.getPath('userData'), name);
}

function readIfValidJson(file: string): string | null {
  try {
    if (!fs.existsSync(file)) return null;
    const text = fs.readFileSync(file, 'utf8');
    JSON.parse(text); // 손상 여부 확인
    return text;
  } catch {
    return null;
  }
}

/** 둘 다 읽을 수 없을 때 화면에 "손상" 안내를 띄우도록 보내는 값 (JSON 이 아니므로 화면에서 복구 처리) */
const CORRUPT_MARKER = '__corrupt__';

function loadSave(): string | null {
  const main = savePath(SAVE_FILE);
  const backup = savePath(BACKUP_FILE);
  const mainText = readIfValidJson(main);
  if (mainText !== null) return mainText;
  // 본 파일이 손상되었으면 원본을 따로 남겨 두고 백업을 사용합니다.
  if (fs.existsSync(main)) {
    try {
      fs.copyFileSync(main, savePath('save.corrupt.json'));
    } catch {
      /* 보관 실패는 무시 */
    }
  }
  const backupText = readIfValidJson(backup);
  if (backupText !== null) return backupText;
  return fs.existsSync(main) || fs.existsSync(backup) ? CORRUPT_MARKER : null;
}

function writeSave(json: string): boolean {
  try {
    if (typeof json !== 'string' || json.length > MAX_SAVE_BYTES) return false;
    JSON.parse(json);
    fs.mkdirSync(app.getPath('userData'), { recursive: true });
    const main = savePath(SAVE_FILE);
    const tmp = savePath(SAVE_FILE + '.tmp');
    // 직전의 정상 파일을 백업으로 남깁니다.
    if (readIfValidJson(main) !== null) fs.copyFileSync(main, savePath(BACKUP_FILE));
    fs.writeFileSync(tmp, json, 'utf8');
    fs.renameSync(tmp, main);
    return true;
  } catch (err) {
    console.error('[save] 저장 실패', err);
    return false;
  }
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 600,
    title: '똑똑한 단어 탐험대',
    backgroundColor: '#BFEAF0',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      spellcheck: false,
    },
  });

  mainWindow.once('ready-to-show', () => mainWindow?.show());
  mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));

  // 새 창 열기와 외부 페이지 이동 차단
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', (e) => e.preventDefault());

  // F11: 전체 화면 전환
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') {
      event.preventDefault();
      if (mainWindow) mainWindow.setFullScreen(!mainWindow.isFullScreen());
    }
  });

  mainWindow.on('enter-full-screen', () => mainWindow?.webContents.send('app:fullscreen-changed', true));
  mainWindow.on('leave-full-screen', () => mainWindow?.webContents.send('app:fullscreen-changed', false));

  // 실수로 닫는 것을 막기 위해 화면 안 확인 창을 띄웁니다.
  mainWindow.on('close', (e) => {
    if (allowClose || !mainWindow || !closeUiReady) return;
    e.preventDefault();
    mainWindow.webContents.send('app:confirm-close');
    // 화면이 응답하지 않으면(멈춤) 1.5초 뒤 그냥 닫습니다. 아이가 창을 못 닫는 일을 막기 위함.
    if (ackTimer) clearTimeout(ackTimer);
    ackTimer = setTimeout(() => {
      ackTimer = null;
      forceClose();
    }, 1500);
  });
  // 화면 프로세스가 죽거나 멈추면 확인 없이 닫을 수 있게 합니다.
  mainWindow.webContents.on('render-process-gone', () => {
    closeUiReady = false;
  });
  mainWindow.on('unresponsive', () => {
    closeUiReady = false;
  });
  mainWindow.webContents.on('did-start-loading', () => {
    closeUiReady = false;
  });
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function forceClose(): void {
  allowClose = true;
  mainWindow?.close();
}

// 프로그램은 하나만 실행합니다. (두 개가 같은 저장 파일을 덮어쓰는 것 방지)
const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  });
}

ipcMain.on('app:close-ready', (e, ready: boolean) => {
  if (mainWindow && e.sender === mainWindow.webContents) closeUiReady = Boolean(ready);
});
ipcMain.on('app:confirm-close-ack', (e) => {
  if (mainWindow && e.sender === mainWindow.webContents && ackTimer) {
    clearTimeout(ackTimer);
    ackTimer = null;
  }
});

app.whenReady().then(() => {
  if (!gotSingleInstanceLock) return; // 이미 실행 중인 창이 앞으로 나옵니다
  Menu.setApplicationMenu(null);

  // 외부 네트워크 요청 차단
  session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
    const url = details.url;
    const allowed = url.startsWith('file://') || url.startsWith('devtools://') || url.startsWith('data:') || url.startsWith('blob:');
    callback({ cancel: !allowed });
  });
  // 카메라·마이크 등 권한 요청은 모두 거절
  session.defaultSession.setPermissionRequestHandler((_wc, _perm, callback) => callback(false));

  ipcMain.handle('storage:load', () => loadSave());
  ipcMain.handle('storage:save', (_e, json: string) => writeSave(json));
  ipcMain.handle('app:set-fullscreen', (_e, value: boolean) => {
    mainWindow?.setFullScreen(Boolean(value));
    return mainWindow?.isFullScreen() ?? false;
  });
  ipcMain.handle('app:is-fullscreen', () => mainWindow?.isFullScreen() ?? false);
  ipcMain.handle('app:quit', () => {
    allowClose = true;
    app.quit();
  });

  createWindow();
});

app.on('web-contents-created', (_e, contents) => {
  contents.on('will-attach-webview', (e) => e.preventDefault());
});


app.on('window-all-closed', () => {
  app.quit();
});
