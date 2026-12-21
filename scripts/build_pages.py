"""Stage only the public CScope files and restrict connections to the selected API."""

import os
from pathlib import Path
import re
import shutil

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "Post Gemini Sprint"
DEFAULT_API_ORIGIN = "https://cscope-ai-api.onrender.com"


def build(output, origin):
    origin = origin.strip().rstrip("/")
    if origin and not re.fullmatch(r"https://[a-z0-9][a-z0-9-]*\.onrender\.com", origin):
        raise ValueError("Expected the HTTPS origin of the Render service")

    html = (SOURCE / "index.html").read_text(encoding="utf-8")
    if html.count("connect-src 'self'") != 1 or html.count('<html lang="en">') != 1:
        raise ValueError("Check connection policy and HTML root in index.html")
    # An empty attribute allows Pages to work without sending code to an unconfigured API.
    html = html.replace('<html lang="en">', f'<html lang="en" data-api-origin="{origin}">')
    if origin:
        html = html.replace("connect-src 'self'", f"connect-src 'self' {origin}")

    output.mkdir()
    for path in ("app.js", "styles.css"):
        shutil.copyfile(SOURCE / path, output / path)
    for folder in ("assets", "components", "lib"):
        shutil.copytree(SOURCE / folder, output / folder, ignore=shutil.ignore_patterns(".*"))
    (output / "index.html").write_text(html, encoding="utf-8")


if __name__ == "__main__":
    # Forks should configure their own API instead of using the original project's quota.
    repo = os.getenv("GITHUB_REPOSITORY", "Anmol-Dhingra-22/CScope")
    default = DEFAULT_API_ORIGIN if repo.lower() == "anmol-dhingra-22/cscope" else ""
    build(ROOT / "_site", os.getenv("CSCOPE_API_ORIGIN") or default)
