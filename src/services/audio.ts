/**
 * 효과음과 배경음악을 Web Audio API 로 직접 합성합니다.
 * 외부 음원 파일이 필요 없어 인터넷·라이선스 걱정 없이 오프라인에서 작동합니다.
 */
type SfxName = 'click' | 'correct' | 'wrong' | 'star' | 'complete' | 'pop' | 'unlock' | 'cheer';

class AudioEngine {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxVolume = 0.7;
  private bgmVolume = 0.35;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmNextTime = 0;
  private bgmWanted = false;

  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    try {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
      this.sfxGain = this.ctx.createGain();
      this.bgmGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume;
      this.bgmGain.gain.value = this.bgmVolume * 0.25;
      this.sfxGain.connect(this.ctx.destination);
      this.bgmGain.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
    return this.ctx;
  }

  /** 첫 사용자 입력 때 호출해서 오디오를 깨웁니다(브라우저 자동재생 정책). */
  unlock(): void {
    const ctx = this.ensure();
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    if (this.bgmWanted) this.startBgmLoop();
  }

  setVolumes(sfx: number, bgm: number): void {
    this.sfxVolume = sfx;
    this.bgmVolume = bgm;
    if (this.sfxGain) this.sfxGain.gain.value = sfx;
    if (this.bgmGain) this.bgmGain.gain.value = bgm * 0.25;
    if (bgm <= 0) this.stopBgmLoop();
    else if (this.bgmWanted) this.startBgmLoop();
  }

  private tone(freq: number, start: number, dur: number, type: OscillatorType, vol: number, out: GainNode | null, glideTo?: number): void {
    const ctx = this.ctx;
    if (!ctx || !out) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(vol, start + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g);
    g.connect(out);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  play(name: SfxName): void {
    if (this.sfxVolume <= 0) return;
    const ctx = this.ensure();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const t = ctx.currentTime + 0.01;
    const out = this.sfxGain;
    switch (name) {
      case 'click':
        this.tone(660, t, 0.08, 'sine', 0.25, out, 880);
        break;
      case 'pop':
        this.tone(420, t, 0.1, 'triangle', 0.3, out, 760);
        break;
      case 'correct':
        [523.25, 659.25, 783.99].forEach((f, i) => this.tone(f, t + i * 0.08, 0.22, 'triangle', 0.32, out));
        this.tone(1046.5, t + 0.24, 0.35, 'sine', 0.22, out);
        break;
      case 'wrong':
        // 부드럽고 무섭지 않은 "음~" 소리
        this.tone(392, t, 0.18, 'sine', 0.22, out, 349.23);
        this.tone(349.23, t + 0.16, 0.24, 'sine', 0.18, out, 329.63);
        break;
      case 'star':
        [1318.5, 1567.98, 2093].forEach((f, i) => this.tone(f, t + i * 0.06, 0.18, 'sine', 0.18, out));
        break;
      case 'unlock':
        [587.33, 739.99, 880, 1174.66].forEach((f, i) => this.tone(f, t + i * 0.09, 0.25, 'triangle', 0.25, out));
        break;
      case 'cheer':
        [783.99, 987.77, 1174.66].forEach((f, i) => this.tone(f, t + i * 0.05, 0.3, 'sine', 0.2, out));
        break;
      case 'complete': {
        const melody = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
        const lens = [0.12, 0.12, 0.12, 0.25, 0.12, 0.5];
        let at = t;
        melody.forEach((f, i) => {
          this.tone(f, at, lens[i] + 0.1, 'triangle', 0.3, out);
          this.tone(f / 2, at, lens[i] + 0.1, 'sine', 0.15, out);
          at += lens[i];
        });
        break;
      }
    }
  }

  /* ---------- 배경음악: 펜타토닉 자장가풍 루프 ---------- */
  startBgm(): void {
    this.bgmWanted = true;
    this.startBgmLoop();
  }

  stopBgm(): void {
    this.bgmWanted = false;
    this.stopBgmLoop();
  }

  private startBgmLoop(): void {
    if (this.bgmTimer !== null || this.bgmVolume <= 0) return;
    const ctx = this.ensure();
    if (!ctx || ctx.state !== 'running') return; // unlock() 이후 다시 시도됨
    this.bgmNextTime = ctx.currentTime + 0.1;
    this.bgmTimer = window.setInterval(() => this.scheduleBgm(), 120);
  }

  private stopBgmLoop(): void {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private scheduleBgm(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    // C 장조 펜타토닉 멜로디 (32스텝, 0 = 쉼표)
    const melody = [
      659, 0, 784, 0, 880, 784, 659, 0, 587, 0, 659, 0, 523, 0, 0, 0,
      587, 0, 659, 0, 784, 0, 880, 0, 784, 659, 587, 0, 523, 0, 0, 0,
    ];
    const bass = [262, 196, 220, 196];
    const stepDur = 0.28;
    while (this.bgmNextTime < ctx.currentTime + 0.5) {
      const i = this.bgmStep % melody.length;
      const f = melody[i];
      if (f) this.tone(f, this.bgmNextTime, stepDur * 1.6, 'triangle', 0.35, this.bgmGain);
      if (i % 8 === 0) this.tone(bass[(i / 8) % bass.length] / 2, this.bgmNextTime, stepDur * 7, 'sine', 0.45, this.bgmGain);
      this.bgmNextTime += stepDur;
      this.bgmStep++;
    }
  }

  suspendForHidden(hidden: boolean): void {
    if (!this.ctx) return;
    if (hidden) void this.ctx.suspend();
    else void this.ctx.resume();
  }
}

export const audio = new AudioEngine();
export type { SfxName };
