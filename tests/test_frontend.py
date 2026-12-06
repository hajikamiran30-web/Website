import json
import re
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def read(name: str) -> str:
    return (ROOT / name).read_text(encoding="utf-8")


def test_landing_page_has_cinematic_portal_and_architecture():
    page = read("index.html")
    for marker in (
        "visual-eye",
        "visual-towers",
        "visual-house",
        "portal-eye",
        "portal-skyline",
        "portal-scan",
        "prefers-reduced-motion",
        'data-theme-switch',
        'data-theme="blue"',
        'generator.html',
    ):
        assert marker in page


def test_landing_page_theme_switch_has_accessible_state():
    page = read("index.html")
    assert "Rot-Schwarz" in page
    assert "Blau-Schwarz" in page
    assert "aria-pressed" in page
    assert "websitepilot-theme-change" in page


def test_generator_covers_all_supported_industries():
    page = read("generator.html")
    options = set(re.findall(r'<option value="([^"]+)">', page))
    expected = {
        "handwerk", "restaurant", "beauty", "beratung", "immobilien",
        "fitness", "auto", "handel", "medizin", "bildung", "hotel",
        "event", "landwirtschaft", "general",
    }
    assert expected.issubset(options)
    for industry in expected:
        assert f"{industry}:{{label:" in page
        assert f"scene-{industry}" in page


def test_generator_preview_is_local_and_sandboxed():
    page = read("generator.html")
    assert '<iframe id="preview"' in page
    assert 'sandbox=""' in page
    assert 'srcdoc' in page
    assert 'document.addEventListener(\'websitepilot-theme-change\',render)' in page
    assert "localStorage" not in page
    assert "fetch(" not in page


def test_pwa_icon_and_cache_are_current():
    manifest = json.loads(read("manifest.webmanifest"))
    icon = read("icon.svg")
    worker = read("sw.js")
    assert manifest["display"] == "standalone"
    assert any(item["src"] == "./icon.svg" for item in manifest["icons"])
    assert "WP" in icon and "circle" in icon and "ff5269" in icon
    assert "websitepilot-shell-v3" in worker
    for asset in ("./index.html", "./generator.html", "./manifest.webmanifest", "./icon.svg"):
        assert asset in worker
