import { contextBridge, ipcRenderer } from 'electron';

/** 화면(렌더러)에 꼭 필요한 기능만 노출합니다. */
contextBridge.exposeInMainWorld('wordAdventure', {
  isElectron: true,
  loadSave: (): Promise<string | null> => ipcRenderer.invoke('storage:load'),
  writeSave: (json: string): Promise<boolean> => ipcRenderer.invoke('storage:save', json),
  setFullscreen: (value: boolean): Promise<boolean> => ipcRenderer.invoke('app:set-fullscreen', value),
  isFullscreen: (): Promise<boolean> => ipcRenderer.invoke('app:is-fullscreen'),
  quit: (): Promise<void> => ipcRenderer.invoke('app:quit'),
  /** 닫기 확인 창을 띄울 준비가 되었음을 메인에 알립니다. 준비 전·해제 후에는 창이 바로 닫힙니다. */
  onConfirmClose: (cb: () => void) => {
    const listener = () => {
      ipcRenderer.send('app:confirm-close-ack');
      cb();
    };
    ipcRenderer.on('app:confirm-close', listener);
    ipcRenderer.send('app:close-ready', true);
    return () => {
      ipcRenderer.removeListener('app:confirm-close', listener);
      ipcRenderer.send('app:close-ready', false);
    };
  },
  onFullscreenChanged: (cb: (v: boolean) => void) => {
    const listener = (_e: unknown, v: boolean) => cb(v);
    ipcRenderer.on('app:fullscreen-changed', listener);
    return () => ipcRenderer.removeListener('app:fullscreen-changed', listener);
  },
});
