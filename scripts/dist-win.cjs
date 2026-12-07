/**
 * Windows 설치 파일(NSIS) 빌드: npm run dist:win
 *
 * Windows 에서는 electron-builder 를 그대로 실행합니다.
 * Linux/macOS 에서는 electron-builder 가 제거 프로그램(uninstaller)을 꺼내려고 Wine 으로
 * 설치 파일을 한 번 실행하는데, Wine 이 없거나 동작하지 않는 환경이 많습니다.
 * electron-builder 안에는 Wine 없이 순수 JavaScript 로 제거 프로그램을 꺼내는
 * UninstallerReader 가 이미 있으므로(macOS 10.15+ 에서 쓰는 경로), 그 경로를 쓰도록 켭니다.
 * 실행 파일 아이콘·버전 정보는 scripts/after-pack-win.cjs(resedit)가 넣습니다.
 *
 * 코드 서명(선택): Windows 에서 CSC_LINK(.pfx 경로) 와 CSC_KEY_PASSWORD 를 설정하고 실행하면
 * 앱 실행 파일·설치 파일·제거 프로그램에 서명합니다(서명은 afterPack 다음 단계라 아이콘 수정 뒤에 서명됨).
 * 인증서가 설정됐는데 서명에 실패하면 빌드를 멈춥니다(forceCodeSigning).
 * Linux/macOS 에서의 서명은 이 스크립트가 지원하지 않습니다.
 */
const path = require('path');

const hasCert = Boolean(process.env.CSC_LINK || process.env.WIN_CSC_LINK);

if (hasCert && process.platform !== 'win32') {
  console.error('코드 서명은 Windows 에서만 지원합니다. Windows 에서 npm run dist:win 을 실행하세요.');
  process.exit(1);
}

if (process.platform !== 'win32') {
  const macosVersion = require('app-builder-lib/out/util/macosVersion');
  macosVersion.isMacOsCatalina = () => true; // NsisTarget 의 제거 프로그램 추출 경로에서만 사용됨
}

const { build, Platform } = require('electron-builder');

build({
  projectDir: path.resolve(__dirname, '..'),
  targets: Platform.WINDOWS.createTarget(['nsis'], require('electron-builder').Arch.x64),
  publish: 'never',
  config: hasCert ? { win: { signAndEditExecutable: true }, forceCodeSigning: true } : undefined,
})
  .then((files) => {
    console.log('\n만들어진 파일:');
    for (const f of files) console.log('  ' + path.relative(process.cwd(), f));
    console.log(hasCert ? '코드 서명: 적용됨' : '코드 서명: 없음 (CSC_LINK 미설정)');
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
