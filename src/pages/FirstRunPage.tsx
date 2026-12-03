import type { AgeMode } from '../storage/schema';
import { Character } from '../characters/Character';
import { audio } from '../services/audio';
import { Emoji } from '../components/Emoji';

export function FirstRunPage({ onChoose }: { onChoose(a: AgeMode): void }) {
  return (
    <div className="screen firstrun">
      <div className="firstrun__friends" aria-hidden="true">
        <Character id="lulu" expression="happy" size={120} />
        <Character id="tori" expression="smile" size={150} />
        <Character id="piko" expression="wink" size={120} />
        <Character id="mongi" expression="happy" size={130} />
      </div>
      <h1 className="firstrun__title">안녕! 우리는 단어 탐험대야</h1>
      <p className="firstrun__sub">누가 함께 탐험할까요?</p>
      <div className="firstrun__choices">
        {(
          [
            { id: 'kinder', icon: '🐣', name: '유치원 친구', desc: '자음·모음·알파벳부터 시작해요' },
            { id: 'elem', icon: '🎒', name: '초등학생 친구', desc: '낱말·맞춤법·문장에 도전해요' },
          ] as const
        ).map((c) => (
          <button
            key={c.id}
            className={`age-card age-card--${c.id}`}
            onClick={() => {
              audio.unlock();
              audio.play('cheer');
              onChoose(c.id);
            }}
          >
            <Emoji char={c.icon} className="age-card__icon" />
            <span className="age-card__name">{c.name}</span>
            <span className="age-card__desc">{c.desc}</span>
          </button>
        ))}
      </div>
      <p className="firstrun__note">나중에 한글 나라·영어 나라에서 언제든 바꿀 수 있어요.</p>
    </div>
  );
}
