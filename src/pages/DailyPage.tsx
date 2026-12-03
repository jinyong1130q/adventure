import { useStore } from '../hooks/useStore';
import { Character, expressionFromItem } from '../characters/Character';
import { StarBadge, TopBar } from '../components/ui';
import { todayKey } from '../utils/date';
import { Emoji } from '../components/Emoji';

export function DailyPage({ onBack, onStart }: { onBack(): void; onStart(): void }) {
  const { save } = useStore();
  const done = save.daily.lastDone === todayKey();
  const now = new Date();
  const weekday = ['일', '월', '화', '수', '목', '금', '토'][now.getDay()];
  const plan = [
    { label: '한글', n: 3, cls: 'ko' },
    { label: '영어', n: 3, cls: 'en' },
    { label: '종합', n: 2, cls: 'mix' },
  ];

  return (
    <div className="screen daily">
      <TopBar title="오늘의 도전" onBack={onBack} backLabel="지도" right={<StarBadge count={save.stars} />} />
      <div className="daily__body">
        <div className="calendar" aria-label={`${now.getMonth() + 1}월 ${now.getDate()}일 ${weekday}요일`}>
          <div className="calendar__top">
            {now.getMonth() + 1}월 · {weekday}요일
          </div>
          <div className="calendar__day">{now.getDate()}</div>
          {done && <div className="calendar__stamp">참 잘했어요</div>}
        </div>
        <div className="daily__info">
          <h2>{done ? '오늘의 도전을 끝냈어요!' : '오늘 준비된 8문제'}</h2>
          <div className="daily__plan">
            {plan.map((p) => (
              <div key={p.label} className={`plan plan--${p.cls}`}>
                <b>{p.label}</b>
                <span>{p.n}문제</span>
              </div>
            ))}
          </div>
          <p className="daily__reward">
            {done ? '내일 새로운 문제로 또 만나요. 연습은 몇 번이든 할 수 있어요 (별은 오늘 이미 받았어요).' : '다 풀면 특별 보상으로 별 10개를 받아요!'}
          </p>
          <div className="daily__streak">
            <Emoji char="🔥" /> 연속 공부 {save.streak.count}일 · 지금까지 도전 {save.daily.doneCount}번 완료
          </div>
          <button className="btn btn--go btn--big" onClick={onStart} autoFocus>
            {done ? '한 번 더 연습하기' : '도전 시작!'}
          </button>
        </div>
        <Character id={save.character.selected} expression={done ? 'love' : expressionFromItem(save.character.equipped.expression)} look={save.character.equipped} size={190} className="daily__hero" />
      </div>
    </div>
  );
}
