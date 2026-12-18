const fs = require('node:fs');
const path = require('node:path');

// The publish job generates the index after downloading the packaged manifests.
// Local catalog checks can also generate just the index in an empty directory.
function applyReleaseNotes(index, outputDir, notes) {
  const packaged = fs.readdirSync(outputDir).some(name => name.endsWith('-manifest.json'));
  for (const release of index.firmwares) {
    const bySensor = notes[release.version];
    if (!bySensor) continue;
    const channelNote = release.releaseNotes;
    const summaries = new Set();
    for (const variant of release.variants) {
      const sensor = variant.requirements.sensor_variant;
      const note = bySensor[sensor];
      // An explicit empty string hides other sensors' notes in newer clients.
      variant.releaseNotes = channelNote;
      if (!note) continue;
      if (typeof note.summary !== 'string' || !note.summary.trim() ||
          new URL(note.release_url).protocol !== 'https:') {
        throw new Error(`Invalid release notes for ${release.version} ${sensor}`);
      }
      const summary = [note.summary, channelNote].filter(Boolean).join('\n\n');
      variant.releaseNotes = summary;
      variant.releaseUrl = note.release_url;
      summaries.add(`${sensor.toUpperCase()} only — ${note.summary}`);
      if (!packaged) continue;

      const file = path.join(outputDir, path.basename(variant.manifestUrl));
      const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (manifest.version !== release.version || !manifest.builds?.length) {
        throw new Error(`Unexpected version or missing builds in ${file}`);
      }
      for (const build of manifest.builds) {
        if (!build.ota?.path) throw new Error(`Missing OTA payload in ${file}`);
        build.ota.summary = summary;
        build.ota.release_url = note.release_url;
      }
      fs.writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n');
    }
    // Older Configurator versions only understand channel-level notes.
    release.releaseNotes = [...summaries, channelNote].filter(Boolean).join('\n\n');
  }
}

module.exports = { applyReleaseNotes };
