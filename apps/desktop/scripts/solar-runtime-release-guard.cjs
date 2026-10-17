const { existsSync } = require('node:fs');
const path = require('node:path');

function assertSolarCandidateNotInPublicRelease(runtimeRoot, releaseMode) {
  if (releaseMode && (
    existsSync(path.join(runtimeRoot, 'bin', 'solar-exporter')) ||
    existsSync(path.join(runtimeRoot, 'licenses', 'solar-runtime'))
  )) throw new Error('Solar candidate cannot enter a public release before clean-installed Windows acceptance');
}
module.exports = { assertSolarCandidateNotInPublicRelease };
