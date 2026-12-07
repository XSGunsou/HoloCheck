#!/usr/bin/env python3
"""
Import songs from the audio/ folder into songs.js.

  python import_songs.py            1) scan: guess singer + title from each file name, write songs_review.csv
  (open songs_review.csv in Excel, fix anything wrong, save as CSV)
  python import_songs.py --apply    2) rename the files to  singer-001.mp3  and rewrite songs.js

Put this file next to index.html. Nothing is renamed until you run --apply.
Re-run step 1 any time you add new files; rows you already fixed are kept.
"""
import csv
import json
import re
import shutil
import sys
import unicodedata
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

ROOT = Path(__file__).resolve().parent
AUDIO = ROOT / "audio"
CSV_PATH = ROOT / "songs_review.csv"
SONGS_JS = ROOT / "songs.js"
SINGERS_JS = ROOT / "singers.js"
EXTS = {".mp3", ".m4a", ".ogg", ".wav", ".webm", ".aac"}
FIELDS = ["file", "original_name", "singer", "extra_singers", "feat", "title_en", "title_jp", "original", "aliases", "ambiguous", "youtube", "start", "include", "note"]


# ---------- text helpers ----------
def norm(s):
    s = unicodedata.normalize("NFKC", s or "").lower()
    s = "".join(chr(ord(c) - 0x60) if "ァ" <= c <= "ヶ" else c for c in s)
    return "".join(c for c in s if c.isalnum())


def has_cjk(s):
    return bool(re.search(r"[぀-ヿ㐀-鿿]", s))


def key_ok(k):
    """Only use name pieces that are long enough not to match by accident."""
    if not k:
        return False
    if re.search(r"[㐀-鿿]", k):
        return len(k) >= 2
    if re.search(r"[぀-ヿ]", k):
        return len(k) >= 3
    return len(k) >= 4


# ---------- singers.js ----------
def load_singers():
    singers = []
    for line in SINGERS_JS.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line.startswith("{") or "id:" not in line:
            continue
        sid = re.search(r"id:\s*'([^']+)'", line)
        en = re.search(r"en:\s*(?:'([^']*)'|\"([^\"]*)\")", line)
        jp = re.search(r"jp:\s*\[([^\]]*)\]", line)
        al = re.search(r"aliases:\s*\[([^\]]*)\]", line)
        if not (sid and en and jp):
            continue
        strs = lambda t: [a or b for a, b in re.findall(r"'([^']*)'|\"([^\"]*)\"", t)]
        en_s = en.group(1) or en.group(2)
        jp_p = strs(jp.group(1))
        aliases = strs(al.group(1)) if al else []
        en_p = en_s.split()
        joined_en = ["".join(en_p), "".join(reversed(en_p))] if len(en_p) > 1 else []
        raw = [en_s, " ".join(reversed(en_p)), "".join(jp_p), "".join(reversed(jp_p))] + joined_en + aliases
        parts = en_p + jp_p
        keys = {norm(k) for k in raw + parts}
        keys = {k for k in keys if key_ok(k)}
        singers.append({"id": sid.group(1), "en": en_s, "jp": jp_p, "keys": keys, "raw": [r for r in raw + parts if r]})
    return singers


def _is_word_match(text_norm, idx, key):
    """Avoid matching katakana/ascii keys inside a larger word (e.g. チョコ inside ビターチョコデコレーション)."""
    end = idx + len(key)
    is_kana = bool(re.match(r"^[ぁ-んー]+$", key))
    is_ascii = bool(re.match(r"^[a-z0-9]+$", key))
    if is_kana:
        if idx > 0 and "ぁ" <= text_norm[idx - 1] <= "ん":
            return False
        if end < len(text_norm) and "ぁ" <= text_norm[end] <= "ん":
            return False
    elif is_ascii:
        if idx > 0 and text_norm[idx - 1].isascii() and text_norm[idx - 1].isalpha():
            return False
        if end < len(text_norm) and text_norm[end].isascii() and text_norm[end].isalpha():
            return False
    return True


def find_singers(name, singers):
    n = norm(name)
    hits = []
    for s in singers:
        best = None
        for k in sorted(s["keys"], key=len, reverse=True):
            start = 0
            while True:
                idx = n.find(k, start)
                if idx < 0:
                    break
                if _is_word_match(n, idx, k):
                    cand = (-len(k), idx)
                    if best is None or cand < best:
                        best = cand
                    break
                start = idx + 1
        if best is not None:
            hits.append((best, s))
    hits.sort(key=lambda h: h[0])
    return [s for _, s in hits]


# ---------- title guessing ----------
TAGS = re.compile(r"【[^】]*】|\[[^\]]*\]")
COVER = re.compile(
    r"[\(（][^)）]*?(cover|covered|歌ってみた|chorus|ver\.?)[^)）]*?[\)）]"
    r"|\b(?:covered|cover)\s*by\b.*$"
    r"|歌ってみた.*$"
    r"|\bver\.?\s*",
    re.I,
)
SEP = re.compile(r"[／/｜|⧸：:]")


def _clean_seg(x):
    return re.sub(r"^[\s\-_　×:：]+|[\s\-_　×:：]+$", "", x or "")


def guess_title(stem, found):
    s = stem
    quoted = re.search(r"[「『]([^」』]+)[」』]", s)
    qtext = quoted.group(1).strip() if quoted else ""
    before_quote = s[:quoted.start()].strip() if quoted else ""
    s_no_tags = TAGS.sub(" ", s)
    s_no_cover = COVER.sub(" ", s_no_tags)
    for sg in found:
        for r in sorted(sg["raw"], key=len, reverse=True):
            s_no_cover = re.sub(re.escape(r), " ", s_no_cover, flags=re.I)

    # Remove leftover quote characters and trailing connectors
    s_clean = s_no_cover
    if quoted:
        # Handle "「Movie」Title" vs "Artist「Title」"
        after_quote = s_no_cover[s_no_cover.find("」") + 1:] if "」" in s_no_cover else ""
        # Check if qtext is actually an anime/movie prefix (when text directly after quote has the song title before any separator)
        raw_after = TAGS.sub("", s[quoted.end():]).strip()
        raw_after_first = _clean_seg(SEP.split(raw_after)[0])
        if not before_quote and raw_after_first and not any(
            re.search(re.escape(r), raw_after_first, re.I) for sg in found for r in sg["raw"]
        ) and not COVER.match(raw_after_first):
            qtext = ""
            s_clean = s_no_cover.replace(quoted.group(0), " ")
        else:
            s_clean = s_no_cover.replace(quoted.group(0), " ")

    segs = [_clean_seg(x) for x in SEP.split(s_clean)]
    segs = [x for x in segs if x]

    if qtext:
        title = qtext
        original = " / ".join(segs)
    elif not segs:
        return "", ""
    else:
        title = segs[0]
        original = " / ".join(segs[1:])
        m = re.match(r"^(.+?)\s+-\s+(.+)$", title)
        if m and not original:
            original, title = m.group(1).strip(), m.group(2).strip()
        elif not original:
            # Handle "Artist  Song Title" separated by 2+ spaces (e.g. "Ed Sheeran  Shape Of You")
            m2 = re.match(r"^(.+?)\s{2,}(.+)$", title)
            if m2:
                original, title = m2.group(1).strip(), m2.group(2).strip()

    title = re.sub(r"\s*(feat\.?|ft\.?)\s.*$", "", title, flags=re.I).strip()
    title = _clean_seg(title)
    original = _clean_seg(original)
    return title, original


# ---------- csv ----------
def read_rows():
    if not CSV_PATH.exists():
        return []
    with CSV_PATH.open(encoding="utf-8-sig", newline="") as f:
        return [{k: (r.get(k) or "") for k in FIELDS} for r in csv.DictReader(f)]


def write_rows(rows):
    with CSV_PATH.open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        w.writeheader()
        w.writerows(rows)


# ---------- scan ----------
def scan():
    singers = load_singers()
    by_id = {s["id"]: s for s in singers}
    rows = read_rows()
    known = {r["file"] for r in rows} | {r["original_name"] for r in rows}
    files = sorted(p for p in AUDIO.iterdir() if p.suffix.lower() in EXTS)
    new = 0
    for p in files:
        if p.name in known:
            continue
        found = find_singers(p.stem, singers)
        title, original = guess_title(p.stem, found)
        note = []
        if not found:
            note.append("singer not found: type a singer id, or add the singer to singers.js")
        elif len(found) > 1:
            note.append("several singers found (" + ", ".join(s["id"] for s in found) + "): keep one")
        if not title:
            note.append("title not found")
        row = {
            "file": p.name, "original_name": p.name,
            "singer": found[0]["id"] if found else "",
            "extra_singers": ", ".join(s["id"] for s in found[1:]) if len(found) > 1 else "",
            "feat": "",
            "title_en": "" if has_cjk(title) else title,
            "title_jp": title if has_cjk(title) else "",
            "original": original, "aliases": "", "ambiguous": "", "youtube": "", "start": "",
            "include": "y" if found and title else "n",
            "note": "; ".join(note),
        }
        rows.append(row)
        new += 1
    # drop rows whose file vanished and was never renamed
    rows = [r for r in rows if (AUDIO / r["file"]).exists()]
    write_rows(rows)

    bad = [r for r in rows if r["note"] or r["include"].lower() != "y"]
    print(f"{len(files)} audio files, {new} new. Review file: {CSV_PATH.name}\n")
    for r in rows:
        mark = "OK " if not r["note"] and r["include"].lower() == "y" else "FIX"
        singer = by_id[r["singer"]]["en"] if r["singer"] in by_id else "?"
        print(f"[{mark}] {singer:<20} | {(r['title_en'] or r['title_jp']):<28} | {r['original']}")
        if r["note"]:
            print(f"        -> {r['note']}")
    print(f"\n{len(rows) - len(bad)} ready, {len(bad)} need a look.")
    print(f"Open {CSV_PATH.name} in Excel, fix the rows marked FIX (set include to y), save as CSV,")
    print("then run:  python import_songs.py --apply")


# ---------- apply ----------
def js(v):
    return json.dumps(v, ensure_ascii=False)


def apply():
    singers = {s["id"] for s in load_singers()}
    rows = read_rows()
    if not rows:
        print("No songs_review.csv yet. Run without --apply first.")
        return
    counters = {}
    for r in rows:
        m = re.match(r"^([a-z0-9]+)-(\d{3})\.", r["file"])
        if m:
            counters[m.group(1)] = max(counters.get(m.group(1), 0), int(m.group(2)))
    entries, skipped, renamed = [], [], 0
    for r in rows:
        if r["include"].strip().lower() != "y":
            skipped.append((r["original_name"], "include is not y"))
            continue
        sid = r["singer"].strip()
        if sid not in singers:
            skipped.append((r["original_name"], f"unknown singer '{sid}'"))
            continue
        if not (r["title_en"].strip() or r["title_jp"].strip()):
            skipped.append((r["original_name"], "no title"))
            continue
        src = AUDIO / r["file"]
        if not src.exists():
            skipped.append((r["original_name"], "file missing"))
            continue
        if re.match(rf"^{re.escape(sid)}-\d{{3}}\.", r["file"]):
            new_name = r["file"]
        else:
            counters[sid] = counters.get(sid, 0) + 1
            new_name = f"{sid}-{counters[sid]:03d}{src.suffix.lower()}"
            while (AUDIO / new_name).exists():
                counters[sid] += 1
                new_name = f"{sid}-{counters[sid]:03d}{src.suffix.lower()}"
            src.rename(AUDIO / new_name)
            r["file"] = new_name
            renamed += 1
        title = []
        if r["title_en"].strip():
            title.append(f"en: {js(r['title_en'].strip())}")
        if r["title_jp"].strip():
            title.append(f"jp: {js(r['title_jp'].strip())}")
        parts = [f"id: {js(Path(new_name).stem)}", f"singer: {js(sid)}"]
        ex_list = [x.strip() for x in re.split(r"[;,]", r["extra_singers"]) if x.strip() and x.strip() in singers and x.strip() != sid]
        if ex_list:
            parts.append(f"extraSingers: {js(ex_list)}")
        if r["feat"].strip():
            parts.append(f"feat: {js(r['feat'].strip())}")
        parts.append("title: { " + ", ".join(title) + " }")
        if r["aliases"].strip():
            al_list = [a.strip() for a in r["aliases"].split(";") if a.strip()]
            if al_list:
                parts.append(f"aliases: {js(al_list)}")
        if r["ambiguous"].strip():
            am_list = [a.strip() for a in r["ambiguous"].split(";") if a.strip()]
            if am_list:
                parts.append(f"ambiguous: {js(am_list)}")
        if r["original"].strip():
            parts.append(f"original: {js(r['original'].strip())}")
        yt_raw = r["youtube"].strip()
        if yt_raw:
            ym = re.search(r"(?:v=|youtu\.be/|embed/)([\w-]{11})", yt_raw)
            yt_id = ym.group(1) if ym else yt_raw
            parts.append(f"youtube: {js(yt_id)}")
        parts.append(f"file: {js('audio/' + new_name)}")
        if r["start"].strip():
            try:
                parts.append(f"start: {float(r['start']):g}")
            except ValueError:
                print(f"  start '{r['start']}' is not a number for {new_name}, ignored")
        entries.append("  { " + ", ".join(parts) + " }")

    write_rows(rows)
    old = SONGS_JS.read_text(encoding="utf-8") if SONGS_JS.exists() else ""
    header = old.split("window.QUIZ_SONGS")[0] if "window.QUIZ_SONGS" in old else ""
    if SONGS_JS.exists():
        shutil.copy(SONGS_JS, ROOT / "songs.js.bak")
    SONGS_JS.write_text(header + "window.QUIZ_SONGS = [\n" + ",\n".join(entries) + "\n];\n", encoding="utf-8")
    print(f"Renamed {renamed} files. Wrote {len(entries)} songs to songs.js (backup: songs.js.bak).")
    if skipped:
        print(f"\nSkipped {len(skipped)}:")
        for name, why in skipped:
            print(f"  {name}  ({why})")
        print("\nFix them in songs_review.csv and run --apply again.")


if __name__ == "__main__":
    if not AUDIO.exists():
        print(f"Cannot find the audio folder: {AUDIO}")
        sys.exit(1)
    apply() if "--apply" in sys.argv else scan()
