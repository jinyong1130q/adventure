"""Generate English voice files, keeping only clips that BOTH Whisper base.en and small.en transcribe correctly.
For each script line, candidates are tried in order (af_heart first, then other US female voices);
the first candidate both recognizers accept is written. Lines with no accepted candidate get no file
(the game then falls back to the Windows English voice, or silence).
usage: python select_en.py <model_dir> <asr_root> <voice-script.csv> <out_voice_dir> <report.tsv>
"""
import csv, os, re, subprocess, sys, tempfile
import numpy as np
import soundfile as sf
import sherpa_onnx
from kokoro_onnx import Kokoro

model_dir, asr_root, csv_path, out_dir, report = sys.argv[1:6]
k = Kokoro(f'{model_dir}/kokoro-v1.0.onnx', f'{model_dir}/voices-v1.0.bin')

def recog(size):
    d = f'{asr_root}/sherpa-onnx-whisper-{size}'
    return sherpa_onnx.OfflineRecognizer.from_whisper(
        encoder=f'{d}/{size}-encoder.onnx', decoder=f'{d}/{size}-decoder.onnx', tokens=f'{d}/{size}-tokens.txt',
        language='en', task='transcribe', num_threads=4)

recs = [recog('base.en'), recog('small.en')]

def rs(x, sr):
    return np.interp(np.linspace(0, len(x) - 1, int(len(x) * 16000 / sr)), np.arange(len(x)), x).astype(np.float32)

def norm(s):
    s = s.lower().replace('-', ' ').replace(' 7 ', ' seven ')
    return re.sub(r"[^a-z0-9' ]", '', s).split()

HOMO = {'sun': ['son'], 'pear': ['pair'], 'sea': ['c', 'see'], 'deer': ['dear'], 'eye': ['i'], 'bee': ['b', 'be'],
        'i': ['eye', 'aye'], 'c': ['sea', 'see'], 'u': ['you'], 'y': ['why'], 'b': ['bee', 'be'], 'o': ['oh'],
        'r': ['are'], 't': ['tea'], 'q': ['queue'], 'p': ['pee'], 'j': ['jay'], 'k': ['kay', 'okay'],
        'rainbow': ['rain bow'], 'toothbrush': ['tooth brush'], 'flower': ['flour'], 'ice cream': ['icecream']}
carriers = {}

def carrier(voice):
    if voice not in carriers:
        c, sr = k.create('The word is', voice=voice, speed=1.0, lang='en-us')
        carriers[voice] = rs(c, sr)
    return carriers[voice]

def accepted(x, sr, text, voice):
    want = norm(text)
    alts = [want] + [norm(a) for a in HOMO.get(' '.join(want), [])]
    if 'flower' in want:  # homophone inside a sentence
        alts.append(['flour' if w == 'flower' else w for w in want])
    single = len(want) <= 2
    z = np.zeros(8000, np.float32)
    parts = [z] + ([carrier(voice), np.zeros(1600, np.float32)] if single else []) + [rs(x, sr), z]
    wav = np.concatenate(parts)
    heard = []
    for r in recs:
        st = r.create_stream()
        st.accept_waveform(16000, wav)
        r.decode_stream(st)
        h = norm(st.result.text)
        if single and h[:3] == ['the', 'word', 'is']:
            h = h[3:]
        heard.append(' '.join(h))
        if h not in alts:
            return False, heard
    return True, heard

def candidates(text):
    say = text if text[-1] in '.?!' else text + '.'
    yield 'af_heart', 1.0, say
    for v in ['af_heart', 'af_bella', 'af_nicole', 'af_sarah', 'af_sky']:
        for sp in (1.1, 1.0, 0.9):
            for t in (say, text.rstrip('.') + '!'):
                yield v, sp, t

rows = [r for r in csv.reader(open(csv_path, encoding='utf-8-sig')) if r and r[0] == 'en']
os.makedirs(os.path.join(out_dir, 'en'), exist_ok=True)
lines = []
for _, text, fname in rows:
    chosen = None
    last = None
    for voice, speed, say in candidates(text):
        x, sr = k.create(say, voice=voice, speed=speed, lang='en-us')
        ok, heard = accepted(x, sr, text, voice)
        last = heard
        if ok:
            chosen = (voice, speed, say, x, sr)
            break
    if chosen is None:
        lines.append(f'{text}\tNONE\t\t\t{" | ".join(last)}')
        print('NO FILE', text, last, flush=True)
        continue
    voice, speed, say, x, sr = chosen
    idx = np.where(np.abs(x) > 0.002)[0]
    if len(idx):
        pad = int(0.15 * sr)
        x = x[max(0, idx[0] - pad): min(len(x), idx[-1] + pad)]
    out = os.path.join(out_dir, fname)
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as tf:
        sf.write(tf.name, x, sr)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tf.name, '-ac', '1', '-b:a', '64k', out], check=True)
        os.unlink(tf.name)
    lines.append(f'{text}\t{voice}\t{speed}\t{say}\t')
    if voice != 'af_heart' or speed != 1.0:
        print('ALT', text, voice, speed, say, flush=True)
open(report, 'w', encoding='utf-8').write('text\tvoice\tspeed\tsaid\theard_if_rejected\n' + '\n'.join(lines) + '\n')
none = sum(1 for l in lines if '\tNONE\t' in l)
print(f'DONE files={len(lines) - none} none={none}', flush=True)
