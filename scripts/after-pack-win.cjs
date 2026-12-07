/**
 * electron-builder afterPack 훅 (Windows 전용)
 * 실행 파일(WordAdventure.exe)에 앱 아이콘과 버전 정보를 넣습니다.
 * Wine 없이 순수 JavaScript(resedit)로 처리하므로 Linux/macOS에서도 Windows 빌드가 됩니다.
 *
 * 서명 설정이 있으면(scripts/win-signing.cjs) 아이콘·버전 정보를 넣은 "뒤에" 여기서 실행 파일에 서명합니다.
 * electron-builder 의 signAndEditExecutable 은 서명 전에 rcedit 로 버전 정보를 다시 덮어쓰므로 쓰지 않습니다.
 * 설치 파일·제거 프로그램은 electron-builder(NSIS)가 같은 설정으로 서명합니다.
 */
const fs = require('fs');
const path = require('path');
const ResEdit = require('resedit');
const { signingConfigured } = require('./win-signing.cjs');

const LANG_KO = 1042; // 한국어
const CODEPAGE_UNICODE = 1200;

exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== 'win32') return;
  const app = context.packager.appInfo;
  // 설정의 executableName(WordAdventure)으로 만든 실행 파일
  const exeName = (context.packager.platformSpecificBuildOptions.executableName || context.packager.config.executableName || app.productFilename) + '.exe';
  const exe = path.join(context.appOutDir, exeName);
  if (!fs.existsSync(exe)) throw new Error('실행 파일을 찾지 못했습니다: ' + exe);

  const data = fs.readFileSync(exe);
  const executable = ResEdit.NtExecutable.from(data);
  const res = ResEdit.NtExecutableResource.from(executable);

  // 아이콘 교체 (Electron 기본 아이콘 ID 1을 덮어씀)
  const ico = ResEdit.Data.IconFile.from(fs.readFileSync(path.join(context.packager.projectDir, 'build', 'icon.ico')));
  const groups = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);
  const target = groups.length > 0 ? groups[0] : { id: 1, lang: LANG_KO };
  ResEdit.Resource.IconGroupEntry.replaceIconsForResource(
    res.entries,
    target.id,
    target.lang,
    ico.icons.map((i) => i.data),
  );

  // 버전 정보
  const [major, minor, patch] = app.version.split('.').map((n) => parseInt(n, 10) || 0);
  const versions = ResEdit.Resource.VersionInfo.fromEntries(res.entries);
  const vi = versions.length > 0 ? versions[0] : ResEdit.Resource.VersionInfo.createEmpty();
  vi.setFileVersion(major, minor, patch, 0, LANG_KO);
  vi.setProductVersion(major, minor, patch, 0, LANG_KO);
  // 기존 영어(1033) 문자열 테이블을 지우고 한국어 테이블로 새로 씁니다.
  for (const lang of vi.getAllLanguagesForStringValues()) {
    vi.removeAllStringValues(lang);
  }
  vi.setStringValues(
    { lang: LANG_KO, codepage: CODEPAGE_UNICODE },
    {
      FileDescription: app.productName,
      ProductName: app.productName,
      CompanyName: app.companyName || 'Word Adventure Team',
      LegalCopyright: app.copyright || '',
      InternalName: 'WordAdventure',
      OriginalFilename: path.basename(exe),
      FileVersion: app.version,
      ProductVersion: app.version,
    },
  );
  vi.outputToResourceEntries(res.entries);

  res.outputResource(executable);
  fs.writeFileSync(exe, Buffer.from(executable.generate()));
  console.log(`  • afterPack: 아이콘·버전 정보 적용 → ${path.basename(exe)}`);

  if (process.platform === 'win32' && signingConfigured(context.packager.projectDir)) {
    const signed = await context.packager.sign(exe);
    if (!signed) throw new Error('서명 설정이 있지만 실행 파일 서명에 실패했습니다: ' + exe);
    console.log(`  • afterPack: 실행 파일 서명 완료 → ${path.basename(exe)}`);
  }
};
