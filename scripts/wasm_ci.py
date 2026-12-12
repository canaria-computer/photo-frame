# /// script
# requires-python = ">=3.12"
# dependencies = []
# ///

import argparse
import base64
import hashlib
import io
import json
import os
from pathlib import Path, PurePosixPath
import stat
import subprocess
import tempfile
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from zipfile import ZipFile, ZipInfo

PACKAGE = PurePosixPath("crates/wasm-core/pkg")
REQUIRED_FILES = {
    "package.json",
    "wasm_core.js",
    "wasm_core.d.ts",
    "wasm_core_bg.js",
    "wasm_core_bg.wasm",
    "wasm_core_bg.wasm.d.ts",
}
COMMIT_MESSAGE = "Refresh generated WASM artifacts"


def git(*args):
    return subprocess.check_output(["git", *args])


def committed_files():
    entries = git("ls-tree", "-r", "--name-only", "-z", "HEAD", "--", str(PACKAGE))
    return {
        str(PurePosixPath(path).relative_to(PACKAGE)): git("show", f"HEAD:{path}")
        for path in entries.decode("utf-8").split("\0")
        if path
    }


def build_files(destination):
    npm = "npm.cmd" if os.name == "nt" else "npm"
    subprocess.run(
        [npm, "run", "build.wasm", "--", "--out-dir", str(destination), "--locked"],
        check=True,
    )
    return {
        path.relative_to(destination).as_posix(): path.read_bytes()
        for path in destination.rglob("*")
        if path.is_file()
    }


def package_archive(files):
    buffer = io.BytesIO()
    with ZipFile(buffer, "w") as archive:
        for name, content in sorted(files.items()):
            entry = ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = (stat.S_IFREG | 0o644) << 16
            archive.writestr(entry, content)
    return buffer.getvalue()


def verify(archive_path):
    with tempfile.TemporaryDirectory() as directory:
        generated = build_files(Path(directory) / "pkg")
    if not REQUIRED_FILES <= generated.keys():
        raise ValueError("The generated WASM package is incomplete.")

    committed_hash = hashlib.sha256(package_archive(committed_files())).hexdigest()
    archive = package_archive(generated)
    generated_hash = hashlib.sha256(archive).hexdigest()
    print(f"Committed package SHA-256: {committed_hash}")
    print(f"Generated package SHA-256: {generated_hash}")
    if committed_hash == generated_hash:
        return 0

    archive_path.write_bytes(archive)
    if output := os.environ.get("GITHUB_OUTPUT"):
        with Path(output).open("a", encoding="utf-8") as file:
            file.write("mismatch=true\n")
    print(f"WASM package differs. Generated archive: {archive_path}")
    return 1


def github(endpoint, payload=None):
    url = f"{os.environ['GITHUB_API_URL']}/repos/{os.environ['GITHUB_REPOSITORY']}/{endpoint}"
    request = Request(
        url,
        data=json.dumps(payload).encode("utf-8") if payload is not None else None,
        headers={
            "Accept": "application/vnd.github+json",
            "Authorization": f"Bearer {os.environ['GH_TOKEN']}",
            "Content-Type": "application/json",
            "X-GitHub-Api-Version": "2022-11-28",
        },
    )
    with urlopen(request, timeout=30) as response:
        return json.load(response)


def is_current(original):
    current = github(f"pulls/{original['number']}")
    head = current["head"]
    return (
        current["state"] == "open"
        and head["sha"] == original["head"]["sha"]
        and head["ref"] == original["head"]["ref"]
        and (head["repo"] or {}).get("id") == original["head"]["repo"]["id"]
    )


def package_tree(archive_path):
    entries = []
    with ZipFile(archive_path) as archive:
        names = archive.namelist()
        if not REQUIRED_FILES <= set(names) or len(names) != len(set(names)):
            raise ValueError("The WASM archive is incomplete or contains duplicate paths.")
        for name in names:
            parts = name.split("/")
            if any(part in ("", ".", "..") for part in parts) or "\\" in name or ":" in name:
                raise ValueError(f"Invalid WASM archive path: {name!r}")
            content = base64.b64encode(archive.read(name)).decode("ascii")
            blob = github("git/blobs", {"content": content, "encoding": "base64"})
            entries.append({"path": name, "mode": "100644", "type": "blob", "sha": blob["sha"]})
    return github("git/trees", {"tree": entries})["sha"]


def create_proposal_ref(branch, commit, parent, tree):
    try:
        github("git/refs", {"ref": f"refs/heads/{branch}", "sha": commit})
    except HTTPError as error:
        if error.code != 422:
            raise
        ref = github(f"git/ref/heads/{branch}")
        existing = github(f"git/commits/{ref['object']['sha']}")
        if [item["sha"] for item in existing["parents"]] != [parent] or existing["tree"]["sha"] != tree:
            raise


def propose(archive_path):
    event = json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text(encoding="utf-8"))
    original = event["pull_request"]
    owner, _ = os.environ["GITHUB_REPOSITORY"].split("/")
    head = original["head"]
    base, sha = head["ref"], head["sha"]
    if not is_current(original):
        return 0

    branch = f"wasm-artifacts/pr-{original['number']}/{sha}"
    query = urlencode({"state": "open", "head": f"{owner}:{branch}", "base": base})
    if existing := github(f"pulls?{query}"):
        print(f"WASM update PR: {existing[0]['html_url']}")
        return 0

    parent = github(f"git/commits/{sha}")
    tree = github("git/trees", {
        "base_tree": parent["tree"]["sha"],
        "tree": [{"path": str(PACKAGE), "mode": "040000", "type": "tree", "sha": package_tree(archive_path)}],
    })["sha"]
    commit = github("git/commits", {"message": COMMIT_MESSAGE, "tree": tree, "parents": [sha]})["sha"]
    if is_current(original):
        create_proposal_ref(branch, commit, sha, tree)
        if is_current(original):
            proposal = github("pulls", {
                "title": COMMIT_MESSAGE,
                "head": branch,
                "base": base,
                "body": f"Updates the generated WASM package for #{original['number']} at {sha}. "
                        "Merge this PR into the source branch to rerun verification.",
            })
            print(f"WASM update PR: {proposal['html_url']}")
    return 0


def main():
    parser = argparse.ArgumentParser(description="Verify or propose an update to the generated WASM package.")
    parser.add_argument("command", choices=("verify", "propose"))
    parser.add_argument("archive", type=Path)
    args = parser.parse_args()
    command = verify if args.command == "verify" else propose
    return command(args.archive)


if __name__ == "__main__":
    raise SystemExit(main())
