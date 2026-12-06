"""Automated build & compliance packager for itch.io, CrazyGames, and offline Windows play."""

from __future__ import annotations

import hashlib
import json
import re
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GAME_DIR = ROOT / "game"
DIST_DIR = ROOT / "dist"

ITCH_MAX_BYTES = 500 * 1024 * 1024
ITCH_MAX_FILE_BYTES = 200 * 1024 * 1024
ITCH_MAX_FILES = 1000
CG_MAX_TOTAL_BYTES = 250 * 1024 * 1024
CG_MAX_FILES = 1500


def _collect_game_files() -> list[Path]:
    return sorted(p for p in GAME_DIR.rglob("*") if p.is_file() and "__pycache__" not in p.parts)


def _sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def build_zip(zip_path: Path, files: list[Path], index_override: str | None = None) -> dict:
    total_bytes = 0
    max_file = 0
    file_count = len(files)

    with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for f in files:
            rel = f.relative_to(GAME_DIR).as_posix()
            if len(rel) > 240:
                raise ValueError(f"Path exceeds 240 chars: {rel}")
            if rel == "index.html" and index_override is not None:
                data = index_override.encode("utf-8")
                zf.writestr(rel, data)
                size = len(data)
            else:
                zf.write(f, arcname=rel)
                size = f.stat().st_size
            total_bytes += size
            max_file = max(max_file, size)

    return {
        "zip_path": str(zip_path),
        "zip_size_bytes": zip_path.stat().st_size,
        "extracted_size_bytes": total_bytes,
        "max_single_file_bytes": max_file,
        "file_count": file_count,
        "sha256": _sha256(zip_path),
    }


def build_standalone_html(out_path: Path) -> dict:
    """Bundle CSS and ES modules into a single offline-playable HTML file (double-click ready)."""
    html = (GAME_DIR / "index.html").read_text(encoding="utf-8")
    css = (GAME_DIR / "styles.css").read_text(encoding="utf-8")

    # Inline stylesheet
    html = html.replace('<link rel="stylesheet" href="./styles.css" />', f"<style>\n{css}\n</style>")
    html = html.replace('<link rel="icon" type="image/png" href="./assets/icon_512.png" />', "")

    # Ordered ES modules with import/export stripped for zero-CORS file:// execution
    module_order = [
        GAME_DIR / "src" / "engine" / "catalog.js",
        GAME_DIR / "src" / "engine" / "level_gen.js",
        GAME_DIR / "src" / "engine" / "storage.js",
        GAME_DIR / "src" / "engine" / "simulation.js",
        GAME_DIR / "src" / "audio" / "synth.js",
        GAME_DIR / "src" / "platform" / "analytics_client.js",
        GAME_DIR / "src" / "platform" / "payments.js",
        GAME_DIR / "src" / "platform" / "sdk_adapter.js",
        GAME_DIR / "src" / "main.js",
    ]
    bundled_chunks = ["(function(){", '"use strict";']
    for mod in module_order:
        src = mod.read_text(encoding="utf-8")
        # Remove multi-line and single-line import statements
        src = re.sub(r"^\s*import\s+[\s\S]*?from\s+[\"'][^\"']+[\"'];\s*$", "", src, flags=re.MULTILINE)
        src = re.sub(r"^\s*export\s+\{[^}]+\};\s*$", "", src, flags=re.MULTILINE)
        src = re.sub(r"^\s*export\s+", "", src, flags=re.MULTILINE)
        bundled_chunks.append(f"// --- {mod.name} ---\n{src}")
    bundled_chunks.append("})();")

    bundled_js = "\n".join(bundled_chunks)
    html = html.replace('<script type="module" src="./src/main.js"></script>', f"<script>\n{bundled_js}\n</script>")
    out_path.write_text(html, encoding="utf-8")
    return {
        "path": str(out_path),
        "size_bytes": out_path.stat().st_size,
        "sha256": _sha256(out_path),
    }


def package_all() -> dict:
    DIST_DIR.mkdir(parents=True, exist_ok=True)
    files = _collect_game_files()

    # 1. itch.io HTML5 ZIP
    itch_info = build_zip(DIST_DIR / "aegis-pulse-itchio.zip", files)
    assert itch_info["extracted_size_bytes"] <= ITCH_MAX_BYTES
    assert itch_info["max_single_file_bytes"] <= ITCH_MAX_FILE_BYTES
    assert itch_info["file_count"] <= ITCH_MAX_FILES

    # 2. CrazyGames HTML5 ZIP (injects official CrazyGames SDK script tag in <head>)
    raw_index = (GAME_DIR / "index.html").read_text(encoding="utf-8")
    cg_index = raw_index.replace(
        "</head>",
        '  <script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>\n</head>',
    )
    cg_info = build_zip(DIST_DIR / "aegis-pulse-crazygames.zip", files, index_override=cg_index)
    assert cg_info["extracted_size_bytes"] <= CG_MAX_TOTAL_BYTES
    assert cg_info["file_count"] <= CG_MAX_FILES

    # 3. Poki HTML5 ZIP (injects official Poki SDK v2 script tag in <head>)
    poki_index = raw_index.replace(
        "</head>",
        '  <script src="https://game-cdn.poki.com/scripts/v2/poki-sdk.js"></script>\n</head>',
    )
    poki_info = build_zip(DIST_DIR / "aegis-pulse-poki.zip", files, index_override=poki_index)
    assert poki_info["extracted_size_bytes"] <= CG_MAX_TOTAL_BYTES
    assert poki_info["file_count"] <= CG_MAX_FILES

    # 4. Standalone Offline Windows HTML
    standalone_info = build_standalone_html(DIST_DIR / "AegisPulse_Standalone.html")

    # 5. Optional Supporter Pack ZIP (for itch.io $2.99+ / PWYW tier, zero pay-to-win)
    supporter_zip = DIST_DIR / "aegis-pulse-commander-pack.zip"
    supporter_items = [
        (DIST_DIR / "AegisPulse_Standalone.html", "AegisPulse_Standalone.html"),
        (GAME_DIR / "assets" / "banner_1280x720.png", "wallpapers/banner_1280x720.png"),
        (GAME_DIR / "assets" / "portrait_600x800.png", "wallpapers/portrait_600x800.png"),
        (GAME_DIR / "assets" / "icon_512.png", "wallpapers/icon_512.png"),
        (ROOT / "docs" / "02_GDD.md", "docs/Aegis_Pulse_GDD.md"),
    ]
    with zipfile.ZipFile(supporter_zip, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for src_path, arcname in supporter_items:
            if src_path.exists():
                zf.write(src_path, arcname=arcname)
    supporter_info = {
        "zip_path": str(supporter_zip),
        "zip_size_bytes": supporter_zip.stat().st_size,
        "sha256": _sha256(supporter_zip),
    }

    manifest = {
        "itchio": itch_info,
        "crazygames": cg_info,
        "poki": poki_info,
        "standalone": standalone_info,
        "supporter_pack": supporter_info,
    }
    (DIST_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    return manifest


if __name__ == "__main__":
    res = package_all()
    print(json.dumps(res, indent=2))
