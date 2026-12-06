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



def test_generated_preview_contains_cinematic_effects_and_desktop_layout():
    page = read("generator.html")
    template_marker = '</style></head><body><div class="demo">'
    assert template_marker in page
    template_style = page.split(template_marker, 1)[0].rsplit("<style>", 1)[-1]
    assert ".hero-architecture{" in template_style
    assert ".scene-eye{" in template_style
    assert ".scene-skyline{" in template_style
    assert ".scene-house{" in template_style
    assert ".scene-scan{" in template_style
    assert "@media(min-width:1200px)" in template_style
    assert "@media(max-width:900px)" in template_style
    assert "@media(max-width:620px)" in template_style
    template_markup = page.split("return `<!doctype html>", 1)[1].split("</style></head>", 1)[1]
    assert "hero-architecture" in template_markup


def test_landing_page_uses_full_dark_theme_on_desktop_and_mobile():
    page = read("index.html")
    assert "Unified full-site dark theme" in page
    assert "--site-bg:#09090d" in page
    assert "--site-accent:#ff334f" in page
    assert ':root[data-theme="blue"]{--site-accent:#4b83ff' in page
    assert "@media(min-width:1200px)" in page
    assert "@media(max-width:900px) and (min-width:701px)" in page
    assert "@media(max-width:700px)" in page
    assert "prefers-reduced-motion:reduce" in page
