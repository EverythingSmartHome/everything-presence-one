"""Check the EP1 HA entity contract against the pre-migration release.

Run python scripts/test-sen0609.py with ESPHome installed and tag v1.2.18 available.
"""
from pathlib import Path
import subprocess
import sys
import tempfile

import yaml


ROOT = Path(__file__).resolve().parents[1]
CONFIG = "everything-presence-one-sen0609.yaml"
RETIRED = {
    "select": {"mmWave Mode", "Distance⁄Speed Update Rate"},
    "switch": {"Micro-motion Detection", "mmWave sensor", "UART presence output", "UART target output"},
    "sensor": {f"mmWave Target {field}" for field in ("Count", "Distance", "Energy", "Speed")},
    "number": {"mmWave Threshold Factor"},
}
LIMITS = {
    "mmWave Minimum Distance": ("0.6", "24.9"),
    "mmWave Max Distance": ("2.4", "25.0"),
    "mmWave Trigger Distance": ("2.4", "25.0"),
}
FIELDS = ("id", "unit_of_measurement", "device_class", "entity_category", "disabled_by_default",
          "icon", "mode", "accuracy_decimals", "step", "min_value", "max_value")


def config(folder):
    result = subprocess.run(
        [sys.executable, "-X", "utf8", "-m", "esphome", "config", CONFIG],
        cwd=folder, capture_output=True, encoding="utf-8",
    )
    if result.returncode:
        raise RuntimeError(result.stderr + result.stdout)
    return yaml.load(result.stdout, Loader=yaml.BaseLoader)


def entities(cfg):
    for domain in ("number", "switch", "sensor", "binary_sensor", "select", "light", "button", "text_sensor", "update"):
        for component in cfg.get(domain, []):
            if component.get("platform") == "shtcx":
                for field in ("temperature", "humidity"):
                    entity = component[field]
                    yield (domain, entity["name"]), {f: entity.get(f) for f in FIELDS}
                continue
            entity = component
            if entity.get("name") and entity.get("internal") != "true":
                name = entity["name"].replace(r"\u2044", "⁄")
                yield (domain, name), {f: entity.get(f) for f in FIELDS}


def main():
    with tempfile.TemporaryDirectory() as directory:
        old = Path(directory)
        (old / "common").mkdir()
        for path in (CONFIG, "common/everything-presence-one-base.yaml", "common/sen0609-common.yaml"):
            (old / path).write_bytes(subprocess.check_output(["git", "show", f"v1.2.18:{path}"], cwd=ROOT))
        expected = dict(entities(config(old)))
    for domain, names in RETIRED.items():
        for name in names:
            del expected[domain, name]
    for name, (low, high) in LIMITS.items():
        expected["number", name].update(min_value=low, max_value=high)

    current = config(ROOT)
    actual = dict(entities(current))
    assert len(actual) == 31, sorted(actual)
    for key in expected.keys() | actual.keys():
        assert expected.get(key) == actual.get(key), (key, expected.get(key), actual.get(key))
    assert current["dfrobot_sen0609"][0]["mode"] == "presence"
    assert "debug" not in current["uart"][0]
    print(f"Matched {len(actual)} named entities against v1.2.18 with approved retirements and limits.")


if __name__ == "__main__":
    main()
