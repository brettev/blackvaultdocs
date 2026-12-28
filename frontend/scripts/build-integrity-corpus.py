#!/usr/bin/env python3
"""Build the BlackVaultDocs integrity wiki corpus from public research dumps.

Reads CSVs from INTEGRITY_RAW_DIR (default: ~/Documents/research/paper-fraud-2026)
and writes gzipped JSON under frontend/data/integrity/.
"""
from __future__ import annotations

import csv
import gzip
import json
import os
import re
import unicodedata
import zipfile
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data" / "integrity"
RAW = Path(
    os.environ.get(
        "INTEGRITY_RAW_DIR",
        str(Path.home() / "Documents/research/paper-fraud-2026"),
    )
)
RAW_DIR = RAW / "raw" if (RAW / "raw").exists() else RAW
ANALYSIS = RAW / "analysis" if (RAW / "analysis").exists() else RAW

ORG_RE = re.compile(
    r"(university|universit[eé]|universit[aä]t|institute|institut|"
    r"hospital|college|academy|laborator(?:y|ies)|school of|"
    r"medical cent(?:er|re)|cnrs|\bnih\b|polytechnic)",
    re.I,
)
SKIP_INST = {
    "",
    "unknown",
    "unavailable",
    "n/a",
    "na",
    "none",
    "-",
}

NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}


def slugify(value: str, max_len: int = 90) -> str:
    text = unicodedata.normalize("NFKD", value or "")
    text = text.encode("ascii", "ignore").decode("ascii")
    text = re.sub(r"[^a-zA-Z0-9]+", "-", text).strip("-").lower()
    return (text[:max_len].strip("-") or "unknown")


def norm_doi(value: str | None) -> str:
    if not value:
        return ""
    text = str(value).strip().lower()
    text = text.replace("https://doi.org/", "").replace("http://doi.org/", "")
    text = text.replace("doi:", "")
    text = text.split("?")[0].strip().rstrip(".")
    if text in {"", "unavailable", "none", "n/a", "unknown"}:
        return ""
    return text


def split_semi(value: str | None) -> list[str]:
    if not value:
        return []
    return [part.strip(" ;") for part in str(value).split(";") if part.strip(" ;")]


def split_people(value: str | None) -> list[str]:
    if not value:
        return []
    text = str(value)
    sep = ";" if ";" in text else ","
    return [
        part.strip()
        for part in text.split(sep)
        if part.strip() and part.strip().lower() not in {"et al", "et al."}
    ]


def year_from(value: str | None) -> int | None:
    match = re.search(r"(19|20)\d{2}", str(value or ""))
    return int(match.group(0)) if match else None


def unique_slug(base: str, used: set[str]) -> str:
    slug = base or "unknown"
    if slug not in used:
        used.add(slug)
        return slug
    n = 2
    while f"{slug}-{n}" in used:
        n += 1
    out = f"{slug}-{n}"
    used.add(out)
    return out


def extract_orgs(institution_field: str | None) -> list[str]:
    found: list[str] = []
    seen: set[str] = set()
    for part in split_semi(institution_field):
        chunks = [c.strip() for c in part.split(",") if c.strip()]
        hits = [c for c in chunks if ORG_RE.search(c)]
        candidates = hits or ([part] if 8 <= len(part) <= 90 else [])
        for name in candidates:
            key = name.lower()
            if key in SKIP_INST or key in seen:
                continue
            seen.add(key)
            found.append(name)
    return found


def parse_ieee_xlsx(path: Path) -> dict[str, dict]:
    if not path.exists():
        return {}
    zf = zipfile.ZipFile(path)
    root = ET.fromstring(zf.read("xl/worksheets/sheet1.xml"))
    rows: list[list[str]] = []
    for row in root.findall("m:sheetData/m:row", NS):
        vals: list[str] = []
        for cell in row.findall("m:c", NS):
            inline = cell.find("m:is", NS)
            value = cell.find("m:v", NS)
            if inline is not None:
                vals.append("".join(t.text or "" for t in inline.findall(".//m:t", NS)))
            elif value is not None:
                vals.append(value.text or "")
            else:
                vals.append("")
        rows.append(vals)
    if not rows:
        return {}
    header = rows[0]
    idx = {name: i for i, name in enumerate(header)}
    out: dict[str, dict] = {}
    for row in rows[1:]:
        doi = norm_doi(row[idx["doi_printed_in_notice"]] if "doi_printed_in_notice" in idx and idx["doi_printed_in_notice"] < len(row) else "")
        if not doi:
            doi = norm_doi(row[0] if row else "")
        if not doi:
            continue
        def col(name: str) -> str:
            i = idx.get(name)
            if i is None or i >= len(row):
                return ""
            return row[i]
        venue = col("venue")
        year = col("original_year")
        if not year.isdigit():
            year = ""
        out[doi] = {
            "venue": venue if venue and not venue.isdigit() else "",
            "year": int(year) if year.isdigit() else None,
            "authors_response": col("authors_response_class"),
            "notice_doi": norm_doi(col("doi")),
        }
    return out


def load_hijacked(path: Path) -> list[dict]:
    rows = list(csv.reader(path.open(newline="", encoding="utf-8", errors="replace")))
    header_i = next(i for i, row in enumerate(rows) if any("Hijacked Journal Title" in (c or "") for c in row))
    header = [c.strip() for c in rows[header_i]]
    out = []
    used: set[str] = set()
    for row in rows[header_i + 1 :]:
        rec = {header[i]: (row[i] if i < len(row) else "") for i in range(len(header))}
        title = (rec.get("Hijacked Journal Title") or "").strip()
        if not title:
            continue
        slug = unique_slug(slugify(title), used)
        out.append(
            {
                "slug": slug,
                "title": title,
                "hijackedUrl": (rec.get("URL (Hijacked)") or "").strip(),
                "hijackedIssn": (rec.get("ISSN (Hijacked)") or "").strip(),
                "originalTitle": (rec.get("Original journal") or "").strip(),
                "originalIssn": (rec.get("ISSN (Original)") or "").strip(),
                "originalUrl": (rec.get("URL (Original Journal)") or rec.get(" URL (Original Journal)") or "").strip(),
            }
        )
    return out


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    openalex_path = ANALYSIS / "openalex_cache.json"
    openalex = json.loads(openalex_path.read_text()) if openalex_path.exists() else {}

    rw_rows = list(
        csv.DictReader(
            (RAW_DIR / "retraction_watch.csv").open(newline="", encoding="utf-8", errors="replace")
        )
    )
    ieee_rows = list(
        csv.DictReader(
            (RAW_DIR / "ieee_retractions_2026_10_26.csv").open(newline="", encoding="utf-8")
        )
    )
    ieee_meta = parse_ieee_xlsx(RAW_DIR / "ieee_1417.xlsx")
    bl_rows = list(
        csv.DictReader(
            (RAW_DIR / "blacklight_seeded_in_paper.csv").open(newline="", encoding="utf-8")
        )
    )
    mso_rows = list(
        csv.DictReader(
            (RAW_DIR / "metascience_europepmc_rng.csv").open(newline="", encoding="utf-8-sig")
        )
    )
    mill_rows = list(
        csv.DictReader((RAW_DIR / "paper_mill_dois_240418.csv").open(newline="", encoding="utf-8"))
    )
    pps_rows = list(
        csv.DictReader(
            (RAW_DIR / "pps_tortured_papers_2024.csv").open(newline="", encoding="utf-8", errors="replace")
        )
    )
    hijacked = load_hijacked(RAW_DIR / "hijacked_journals.csv")

    mill_by_doi: dict[str, set[str]] = defaultdict(set)
    for row in mill_rows:
        doi = norm_doi(row.get("doi"))
        if doi:
            mill_by_doi[doi].add(row.get("set") or "")
    pps_dois = {norm_doi(r.get("DOI")) for r in pps_rows if norm_doi(r.get("DOI"))}
    image_dois = {doi for doi, sets in mill_by_doi.items() if "pubpeer_image_sharing" in sets}
    mill_dois = {doi for doi, sets in mill_by_doi.items() if sets}

    papers: dict[str, dict] = {}
    used_slugs: set[str] = set()

    def oa(doi: str) -> dict | None:
        rec = openalex.get(doi)
        return rec if isinstance(rec, dict) else None

    def add_paper(doi: str, payload: dict) -> dict:
        key = doi or payload.get("fallbackKey") or payload["title"]
        existing = papers.get(key)
        if existing:
            for src in payload.get("sources", []):
                if src not in existing["sources"]:
                    existing["sources"].append(src)
            for col in payload.get("collections", []):
                if col not in existing["collections"]:
                    existing["collections"].append(col)
            if payload.get("status") == "retracted":
                existing["status"] = "retracted"
            if payload.get("rngFinding") and not existing.get("rngFinding"):
                existing["rngFinding"] = payload["rngFinding"]
            if payload.get("noticeDoi") and not existing.get("noticeDoi"):
                existing["noticeDoi"] = payload["noticeDoi"]
            return existing
        slug_base = slugify(doi.replace("/", "-") if doi else payload["title"])
        payload["slug"] = unique_slug(slug_base, used_slugs)
        payload["doi"] = doi
        papers[key] = payload
        return payload

    reinstated_dois = set()
    for row in rw_rows:
        if (row.get("RetractionNature") or "") == "Reinstatement":
            doi = norm_doi(row.get("OriginalPaperDOI"))
            if doi:
                reinstated_dois.add(doi)

    for row in rw_rows:
        nature = row.get("RetractionNature") or ""
        if nature not in {"Retraction", "Expression of concern"}:
            continue
        doi = norm_doi(row.get("OriginalPaperDOI"))
        title = (row.get("Title") or "").strip() or "(untitled)"
        reasons = split_semi(row.get("Reason"))
        countries = split_semi(row.get("Country"))
        authors = split_semi(row.get("Author"))
        institutions = extract_orgs(row.get("Institution"))
        oa_rec = oa(doi) if doi else None
        if oa_rec:
            if oa_rec.get("institutions"):
                institutions = list(dict.fromkeys(oa_rec["institutions"] + institutions))
            if oa_rec.get("authors"):
                authors = [a for a in oa_rec["authors"] if a] or authors
            if oa_rec.get("countries") and not countries:
                countries = oa_rec["countries"]
        status = "retracted" if nature == "Retraction" else "expression-of-concern"
        if doi and doi in reinstated_dois and status == "retracted":
            status = "reinstated"
        collections = ["retracted"] if status == "retracted" else ["expressions-of-concern"]
        if status == "reinstated":
            collections = ["reinstated"]
        reason_l = " ".join(reasons).lower()
        if "paper mill" in reason_l:
            collections.append("paper-mill")
        if "image" in reason_l:
            collections.append("image-concerns")
        if "peer review" in reason_l:
            collections.append("peer-review")
        if doi in image_dois:
            collections.append("image-sharing")
        if doi in pps_dois:
            collections.append("tortured-phrases")
        add_paper(
            doi,
            {
                "fallbackKey": f"rw-{row.get('Record ID')}",
                "title": title,
                "status": status,
                "nature": nature,
                "year": year_from(row.get("OriginalPaperDate")),
                "retractionYear": year_from(row.get("RetractionDate")),
                "retractionDate": (row.get("RetractionDate") or "").split(" ")[0],
                "journal": (row.get("Journal") or "").strip() or "Unknown venue",
                "publisher": (row.get("Publisher") or "").strip() or "Unknown publisher",
                "countries": countries,
                "institutions": institutions,
                "authors": authors,
                "reasons": reasons,
                "articleType": (split_semi(row.get("ArticleType")) or [""])[0],
                "noticeDoi": norm_doi(row.get("RetractionDOI")),
                "collections": collections,
                "sources": ["retraction-watch"],
                "subject": split_semi(row.get("Subject"))[:6],
            },
        )

    for row in ieee_rows:
        doi = norm_doi(row.get("retracted_doi"))
        if not doi:
            continue
        meta = ieee_meta.get(doi, {})
        oa_rec = oa(doi) or {}
        title = (row.get("retracted_title") or oa_rec.get("title") or doi).strip()
        journal = meta.get("venue") or oa_rec.get("venue") or "IEEE conference proceedings"
        paper = add_paper(
            doi,
            {
                "title": title,
                "status": "retracted",
                "nature": "Retraction",
                "year": meta.get("year") or oa_rec.get("year"),
                "retractionYear": 2026,
                "retractionDate": "10/26/2026",
                "journal": journal,
                "publisher": "IEEE",
                "countries": oa_rec.get("countries") or [],
                "institutions": oa_rec.get("institutions") or [],
                "authors": oa_rec.get("authors") or [],
                "reasons": [
                    "Paper Mill",
                    "Investigation by Journal/Publisher",
                    "Concerns/Issues about Peer Review",
                ],
                "articleType": "Conference Abstract/Paper",
                "noticeDoi": norm_doi(row.get("notice_doi")) or meta.get("notice_doi") or "",
                "collections": ["retracted", "ieee-october-2026", "paper-mill"],
                "sources": ["ieee-crossref", "openalex"],
                "subject": [],
            },
        )
        if "ieee-october-2026" not in paper["collections"]:
            paper["collections"].append("ieee-october-2026")
        if "paper-mill" not in paper["collections"]:
            paper["collections"].append("paper-mill")
        paper["status"] = "retracted"

    def add_rng(doi: str, title: str, journal: str, year: str | int | None, finding: str, source: str, authors: list[str]):
        if not doi:
            return
        oa_rec = oa(doi) or {}
        existing = papers.get(doi)
        collections = ["rng-flags-2026"]
        if existing:
            if "rng-flags-2026" not in existing["collections"]:
                existing["collections"].append("rng-flags-2026")
            existing["rngFinding"] = existing.get("rngFinding") or finding
            if source not in existing["sources"]:
                existing["sources"].append(source)
            return
        add_paper(
            doi,
            {
                "title": title or oa_rec.get("title") or doi,
                "status": "flagged",
                "nature": "RNG flag",
                "year": int(year) if str(year or "").isdigit() else oa_rec.get("year"),
                "retractionYear": None,
                "retractionDate": "",
                "journal": journal or oa_rec.get("venue") or "Unknown venue",
                "publisher": oa_rec.get("publisher") or "Unknown publisher",
                "countries": oa_rec.get("countries") or [],
                "institutions": oa_rec.get("institutions") or [],
                "authors": authors or oa_rec.get("authors") or [],
                "reasons": ["RNG-generated values reported as data"],
                "articleType": "",
                "noticeDoi": "",
                "collections": collections,
                "sources": [source, "openalex"] if oa_rec else [source],
                "subject": [],
                "rngFinding": finding,
            },
        )

    for row in bl_rows:
        doi = norm_doi(row.get("paper_link"))
        add_rng(
            doi,
            row.get("title") or "",
            row.get("journal") or "",
            row.get("year"),
            (row.get("summary") or "")[:1200],
            "blacklight",
            [],
        )
    for row in mso_rows:
        doi = norm_doi(row.get("doi"))
        authors = split_people(row.get("authors"))
        add_rng(
            doi,
            row.get("title") or "",
            row.get("journal") or "",
            row.get("year"),
            (row.get("finding") or "")[:1200],
            "metascience-observatory",
            authors,
        )

    # Attach mill / image / PPS tags to papers already in the corpus.
    for paper in papers.values():
        doi = paper.get("doi") or ""
        if doi in mill_dois and "paper-mill-corpus" not in paper["collections"]:
            paper["collections"].append("paper-mill-corpus")
        if doi in image_dois and "image-sharing" not in paper["collections"]:
            paper["collections"].append("image-sharing")
        if doi in pps_dois and "tortured-phrases" not in paper["collections"]:
            paper["collections"].append("tortured-phrases")

    paper_list = sorted(papers.values(), key=lambda p: p["slug"])

    journals: dict[str, dict] = {}
    publishers: dict[str, dict] = {}
    institutions: dict[str, dict] = {}
    countries: dict[str, dict] = {}
    reasons: dict[str, dict] = {}
    authors: dict[str, dict] = {}
    collections: dict[str, dict] = {}

    def bump(store: dict, slug: str, name: str, paper_slug: str, extra: dict | None = None):
        rec = store.get(slug)
        if not rec:
            rec = {"slug": slug, "name": name, "count": 0, "papers": []}
            if extra:
                rec.update(extra)
            store[slug] = rec
        rec["count"] += 1
        if len(rec["papers"]) < 40:
            rec["papers"].append(paper_slug)

    collection_meta = {
        "retracted": "Papers with a published retraction notice.",
        "expressions-of-concern": "Papers with an expression of concern, not necessarily retracted.",
        "reinstated": "Papers that were retracted and later reinstated.",
        "ieee-october-2026": "IEEE conference papers retracted on 26 October 2026.",
        "rng-flags-2026": "December 2026 flags where reported data matched random-number generators. These are flags, not findings of misconduct.",
        "paper-mill": "Retraction Watch records tagged Paper Mill.",
        "paper-mill-corpus": "DOIs appearing in the Richardson et al. paper-mill corpora.",
        "image-concerns": "Retraction records that mention image problems.",
        "image-sharing": "DOIs in the PubPeer image-sharing corpus.",
        "peer-review": "Retraction records that mention peer-review problems.",
        "tortured-phrases": "DOIs in the 2024 Problematic Paper Screener tortured-phrase snapshot.",
    }

    country_names = {
        "CN": "China",
        "US": "United States",
        "IN": "India",
        "SA": "Saudi Arabia",
        "GB": "United Kingdom",
        "DE": "Germany",
        "KR": "South Korea",
        "JP": "Japan",
        "IQ": "Iraq",
        "UZ": "Uzbekistan",
        "AE": "United Arab Emirates",
        "ID": "Indonesia",
        "OM": "Oman",
        "JO": "Jordan",
        "PE": "Peru",
        "MY": "Malaysia",
        "HK": "Hong Kong",
        "CA": "Canada",
        "FR": "France",
        "CH": "Switzerland",
        "IT": "Italy",
        "PK": "Pakistan",
        "EG": "Egypt",
        "IR": "Iran",
        "TR": "Turkey",
        "RU": "Russia",
        "AU": "Australia",
        "NL": "Netherlands",
        "ES": "Spain",
        "BR": "Brazil",
        "SE": "Sweden",
        "TW": "Taiwan",
    }

    compact_papers = []
    for paper in paper_list:
        normalized_authors = []
        for name in paper.get("authors") or []:
            if ";" in name:
                normalized_authors.extend(split_people(name))
            elif name.strip():
                normalized_authors.append(name.strip())
        paper["authors"] = normalized_authors
        journal_slug = slugify(paper["journal"])
        publisher_slug = slugify(paper["publisher"])
        paper["journalSlug"] = journal_slug
        paper["publisherSlug"] = publisher_slug
        bump(journals, journal_slug, paper["journal"], paper["slug"], {"publisher": paper["publisher"], "publisherSlug": publisher_slug})
        bump(publishers, publisher_slug, paper["publisher"], paper["slug"])

        inst_slugs = []
        for name in paper.get("institutions") or []:
            slug = slugify(name)
            inst_slugs.append(slug)
            bump(institutions, slug, name, paper["slug"])
        paper["institutionSlugs"] = inst_slugs

        country_slugs = []
        for raw in paper.get("countries") or []:
            name = country_names.get(raw, raw)
            slug = slugify(name)
            country_slugs.append(slug)
            bump(countries, slug, name, paper["slug"])
        paper["countrySlugs"] = country_slugs

        reason_slugs = []
        for name in paper.get("reasons") or []:
            slug = slugify(name)
            reason_slugs.append(slug)
            bump(reasons, slug, name, paper["slug"])
        paper["reasonSlugs"] = reason_slugs

        author_slugs = []
        for name in paper.get("authors") or []:
            if not name or name.lower() in {"et al", "et al."}:
                continue
            slug = slugify(name)
            author_slugs.append(slug)
            bump(authors, slug, name, paper["slug"])
        paper["authorSlugs"] = author_slugs

        for col in paper.get("collections") or []:
            bump(
                collections,
                col,
                col.replace("-", " "),
                paper["slug"],
                {"description": collection_meta.get(col, "")},
            )

        compact_papers.append(
            {
                "slug": paper["slug"],
                "title": paper["title"],
                "doi": paper.get("doi") or "",
                "status": paper["status"],
                "year": paper.get("year"),
                "retractionYear": paper.get("retractionYear"),
                "retractionDate": paper.get("retractionDate") or "",
                "journal": paper["journal"],
                "journalSlug": journal_slug,
                "publisher": paper["publisher"],
                "publisherSlug": publisher_slug,
                "countrySlugs": country_slugs,
                "institutionSlugs": inst_slugs,
                "authorSlugs": author_slugs,
                "reasonSlugs": reason_slugs,
                "collections": paper.get("collections") or [],
                "sources": paper.get("sources") or [],
                "noticeDoi": paper.get("noticeDoi") or "",
                "articleType": paper.get("articleType") or "",
                "authors": paper.get("authors") or [],
                "institutions": paper.get("institutions") or [],
                "countries": [country_names.get(c, c) for c in (paper.get("countries") or [])],
                "reasons": paper.get("reasons") or [],
                "rngFinding": paper.get("rngFinding") or "",
                "subject": paper.get("subject") or [],
            }
        )

    def prune(store: dict, min_count: int) -> list[dict]:
        rows = [v for v in store.values() if v["count"] >= min_count]
        rows.sort(key=lambda r: (-r["count"], r["name"].lower()))
        return rows

    journal_list = prune(journals, 1)
    publisher_list = prune(publishers, 1)
    institution_list = prune(institutions, 2)
    country_list = prune(countries, 1)
    reason_list = prune(reasons, 1)
    author_list = prune(authors, 3)
    collection_list = prune(collections, 1)
    for rec in collection_list:
        rec["name"] = rec["slug"].replace("-", " ")
        rec["description"] = collection_meta.get(rec["slug"], rec.get("description") or "")

    # Keep only institution/author slugs that have pages.
    inst_ok = {r["slug"] for r in institution_list}
    author_ok = {r["slug"] for r in author_list}
    for paper in compact_papers:
        paper["institutionSlugs"] = [s for s in paper["institutionSlugs"] if s in inst_ok]
        paper["authorSlugs"] = [s for s in paper["authorSlugs"] if s in author_ok]

    meta = {
        "generatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "paperCount": len(compact_papers),
        "retractedCount": sum(1 for p in compact_papers if p["status"] == "retracted"),
        "flaggedCount": sum(1 for p in compact_papers if p["status"] == "flagged"),
        "eocCount": sum(1 for p in compact_papers if p["status"] == "expression-of-concern"),
        "journalCount": len(journal_list),
        "publisherCount": len(publisher_list),
        "institutionCount": len(institution_list),
        "countryCount": len(country_list),
        "reasonCount": len(reason_list),
        "authorCount": len(author_list),
        "collectionCount": len(collection_list),
        "hijackedCount": len(hijacked),
        "sources": [
            "Retraction Watch / Crossref CSV, 24 Dec 2026",
            "IEEE Crossref retraction notices, 26 Oct 2026",
            "Blacklight RNG list, Dec 2026",
            "Metascience Observatory Europe PMC RNG findings, Dec 2026",
            "OpenAlex DOI enrichment for 2026 waves",
            "Richardson et al. mill / image-sharing DOI corpora",
            "Problematic Paper Screener tortured-phrase snapshot, Mar 2024",
            "Retraction Watch Hijacked Journal Checker, 9 Nov 2026",
        ],
    }

    def dump_gz(name: str, payload) -> None:
        path = OUT / name
        with gzip.open(path, "wt", encoding="utf-8") as fh:
            json.dump(payload, fh, ensure_ascii=False, separators=(",", ":"))
        print(f"wrote {path} ({path.stat().st_size} bytes)")

    (OUT / "meta.json").write_text(json.dumps(meta, indent=2) + "\n", encoding="utf-8")
    dump_gz("papers.json.gz", compact_papers)
    dump_gz("journals.json.gz", journal_list)
    dump_gz("publishers.json.gz", publisher_list)
    dump_gz("institutions.json.gz", institution_list)
    dump_gz("countries.json.gz", country_list)
    dump_gz("reasons.json.gz", reason_list)
    dump_gz("authors.json.gz", author_list)
    dump_gz("collections.json.gz", collection_list)
    dump_gz("hijacked.json.gz", hijacked)
    print(json.dumps(meta, indent=2))


if __name__ == "__main__":
    main()
