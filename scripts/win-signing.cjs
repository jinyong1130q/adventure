/**
 * Windows 코드 서명 설정이 있는지 판단합니다(dist-win.cjs, after-pack-win.cjs 공용).
 * - 환경 변수: WIN_CSC_LINK, CSC_LINK (.pfx)
 * - package.json build.win: signtoolOptions, azureSignOptions, certificateFile,
 *   certificateSubjectName, certificateSha1 (USB 토큰·클라우드 서명 등)
 */
const fs = require('fs');
const path = require('path');

function winBuildConfig(projectDir) {
  const pkg = JSON.parse(fs.readFileSync(path.join(projectDir, 'package.json'), 'utf8'));
  return (pkg.build && pkg.build.win) || {};
}

/** package.json 에 Windows 전용 서명 설정이 있는지 */
function hasWinConfigSigning(projectDir) {
  const win = winBuildConfig(projectDir);
  return ['signtoolOptions', 'azureSignOptions', 'certificateFile', 'certificateSubjectName', 'certificateSha1'].some(
    (k) => win[k] != null,
  );
}

/** 이 빌드에서 서명해야 하는지 (Windows 에서 실행할 때 기준) */
function signingConfigured(projectDir) {
  return Boolean(process.env.WIN_CSC_LINK || process.env.CSC_LINK) || hasWinConfigSigning(projectDir);
}

module.exports = { hasWinConfigSigning, signingConfigured };
