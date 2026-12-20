"""Render the top twelve selected languages by bytes across owned public and private non-forks."""
from collections import Counter
from pathlib import Path
from subprocess import check_output
from xml.sax.saxutils import escape
import json
import os

QUERY = """
query($login: String!, $endCursor: String) {
  user(login: $login) {
    repositories(first: 50, after: $endCursor,
                 isFork: false, ownerAffiliations: OWNER) {
      pageInfo { hasNextPage endCursor }
      nodes { isPrivate languages(first: 100) { edges { size node { name } } } }
    }
  }
}
"""
EXCLUDE = {"Jupyter Notebook", "HTML", "CSS", "TeX", "Makefile", "Dockerfile",
           "Jinja", "Go Template"}
COLORS = ["#65b5ff", "#ff8968", "#ffdb73", "#ef9d58", "#baa5ff", "#f4eb83",
          "#71e3c8", "#88c7ff", "#ef9ee1", "#a3dc88", "#faaf83", "#aeaffe"]


def fetch_languages():
    owner = os.environ.get("GITHUB_REPOSITORY_OWNER", "ryana79")
    pages = json.loads(check_output([
        "gh", "api", "graphql", "--paginate", "--slurp",
        "-f", f"login={owner}", "-f", f"query={QUERY}",
    ]))
    # Publish aggregate percentages only. Never request repository names or files.
    counts = Counter()
    visibility = set()
    for page in pages:
        for repo in page["data"]["user"]["repositories"]["nodes"]:
            visibility.add(repo["isPrivate"])
            for edge in repo["languages"]["edges"]:
                name = edge["node"]["name"]
                if name not in EXCLUDE:
                    counts[name] += edge["size"]
    if visibility != {False, True}:
        return None
    if not counts:
        raise ValueError("No language data returned")
    return sorted(counts.items(), key=lambda item: (-item[1], item[0]))[:12]


def render(rows):
    total = sum(size for _, size in rows)
    description = ", ".join(f"{escape(name)} {size/total:.1%}" for name, size in rows)
    svg = [f"""<svg xmlns="http://www.w3.org/2000/svg" width="900" height="306" viewBox="0 0 900 306" role="img" aria-labelledby="title desc">
<title id="title">Languages in public and private repositories</title>
<desc id="desc">Share of code bytes among selected languages. {description}</desc>
<defs><linearGradient id="sky" x2="1" y2=".5"><stop stop-color="#10192f"/><stop offset="1" stop-color="#231e42"/></linearGradient></defs>
<rect width="900" height="306" rx="18" fill="url(#sky)"/>
<g font-family="Arial,sans-serif" fill="#f3f6ff">
<text x="30" y="44" font-size="25" font-weight="bold">Languages</text>
<text x="870" y="43" font-size="17" fill="#cbd1ee" text-anchor="end">Public + private repositories · selected languages by code size</text>"""]
    x = 30
    for i, (name, size) in enumerate(rows):
        color = COLORS[i]
        width = size / total * (840 - 3 * (len(rows) - 1))
        left = 30 + i // 4 * 286
        y = 126 + i % 4 * 46
        font = min(20, 270 / len(name))
        svg.extend([
            f'<rect x="{x:.2f}" y="67" width="{width:.2f}" height="17" rx="{min(width/2,4):.1f}" fill="{color}"/>',
            f'<circle cx="{left+6}" cy="{y-6}" r="6" fill="{color}"/>',
            f'<text x="{left+23}" y="{y}" font-size="{font:g}">{escape(name)}</text>',
            f'<text x="{left+264}" y="{y}" text-anchor="end" font-size="19" fill="#cbd1ee">{size/total:.1%}</text>',
        ])
        x += width + 3
    return "\n".join(svg + ["</g></svg>", ""])


if __name__ == "__main__":
    rows = fetch_languages()
    if rows:
        chart = render(rows)
    elif os.environ.get("GITHUB_ACTIONS") == "true":
        # A repository-scoped token cannot see private siblings. Preserve the
        # combined chart generated locally with an authenticated GitHub CLI.
        chart = check_output([
            "gh", "api", f"repos/{os.environ['GITHUB_REPOSITORY']}/contents/profile/languages.svg?ref=main",
            "-H", "Accept: application/vnd.github.raw+json",
        ], text=True)
    else:
        raise SystemExit("Sign in with gh using read access to both public and private repositories")
    Path("profile/languages.svg").write_text(chart, encoding="utf-8")
