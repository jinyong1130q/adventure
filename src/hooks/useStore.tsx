import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createDefaultSave, rollDay, type AgeMode, type CharacterId, type SaveData, type Settings, type Slot } from '../storage/schema';
import { writeSave } from '../storage/persistence';
import { shopItems } from '../data';
import { applySession, type SessionOutcome, type SessionResult } from '../services/progress';
import { todayKey } from '../utils/date';

interface StoreValue {
  save: SaveData;
  setAgeMode(m: AgeMode): void;
  updateSettings(s: Partial<Settings>): void;
  recordSession(r: SessionResult): SessionOutcome;
  buy(itemId: string): boolean;
  equip(slot: Slot, itemId: string | undefined): void;
  selectCharacter(id: CharacterId): void;
  addPlaySeconds(sec: number): void;
  extendToday(min: number): void;
  resetAll(): void;
  /** 미뤄 둔 저장을 바로 실행. 저장되었으면 true */
  flush(): Promise<boolean>;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ initial, children }: { initial: SaveData; children: ReactNode }) {
  const [save, setSave] = useState<SaveData>(() => rollDay(initial));
  const saveRef = useRef(save);
  saveRef.current = save;
  const timer = useRef<number | null>(null);

  // 변경될 때마다 잠시 뒤 저장 (디바운스)
  useEffect(() => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void writeSave(saveRef.current), 400);
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [save]);

  const update = useCallback((fn: (d: SaveData) => SaveData) => {
    setSave((prev) => {
      const next = fn(prev);
      saveRef.current = next;
      return next;
    });
  }, []);

  const value = useMemo<StoreValue>(
    () => ({
      save,
      setAgeMode: (m) => update((d) => ({ ...d, ageMode: m })),
      updateSettings: (s) => update((d) => ({ ...d, settings: { ...d.settings, ...s } })),
      recordSession: (r) => {
        const { save: next, outcome } = applySession(saveRef.current, r);
        saveRef.current = next;
        setSave(next);
        return outcome;
      },
      buy: (itemId) => {
        const item = shopItems.find((i) => i.id === itemId);
        const cur = saveRef.current;
        if (!item || cur.unlocked.includes(itemId) || cur.stars < item.price) return false;
        update((d) => ({
          ...d,
          stars: d.stars - item.price,
          unlocked: [...d.unlocked, itemId],
          character: { ...d.character, equipped: { ...d.character.equipped, [item.slot]: itemId } },
        }));
        return true;
      },
      equip: (slot, itemId) =>
        update((d) => {
          if (itemId && !d.unlocked.includes(itemId)) return d;
          const equipped = { ...d.character.equipped };
          if (itemId) equipped[slot] = itemId;
          else delete equipped[slot];
          return { ...d, character: { ...d.character, equipped } };
        }),
      selectCharacter: (id) => update((d) => ({ ...d, character: { ...d.character, selected: id } })),
      addPlaySeconds: (sec) =>
        update((d) => {
          const rolled = rollDay(d, todayKey());
          return { ...rolled, playTimeSec: rolled.playTimeSec + sec, today: { ...rolled.today, playSec: rolled.today.playSec + sec } };
        }),
      extendToday: (min) => update((d) => ({ ...d, today: { ...d.today, extraMin: d.today.extraMin + min } })),
      resetAll: () => {
        const fresh = createDefaultSave();
        // 보호자 설정(음량·난이도·시간)은 유지합니다.
        fresh.settings = { ...saveRef.current.settings };
        saveRef.current = fresh;
        setSave(fresh);
        void writeSave(fresh);
      },
      flush: () => {
        if (timer.current) window.clearTimeout(timer.current);
        timer.current = null;
        return writeSave(saveRef.current);
      },
    }),
    [save, update],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const v = useContext(StoreContext);
  if (!v) throw new Error('StoreProvider 가 필요합니다');
  return v;
}
