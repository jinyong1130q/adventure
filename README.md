# 똑똑한 단어 탐험대 (Word Adventure)

유치원생과 초등학생이 동물 친구들(토리·루루·피코·몽이)과 함께 퍼즐을 풀며 한글과 영어를 익히는 Windows용 오프라인 학습 게임입니다.

- 인터넷 없이 모든 기능이 작동합니다. 외부 통신, 광고, 결제, 채팅, 외부 링크가 없습니다.
- 계정 가입이 없고 이름·생년월일 같은 개인정보를 묻지 않습니다. 학습 기록은 이 PC에만 저장됩니다.

## 설치하고 실행하기 (Windows)

1. `release/WordAdventure-Setup-1.0.0.exe` 를 실행합니다.
2. 설치 위치를 고르고 설치를 누릅니다. 바탕화면과 시작 메뉴에 **똑똑한 단어 탐험대** 바로가기가 생깁니다.
3. 바로가기를 눌러 실행합니다.

> 지금 배포한 설치 파일은 코드 서명이 없어서 처음 실행할 때 Windows SmartScreen 경고가 나올 수 있습니다. "추가 정보 → 실행"을 누르면 설치됩니다.

- **전체 화면**: `F11` 키, 또는 보호자 설정 → 설정 → 화면
- **종료**: 창의 X 버튼을 누르면 "정말 그만할까요?" 확인 창이 한 번 더 나옵니다(아이의 실수로 꺼지는 것 방지).
- **저장 위치**: `%APPDATA%\WordAdventure\save.json` (자동 백업: `save.backup.json`)
  저장 파일이 손상되면 백업으로 복구하고, 백업도 읽을 수 없으면 새로 시작합니다. 어느 경우에도 프로그램은 정상 실행됩니다.

## 게임 구성

| 나라 | 단계 | 게임 | 방식 |
|---|---|---|---|
| 한글 | 유치원 | 자음 친구 찾기 | 그림 낱말의 첫소리 자음 / 자음 이름으로 글자 찾기 |
| 한글 | 유치원 | 모음 놀이터 | 같은 모음 찾기, 자음+모음 합치기, 낱말 속 모음 찾기 |
| 한글 | 유치원 | 글자 조립소 | 자음·모음 블록을 끌어다 놓아 글자 만들기 (어려움: 받침) |
| 한글 | 유치원 | 그림 낱말 짝꿍 | 그림과 낱말을 선으로 잇기 |
| 한글 | 초등 | 낱말 완성하기 | 빈칸 글자 고르기 |
| 한글 | 초등 | 맞춤법 탐험 | 바른 표기 고르기 + 설명 |
| 한글 | 초등 | 문장 만들기 | 낱말 카드를 순서대로 놓기 |
| 영어 | 유치원 | 알파벳 찾기 | 대·소문자 짝, 같은 글자, 다음 글자 |
| 영어 | 유치원 | 알파벳 퍼즐 | 알파벳 카드를 순서대로 놓기 |
| 영어 | 유치원 | 그림 영어 단어 | 그림과 영어 단어 잇기 |
| 영어 | 초등 | 영어 단어 완성 | 빠진 알파벳 고르기 |
| 영어 | 초등 | 영어 단어 맞히기 | 그림(어려움: 우리말 뜻)에 맞는 단어 고르기 |
| 영어 | 초등 | 영어 문장 만들기 | 단어 카드를 순서대로 놓기 |

공통 규칙
- 첫 시도에 맞히면 10점과 별 1개, 연속 정답이면 보너스 점수(2점씩, 최대 +10점)를 받습니다. 힌트를 보고 맞히면 5점입니다.
- 틀리면 부드러운 힌트가 나옵니다. 두 번 틀리면 오답 일부를 치우거나 정답 위치를 반짝이게 하고, 선택지가 하나만 남으면 정답과 설명을 보여 줍니다.
- 난이도 3단계: 쉬움(그림 + 적은 선택지) / 보통(선택지 증가) / 어려움(그림 없이 글자만).
- 적응형 난이도: 보호자 설정이 "자동"이면 최근 두 판의 정답률이 85% 이상일 때 한 단계 올리고, 50% 미만이면 한 단계 내려서 추천합니다.
- 스테이지를 마치면 별점(1~3)만큼 보너스 별을 받고, 이틀 이상 연속으로 공부하면 연속 학습 보너스를 받습니다.

그 밖의 메뉴
- **오늘의 도전**: 날짜로 문제를 정해(인터넷 불필요) 한글 3 + 영어 3 + 종합 2문제를 냅니다. 최근 14일에 나온 문제는 피합니다. 하루 한 번 완료 보상(별 10개)이 있습니다.
- **나의 성장**: 모은 별에 따라 자라는 나무, 익힌 낱말 수, 배지, 게임별 최고 기록
- **캐릭터 꾸미기**: 별로 모자·안경·가방·옷·표정·배경을 해금합니다. 유료 결제나 확률형 아이템은 없습니다.
- **보호자 설정**(두 자리 덧셈 문제로 잠금): 한글·영어 진도, 정답률, 학습한 단어 수, 총 플레이 시간, 최근 기록, 난이도, 음량(효과음·배경음악·음성), 하루 학습 시간 제한, 전체 화면, 진행 초기화(두 번 확인), 종료

조작: 마우스, 터치스크린(큰 버튼, 끌어다 놓기), 키보드(`Tab`/`Enter`로 이동·선택, 숫자 `1`~`6`으로 답 고르기, `Esc`로 일시정지·뒤로).

## 소리와 음성

- 효과음과 배경음악은 Web Audio로 직접 합성하므로 음원 파일 없이 오프라인에서 재생됩니다.
- 학습 음성은 다음 순서로 재생합니다.
  1. `src/assets/sounds/voice/ko|en/` 에 넣은 녹음 파일 (자세한 규칙은 그 폴더의 README)
  2. Windows에 설치된 **로컬 음성**(온라인 음성 서비스는 쓰지 않음)
  3. 둘 다 없으면 소리 없이 진행합니다. 게임은 정상 작동합니다.
- **영어 음성 229개가 게임에 들어 있습니다.** 영어 음성이 없는 Windows(한국어판 등)에서도 영어 단어·알파벳·문장을 읽어 줍니다.
  - 오프라인 음성 합성 모델 [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M)(Apache-2.0)과 [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx)(MIT)로 만들었습니다. 기본 목소리는 `af_heart` 입니다.
  - 사람이 직접 들어 보는 대신 음성 인식 모델 두 개(Whisper base.en, small.en)로 자동 검사했습니다. 두 모델 모두 대본과 똑같이 알아들은 파일만 넣었습니다.
  - 기본 목소리로 짧은 낱말 23개가 정확히 들리지 않아서, 이 낱말들은 다른 목소리(bella·nicole·sarah)나 다른 속도로 만들었습니다. 그래서 몇몇 낱말은 목소리가 조금 다릅니다. 목록: `src/assets/sounds/voice/en-generation-report.tsv`
  - `koala` 는 어떤 목소리로도 검사를 통과하지 못해 파일을 넣지 않았습니다. 이 낱말은 Windows 영어 음성이 있으면 그것으로 읽고, 없으면 소리 없이 진행합니다.
  - 자동 검사는 사람이 듣는 것과 다를 수 있습니다. 이상하게 들리는 파일이 있으면 같은 이름의 녹음으로 바꿔 넣으면 됩니다.
- **한국어 녹음 파일은 아직 없습니다.** 한국어는 Windows의 한국어 로컬 음성으로 읽습니다.
- 보호자 설정 → 설정 → 소리에서 게임에 들어 있는 녹음 수와 이 PC의 로컬 음성 유무를 확인할 수 있습니다.

### 녹음 대본 만들기

```bash
npx vite-node scripts/voice-list.ts   # → voice-script.csv (언어, 읽을 내용, 파일 이름)
```

- 영어 음성 파일을 다시 만드는 방법은 `scripts/voice-en/README.md` 를 보세요.
- 실제 문제 생성기를 모든 게임·난이도에서 여러 번 돌려, 게임이 읽어 주는 글자·낱말·문장을 빠짐없이 모읍니다.
- 지금 콘텐츠 기준으로 한국어 695개, 영어 230개입니다. 시드 600회와 3000회의 결과가 같았습니다.
- 각 줄의 "읽을 내용"을 녹음하거나 음성 합성으로 만들고, "파일 이름" 열 그대로(예: `ko/사과.mp3`) `src/assets/sounds/voice/` 아래에 넣습니다. mp3·ogg·wav·m4a 를 쓸 수 있습니다.
- `좨`·`툐` 같은 한 글자 항목은 모음 놀이터의 "자음+모음 합치기" 문제에서 실제로 읽어 주는 음절입니다.
- 음성 합성 서비스로 만든 파일은 그 서비스의 약관이 게임에 넣어 배포하는 것을 허용하는지 확인하세요.
- 콘텐츠를 추가하면 대본을 다시 만드세요.

## 개발 환경

필요: Node.js 20 이상

```bash
npm install          # 의존성 설치
npm run dev          # 브라우저에서 개발 (http://localhost:5173)
npm start            # 빌드 후 Electron 창으로 실행
npm test             # 콘텐츠·문제 생성기·저장 데이터 테스트 (vitest)
npm run dist:win     # Windows 설치 파일 만들기 → release/WordAdventure-Setup-1.0.0.exe
node tests/e2e/electron-smoke.cjs   # Electron 실제 실행 점검 (Playwright 필요, Linux는 xvfb-run -a 앞에 붙이기)
```

`dist:win` 은 Windows·Linux·macOS 어디서든 Wine 없이 동작합니다(서명 없이 빌드할 때).
- 실행 파일 아이콘과 버전 정보는 `scripts/after-pack-win.cjs` 가 순수 JavaScript(resedit)로 넣습니다.
- 제거 프로그램은 electron-builder에 들어 있는 JavaScript 추출기로 꺼냅니다(`scripts/dist-win.cjs` 설명 참고).
- 처음 빌드할 때 Windows용 Electron과 NSIS 도구를 GitHub에서 한 번 내려받습니다(이후 캐시 사용). 게임 자체는 인터넷을 쓰지 않습니다.

### 폴더 구조

```
electron/        main.ts (창·저장·네트워크 차단·종료 확인), preload.ts (화면에 노출하는 최소 기능)
src/
  pages/         지도, 나라, 난이도, 게임, 결과, 오늘의 도전, 성장, 꾸미기, 보호자
  games/         registry.ts(게임 목록), daily.ts(오늘의 도전), types.ts
    korean/      한글 게임 문제 생성기
    english/     영어 게임 문제 생성기
    puzzle/      공통 게임 보드: 선택형, 글자 조립(드래그), 카드 순서, 짝 맞추기
  characters/    캐릭터 SVG (표정 8종, 꾸미기 아이템 레이어)
  components/    버튼·상단바·모달·보호자 잠금·아이콘·이모지
  data/          학습 콘텐츠 JSON (korean/, english/, shop.json)
  services/      소리(audio), 음성(speech), 진도·보상 계산(progress)
  storage/       저장 데이터 스키마·검증, 파일/로컬 저장
  hooks/         useStore (전역 상태 + 자동 저장)
  utils/         한글 조합, 조사, 시드 난수, 날짜
  assets/        images/emoji(그림), sounds/voice(학습 음성)
tests/           vitest 테스트, e2e/electron-smoke.cjs (Electron 실행 점검)
build/           앱 아이콘
scripts/         이모지 복사, 아이콘 생성, Windows 빌드 보조 스크립트
```

### 코드 서명 (선택)

서명하면 SmartScreen에 게시자 이름이 표시됩니다. 서명하지 않아도 게임은 똑같이 동작합니다.

1. 인증 기관(CA)에서 Windows 코드 서명 인증서(OV 또는 EV)를 발급받습니다.
   - CA/브라우저 포럼 기준에 따라 **2023년 6월 1일 이후 발급되는 공개 코드 서명 인증서는 개인 키를 하드웨어(USB 토큰·HSM)나 클라우드 서명 서비스에 보관**해야 합니다. 그래서 새로 발급받는 인증서는 보통 `.pfx` 파일로 받을 수 없습니다.
   - Microsoft의 Azure Artifact Signing(구 Trusted Signing)은 개인 개발자의 경우 미국·캐나다 거주자만 이용할 수 있다고 Microsoft 문서에 적혀 있습니다(2026년 12월 확인).
2. 받은 인증서 방식에 맞게 electron-builder 서명 설정을 추가합니다.
   - USB 토큰: 토큰 드라이버를 설치한 Windows PC에서 `win.signtoolOptions`(인증서 이름이나 지문 지정)
   - Azure Artifact Signing: `win.azureSignOptions`
   - 자세한 항목은 electron-builder 문서의 Code Signing 을 참고하세요.
3. `.pfx` 파일이 있는 경우(사설 인증서 등)에는 Windows PC 에서 아래처럼 바로 빌드할 수 있습니다.

   ```powershell
   $env:CSC_LINK = "C:\certs\word-adventure.pfx"
   $env:CSC_KEY_PASSWORD = "인증서 비밀번호"
   npm run dist:win
   ```

   인증서가 지정되면 앱 실행 파일, 설치 파일, 제거 프로그램에 서명합니다. 서명에 실패하면 서명 없는 파일을 만들지 않고 빌드를 멈춥니다.
4. 결과 확인: 설치 파일을 오른쪽 클릭 → 속성 → **디지털 서명** 탭.

- Linux·macOS 에서 인증서를 지정하면 `dist:win` 이 바로 멈춥니다(이 프로젝트는 Windows 에서의 서명만 지원).
- 인증서 파일과 비밀번호는 저장소에 올리지 마세요.
- 이 서명 설정은 실제 인증서로 시험해 보지 않았습니다. 인증서가 없을 때의 빌드와, Linux 에서 인증서를 지정하면 멈추는 동작만 확인했습니다.

## 콘텐츠 추가 방법

현재 수록: 한글 낱말 187개, 영어 단어 162개, 한글 문장 42개, 영어 문장 42개, 맞춤법 문제 40개.

게임 코드를 고치지 않고 JSON만 수정하면 됩니다. 새 항목은 다음 판부터 자동으로 출제됩니다.

| 파일 | 내용 | 예시 |
|---|---|---|
| `src/data/korean/words.json` | 한글 낱말 + 그림 | `{ "word": "사과", "emoji": "🍎", "group": "과일" }` |
| `src/data/korean/jamo.json` | 자음·모음, 이름, 예시 낱말 | `{ "char": "ㄱ", "name": "기역", "example": "기린", "emoji": "🦒", "basic": true }` |
| `src/data/korean/spelling.json` | 맞춤법 문제 | `{ "id": "sp41", "correct": "…", "wrong": "…", "sentence": "…○○…", "explanation": "…" }` |
| `src/data/korean/sentences.json` | 문장 카드 (`accept`: 함께 인정할 다른 순서) | `{ "id": "ks43", "words": ["나는", "책을", "읽어요."], "emoji": "📖" }` |
| `src/data/english/words.json` | 영어 단어 + 뜻 + 그림 | `{ "word": "apple", "meaning": "사과", "emoji": "🍎", "group": "food" }` |
| `src/data/english/alphabet.json` | 알파벳 26자와 예시 단어 | |
| `src/data/english/sentences.json` | 영어 문장 카드 + 뜻 | `{ "id": "es43", "words": ["I", "am", "happy."], "meaning": "나는 행복해요." }` |
| `src/data/shop.json` | 꾸미기 아이템 이름·가격 | |

1. JSON에 항목을 추가합니다. 맞춤법 문제의 `sentence` 에는 빈칸 자리를 `○` 로 표시합니다.
2. 새 이모지를 썼다면 `npm run sync-emoji` 로 그림 파일을 복사합니다.
3. `npm test` 로 검사합니다. 중복 낱말, 자음 예시가 그 자음으로 시작하는지, 그림 파일이 있는지, 빈칸 문제에 다른 정답이 생기지 않는지 등을 확인합니다.
4. `npm run dist:win` 으로 다시 빌드합니다.

## 라이선스 및 출처

- 글꼴: [Jua](https://fonts.google.com/specimen/Jua), [Gowun Dodum](https://fonts.google.com/specimen/Gowun+Dodum) — SIL Open Font License 1.1 (`@fontsource` 패키지로 포함)
- 그림(이모지): [Twemoji](https://github.com/jdecked/twemoji) — Copyright Twitter, Inc and other contributors, 그래픽 CC-BY 4.0 (`@twemoji/svg` 패키지에서 필요한 파일만 `src/assets/images/emoji` 에 복사)
- 영어 음성: [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) 모델(Apache-2.0)로 생성, [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx)(MIT) 사용. 생성 과정에서 쓴 espeak-ng(GPLv3)는 게임에 포함되지 않습니다.
- 캐릭터(토리·루루·피코·몽이), 섬·지도·아이콘 일러스트, 효과음·배경음악: 이 프로젝트에서 직접 제작 (SVG 코드, Web Audio 합성)
