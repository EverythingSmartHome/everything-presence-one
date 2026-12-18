# Everything Presence One

The Everything Presence One is a presence sensor for the smart home. It combines a mmWave sensor, motion sensor, light illuminance sensor, temperature and humidity sensor and integrates directly with [Home Assistant](https://www.home-assistant.io/) through [ESPHome](https://esphome.io/).

The official user guide for the EP1 is located [here](https://docs.everythingsmart.io/docs/products/everything-presence-one-ep1)!

![Everything Presence One circuit board in its case, with the mmWave and motion sensors fitted](images/assembly-insert-pir-sensor-3.jpg)

## Publishing firmware release notes

Add a version to [release-notes.json](release-notes.json) matching the ESPHome project version, without a leading `v`. Under each affected radar model, set a short plain-text `summary` and an HTTPS `release_url` for details. Start a breaking-change summary with `Breaking change` to highlight it in the Zone Configurator.

The publishing job adds notes to the matching Home Assistant OTA manifests and firmware index when it packages that version. Older Configurators see a channel-wide message labelled with the affected radar. Versions without notes keep the existing metadata. Editing this file alone does not publish firmware.

Run `node scripts/test-release-notes.js` to check the generated index and sample manifests.
