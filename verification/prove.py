#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10"
# dependencies = ["PyYAML==6.0.3"]
# ///
"""Verify the public profile and community files."""

import json
import os
import re
import shutil
import struct
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from types import ModuleType
from urllib.parse import unquote, urlsplit


def load_yaml() -> ModuleType:
    """Load PyYAML or restart the proof once with its pinned dependency."""
    try:
        import yaml
    except ModuleNotFoundError as error:
        if error.name != "yaml":
            raise
    else:
        return yaml

    marker = "MEK_PROOF_UV_REEXEC"
    if os.environ.get(marker):
        raise SystemExit("PyYAML is still unavailable after restarting the proof with uv.")
    uv = shutil.which("uv")
    if uv is None:
        raise SystemExit("PyYAML is unavailable. Install uv and make it available on PATH.")

    command = [
        uv,
        "run",
        "--no-project",
        "--with",
        "PyYAML==6.0.3",
        "python",
        "-B",
        str(Path(__file__).resolve()),
        *sys.argv[1:],
    ]
    try:
        os.execve(uv, command, {**os.environ, marker: "1"})
    except OSError as error:
        raise SystemExit(f"Could not start uv to load PyYAML: {error}") from error


yaml = load_yaml()

REPO = Path(__file__).resolve().parent.parent
RECEIPT = REPO / ".proof/round2-proof.json"
GENERATOR = REPO / "assets/generator"
OLD_EXAMPLES = re.compile(
    r"petro[v]i|петро[в]и|mari[j]|мари[ј]а|jele[n]|јеле[н]|peta[r]|пета[р]|"
    r"lipovi[c]|липови[ц]|javoro[v]|јаворо[в]|brezo[v]|брезо[в]|пу у бео[г]раду",
    re.IGNORECASE,
)
DOC_SUFFIXES = {".md", ".yml", ".yaml"}
COPY_CHECK_FILES = {Path("assets/generator/template.html")}
YAML_SUFFIXES = {".yml", ".yaml"}
TEMPLATES = Path(".github/ISSUE_TEMPLATE")
EXPECTED_TEMPLATES = {
    "bug_report.yml",
    "feature_request.yml",
    "documentation.yml",
    "config.yml",
}
EXPECTED_SOCIAL_PREVIEWS = {
    Path("assets/social/mek.png"),
    Path("assets/social/docs.png"),
    Path("assets/social/mekcitac.rs.png"),
    Path("assets/social/.github.png"),
}
GUIDELINE_DOCS = (
    Path("CONTRIBUTING.md"),
    Path("SECURITY.md"),
    Path("SUPPORT.md"),
    Path("CODE_OF_CONDUCT.md"),
)
PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"
SOCIAL_PREVIEW_SIZE = (1280, 640)
MAX_SOCIAL_PREVIEW_BYTES = 1_048_576
COPY_VIOLATIONS = {
    "em or en dash": re.compile(r"[–—]"),
    "spaced hyphen": re.compile(r"(?<=\S) - (?=\S)"),
    "bare Serbian term for ID card": re.compile(r"\bkartic[a]\b", re.IGNORECASE),
    "launch teaser": re.compile(r"\b(?:uskoro|coming soon)\b", re.IGNORECASE),
}
LINK = re.compile(r"\]\(\s*(<[^>\n]+>|[^\s)]+)|^\s*\[[^\]]+\]:\s*(<[^>\n]+>|\S+)")
HTML_LINK = re.compile(r"""\b(href|src|srcset)=["']([^"']+)["']""", re.IGNORECASE)
FENCE = re.compile(r"^ {0,3}(`{3,}|~{3,})")


def tracked_files() -> list[Path]:
    """List tracked files relative to the repository root."""
    output = subprocess.check_output(["git", "ls-files", "-z"], cwd=REPO, text=True)
    return [Path(path) for path in output.split("\0") if path]


def check_copy(files: list[Path]) -> tuple[list[str], int]:
    """Check tracked text for retired examples and community copy rules."""
    errors = []
    count = 0
    for path in files:
        data = (REPO / path).read_bytes()
        if b"\0" in data:
            continue
        count += 1
        check_doc_copy = path.suffix.lower() in DOC_SUFFIXES or path in COPY_CHECK_FILES
        fence = ""
        for lineno, line in enumerate(
            data.decode("utf-8", errors="replace").splitlines(), 1
        ):
            if OLD_EXAMPLES.search(line):
                errors.append(f"old example data: {path}:{lineno}")
            if not check_doc_copy:
                continue
            match = FENCE.match(line)
            if match:
                marker = match[1]
                if not fence:
                    fence = marker
                elif marker.startswith(fence) and not line[match.end() :].strip():
                    fence = ""
                continue
            if fence or (
                path.suffix.lower() == ".md"
                and line.startswith(("    ", "\t"))
                and not line.lstrip().startswith("<")
            ):
                continue
            visible = re.sub(r"`+[^`]*`+", "", line)
            visible = HTML_LINK.sub(r'\1=""', visible)
            visible = LINK.sub("]()", visible)
            for description, pattern in COPY_VIOLATIONS.items():
                if pattern.search(visible):
                    errors.append(f"{description}: {path}:{lineno}")
    return errors, count


def markdown_targets(markdown: str):
    """Yield link destinations and line numbers outside code blocks."""
    fence = ""
    for lineno, line in enumerate(markdown.splitlines(), 1):
        match = FENCE.match(line)
        if match:
            marker = match[1]
            if not fence:
                fence = marker
            elif marker.startswith(fence) and not line[match.end() :].strip():
                fence = ""
            continue
        if (
            fence
            or line.startswith(("    ", "\t"))
            and not line.lstrip().startswith("<")
        ):
            continue
        line = re.sub(r"`+[^`]*`+", "", line)
        for match in LINK.finditer(line):
            yield lineno, (match[1] or match[2]).strip("<>")
        for attr, value in HTML_LINK.findall(line):
            if attr.lower() == "srcset":
                for candidate in value.split(","):
                    if candidate.strip():
                        yield lineno, candidate.split()[0]
            else:
                yield lineno, value


def check_markdown_links(files: list[Path]) -> tuple[list[str], int]:
    """Check that relative links and images resolve to tracked content."""
    errors = []
    count = 0
    tracked_paths = {REPO / path for path in files}
    tracked_paths.update(
        parent
        for path in files
        for parent in (REPO / path).parents
        if parent.is_relative_to(REPO)
    )
    for path in files:
        suffix = path.suffix.lower()
        if suffix not in DOC_SUFFIXES:
            continue
        content = (REPO / path).read_text(encoding="utf-8")
        if suffix in YAML_SUFFIXES:
            content = "\n".join(line.lstrip() for line in content.splitlines())
        for lineno, target in markdown_targets(content):
            url = urlsplit(target)
            if url.scheme or url.netloc or not url.path or url.path.startswith("/"):
                continue
            count += 1
            if (REPO / path.parent / unquote(url.path)).resolve() not in tracked_paths:
                errors.append(f"broken link: {path}:{lineno} -> {target}")
    return errors, count


def nonempty_text(value: object) -> bool:
    """Check for a string containing more than whitespace."""
    return isinstance(value, str) and bool(value.strip())


def check_form(form: dict) -> list[str]:
    """Validate required form keys and the fields used in these templates."""
    errors = [
        f"{key} must be a nonempty string"
        for key in ("name", "description")
        if not nonempty_text(form.get(key))
    ]
    body = form.get("body")
    if not isinstance(body, list) or not body:
        return errors + ["body must be a nonempty list"]

    ids = set()
    privacy_checked = False
    for index, field in enumerate(body):
        if not isinstance(field, dict) or not isinstance(field.get("attributes"), dict):
            errors.append(f"body[{index}] must have an attributes mapping")
            continue
        field_id = field.get("id")
        kind = field.get("type")
        attrs = field["attributes"]
        if kind == "markdown":
            if not nonempty_text(attrs.get("value")):
                errors.append(f"body[{index}] markdown must have a value")
            continue
        if kind not in ("input", "textarea", "checkboxes") or not nonempty_text(
            attrs.get("label")
        ):
            errors.append(f"body[{index}] must have a supported input type and label")
        if (
            not isinstance(field_id, str)
            or not re.fullmatch(r"[a-zA-Z0-9_-]+", field_id)
            or field_id in ids
        ):
            errors.append(f"body[{index}] must have a valid, unique id")
            continue
        ids.add(field_id)
        if field_id == "privacy-confirm" and kind == "checkboxes":
            options = attrs.get("options")
            privacy_checked = isinstance(options, list) and any(
                isinstance(option, dict)
                and option.get("required") is True
                and nonempty_text(option.get("label"))
                for option in options
            )
    if not privacy_checked:
        errors.append("missing required privacy checkbox")
    return errors


def check_template_config(config: dict) -> list[str]:
    """Check that the chooser disables blank issues and has two contact links."""
    errors = []
    if config.get("blank_issues_enabled") is not False:
        errors.append("blank_issues_enabled must be false")
    links = config.get("contact_links")
    if not isinstance(links, list) or len(links) != 2:
        return errors + ["contact_links must contain the security and support links"]
    for link in links:
        if not isinstance(link, dict) or not all(
            nonempty_text(link.get(key)) for key in ("name", "url", "about")
        ):
            errors.append("contact links require name, url, and about")
        elif not link["url"].startswith("https://"):
            errors.append("contact links must use HTTPS")
    return errors


def check_yaml(files: list[Path]) -> tuple[list[str], int]:
    """Parse tracked YAML and validate the issue templates and chooser."""
    yaml_files = [path for path in files if path.suffix.lower() in YAML_SUFFIXES]
    found = {path.name for path in yaml_files if path.parent == TEMPLATES}
    errors = [
        f"missing issue template: {name}" for name in sorted(EXPECTED_TEMPLATES - found)
    ]
    for path in yaml_files:
        try:
            document = yaml.safe_load((REPO / path).read_text(encoding="utf-8"))
        except yaml.YAMLError as error:
            errors.append(f"{path}: invalid YAML: {error}")
            continue
        if path.parent != TEMPLATES:
            continue
        if not isinstance(document, dict):
            errors.append(f"{path}: must contain a YAML mapping")
            continue
        check = check_template_config if path.name == "config.yml" else check_form
        errors.extend(f"{path}: {problem}" for problem in check(document))
    return errors, len(yaml_files)


def check_render(files: list[Path]) -> tuple[list[str], int]:
    """Compare a fresh render with every PNG in the committed org asset set."""
    pngs = {path for path in files if path.suffix == ".png"}
    with TemporaryDirectory(prefix="mek-render-") as directory:
        result = subprocess.run(
            ["node", "render.mjs", "--out-org", directory],
            cwd=GENERATOR,
            check=False,
            capture_output=True,
            text=True,
        )
        if result.returncode:
            return [f"render failed ({result.returncode}): {result.stderr.strip()}"], 0
        output = Path(directory)
        rendered = {path.relative_to(output) for path in output.rglob("*.png")}
        errors = [
            f"PNG missing from render: {path}" for path in sorted(pngs - rendered)
        ]
        errors.extend(
            f"rendered PNG is not tracked: {path}" for path in sorted(rendered - pngs)
        )
        checked = pngs & rendered
        for path in sorted(checked):
            committed = subprocess.run(
                ["git", "show", f"HEAD:{path.as_posix()}"],
                cwd=REPO,
                check=False,
                capture_output=True,
            )
            if committed.returncode:
                errors.append(f"PNG is not committed: {path}")
            elif (output / path).read_bytes() != committed.stdout:
                errors.append(f"PNG differs from fresh render: {path}")
        return errors, len(checked)


def check_assets(files: list[Path]) -> tuple[list[str], int]:
    """Validate social preview PNGs and guideline picture embeds."""
    tracked = set(files)
    errors = []
    for path in sorted(EXPECTED_SOCIAL_PREVIEWS):
        if path not in tracked:
            errors.append(f"missing social preview: {path}")
            continue
        data = (REPO / path).read_bytes()
        if len(data) < 24 or data[:8] != PNG_SIGNATURE or data[12:16] != b"IHDR":
            errors.append(f"invalid PNG header: {path}")
            continue
        width, height = struct.unpack(">II", data[16:24])
        if (width, height) != SOCIAL_PREVIEW_SIZE:
            errors.append(
                f"unexpected social preview dimensions for {path}: {width}x{height}"
            )
        if len(data) >= MAX_SOCIAL_PREVIEW_BYTES:
            errors.append(
                f"social preview exceeds 1 MiB limit: {path} ({len(data)} bytes)"
            )
    for doc in GUIDELINE_DOCS:
        if doc not in tracked:
            errors.append(f"missing guideline doc: {doc}")
            continue
        text = (REPO / doc).read_text(encoding="utf-8")
        if "<picture>" not in text:
            errors.append(f"missing <picture> embed: {doc}")
        if "prefers-color-scheme: dark" not in text:
            errors.append(f"missing dark color-scheme source: {doc}")
        if "prefers-color-scheme: light" not in text:
            errors.append(f"missing light color-scheme source: {doc}")
        if not re.search(r'<img\b[^>]*\balt="[^"]+"', text):
            errors.append(f"missing non-empty img alt text: {doc}")
    return errors, len(EXPECTED_SOCIAL_PREVIEWS)


def main() -> int:
    """Run the proof and record the same receipt fields as the host template."""
    files = tracked_files()
    copy_errors, text_count = check_copy(files)
    link_errors, link_count = check_markdown_links(files)
    asset_errors, social_count = check_assets(files)
    render_errors, png_count = check_render(files)
    yaml_errors, yaml_count = check_yaml(files)
    errors = copy_errors + link_errors + asset_errors + yaml_errors + render_errors
    counts = {
        "trackedTextFiles": text_count,
        "relativeLinks": link_count,
        "yamlFiles": yaml_count,
        "renderedPngs": png_count,
        "socialPreviews": social_count,
    }
    RECEIPT.parent.mkdir(exist_ok=True, mode=0o700)
    RECEIPT.write_text(
        json.dumps({"passed": not errors, "counts": counts, "errors": errors}, indent=2)
        + "\n",
        encoding="utf-8",
    )
    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1
    print(json.dumps({"passed": True, **counts}))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
