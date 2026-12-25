from html.parser import HTMLParser
from pathlib import Path
import re
import sys

PAGE = Path("hacker-center.html")
REQUIRED = {"device", "network", "phone", "lab", "scope", "report"}

class PageCheck(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.targets = []
        self.buttons_without_type = []
        self.scripts = []
        self.in_inline_script = False
        self.current_script = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            self.ids.add(attrs["id"])
        if "data-open" in attrs:
            self.targets.append(attrs["data-open"])
        if tag == "button" and attrs.get("type") not in {"button", "submit", "reset"}:
            self.buttons_without_type.append(attrs.get("id", "(button without id)"))
        if tag == "script":
            self.in_inline_script = "src" not in attrs
            self.current_script = []

    def handle_data(self, data):
        if self.in_inline_script:
            self.current_script.append(data)

    def handle_endtag(self, tag):
        if tag == "script" and self.in_inline_script:
            self.scripts.append("".join(self.current_script))
            self.in_inline_script = False

page = PAGE.read_text(encoding="utf-8")
check = PageCheck()
check.feed(page)
missing = REQUIRED - check.ids
if missing:
    sys.exit(f"Missing required sections: {sorted(missing)}")
if any(target not in check.ids for target in check.targets):
    sys.exit("A navigation button points to a missing section")
if check.buttons_without_type:
    sys.exit(f"Buttons need explicit type attributes: {check.buttons_without_type}")
if not check.scripts:
    sys.exit("No inline application script found")
js = "\n".join(check.scripts)
refs = set(re.findall(r'\$\(["\']([^"\']+)["\']\)', js))
missing_refs = refs - check.ids
if missing_refs:
    sys.exit(f"JavaScript references missing elements: {sorted(missing_refs)}")
if re.search(r'\bfetch\s*\(', js):
    sys.exit("Unexpected network fetch found in the local-only Hacker Center")
Path("/tmp/hacker-center-inline.js").write_text(js, encoding="utf-8")
print("Hacker Center HTML smoke checks passed.")

if not {"labInput", "labOutput", "labEscape"}.issubset(check.ids):
    sys.exit("Safe input lab controls are missing")
if not re.search(r'\$\("labOutput"\)\.textContent', js):
    sys.exit("Safe input lab must render user input through textContent")
if not re.search(r'localStorage\.setItem\("joker_hacker_reports"', js):
    sys.exit("Report persistence handler is missing")
if not re.search(r'URL\.createObjectURL', js):
    sys.exit("JSON report export handler is missing")
print("Hacker Center storage/export checks passed.")
