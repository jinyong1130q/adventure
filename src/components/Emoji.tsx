/**
 * 그림(이모지)을 Twemoji SVG 이미지로 보여 줍니다. (오프라인, 모든 PC에서 같은 모양)
 * Twemoji 그래픽: Copyright Twitter, Inc and other contributors — CC-BY 4.0
 */
const files = import.meta.glob('../assets/images/emoji/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

const map = new Map<string, string>();
for (const [p, url] of Object.entries(files)) {
  const name = p.split('/').pop()!.replace('.svg', '');
  map.set(name, url);
}

export function emojiFileName(text: string): string {
  const raw = text.includes('‍') ? text : text.replace(/️/g, '');
  return Array.from(raw)
    .map((c) => c.codePointAt(0)!.toString(16))
    .join('-');
}

export function hasEmojiImage(text: string): boolean {
  return map.has(emojiFileName(text));
}

export function Emoji({ char, className = '', label }: { char: string; className?: string; label?: string }) {
  const url = map.get(emojiFileName(char));
  if (!url) {
    return (
      <span className={`emoji-fallback ${className}`} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
        {char}
      </span>
    );
  }
  return <img className={`emoji-img ${className}`} src={url} alt={label ?? ''} aria-hidden={label ? undefined : true} draggable={false} />;
}
