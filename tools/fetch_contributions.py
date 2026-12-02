#!/usr/bin/env python3
"""Fetch real GitHub contribution calendar for @Suturobery via GitHub GraphQL API
and write data/contributions.json for the portfolio contribution graph.

Works both locally (via `gh api graphql`) and inside GitHub Actions (via GITHUB_TOKEN).
"""
import json
import os
import subprocess
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

USERNAME = os.environ.get("GITHUB_USERNAME", "Suturobery")
CURRENT_YEAR = max(2026, datetime.now(timezone.utc).year)
YEARS = list(range(CURRENT_YEAR, 2023, -1))
LEVEL_MAP = {
    "NONE": 0,
    "FIRST_QUARTILE": 1,
    "SECOND_QUARTILE": 2,
    "THIRD_QUARTILE": 3,
    "FOURTH_QUARTILE": 4,
}

QUERY = """
query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            weekday
            contributionCount
            contributionLevel
          }
        }
      }
    }
  }
}
"""


def run_graphql(variables: dict) -> dict:
    token = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
    if token:
        body = json.dumps({"query": QUERY, "variables": variables}).encode("utf-8")
        req = urllib.request.Request(
            "https://api.github.com/graphql",
            data=body,
            headers={
                "Authorization": f"Bearer {token}",
                "Content-Type": "application/json",
                "User-Agent": "jay-delgado-portfolio-updater",
            },
        )
        with urllib.request.urlopen(req, timeout=20) as resp:
            return json.loads(resp.read().decode("utf-8"))

    cmd = ["gh", "api", "graphql", "-f", f"query={QUERY}"]
    for k, v in variables.items():
        cmd += ["-f", f"{k}={v}"]
    res = subprocess.run(cmd, capture_output=True, text=True, check=True)
    return json.loads(res.stdout)


def fetch_year(year: int) -> dict:
    payload = run_graphql(
        {
            "login": USERNAME,
            "from": f"{year}-01-01T00:00:00Z",
            "to": f"{year}-12-31T23:59:59Z",
        }
    )
    cal = payload["data"]["user"]["contributionsCollection"]["contributionCalendar"]
    weeks = []
    for week in cal["weeks"]:
        weeks.append(
            [
                {
                    "date": d["date"],
                    "weekday": d["weekday"],
                    "count": d["contributionCount"],
                    "level": LEVEL_MAP.get(d["contributionLevel"], 0),
                }
                for d in week["contributionDays"]
            ]
        )
    return {
        "total": cal["totalContributions"],
        "weeks": weeks,
    }


def main() -> None:
    repo_root = Path(__file__).resolve().parent.parent
    out_path = repo_root / "data" / "contributions.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)

    years_data = {}
    for year in YEARS:
        years_data[str(year)] = fetch_year(year)
        print(f"{year}: {years_data[str(year)]['total']} contributions ({len(years_data[str(year)]['weeks'])} weeks)")

    if out_path.exists():
        try:
            existing = json.loads(out_path.read_text(encoding="utf-8"))
            if existing.get("username") == USERNAME and existing.get("years") == years_data:
                print("No contribution changes detected; keeping existing data/contributions.json")
                return
        except (OSError, json.JSONDecodeError):
            pass

    result = {
        "username": USERNAME,
        "updatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "years": years_data,
    }
    out_path.write_text(json.dumps(result, separators=(",", ":")), encoding="utf-8")
    print(f"Wrote {out_path} ({out_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
