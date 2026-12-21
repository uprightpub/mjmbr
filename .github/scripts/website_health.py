#!/usr/bin/env python3
"""Validate the static MJMBR site without credentials or external network calls."""
import json
import re
import sys
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
ORIGIN = "https://mjmbr.my"
errors = []
checks = Counter()


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.meta, self.canon, self.links, self.refresh = {}, [], [], []
        self.title = ""
        self.in_title = False
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attributes):
        a = dict(attributes)
        if tag == "title":
            self.in_title = True
        if tag == "meta":
            if a.get("name"):
                self.meta.setdefault(a["name"].lower(), []).append(a.get("content") or "")
            if (a.get("http-equiv") or "").lower() == "refresh":
                self.refresh.append(a.get("content") or "")
        if tag == "link" and "canonical" in (a.get("rel") or "").lower().split():
            self.canon.append(a.get("href") or "")
            return
        attr = "href" if tag in ("a", "link") else "src" if tag in ("script", "img", "source", "iframe") else None
        if attr and a.get(attr):
            self.links.append(a[attr])

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False

    def handle_data(self, data):
        if self.in_title:
            self.title += data

    def has_meta(self, name):
        values = self.meta.get(name, [])
        return bool(values and all(v.strip() for v in values))


def require(condition, message):
    if not condition:
        errors.append(message)


def path_for_url(url):
    p = urlsplit(url)
    if p.scheme != "https" or p.netloc != "mjmbr.my":
        return None
    target = ROOT / unquote(p.path).lstrip("/")
    try:
        target.resolve().relative_to(ROOT.resolve())
    except ValueError:
        return None
    if target.is_dir():
        target /= "index.html"
    return target


def canonical_url(path):
    relative = path.relative_to(ROOT).as_posix()
    return ORIGIN + "/" + relative.removesuffix("index.html")


def check_links(page, url):
    destinations = set()
    for link in page.links:
        resolved = urljoin(url, link)
        parsed = urlsplit(resolved)
        if parsed.scheme not in ("http", "https") or parsed.netloc not in ("mjmbr.my", "www.mjmbr.my"):
            continue
        # Both host variants resolve to the same source files.
        target = path_for_url(ORIGIN + parsed.path)
        checks["internal links"] += 1
        require(target is not None and target.is_file(), f"{url}: missing internal target {link}")
        if target and target.is_file():
            destinations.add(target.relative_to(ROOT).as_posix())
    return destinations


def main():
    xml = ET.parse(ROOT / "sitemap.xml")
    urls = [n.text.strip() for n in xml.findall(".//{*}url/{*}loc") if n.text and n.text.strip()]
    require(bool(urls), "Sitemap is empty")
    require(len(urls) == len(set(urls)), "Duplicate sitemap URLs")
    require("Sitemap: " + ORIGIN + "/sitemap.xml" in (ROOT / "robots.txt").read_text(), "robots.txt does not advertise sitemap")
    require((ROOT / "CNAME").read_text().strip() == "mjmbr.my", "CNAME does not match canonical domain")
    title_seen, desc_seen, articles, issue_articles = {}, {}, {}, set()
    sitemap_paths = set()
    for url in urls:
        path = path_for_url(url)
        if not path or not path.is_file() or path.suffix != ".html":
            errors.append(f"Invalid or missing sitemap page: {url}")
            continue
        rel = path.relative_to(ROOT).as_posix()
        sitemap_paths.add(rel)
        require(url == canonical_url(path), f"{url}: noncanonical sitemap path")
        page = Page(path)
        checks["sitemap pages"] += 1
        require(page.canon == [url], f"{url}: canonical tag does not match")
        title = " ".join(page.title.split()).casefold()
        require(bool(title), f"{url}: missing title")
        require(title not in title_seen, f"{url}: duplicate title also on {title_seen.get(title)}")
        title_seen[title] = url
        descriptions = page.meta.get("description", [])
        require(len(descriptions) == 1 and page.has_meta("description"), f"{url}: requires one nonempty meta description")
        if descriptions:
            desc = " ".join(descriptions[0].split()).casefold()
            require(desc not in desc_seen, f"{url}: duplicate description also on {desc_seen.get(desc)}")
            desc_seen[desc] = url
        destinations = check_links(page, url)
        if rel.startswith("issue/view/"):
            issue_articles |= {p for p in destinations if re.fullmatch(r"\d{4}/\d+/index\.html", p)}
        if re.fullmatch(r"\d{4}/\d+/index\.html", rel):
            checks["article pages"] += 1
            for name in ("citation_title", "citation_author", "citation_journal_title",
                         "citation_issn", "citation_publication_date", "citation_volume",
                         "citation_issue", "citation_firstpage", "citation_lastpage",
                         "citation_abstract_html_url", "mjmbr-legacy-article-id"):
                require(page.has_meta(name), f"{url}: missing {name}")
            require(page.meta.get("citation_abstract_html_url") == [url], f"{url}: incorrect abstract URL")
            ids = page.meta.get("mjmbr-legacy-article-id", [])
            if len(ids) == 1 and ids[0]:
                legacy_id = ids[0]
                require(legacy_id not in articles, f"{url}: duplicate article identifier {legacy_id}")
                articles[legacy_id] = rel.removesuffix("index.html")

    actual_articles = {p.relative_to(ROOT).as_posix() for p in ROOT.glob("[0-9][0-9][0-9][0-9]/*/index.html")
                       if re.fullmatch(r"\d{4}/\d+/index\.html", p.relative_to(ROOT).as_posix())}
    require(actual_articles <= sitemap_paths, f"Published files omitted from sitemap: {sorted(actual_articles - sitemap_paths)}")
    require(actual_articles <= issue_articles, f"Articles missing from issue archive: {sorted(actual_articles - issue_articles)}")
    require(issue_articles <= actual_articles, "Issue archive contains unknown article path")

    mapping = json.loads((ROOT / "assets/article-url-map.json").read_text(encoding="utf-8"))
    catalog = json.loads((ROOT / "assets/article-catalog.json").read_text(encoding="utf-8"))
    require(mapping == articles, "Legacy article map does not match sitemap article pages")
    require(set(catalog) == set(articles), "Catalog article IDs do not match sitemap")
    for legacy_id, route in articles.items():
        require(catalog.get(legacy_id, {}).get("path") == route, f"Incorrect catalog path for {legacy_id}")
        for prefix in ("article/view", "index.php/mjmbr/article/view"):
            alias = ROOT / prefix / legacy_id / "index.html"
            require(alias.is_file(), f"Missing legacy redirect {prefix}/{legacy_id}/")
            if not alias.is_file():
                continue
            alias_url = canonical_url(alias)
            page = Page(alias)
            expected = ORIGIN + "/" + route
            require(page.canon == [expected], f"{alias_url}: wrong canonical redirect")
            matches = [re.fullmatch(r"\s*0\s*;\s*url\s*=\s*(.+)\s*", v, re.I) for v in page.refresh]
            require(any(m and urljoin(alias_url, m[1].strip()) == expected for m in matches),
                    f"{alias_url}: missing immediate redirect to {expected}")
            check_links(page, alias_url)
            checks["legacy redirects"] += 1

    for label, count in sorted(checks.items()):
        print(f"{label}: {count}")
    if errors:
        for message in errors:
            print("ERROR:", message)
        print(f"Website health check FAILED: {len(errors)} error(s)")
        return 1
    print("Website health check PASSED: 0 errors")
    return 0


if __name__ == "__main__":
    sys.exit(main())
