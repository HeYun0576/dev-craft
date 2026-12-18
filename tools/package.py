"""Build portable and WorkBuddy archives from the committed skill, without local state."""
import argparse
import hashlib
import io
import re
import subprocess
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
FOLDER = "skills/dev-craft"
FILES = [
    "SKILL.md", "agents/openai.yaml",
    *[f"references/{name}.md" for name in (
        "build", "iterate", "learning", "locate", "milestones", "plan", "storage", "ui", "verify"
    )],
    "scripts/lessons.cjs", "scripts/milestones.cjs", "scripts/scope.cjs",
]


def workbuddy(entry, version):
    text = entry.decode("utf-8")
    if not text.startswith("---\nname: dev-craft\n"):
        raise ValueError("Missing dev-craft frontmatter")
    extra = f"""display_name: 全流程开发与设计
display_name_en: Dev Craft
description_zh: 从方案设计、代码定位和多轮修缮到验证交付，记录项目里程碑和可复用经验。
description_en: Plan, locate, implement, iterate and verify software changes with reusable lessons.
version: "{version}"
author: HeYun0576
"""
    return text.replace("name: dev-craft\n", "name: dev-craft\n" + extra, 1).encode("utf-8")


def build(version):
    raw = subprocess.check_output(
        ["git", "-c", "core.autocrlf=false", "archive", "--format=zip", "HEAD:" + FOLDER],
        cwd=ROOT,
    )
    with ZipFile(io.BytesIO(raw)) as source:
        names = {f.filename for f in source.infolist() if not f.is_dir()}
        if names != set(FILES):
            raise ValueError(f"Review changed skill files before release: {names ^ set(FILES)}")
        files = {key: source.read(key) for key in FILES}
    target = ROOT / "dist"
    target.mkdir(exist_ok=True)
    for suffix in ("", "-workbuddy"):
        path = target / f"dev-craft{suffix}.zip"
        with ZipFile(path, "w") as package:
            for key, data in files.items():
                if suffix and key == "SKILL.md":
                    data = workbuddy(data, version)
                member = ZipInfo("dev-craft/" + key)
                member.external_attr = 0o100644 << 16
                package.writestr(member, data, compress_type=ZIP_DEFLATED)
        print(hashlib.sha256(path.read_bytes()).hexdigest(), path.name)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("version", help="Release number, e.g. 1.0.0")
    args = parser.parse_args()
    if not re.fullmatch(r"\d+\.\d+\.\d+", args.version):
        parser.error("Use a numeric release number, e.g. 1.0.0")
    build(args.version)
