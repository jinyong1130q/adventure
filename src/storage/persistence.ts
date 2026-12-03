import { SaveData, createDefaultSave, sanitizeSave } from './schema';

/**
 * Electron 에서는 preload 를 통해 사용자 데이터 폴더의 JSON 파일에,
 * 브라우저(개발/테스트)에서는 localStorage 에 저장합니다.
 */
interface BridgeApi {
  isElectron: boolean;
  loadSave(): Promise<string | null>;
  writeSave(json: string): Promise<boolean>;
  setFullscreen(v: boolean): Promise<boolean>;
  isFullscreen(): Promise<boolean>;
  quit(): Promise<void>;
  onConfirmClose(cb: () => void): () => void;
  onFullscreenChanged(cb: (v: boolean) => void): () => void;
}

declare global {
  interface Window {
    wordAdventure?: BridgeApi;
  }
}

export const bridge: BridgeApi | undefined = typeof window !== 'undefined' ? window.wordAdventure : undefined;

const LS_KEY = 'word-adventure-save';
const LS_BACKUP = 'word-adventure-save-backup';

function parse(text: string | null): unknown {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export async function loadSave(): Promise<{ data: SaveData; recovered: boolean }> {
  try {
    let raw: unknown = null;
    let hadText = false;
    if (bridge) {
      const text = await bridge.loadSave();
      hadText = !!text;
      raw = parse(text);
    } else {
      const text = safeLs(() => localStorage.getItem(LS_KEY));
      hadText = !!text;
      raw = parse(text);
      if (raw === null) {
        const backup = safeLs(() => localStorage.getItem(LS_BACKUP));
        raw = parse(backup);
      }
    }
    if (raw === null) return { data: createDefaultSave(), recovered: hadText };
    return { data: sanitizeSave(raw), recovered: false };
  } catch (err) {
    console.warn('[save] 불러오기 실패 — 새로 시작합니다.', err);
    return { data: createDefaultSave(), recovered: true };
  }
}

let pending: Promise<unknown> = Promise.resolve();

/** 저장을 차례로 실행합니다. 결과: 실제로 저장되었으면 true, 실패하면 false */
export function writeSave(data: SaveData): Promise<boolean> {
  const json = JSON.stringify(data);
  const next = pending
    .then(async (): Promise<boolean> => {
      if (bridge) return (await bridge.writeSave(json)) === true;
      const ok = safeLs(() => {
        const prev = localStorage.getItem(LS_KEY);
        if (prev && parse(prev) !== null) localStorage.setItem(LS_BACKUP, prev);
        localStorage.setItem(LS_KEY, json);
        return true;
      });
      return ok === true;
    })
    .catch((err) => {
      console.warn('[save] 저장 실패', err);
      return false;
    })
    .then((ok) => {
      if (!ok) console.warn('[save] 저장하지 못했습니다.');
      return ok;
    });
  pending = next;
  return next;
}


function safeLs<T>(fn: () => T): T | null {
  try {
    return fn();
  } catch {
    return null;
  }
}
