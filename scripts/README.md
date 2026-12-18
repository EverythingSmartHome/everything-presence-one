# Publishing EP1 release notes

1. Write the full user-facing notes in `release-notes/<version>.md`. Include any steps users should take before installing.
2. Add the matching ESPHome project version to [release-notes.json](../release-notes.json) without a leading `v`. Under each affected radar model, set a short plain-text `summary` and an HTTPS `release_url` pointing to the notes on `main`. Begin a line with `Breaking change` to highlight the notice in Zone Configurator.
3. From the repository root, run `node scripts/test-release-notes.js`. Check the target version and link before publishing.

The publishing job adds the summary and link to the matching Home Assistant OTA manifests and firmware index. Older Configurators see a channel-wide message labelled with the affected radar. Versions without notes keep the existing metadata. Editing the notes alone does not publish firmware.
