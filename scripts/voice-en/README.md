# 영어 음성 다시 만들기 (선택)

게임에는 이미 만들어 둔 영어 음성(`src/assets/sounds/voice/en/`)이 들어 있으므로, 평소 빌드에는 필요 없습니다.
영어 콘텐츠를 추가했을 때만 사용합니다.

준비 (Python 3.10 이상, ffmpeg):

```bash
python -m venv .venv && .venv/bin/pip install kokoro-onnx soundfile sherpa-onnx
# 음성 합성 모델 (kokoro-onnx 릴리스)
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
# 검사용 음성 인식 모델 (sherpa-onnx 릴리스) — asr/ 폴더에 풀기
curl -LO https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-whisper-base.en.tar.bz2
curl -LO https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-whisper-small.en.tar.bz2
```

실행:

```bash
npx vite-node scripts/voice-list.ts      # voice-script.csv 갱신
.venv/bin/python scripts/voice-en/select_en.py <모델 폴더> <asr 폴더> voice-script.csv src/assets/sounds/voice src/assets/sounds/voice/en-generation-report.tsv
```

각 줄을 `af_heart` 목소리로 먼저 만들고, Whisper base.en·small.en 두 모델이 모두 대본대로 알아들은 경우에만 저장합니다.
통과하지 못하면 다른 목소리·속도를 차례로 시도하고, 끝내 통과하지 못한 줄은 파일을 만들지 않습니다.
