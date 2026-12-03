import { useMemo, useState } from 'react';
import { Modal } from './ui';
import { IconLock } from './Icons';
import { audio } from '../services/audio';

/**
 * 보호자 확인: 두 자리 덧셈 문제를 풀어야 들어갈 수 있습니다.
 * (어린이가 실수로 설정을 바꾸거나 초기화하지 않도록)
 */
export function ParentGate({ onPass, onCancel, reason = '보호자 메뉴' }: { onPass: () => void; onCancel: () => void; reason?: string }) {
  const [a, b] = useMemo(() => [12 + Math.floor(Math.random() * 30), 11 + Math.floor(Math.random() * 30)], []);
  const [value, setValue] = useState('');
  const [wrong, setWrong] = useState(false);

  const press = (d: string) => {
    audio.play('click');
    setWrong(false);
    if (d === '지움') setValue((v) => v.slice(0, -1));
    else if (value.length < 3) setValue((v) => v + d);
  };
  const submit = () => {
    if (Number(value) === a + b) onPass();
    else {
      setWrong(true);
      setValue('');
    }
  };

  return (
    <Modal onClose={onCancel} labelledBy="gate-title">
      <div className="gate">
        <IconLock className="gate__lock" />
        <h2 id="gate-title">{reason}는 어른이 열어 주세요</h2>
        <p>
          아래 문제의 답을 누르세요. <b className="gate__q">{a} + {b} = ?</b>
        </p>
        <div className={`gate__display ${wrong ? 'is-wrong' : ''}`} aria-live="polite">
          {value || (wrong ? '다시 해 보세요' : ' ')}
        </div>
        <div className="gate__pad">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '지움', '0'].map((d) => (
            <button key={d} className="gate__key" onClick={() => press(d)}>
              {d}
            </button>
          ))}
          <button className="gate__key gate__key--ok" onClick={submit} disabled={!value}>
            확인
          </button>
        </div>
        <button className="btn btn--soft" onClick={onCancel}>
          닫기
        </button>
      </div>
    </Modal>
  );
}
