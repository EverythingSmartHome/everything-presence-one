const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { applyReleaseNotes } = require('./release-notes');
const notes = require('../release-notes.json');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ep1-notes-'));
function generate(version) {
  execFileSync(process.execPath, [path.join(__dirname, 'generate-firmware-index.js'), '--version', version, '--output-dir', dir], { stdio: 'pipe' });
  return JSON.parse(fs.readFileSync(path.join(dir, 'firmware-index.json')));
}
try {
  const note = notes['1.3.0'].sen0609;
  assert.match(note.summary, /^Breaking change\b/im);
  assert.equal(note.release_url, 'https://github.com/EverythingSmartHome/everything-presence-one/blob/main/release-notes/1.3.0.md');
  assert.ok(fs.existsSync(path.join(__dirname, '../release-notes/1.3.0.md')));
  const old = generate('1.2.18');
  const ota = { path: 'ep1/firmware.ota.bin', md5: 'original' };
  const builds = [{ chipFamily: 'ESP32', parts: [{ path: 'factory.bin', offset: 0 }], ota }];
  for (const release of old.firmwares) {
    assert.ok(!release.releaseNotes.includes('Breaking'));
    for (const v of release.variants) {
      assert.equal(v.releaseNotes, undefined);
      fs.writeFileSync(path.join(dir, v.manifestUrl), JSON.stringify({ version: '1.3.0', builds }));
    }
  }
  const next = generate('1.3.0');
  let count = 0;
  for (const release of next.firmwares) {
    assert.equal(release.releaseNotes.includes('SEN0609 only'), release.channel !== 'beta');
    for (const v of release.variants) {
      const manifest = JSON.parse(fs.readFileSync(path.join(dir, v.manifestUrl)));
      const affected = v.requirements.sensor_variant === 'sen0609';
      assert.equal(v.releaseNotes.includes('Breaking'), affected);
      assert.equal(v.releaseNotes.includes('11 dBm'), release.channel === 'stable-wifi11');
      const expected = structuredClone(builds);
      assert.equal(v.releaseUrl, affected ? notes['1.3.0'].sen0609.release_url : undefined);
      if (affected) {
        count++;
        expected[0].ota.summary = v.releaseNotes;
        expected[0].ota.release_url = notes['1.3.0'].sen0609.release_url;
      }
      assert.deepEqual(manifest.builds, expected);
    }
  }
  assert.equal(count, 16);
  const file = path.join(dir, next.firmwares[0].variants.find(v => v.requirements.sensor_variant === 'sen0609').manifestUrl);
  fs.writeFileSync(file, JSON.stringify({ version: '1.2.18', builds }));
  assert.throws(() => applyReleaseNotes(old, dir, { '1.2.18': { sen0609: { summary: '', release_url: '' } } }), /Invalid release notes/);
  assert.throws(() => generate('1.3.0'), /Unexpected version/);
  console.log('Verified variant notes, channel fallback, OTA binaries, power notices and version guards.');
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
