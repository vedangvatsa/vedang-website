#!/usr/bin/env python3
"""Build public/data/viral-reddit/*.json from viral_posts CSV export."""

from __future__ import annotations

import csv
import json
import sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "public" / "data" / "viral" / "reddit"

DEFAULT_CSV = Path.home() / "Downloads" / "Reddit posts-20261209T112352Z-1-001.zip"

COLS = {
    "id": "id",
    "title": "title",
    "selftext": "selftext",
    "subreddit": "subreddit",
    "author": "author",
    "score": "score",
    "num_comments": "num_comments",
    "created_iso": "created_iso",
    "reddit_url": "reddit_url",
    "post_type": "post_type",
    "link_flair_text": "link_flair_text",
    "over_18": "over_18",
}


def parse_bool(val: str) -> bool:
    return val.strip() in ("1", "true", "True", "yes")


def load_csv(path: Path) -> list[dict]:
    rows: list[dict] = []
    with path.open(newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            try:
                score = int(float(row["score"] or 0))
            except (ValueError, KeyError):
                continue
            title = (row.get("title") or "").strip()
            if not title:
                continue
            subreddit = (row.get("subreddit") or "").strip()
            if not subreddit:
                continue
            selftext = (row.get("selftext") or "").strip()
            if len(selftext) > 280:
                selftext = selftext[:277].rstrip() + "…"
            created = (row.get("created_iso") or "")[:10]
            entry = {
                "id": row.get("id") or row.get("fullname", "").replace("t3_", ""),
                "title": title[:300],
                "subreddit": subreddit,
                "author": (row.get("author") or "").strip() or "[deleted]",
                "score": score,
                "comments": int(float(row.get("num_comments") or 0)),
                "created": created,
                "type": (row.get("post_type") or "unknown").strip(),
                "url": (row.get("reddit_url") or "").strip(),
                "flair": (row.get("link_flair_text") or "").strip() or None,
                "nsfw": parse_bool(row.get("over_18") or "0"),
            }
            if selftext:
                entry["excerpt"] = selftext
            rows.append(entry)
    rows.sort(key=lambda r: r["score"], reverse=True)
    return rows


def subreddit_index(posts: list[dict]) -> list[dict]:
    counts = Counter(p["subreddit"] for p in posts)
    return [{"name": name, "count": counts[name]} for name in sorted(counts, key=lambda n: (-counts[n], n.lower()))]


def write_outputs(posts: list[dict], source: str) -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    synced = datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")
    scores = [p["score"] for p in posts]
    meta = {
        "syncedAt": synced,
        "source": source,
        "minScore": min(scores) if scores else 0,
        "maxScore": max(scores) if scores else 0,
        "totalPosts": len(posts),
        "totalSubreddits": len({p["subreddit"] for p in posts}),
        "tier100k": sum(1 for s in scores if s >= 100_000),
        "tier200k": sum(1 for s in scores if s >= 200_000),
        "subreddits": subreddit_index(posts),
    }
    (OUT_DIR / "meta.json").write_text(json.dumps(meta, indent=2) + "\n", encoding="utf-8")
    (OUT_DIR / "posts.json").write_text(json.dumps(posts, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Wrote {len(posts)} posts to {OUT_DIR}")


def resolve_csv(arg: str) -> Path:
    p = Path(arg).expanduser()
    if p.suffix == ".zip":
        import zipfile
        import tempfile

        with zipfile.ZipFile(p) as zf:
            names = [n for n in zf.namelist() if n.endswith("viral_posts.csv") and "100k" not in n and "200k" not in n]
            if not names:
                raise SystemExit(f"No viral_posts.csv in {p}")
            tmp = Path(tempfile.mkdtemp())
            zf.extract(names[0], tmp)
            return tmp / names[0]
    return p


def main() -> None:
    arg = sys.argv[1] if len(sys.argv) > 1 else str(DEFAULT_CSV)
    csv_path = resolve_csv(arg)
    if not csv_path.is_file():
        raise SystemExit(f"CSV not found: {csv_path}")
    posts = load_csv(csv_path)
    write_outputs(posts, source=str(csv_path.name))


if __name__ == "__main__":
    main()