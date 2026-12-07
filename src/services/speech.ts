/**
 * 학습 음성 재생 순서
 * 1) src/assets/sounds/voice/{ko|en}/<낱말>.mp3 (검증된 녹음 파일, 빌드에 포함)
 * 2) 운영체제에 설치된 로컬 음성(Windows 음성 등, localService 인 음성만 사용)
 * 3) 둘 다 없으면 소리 없이 진행 (게임은 그대로 작동)
 * 온라인 음성 서비스는 사용하지 않습니다.
 */
export type Lang = 'ko' | 'en';

const files = import.meta.glob('../assets/sounds/voice/**/*.{mp3,ogg,wav,m4a}', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

export function voiceKey(text: string, lang: Lang): string {
  let k = text.trim().replace(/[.?!,]+$/g, '');
  if (lang === 'en') k = k.toLowerCase();
  return k;
}

const fileMap = new Map<string, string>();
for (const [path, url] of Object.entries(files)) {
  const m = path.match(/voice\/(ko|en)\/(.+)\.(mp3|ogg|wav|m4a)$/);
  if (!m) continue;
  const lang = m[1] as Lang;
  fileMap.set(`${lang}:${voiceKey(m[2].normalize('NFC'), lang)}`, url);
}

let volume = 1;
let current: HTMLAudioElement | null = null;

export function setVoiceVolume(v: number): void {
  volume = v;
}

/** 게임에 들어 있는 녹음 파일 수 */
export function voiceFileCount(lang: Lang): number {
  let n = 0;
  for (const k of fileMap.keys()) if (k.startsWith(lang + ':')) n++;
  return n;
}

export function hasVoiceFile(text: string, lang: Lang): boolean {
  return fileMap.has(`${lang}:${voiceKey(text, lang)}`);
}

function localVoice(lang: Lang): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices().filter((v) => v.localService);
  const prefix = lang === 'ko' ? 'ko' : 'en';
  return (
    voices.find((v) => v.lang.toLowerCase().startsWith(prefix + '-')) ??
    voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) ??
    null
  );
}

/** 음성을 낼 수 있는 방법이 있는지 */
export function canSpeak(lang: Lang): boolean {
  return localVoice(lang) !== null;
}

/** 재생에 성공하면 true, 사용할 수 있는 음성이 없으면 false */
export function speak(text: string, lang: Lang): boolean {
  if (volume <= 0 || !text) return false;
  stopSpeaking();
  const url = fileMap.get(`${lang}:${voiceKey(text, lang)}`);
  if (url) {
    try {
      current = new Audio(url);
      current.volume = volume;
      void current.play().catch(() => undefined);
      return true;
    } catch {
      /* 파일 재생 실패 시 아래로 진행 */
    }
  }
  const voice = localVoice(lang);
  if (!voice) return false;
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = lang === 'ko' ? 0.9 : 0.85;
    u.pitch = 1.1;
    u.volume = volume;
    window.speechSynthesis.speak(u);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking(): void {
  if (current) {
    current.pause();
    current = null;
  }
  try {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  } catch {
    /* 무시 */
  }
}

// 일부 환경은 음성 목록을 늦게 불러옵니다.
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  try {
    window.speechSynthesis.getVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', () => window.speechSynthesis.getVoices());
  } catch {
    /* 무시 */
  }
}
