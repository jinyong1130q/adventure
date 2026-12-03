import type { SVGProps } from 'react';

type P = SVGProps<SVGSVGElement>;
const base = { viewBox: '0 0 48 48', fill: 'none', 'aria-hidden': true } as const;

export const IconBack = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="24" cy="24" r="21" fill="#FFE48A" stroke="#2E3A63" strokeWidth="3" />
    <path d="M27 14 L17 24 L27 34" stroke="#2E3A63" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconStar = ({ filled = true, ...p }: P & { filled?: boolean }) => (
  <svg {...base} {...p}>
    <path
      d="M24 4.5 L29.6 16.6 L42.8 18 L32.9 27 L35.7 40 L24 33.3 L12.3 40 L15.1 27 L5.2 18 L18.4 16.6 Z"
      fill={filled ? '#FFD23F' : '#E7E2D4'}
      stroke="#2E3A63"
      strokeWidth="3"
      strokeLinejoin="round"
    />
    {filled && <path d="M17 19 L21 18" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.8" />}
  </svg>
);

export const IconPause = (p: P) => (
  <svg {...base} {...p}>
    <rect x="13" y="11" width="8" height="26" rx="3" fill="#2E3A63" />
    <rect x="27" y="11" width="8" height="26" rx="3" fill="#2E3A63" />
  </svg>
);

export const IconSpeaker = (p: P) => (
  <svg {...base} {...p}>
    <path d="M8 19 H16 L26 10 V38 L16 29 H8 Z" fill="#2E3A63" strokeLinejoin="round" />
    <path d="M32 17 Q37 24 32 31" stroke="#2E3A63" strokeWidth="4" strokeLinecap="round" />
    <path d="M37 12 Q46 24 37 36" stroke="#2E3A63" strokeWidth="4" strokeLinecap="round" />
  </svg>
);

export const IconCheck = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="24" cy="24" r="21" fill="#3FA66B" />
    <path d="M14 25 L21 32 L35 17" stroke="#fff" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconRetry = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="24" cy="24" r="21" fill="#F2A33A" />
    <path d="M33 20 A10 10 0 1 0 33 29" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" />
    <path d="M34 12 V21 H25" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconLock = (p: P) => (
  <svg {...base} {...p}>
    <rect x="10" y="21" width="28" height="21" rx="6" fill="#2E3A63" />
    <path d="M16 21 V15 A8 8 0 0 1 32 15 V21" stroke="#2E3A63" strokeWidth="4.5" />
    <circle cx="24" cy="31" r="3.5" fill="#FFE48A" />
  </svg>
);

export const IconPlay = (p: P) => (
  <svg {...base} {...p}>
    <path d="M15 9 L39 24 L15 39 Z" fill="currentColor" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
  </svg>
);

export const IconHome = (p: P) => (
  <svg {...base} {...p}>
    <path d="M7 23 L24 8 L41 23" stroke="#2E3A63" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M12 21 V39 H36 V21" fill="#FFB59A" stroke="#2E3A63" strokeWidth="4" strokeLinejoin="round" />
    <rect x="20" y="27" width="8" height="12" fill="#2E3A63" />
  </svg>
);

export const IconHand = (p: P) => (
  <svg {...base} {...p}>
    <path
      d="M18 26 V12 a3 3 0 0 1 6 0 V22 V9 a3 3 0 0 1 6 0 V22 V12 a3 3 0 0 1 6 0 V30 Q36 42 25 42 Q16 42 12 34 L8 26 a3 3 0 0 1 5 -3 Z"
      fill="#FFE0C2"
      stroke="#2E3A63"
      strokeWidth="3"
      strokeLinejoin="round"
    />
  </svg>
);
