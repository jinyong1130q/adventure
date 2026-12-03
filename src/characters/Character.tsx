import type { CharacterId } from '../storage/schema';

export type Expression = 'smile' | 'happy' | 'wow' | 'think' | 'sad' | 'wink' | 'love' | 'star';

export interface CharacterLook {
  hat?: string;
  glasses?: string;
  bag?: string;
  outfit?: string;
}

interface Props {
  id: CharacterId;
  expression?: Expression;
  look?: CharacterLook;
  size?: number | string;
  animate?: 'idle' | 'jump' | 'shake' | 'none';
  className?: string;
  title?: string;
}

export const CHARACTER_INFO: Record<CharacterId, { name: string; animal: string; about: string; color: string }> = {
  tori: { name: '토리', animal: '곰', about: '친절하고 호기심 많은 곰', color: '#C98B5B' },
  lulu: { name: '루루', animal: '토끼', about: '밝고 활발한 토끼', color: '#F7A8BF' },
  piko: { name: '피코', animal: '새', about: '영어를 좋아하는 작은 새', color: '#6CC3EE' },
  mongi: { name: '몽이', animal: '강아지', about: '퍼즐을 좋아하는 강아지', color: '#E9C99A' },
};

const PALETTE: Record<CharacterId, { fur: string; light: string; dark: string; inner: string }> = {
  tori: { fur: '#C98B5B', light: '#F3DCC0', dark: '#8F5B37', inner: '#E9B58E' },
  lulu: { fur: '#FFF1F4', light: '#FFFFFF', dark: '#E79AB0', inner: '#FFB8CB' },
  piko: { fur: '#6CC3EE', light: '#D8F1FC', dark: '#3E97C6', inner: '#FFD166' },
  mongi: { fur: '#F4E1BF', light: '#FFF6E6', dark: '#B9824F', inner: '#D9A774' },
};

const INK = '#2E3A63';

export function expressionFromItem(itemId?: string): Expression {
  switch (itemId) {
    case 'face-happy':
      return 'happy';
    case 'face-wink':
      return 'wink';
    case 'face-love':
      return 'love';
    case 'face-wow':
      return 'wow';
    case 'face-star':
      return 'star';
    default:
      return 'smile';
  }
}

function heartPath(cx: number, cy: number, s: number): string {
  return `M${cx} ${cy + s * 0.9} C${cx - s * 1.4} ${cy - s * 0.1} ${cx - s * 0.7} ${cy - s * 1.2} ${cx} ${cy - s * 0.35} C${cx + s * 0.7} ${cy - s * 1.2} ${cx + s * 1.4} ${cy - s * 0.1} ${cx} ${cy + s * 0.9} Z`;
}

function starPath(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const rad = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.45;
    pts.push(`${(cx + Math.cos(rad) * rr).toFixed(1)},${(cy + Math.sin(rad) * rr).toFixed(1)}`);
  }
  return `M${pts.join(' L')} Z`;
}

function Eyes({ expression }: { expression: Expression }) {
  const L = 78;
  const R = 122;
  const Y = 100;
  const open = (cx: number, big = false, up = false) => (
    <g key={cx}>
      <ellipse cx={cx} cy={Y} rx={big ? 10 : 7.5} ry={big ? 11 : 9.5} fill={INK} />
      <circle cx={cx + (big ? 3.5 : 2.5)} cy={Y - (up ? 6 : 4)} r={big ? 3.6 : 2.8} fill="#fff" />
      {big && <circle cx={cx - 3} cy={Y + 4} r={1.6} fill="#fff" />}
    </g>
  );
  const arc = (cx: number) => <path key={cx} d={`M${cx - 9} ${Y + 2} Q${cx} ${Y - 9} ${cx + 9} ${Y + 2}`} stroke={INK} strokeWidth={4.5} fill="none" strokeLinecap="round" />;
  switch (expression) {
    case 'happy':
      return <>{[arc(L), arc(R)]}</>;
    case 'wow':
      return <>{[open(L, true), open(R, true)]}</>;
    case 'think':
      return (
        <>
          {[L, R].map((cx) => (
            <g key={cx}>
              <ellipse cx={cx} cy={Y} rx={7.5} ry={9.5} fill={INK} />
              <circle cx={cx + 2} cy={Y - 5} r={2.8} fill="#fff" />
            </g>
          ))}
          <path d={`M${L - 10} ${Y - 16} Q${L} ${Y - 21} ${L + 9} ${Y - 17}`} stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" />
        </>
      );
    case 'sad':
      return (
        <>
          {[L, R].map((cx) => (
            <g key={cx}>
              <ellipse cx={cx} cy={Y + 2} rx={7} ry={8} fill={INK} />
              <circle cx={cx + 2} cy={Y - 1} r={2.4} fill="#fff" />
            </g>
          ))}
          <path d={`M${L - 10} ${Y - 12} L${L + 7} ${Y - 15}`} stroke={INK} strokeWidth={3} strokeLinecap="round" />
          <path d={`M${R + 10} ${Y - 12} L${R - 7} ${Y - 15}`} stroke={INK} strokeWidth={3} strokeLinecap="round" />
        </>
      );
    case 'wink':
      return <>{[arc(L), open(R)]}</>;
    case 'love':
      return (
        <>
          <path d={heartPath(L, Y, 10)} fill="#FF6F91" />
          <path d={heartPath(R, Y, 10)} fill="#FF6F91" />
        </>
      );
    case 'star':
      return (
        <>
          <path d={starPath(L, Y, 12)} fill="#FFC93C" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
          <path d={starPath(R, Y, 12)} fill="#FFC93C" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
        </>
      );
    default:
      return <>{[open(L), open(R)]}</>;
  }
}

function Mouth({ expression, id }: { expression: Expression; id: CharacterId }) {
  const y = id === 'piko' ? 138 : 134;
  switch (expression) {
    case 'happy':
    case 'love':
    case 'star':
      return (
        <g>
          <path d={`M88 ${y - 3} Q100 ${y + 16} 112 ${y - 3} Z`} fill="#B5465E" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
          <path d={`M93 ${y + 5} Q100 ${y + 1} 107 ${y + 5} Q100 ${y + 11} 93 ${y + 5} Z`} fill="#FF8FA3" />
        </g>
      );
    case 'wow':
      return <ellipse cx={100} cy={y + 3} rx={6} ry={7.5} fill="#B5465E" stroke={INK} strokeWidth={2.5} />;
    case 'think':
      return <path d={`M93 ${y + 2} Q101 ${y - 1} 108 ${y + 2}`} stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" />;
    case 'sad':
      return <path d={`M92 ${y + 5} Q100 ${y - 2} 108 ${y + 5}`} stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" />;
    default:
      return <path d={`M90 ${y - 1} Q100 ${y + 9} 110 ${y - 1}`} stroke={INK} strokeWidth={3.2} fill="none" strokeLinecap="round" />;
  }
}

function SpeciesBack({ id }: { id: CharacterId }) {
  const p = PALETTE[id];
  switch (id) {
    case 'tori':
      return (
        <g>
          <circle cx={56} cy={60} r={21} fill={p.fur} stroke={p.dark} strokeWidth={3} />
          <circle cx={56} cy={60} r={11} fill={p.inner} />
          <circle cx={144} cy={60} r={21} fill={p.fur} stroke={p.dark} strokeWidth={3} />
          <circle cx={144} cy={60} r={11} fill={p.inner} />
        </g>
      );
    case 'lulu':
      return (
        <g>
          <g transform="rotate(-10 76 40)">
            <ellipse cx={76} cy={30} rx={15} ry={42} fill={p.fur} stroke={p.dark} strokeWidth={3} />
            <ellipse cx={76} cy={32} rx={7} ry={30} fill={p.inner} />
          </g>
          <g transform="rotate(12 124 40)">
            <ellipse cx={124} cy={30} rx={15} ry={42} fill={p.fur} stroke={p.dark} strokeWidth={3} />
            <ellipse cx={124} cy={32} rx={7} ry={30} fill={p.inner} />
          </g>
        </g>
      );
    case 'piko':
      return (
        <g fill={p.dark}>
          <path d="M96 52 C90 32 98 22 104 28 C100 36 102 44 104 52 Z" />
          <path d="M104 52 C106 34 118 28 120 36 C112 40 110 46 108 54 Z" />
        </g>
      );
    default:
      return null;
  }
}

function SpeciesFront({ id }: { id: CharacterId }) {
  const p = PALETTE[id];
  switch (id) {
    case 'tori':
      return (
        <g>
          <ellipse cx={100} cy={126} rx={25} ry={19} fill={p.light} />
          <ellipse cx={100} cy={117} rx={8} ry={5.5} fill={INK} />
        </g>
      );
    case 'lulu':
      return (
        <g>
          <path d="M94 117 Q100 113 106 117 Q100 124 94 117 Z" fill="#FF8FAB" />
        </g>
      );
    case 'piko':
      return (
        <g>
          <path d="M88 120 L100 112 L112 120 L100 130 Z" fill={p.inner} stroke="#E0A526" strokeWidth={2.5} strokeLinejoin="round" />
          <path d="M88 120 L112 120" stroke="#E0A526" strokeWidth={2} />
        </g>
      );
    case 'mongi':
      return (
        <g>
          <ellipse cx={123} cy={96} rx={17} ry={15} fill={p.inner} opacity={0.75} />
          <ellipse cx={100} cy={126} rx={22} ry={16} fill={p.light} />
          <ellipse cx={100} cy={118} rx={9} ry={6.5} fill={INK} />
          <g transform="rotate(18 48 104)">
            <ellipse cx={48} cy={104} rx={17} ry={33} fill={p.dark} />
          </g>
          <g transform="rotate(-18 152 104)">
            <ellipse cx={152} cy={104} rx={17} ry={33} fill={p.dark} />
          </g>
        </g>
      );
  }
}

function Hat({ hat }: { hat?: string }) {
  switch (hat) {
    case 'hat-party':
      return (
        <g>
          <path d="M78 58 L100 4 L122 58 Z" fill="#FF9EC7" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d="M88 34 L112 34 M84 46 L116 46" stroke="#FFE48A" strokeWidth={5} />
          <circle cx={100} cy={6} r={8} fill="#FFE48A" stroke={INK} strokeWidth={2.5} />
        </g>
      );
    case 'hat-flower':
      return (
        <g>
          <path d="M50 66 Q100 38 150 66" stroke="#7CCB7A" strokeWidth={6} fill="none" strokeLinecap="round" />
          {[
            [56, 60, '#FF9EC7'],
            [76, 50, '#FFE48A'],
            [100, 46, '#C9B8F2'],
            [124, 50, '#FFB59A'],
            [144, 60, '#FF9EC7'],
          ].map(([x, y, c]) => (
            <g key={String(x)}>
              {[0, 72, 144, 216, 288].map((a) => (
                <circle key={a} cx={(x as number) + Math.cos((a * Math.PI) / 180) * 6} cy={(y as number) + Math.sin((a * Math.PI) / 180) * 6} r={5.5} fill={c as string} />
              ))}
              <circle cx={x as number} cy={y as number} r={4} fill="#FFF7D6" />
            </g>
          ))}
        </g>
      );
    case 'hat-beret':
      return (
        <g>
          <ellipse cx={94} cy={52} rx={48} ry={17} fill="#E85D75" stroke={INK} strokeWidth={3} />
          <path d="M94 36 L96 26" stroke={INK} strokeWidth={4} strokeLinecap="round" />
        </g>
      );
    case 'hat-straw':
      return (
        <g>
          <ellipse cx={100} cy={58} rx={74} ry={15} fill="#F6D27A" stroke={INK} strokeWidth={3} />
          <path d="M64 56 Q64 22 100 22 Q136 22 136 56 Z" fill="#F9DE8F" stroke={INK} strokeWidth={3} />
          <path d="M65 48 Q100 54 135 48 L135 56 Q100 62 65 56 Z" fill="#E85D75" />
        </g>
      );
    case 'hat-crown':
      return (
        <g>
          <path d="M66 60 L62 22 L82 40 L100 14 L118 40 L138 22 L134 60 Z" fill="#FFD23F" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <circle cx={100} cy={46} r={6} fill="#FF6F91" stroke={INK} strokeWidth={2} />
          <circle cx={78} cy={50} r={4.5} fill="#6CC3EE" stroke={INK} strokeWidth={2} />
          <circle cx={122} cy={50} r={4.5} fill="#7CCB7A" stroke={INK} strokeWidth={2} />
        </g>
      );
    default:
      return null;
  }
}

function Glasses({ glasses }: { glasses?: string }) {
  const L = 78;
  const R = 122;
  const Y = 100;
  switch (glasses) {
    case 'glasses-round':
      return (
        <g fill="rgba(255,255,255,0.25)" stroke={INK} strokeWidth={3.5}>
          <circle cx={L} cy={Y} r={16} />
          <circle cx={R} cy={Y} r={16} />
          <path d={`M${L + 16} ${Y} Q100 ${Y - 6} ${R - 16} ${Y}`} fill="none" />
        </g>
      );
    case 'glasses-star':
      return (
        <g>
          <path d={starPath(L, Y, 21)} fill="rgba(255,210,63,0.45)" stroke="#E0A526" strokeWidth={3} strokeLinejoin="round" />
          <path d={starPath(R, Y, 21)} fill="rgba(255,210,63,0.45)" stroke="#E0A526" strokeWidth={3} strokeLinejoin="round" />
          <path d={`M${L + 14} ${Y - 2} L${R - 14} ${Y - 2}`} stroke="#E0A526" strokeWidth={3} />
        </g>
      );
    case 'glasses-heart':
      return (
        <g>
          <path d={heartPath(L, Y, 17)} fill="rgba(255,111,145,0.4)" stroke="#E0517A" strokeWidth={3} />
          <path d={heartPath(R, Y, 17)} fill="rgba(255,111,145,0.4)" stroke="#E0517A" strokeWidth={3} />
          <path d={`M${L + 14} ${Y - 4} L${R - 14} ${Y - 4}`} stroke="#E0517A" strokeWidth={3} />
        </g>
      );
    case 'glasses-sun':
      return (
        <g>
          <rect x={L - 18} y={Y - 12} width={36} height={24} rx={11} fill="#2E3A63" />
          <rect x={R - 18} y={Y - 12} width={36} height={24} rx={11} fill="#2E3A63" />
          <path d={`M${L + 18} ${Y - 4} L${R - 18} ${Y - 4}`} stroke="#2E3A63" strokeWidth={4} />
          <path d={`M${L - 10} ${Y - 6} L${L - 2} ${Y - 6}`} stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.7} />
          <path d={`M${R - 10} ${Y - 6} L${R - 2} ${Y - 6}`} stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.7} />
        </g>
      );
    default:
      return null;
  }
}

function BagBack({ bag }: { bag?: string }) {
  if (bag === 'bag-backpack')
    return (
      <g>
        <rect x={132} y={150} width={44} height={56} rx={14} fill="#FF9F68" stroke={INK} strokeWidth={3} />
        <rect x={140} y={176} width={28} height={18} rx={6} fill="#FFC79E" stroke={INK} strokeWidth={2.5} />
      </g>
    );
  return null;
}

function BagFront({ bag }: { bag?: string }) {
  if (bag === 'bag-backpack')
    return <path d="M132 156 Q120 170 126 196" stroke="#E07B3E" strokeWidth={6} fill="none" strokeLinecap="round" />;
  if (bag === 'bag-satchel')
    return (
      <g>
        <path d="M134 150 L74 200" stroke="#8E6BD8" strokeWidth={6} strokeLinecap="round" />
        <rect x={52} y={186} width={40} height={30} rx={9} fill="#C9B8F2" stroke={INK} strokeWidth={3} />
        <path d="M52 196 L92 196" stroke={INK} strokeWidth={2.5} />
        <circle cx={72} cy={202} r={3.5} fill="#FFD23F" />
      </g>
    );
  if (bag === 'bag-balloon')
    return (
      <g>
        <path d="M152 186 Q166 120 168 64 M152 186 Q178 120 188 78 M152 186 Q150 130 148 78" stroke={INK} strokeWidth={1.8} fill="none" />
        <ellipse cx={168} cy={52} rx={15} ry={18} fill="#FF6F91" stroke={INK} strokeWidth={2.5} />
        <ellipse cx={190} cy={66} rx={12} ry={15} fill="#6CC3EE" stroke={INK} strokeWidth={2.5} />
        <ellipse cx={146} cy={66} rx={12} ry={15} fill="#FFD23F" stroke={INK} strokeWidth={2.5} />
      </g>
    );
  return null;
}

function OutfitBack({ outfit }: { outfit?: string }) {
  if (outfit === 'outfit-cape')
    return <path d="M62 152 Q40 200 34 222 L166 222 Q160 200 138 152 Z" fill="#E85D75" stroke={INK} strokeWidth={3} strokeLinejoin="round" />;
  return null;
}

function OutfitFront({ outfit }: { outfit?: string }) {
  switch (outfit) {
    case 'outfit-scarf':
      return (
        <g>
          <path d="M60 152 Q100 172 140 152 L142 166 Q100 186 58 166 Z" fill="#6CC3EE" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d="M118 168 L128 204 L112 206 L106 172 Z" fill="#6CC3EE" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d="M70 160 L70 170 M86 166 L86 176 M102 168 L102 178" stroke="#fff" strokeWidth={3} opacity={0.7} />
        </g>
      );
    case 'outfit-bowtie':
      return (
        <g>
          <path d="M100 164 L78 152 L78 178 Z" fill="#E85D75" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <path d="M100 164 L122 152 L122 178 Z" fill="#E85D75" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <circle cx={100} cy={165} r={6} fill="#FFD23F" stroke={INK} strokeWidth={2.5} />
        </g>
      );
    case 'outfit-cape':
      return <path d="M66 156 Q100 170 134 156" stroke="#B5465E" strokeWidth={6} fill="none" strokeLinecap="round" />;
    case 'outfit-overalls':
      return (
        <g>
          <path d="M66 186 L134 186 L144 222 L56 222 Z" fill="#6C8EE0" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <rect x={84} y={176} width={32} height={22} rx={5} fill="#6C8EE0" stroke={INK} strokeWidth={3} />
          <path d="M76 158 L86 180 M124 158 L114 180" stroke="#6C8EE0" strokeWidth={7} strokeLinecap="round" />
          <circle cx={86} cy={181} r={3.5} fill="#FFD23F" />
          <circle cx={114} cy={181} r={3.5} fill="#FFD23F" />
        </g>
      );
    default:
      return null;
  }
}

export function Character({ id, expression = 'smile', look = {}, size = 200, animate = 'idle', className = '', title }: Props) {
  const p = PALETTE[id];
  const info = CHARACTER_INFO[id];
  const isBird = id === 'piko';
  return (
    <svg
      viewBox="0 0 200 222"
      width={size}
      height={typeof size === 'number' ? size * 1.11 : size}
      className={`character character--${animate} ${className}`}
      role="img"
      aria-label={title ?? `${info.name} (${info.animal})`}
    >
      <g className="character__inner">
        <ellipse cx={100} cy={218} rx={56} ry={6} fill="rgba(46,58,99,0.12)" />
        <OutfitBack outfit={look.outfit} />
        <BagBack bag={look.bag} />
        {/* 몸 */}
        <ellipse cx={100} cy={190} rx={50} ry={38} fill={p.fur} stroke={p.dark} strokeWidth={3} />
        <ellipse cx={100} cy={196} rx={30} ry={24} fill={p.light} />
        {/* 팔 / 날개 */}
        <g className="character__arm character__arm--left">
          <ellipse cx={54} cy={182} rx={isBird ? 16 : 13} ry={isBird ? 24 : 20} fill={isBird ? p.dark : p.fur} stroke={p.dark} strokeWidth={3} transform="rotate(25 54 182)" />
        </g>
        <g className="character__arm character__arm--right">
          <ellipse cx={146} cy={182} rx={isBird ? 16 : 13} ry={isBird ? 24 : 20} fill={isBird ? p.dark : p.fur} stroke={p.dark} strokeWidth={3} transform="rotate(-25 146 182)" />
        </g>
        <OutfitFront outfit={look.outfit} />
        <BagFront bag={look.bag} />
        {/* 머리 */}
        <SpeciesBack id={id} />
        <circle cx={100} cy={105} r={58} fill={p.fur} stroke={p.dark} strokeWidth={3} />
        {isBird && <ellipse cx={100} cy={118} rx={42} ry={34} fill={p.light} />}
        <ellipse cx={63} cy={122} rx={10} ry={6.5} fill="#FF9EB5" opacity={0.65} />
        <ellipse cx={137} cy={122} rx={10} ry={6.5} fill="#FF9EB5" opacity={0.65} />
        <SpeciesFront id={id} />
        <Eyes expression={expression} />
        <Mouth expression={expression} id={id} />
        <Glasses glasses={look.glasses} />
        <Hat hat={look.hat} />
      </g>
    </svg>
  );
}
