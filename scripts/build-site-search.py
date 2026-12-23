"""Build the public, static KTHQ resource index. No network or JS execution.

Regenerate training-search-index.js first when training pages change. Then run
python scripts/build-site-search.py or use --check to detect catalog drift.
GAO decisions are updated separately and joined by the browser.
"""
import argparse
import ast
import json
import re
import xml.etree.ElementTree as ET
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "site-search-index.js"


def read(path):
    return (ROOT / path).read_text(encoding="utf-8-sig")


def clean(text):
    return " ".join(text.split())


def excerpt(text, limit=160):
    text = clean(text)
    if len(text) <= limit:
        return text
    lead = text[:limit]
    end = lead.rfind(". ")
    if end >= 55:
        return lead[:end + 1]
    return lead.rsplit(" ", 1)[0].rstrip(".,;:") + "…"


class Cards(HTMLParser):
    """Read labels and copy from the published tool, lesson and video cards."""
    fields = {
        "td-card": {"h3": "title", "p": "description"},
        "ce-card": {"ce-card-name": "title", "ce-card-desc": "description"},
        "short-card": {"h3": "title", "p": "description", "short-num": "number"},
        "cv-vid": {"h2": "title", "p": "description", "num": "number"},
    }

    def __init__(self, path, card):
        super().__init__()
        self.items = []
        self.card = card
        self.stack = []
        self.feed(read(path))
        self.close()
        if self.stack or not self.items or not all(i.get("title") for i in self.items):
            raise ValueError(f"Check {card} markup in {path}")

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        classes = attrs.get("class", "").split()
        if not self.stack:
            if self.card not in classes:
                return
            self.items.append(attrs)
        if tag in ("img", "br", "hr", "input", "source", "wbr"):
            return
        fields = self.fields[self.card]
        field = next((fields[k] for k in [tag, *classes] if k in fields), None)
        if field in self.items[-1]:
            field = None  # Ignore later chapter headings and links.
        self.stack.append((tag, field))

    def handle_endtag(self, tag):
        if self.stack and tag == self.stack[-1][0]:
            self.stack.pop()

    def handle_data(self, data):
        for _, field in reversed(self.stack):
            if field:
                item = self.items[-1]
                item[field] = clean(item.get(field, "") + " " + data)
                break


def templates(source):
    """Convert the library's literal data array to JSON. Fail on computed JS."""
    array = re.search(r"\bvar\s+TEMPLATES\s*=\s*(\[.*?\])\s*;", source, re.S)
    if not array:
        raise ValueError("Missing TEMPLATES array")
    # Only unquoted property names and quoted string literals need conversion.
    token = r"""'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|(\w+)(?=\s*:)"""
    literal = re.sub(token, lambda m: json.dumps(m[1] or ast.literal_eval(m[0])), array[1])
    return json.loads(literal)


# Aliases cover the task a visitor needs to accomplish as well as its name.
ALIASES = {
    "options.html": "exercise an option option year extend renew pop notice 52.217-8 52.217-9",
    "contract-file-checklist.html": "exercise an option documents needed modification closeout file requirements",
    "manual-mod-builder.html": "sf 30 sf30 exercise an option contract modification",
    "evaluating-justifications.html": "sole source single source brand name J&A only one vendor",
    "far-part6-competition.html": "sole source justification and approval J&A full and open",
    "far-part12-restricting-competition.html": "sole source single source commercial justification",
    "far-part16-fair-opportunity.html": "JEFO sole source IDIQ fair opportunity",
    "far-part8-limiting-sources.html": "LSJ sole source GSA schedule limited sources justification",
    "performance-work-statements.html": "PWS QASP performance requirements summary surveillance plan",
    "igce-101-for-requiring-activities.html": "independent government cost estimate IGE",
    "preflight.html": "missing documents package readiness acquisition review",
    "gao-far.html": "GAO protest doctrine case law",
    "far-research.html": "DFARS DAFFARS supplement regulation research",
    "far-comparator.html": "FAR part deviations legacy RFO model deviation text compare changes",
    "top-priority/": "game play CCO contingency deployment simulation bare base arcade",
    "far-historian.html": "FAR part history historical section point in time changes",
    "set-asides.html": "SBA 8(a) HUBZone WOSB SDVOSB rule of two size standard recertification",
    "market-research-tool.html": "tool market survey market research report mrr compare capabilities",
    "cor-surveillance.html": "QASP surveillance random sampling AQL acceptable quality levels",
    "subcontracting-trap.html": "SBA small business non manufacturer rule limitations on subcontracting",
    "naics.html": "NAICS size standard industry classification",
    "fsc-codes.html": "product service code PSC federal supply class FSC",
    "manual-1449-builder.html": "sf1449 SF 1449 commercial award",
    "1449-sf30-builder/": "sf1449 sf30 SF 30 modification",
    "manual-form9-builder.html": "AF9 AF Form 9 purchase request",
}
ACRONYMS = {
    "igce": "IGCE", "pws": "PWS", "qasp": "QASP", "mfr": "MFR",
    "df": "D&F", "pnm": "PNM", "ssdd": "SSDD",
}


# Supplemental pages have no catalog metadata. Only include published sitemap
# entries, never test fixtures, preview files, generated reports or raw paths.
PAGES = {
    "Reference": {
        "far-overhaul": ("Revolutionary FAR Overhaul", "Track the RFO, model deviations and FAR part changes."),
        "federal-register": ("FAR and DFARS Updates", "Track proposed and final rules in the Federal Register."),
        "federal-register-archive": ("Federal Register Archive", "Earlier FAR and DFARS rulemaking activity."),
        "links": ("Contracting Links", "Find SAM.gov, PIEE, eCFR, GSA and other acquisition resources."),
        "community-tools": ("Community Tools", "Acquisition resources from other practitioners."),
        "about": ("About KTHQ", "Learn about ContractingHQ."),
        "contact": ("Contact KTHQ", "Share feedback or suggest a new resource."),
        "working-theory/": ("Working Theory of Leadership", "Leadership essays and perspectives from mentors."),
    },
    "Decision": {
        "gao-decisions": ("GAO Decisions", "Search bid protest decisions by B-number, topic or synopsis."),
        "gao-archive": ("GAO Archive", "Browse earlier bid protest decisions."),
        "asbca": ("ASBCA Decisions", "Armed Services Board of Contract Appeals decisions and summaries."),
        "asbca-archive": ("ASBCA Archive", "Earlier Armed Services Board of Contract Appeals cases."),
    },
    "Tool": {
        "tools": ("All Tools", "Browse tools for planning, award, administration and training."),
        "ocs-requirements-planner": ("OCS Requirements Planner", "Plan operational contract support requirements online or offline."),
        "ocs-integrator-planner": ("OCS Integrator Planner", "Operational contract support planning for integrators."),
        "market-research-tool": ("Market Research Desk", "Compare suppliers and pricing, organize evidence and draft a market research report."),
        "usaspending-dashboard": ("USAspending Dashboard", "Explore federal award and spending data."),
        "air-show-sole-source": ("Air Show Sole Source Builder", "Draft single-source documentation for an air show."),
        "air-show-acts": ("Air Show Act Directory and Pricing", "Explore air show acts and costs."),
        "air-show-call-for-acts": ("Air Show Call for Acts Builder", "Plan a call for air show performers."),
        "air-show-requirements": ("Air Show Requirements Library", "Plan requirements for an air show."),
    },
    "Template": {
        "sample-mrr": ("Sample Market Research Report", "Review an example market research report (MRR)."),
    },
    "Video": {
        "shorts": ("KTHQ Shorts", "Watch short contracting lessons by topic or episode."),
        "customer-videos": ("Customer Videos", "Watch the longer series for requirements owners."),
    },
    "Training": {
        "training": ("Training", "Explore training by experience level, role or subject."),
        "training-beginner": ("Beginner Training", "Foundations for new contracting professionals."),
        "training-intermediate": ("Intermediate Training", "Negotiations, construction, oversight and remedies."),
        "training-advanced": ("Advanced Training", "Major source selections and warrant board preparation."),
        "training-specializations": ("Specializations", "Explore alternative authorities, vehicles and additional duties."),
        "customer-education": ("Customer Education", "Prepare a package for contracting as a requiring activity."),
        "industry": ("Industry", "Resources for small businesses and federal contractors."),
        "acquisition-cycle": ("The Acquisition Cycle", "Follow an acquisition from purchase request to closeout in three minutes."),
        "set-asides": ("Small Business Set-Asides and Size Standards", "Explore small business competition, eligibility and set-asides."),
        "top-priority/": ("Top Priority", "Play a contracting officer for twelve days on a bare base in this free 3D game."),
        "far-cade": ("FAR-CADE · Part Lock", "Practice FAR part recall with an arcade game."),
        "closeout": ("FAR-CADE · Closeout", "Play through a fiscal year in this contracting survival game."),
        "gao-smash": ("FAR-CADE · GAO Smash", "Explore GAO protest risks in an arcade game."),
        "protest-roulette": ("Protest Roulette", "Practice drafting a defensible source selection and see how it survives a protest."),
        "roast-mode": ("FAR-CADE · Roast Mode", "Answer contracting law quiz questions."),
        "first-light": ("First Light", "Explore the Revolutionary FAR Overhaul under an interactive night sky."),
        "cors": ("COR Training", "Training for contracting officer’s representatives."),
        "cor-file": ("COR File", "Maintain surveillance and contract administration records."),
        "cor-handover": ("COR Handover", "Transition responsibilities to a replacement COR."),
        "cor-invoice-review": ("COR Invoice Review", "Review contractor invoices as a COR."),
        "cor-performance-assessment": ("COR Performance Assessment", "Assess contractor performance as a COR."),
        "cor-surveillance": ("COR Surveillance and the QASP", "Monitor contractor performance, sample work and document quality."),
        "cor-trouble": ("How CORs Get in Trouble", "Recognize unauthorized commitments, scope creep, constructive changes and ethics issues."),
        "sam-registration": ("SAM.gov Registration", "Register your business for federal contracting."),
        "sam-renewal-scam": ("SAM.gov Renewal Scams", "Recognize scams when renewing your entity registration."),
        "sam-reps-and-certs": ("SAM.gov Reps and Certs", "Review representations and certifications."),
        "wawf-invoicing": ("WAWF Invoicing", "Submit invoices through Wide Area Workflow."),
        "what-cos-evaluate": ("What COs Evaluate", "Explore evaluation from a contracting officer’s perspective."),
        "subcontracting-trap": ("The Subcontracting Trap", "Explore risks associated with subcontracting."),
    },
}


def build():
    rows = {}

    def add(kind, href, title, description, keywords=""):
        if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_./-]*(?:#[a-zA-Z0-9_-]+)?", href) or ".." in href:
            raise ValueError(f"Unexpected site link {href!r}")
        if href in rows:
            previous = rows[href]
            previous["keywords"] = clean(f"{previous['keywords']} {title} {keywords}")
            return
        rows[href] = dict(title=clean(title), href=href, kind=kind,
                          description=excerpt(description),
                          keywords=clean(f"{ALIASES.get(href, '')} {keywords}"))

    for t in Cards("tools.html", "td-card").items:
        terms = t["data-search"].replace(t["description"].lower(), "").strip()
        add("Tool", t["href"], t["title"], t["description"], terms)

    for t in templates(read("templates.html")):
        slug, name = t["id"], t["name"]
        short = ACRONYMS.get(slug)
        words = t["family"] + " " + t["keywords"]
        if slug == "df":
            words += " exercise an option determination"
        if t.get("builder"):
            title = f"{short} Builder · {name}" if short else f"{name} · Builder"
            add("Tool", t["builder"]["href"], title, t["summary"], words + " create draft offline")
        title = f"{short} Template · {name}" if short else f"{name} · Template"
        add("Template", "templates.html#" + slug, title, t["summary"], words + " blank example sample download")

    training = read("training-search-index.js").split("window.KTHQ_TRAINING_SEARCH_INDEX", 1)[1]
    index = json.loads(training.split("=", 1)[1].strip().removesuffix(";"))
    if index["version"] != 1 or not index["entries"]:
        raise ValueError("Check training index version and entries")
    for t in index["entries"]:
        # Preserve regulation references without duplicating the entire topic word list.
        cites = re.findall(r"\b\d{1,4}\.\d+(?:-\d+)?\b", t["headings"] + " " + t["description"])
        keywords = " ".join([t["aliases"], *t["tracks"], *dict.fromkeys(cites)])
        add("Training", t["url"], t["title"], t["description"], keywords)
    for t in Cards("customer-education.html", "ce-card").items:
        add("Training", t["href"], t["title"], t["description"], "customer education requiring activity")

    add("Video", "market-research.html#mr-video-title", "Market research walkthrough",
        "Watch how to conduct market research for a government acquisition.", "video")
    for t in Cards("shorts.html", "short-card").items:
        n = int(t["number"].split()[-1])
        aliases = " ".join(abbr for phrase, abbr in [
            ("independent government cost estimate", "IGCE"),
            ("certificate of competency", "COC"),
            ("simplified acquisition threshold", "SAT"),
            ("micro-purchase threshold", "MPT")
        ] if phrase in t["title"].lower())
        add("Video", f"shorts.html#ep{n}", t["title"], f"Shorts {n} · {t['description']}",
            f"KTHQ shorts video episode {n} ep{n} {aliases}")
    for t in Cards("customer-videos.html", "cv-vid").items:
        desc = t.get("description", "")
        if "Also on" in desc:
            desc = "Who can commit the government and how the acquisition team works."
        add("Video", "customer-videos.html#" + t["id"], t["title"], f"Customer {t['number']} · {desc}",
            "customer videos requiring activity")

    site = ET.fromstring(read("sitemap.xml"))
    urls = {el.text.removeprefix("https://kthq.org/") for el in site.findall(".//{*}loc")}
    for kind, pages in PAGES.items():
        for slug, (title, description) in pages.items():
            href = slug if slug.endswith("/") else slug + ".html"
            if href in urls and href not in rows:
                add(kind, href, title, description)
    return list(rows.values())


def render(rows):
    entries = [json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in rows]
    return ("/* Generated by scripts/build-site-search.py. Do not edit by hand. */\n"
            "window.KTHQ_SEARCH_INDEX=[\n" + ",\n".join(entries) + "\n];\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Fail when the generated index is stale.")
    args = parser.parse_args()
    catalog = build()
    script = render(catalog)
    if args.check:
        if not OUTPUT.exists() or read(OUTPUT) != script:
            raise SystemExit("Search catalog is stale. Run python scripts/build-site-search.py")
    else:
        OUTPUT.write_bytes(script.encode("utf-8"))
    print(len(catalog), "resources", dict(Counter(i["kind"] for i in catalog)))
