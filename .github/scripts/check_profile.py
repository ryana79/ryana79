"""Check locally referenced graphics and the public profile destinations."""
from pathlib import Path
from xml.etree import ElementTree
import re

readme = Path("README.md").read_text()
for name in re.findall(r"profile/[a-zA-Z0-9-]+[.]svg", readme):
    ElementTree.parse(name)
for destination in [
    "profile/skyline.svg", "profile/languages.svg", "profile/courses.svg",
    "profile/portfolio.svg", "profile/email.svg", "profile/linkedin.svg",
    "github-contribution-grid-snake-dark.svg",
    "github-contribution-grid-snake.svg", "github-profile-summary-cards",
    "https://ryanamir.online/", "https://inferenceops.pages.dev/",
    "https://platformcontrolroom.com/", "https://ryanamir.online/lab/cloudpulse/",
    "https://github.com/ryana79/coursework-portfolio",
]:
    if destination not in readme:
        raise SystemExit(f"Missing profile reference: {destination}")
