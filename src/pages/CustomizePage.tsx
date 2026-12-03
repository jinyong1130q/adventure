import { useState } from 'react';
import { useStore } from '../hooks/useStore';
import { shopItems, type ShopItem } from '../data';
import type { CharacterId, Slot } from '../storage/schema';
import { Character, CHARACTER_INFO, expressionFromItem } from '../characters/Character';
import { Modal, StarBadge, TopBar } from '../components/ui';
import { IconStar, IconCheck } from '../components/Icons';
import { audio } from '../services/audio';
import { josa } from '../utils/josa';
import { Emoji } from '../components/Emoji';

const SLOTS: { id: Slot; name: string; icon: string }[] = [
  { id: 'hat', name: '모자', icon: '👒' },
  { id: 'glasses', name: '안경', icon: '👓' },
  { id: 'bag', name: '가방', icon: '🎒' },
  { id: 'outfit', name: '옷', icon: '🧣' },
  { id: 'expression', name: '표정', icon: '😊' },
  { id: 'background', name: '배경', icon: '🏞️' },
];

const BG_PREVIEW: Record<string, string> = {
  'bg-meadow': '🌼',
  'bg-beach': '🏖️',
  'bg-night': '🌙',
  'bg-candy': '🍭',
  'bg-snow': '❄️',
};

export function CustomizePage({ onBack }: { onBack(): void }) {
  const { save, buy, equip, selectCharacter } = useStore();
  const [slot, setSlot] = useState<Slot>('hat');
  const [confirm, setConfirm] = useState<ShopItem | null>(null);
  const [notEnough, setNotEnough] = useState<ShopItem | null>(null);
  const { selected, equipped } = save.character;
  const items = shopItems.filter((i) => i.slot === slot);
  const bg = equipped.background ?? 'bg-meadow';

  const preview = (item: ShopItem) => {
    const look = { ...equipped, [item.slot]: item.id };
    if (item.slot === 'background') return <Emoji char={BG_PREVIEW[item.id]} className="item__bg" />;
    return <Character id={selected} expression={expressionFromItem(look.expression)} look={item.slot === 'expression' ? {} : { [item.slot]: item.id }} size={82} animate="none" />;
  };

  const tapItem = (item: ShopItem) => {
    const owned = save.unlocked.includes(item.id);
    if (owned) {
      audio.play('pop');
      const isOn = equipped[item.slot] === item.id;
      // 배경·표정은 항상 하나가 골라져 있어야 해요.
      if (isOn && (item.slot === 'background' || item.slot === 'expression')) return;
      equip(item.slot, isOn ? undefined : item.id);
      return;
    }
    audio.play('click');
    if (save.stars >= item.price) setConfirm(item);
    else setNotEnough(item);
  };

  return (
    <div className={`screen customize bg-theme--${bg}`}>
      <TopBar title="캐릭터 꾸미기" onBack={onBack} backLabel="지도" right={<StarBadge count={save.stars} />} />
      <div className="customize__body">
        <section className={`stage-preview bg-theme bg-theme--${bg}`}>
          <Character id={selected} expression={expressionFromItem(equipped.expression)} look={equipped} size={260} />
          <div className="stage-preview__name">
            {CHARACTER_INFO[selected].name} <small>{CHARACTER_INFO[selected].about}</small>
          </div>
          <div className="friends" role="radiogroup" aria-label="친구 고르기">
            {(Object.keys(CHARACTER_INFO) as CharacterId[]).map((id) => (
              <button
                key={id}
                role="radio"
                aria-checked={selected === id}
                className={`friend ${selected === id ? 'is-on' : ''}`}
                onClick={() => {
                  audio.play('pop');
                  selectCharacter(id);
                }}
                aria-label={CHARACTER_INFO[id].name}
              >
                <Character id={id} size={64} animate="none" expression={selected === id ? 'happy' : 'smile'} />
                <span>{CHARACTER_INFO[id].name}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="wardrobe">
          <div className="slot-tabs" role="tablist">
            {SLOTS.map((s) => (
              <button key={s.id} role="tab" aria-selected={slot === s.id} className={`slot-tab ${slot === s.id ? 'is-on' : ''}`} onClick={() => setSlot(s.id)}>
                <Emoji char={s.icon} />
                {s.name}
              </button>
            ))}
          </div>
          <div className="items">
            {items.map((item) => {
              const owned = save.unlocked.includes(item.id);
              const on = equipped[item.slot] === item.id;
              return (
                <button key={item.id} className={`item ${owned ? 'is-owned' : ''} ${on ? 'is-on' : ''}`} onClick={() => tapItem(item)} aria-pressed={on}>
                  <span className="item__preview">{preview(item)}</span>
                  <span className="item__name">{item.name}</span>
                  <span className="item__state">
                    {on ? (
                      <>
                        <IconCheck /> 입었어요
                      </>
                    ) : owned ? (
                      '입어 보기'
                    ) : (
                      <>
                        <IconStar /> {item.price}
                      </>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="wardrobe__note">문제를 풀어 모은 별로 꾸밀 수 있어요. 돈으로 사는 물건은 없어요.</p>
        </section>
      </div>

      {confirm && (
        <Modal onClose={() => setConfirm(null)} labelledBy="buy-title">
          <h2 id="buy-title">{josa(`‘${confirm.name}’`, '을/를')} 가져갈까요?</h2>
          <p>
            별 {confirm.price}개를 쓰면 남은 별은 {save.stars - confirm.price}개예요.
          </p>
          <div className="modal__actions">
            <button
              className="btn btn--go btn--big"
              autoFocus
              onClick={() => {
                if (buy(confirm.id)) audio.play('unlock');
                setConfirm(null);
              }}
            >
              네, 가져갈래요
            </button>
            <button className="btn btn--big" onClick={() => setConfirm(null)}>
              다음에
            </button>
          </div>
        </Modal>
      )}
      {notEnough && (
        <Modal onClose={() => setNotEnough(null)} labelledBy="need-title">
          <h2 id="need-title">별이 조금 더 필요해요</h2>
          <p>
            {josa(`‘${notEnough.name}’`, '은/는')} 별 {notEnough.price}개예요. 별 {notEnough.price - save.stars}개를 더 모아 볼까요?
          </p>
          <div className="modal__actions">
            <button className="btn btn--primary btn--big" autoFocus onClick={() => setNotEnough(null)}>
              알았어요
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
