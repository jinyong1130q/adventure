import { useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';

/**
 * 마우스·터치 공용 드래그. 조금만 움직이고 떼면 "누르기"로 처리합니다.
 * 놓은 위치 아래의 [data-drop] 요소 값을 onDrop 으로 알려 줍니다.
 */
export function useDrag(opts: { disabled?: boolean; onTap: () => void; onDrop: (dropId: string) => void }) {
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const [offset, setOffset] = useState<{ x: number; y: number } | null>(null);
  const dragging = offset !== null;

  const onPointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (opts.disabled || e.button > 0) return;
    start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* 무시 */
    }
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    const s = start.current;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (offset || Math.hypot(dx, dy) > 10) setOffset({ x: dx, y: dy });
  };

  const finish = (e: ReactPointerEvent<HTMLElement>, cancelled: boolean) => {
    const s = start.current;
    if (!s || s.id !== e.pointerId) return;
    start.current = null;
    const wasDragging = offset !== null;
    setOffset(null);
    if (cancelled) return;
    if (!wasDragging) {
      opts.onTap();
      return;
    }
    const el = e.currentTarget as HTMLElement;
    const prevVis = el.style.visibility;
    el.style.visibility = 'hidden';
    const target = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-drop]') as HTMLElement | null;
    el.style.visibility = prevVis;
    if (target?.dataset.drop) opts.onDrop(target.dataset.drop);
  };

  const style: CSSProperties | undefined = offset
    ? { transform: `translate(${offset.x}px, ${offset.y}px) scale(1.08)`, zIndex: 20, transition: 'none', cursor: 'grabbing' }
    : undefined;

  return {
    dragging,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: (e: ReactPointerEvent<HTMLElement>) => finish(e, false),
      onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => finish(e, true),
    },
    style,
  };
}
