"""
Career Coach MCP server.

Exposes the Career Coach capabilities (JD-vs-resume analysis, skills assessment,
interview-question prep, mock interview) to any MCP-compatible host — Claude
Desktop, Claude Code, etc.

Design: KEYLESS by default. The heavy reasoning is delivered as MCP *prompts*,
which the host's own model (your Claude) executes — so there is no API key to
configure and no per-analysis cost beyond your existing Claude plan. Deterministic
helpers (read a resume, fetch a job posting, save/list analyses, recompute the
match score with real math) are exposed as MCP *tools*.

State lives under ~/.career-coach/ :
    active_resume.txt        the resume most recently loaded
    analyses/<id>.json       saved analysis results
"""
from __future__ import annotations

import json
import os
import re
import sys
from datetime import date
from pathlib import Path
from typing import Any

import httpx
from mcp.server.fastmcp import FastMCP

from .prompts import (
    ANALYSIS_PROMPT,
    INTERVIEW_QUESTIONS_PROMPT,
    MOCK_INTERVIEW_PROMPT,
    SKILLS_PROMPT,
)

mcp = FastMCP("Career Coach")

# ── State directory ───────────────────────────────────────────────────────────

STATE_DIR = Path(os.environ.get("CAREER_COACH_HOME", Path.home() / ".career-coach"))
ANALYSES_DIR = STATE_DIR / "analyses"
RESUME_FILE = STATE_DIR / "active_resume.txt"


def _ensure_dirs() -> None:
    ANALYSES_DIR.mkdir(parents=True, exist_ok=True)


def _new_id() -> str:
    return f"analysis_{os.urandom(4).hex()}"


def _load_active_resume() -> str:
    if RESUME_FILE.exists():
        return RESUME_FILE.read_text(encoding="utf-8")
    return ""


def _all_items(analysis: dict) -> list[dict]:
    return (
        list(analysis.get("responsibilities", []))
        + list(analysis.get("requiredQualifications", []))
        + list(analysis.get("preferredQualifications", []))
    )


def _latest_analysis() -> dict | None:
    _ensure_dirs()
    files = sorted(ANALYSES_DIR.glob("*.json"), key=lambda p: p.stat().st_mtime, reverse=True)
    if not files:
        return None
    return json.loads(files[0].read_text(encoding="utf-8"))


def _resolve_analysis(analysis_json: str) -> dict:
    """Accept an analysis as a JSON string, a saved analysis id, or empty (=> latest)."""
    analysis_json = (analysis_json or "").strip()
    if not analysis_json:
        latest = _latest_analysis()
        if latest is None:
            raise ValueError(
                "No analysis provided and none saved yet. Run analyze_jd_vs_resume "
                "and save_analysis first, or pass the analysis JSON."
            )
        return latest
    # A bare saved id?
    if re.fullmatch(r"analysis_[0-9a-f]+", analysis_json):
        path = ANALYSES_DIR / f"{analysis_json}.json"
        if not path.exists():
            raise ValueError(f"No saved analysis with id '{analysis_json}'.")
        return json.loads(path.read_text(encoding="utf-8"))
    # Otherwise treat as JSON
    return json.loads(analysis_json)


# ── Tools (deterministic, no model call, no API key) ───────────────────────────


@mcp.tool()
def read_resume(path: str) -> str:
    """Read a resume from a local file and store it as the active resume.

    Supports .txt, .md, and (if the optional 'pdf' extra is installed) .pdf.
    Once stored, analyze_jd_vs_resume can use it automatically without re-pasting.
    Returns the extracted resume text.
    """
    _ensure_dirs()
    p = Path(path).expanduser()
    if not p.exists():
        raise ValueError(f"File not found: {p}")

    if p.suffix.lower() == ".pdf":
        try:
            from pypdf import PdfReader
        except ImportError as e:
            raise ValueError(
                "Reading PDFs requires the 'pdf' extra. Install with: "
                "uv tool install 'career-coach-mcp[pdf]' (or pip install pypdf)."
            ) from e
        reader = PdfReader(str(p))
        text = "\n".join(page.extract_text() or "" for page in reader.pages)
    else:
        text = p.read_text(encoding="utf-8", errors="replace")

    text = text.strip()
    RESUME_FILE.write_text(text, encoding="utf-8")
    return text


@mcp.tool()
def save_resume(text: str) -> str:
    """Store raw resume text as the active resume (use when the resume is pasted
    rather than in a file). Returns a confirmation with the character count."""
    _ensure_dirs()
    text = (text or "").strip()
    if not text:
        raise ValueError("Resume text is empty.")
    RESUME_FILE.write_text(text, encoding="utf-8")
    return f"Active resume saved ({len(text)} chars) at {RESUME_FILE}."


@mcp.tool()
def fetch_job_posting(url: str) -> str:
    """Fetch a job-posting URL and return its visible text, cleaned of HTML.

    Best-effort: works well for server-rendered postings (company career pages,
    many ATS pages). JavaScript-heavy sites (e.g. LinkedIn) may return little — in
    that case paste the JD text directly.
    """
    headers = {
        "User-Agent": (
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
            "(KHTML, like Gecko) Chrome/124.0 Safari/537.36"
        )
    }
    resp = httpx.get(url, headers=headers, follow_redirects=True, timeout=30.0)
    resp.raise_for_status()
    html = resp.text

    # Strip script/style, then tags, then collapse whitespace.
    html = re.sub(r"(?is)<(script|style|noscript)[^>]*>.*?</\1>", " ", html)
    text = re.sub(r"(?s)<[^>]+>", " ", html)
    text = re.sub(r"&nbsp;", " ", text)
    text = re.sub(r"&amp;", "&", text)
    text = re.sub(r"&#39;|&rsquo;|&lsquo;", "'", text)
    text = re.sub(r"&quot;|&ldquo;|&rdquo;", '"', text)
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n\s*\n\s*\n+", "\n\n", text)
    text = "\n".join(line.strip() for line in text.splitlines())
    text = text.strip()

    if len(text) < 200:
        return (
            f"[Warning] Only {len(text)} chars of text were extracted from {url}. "
            "This page is likely JavaScript-rendered; paste the job description "
            "directly instead.\n\n" + text
        )
    return text


@mcp.tool()
def save_analysis(analysis: dict) -> dict:
    """Persist an analysis result (the JSON produced by the analyze prompt) so it
    can be listed and reused later. Assigns an id if missing. Returns {id, path}."""
    _ensure_dirs()
    if not isinstance(analysis, dict) or "metadata" not in analysis:
        raise ValueError("Expected an analysis object with a 'metadata' field.")
    aid = analysis.get("id")
    if not aid or aid == "auto":
        aid = _new_id()
        analysis["id"] = aid
    path = ANALYSES_DIR / f"{aid}.json"
    path.write_text(json.dumps(analysis, indent=2, ensure_ascii=False), encoding="utf-8")
    return {"id": aid, "path": str(path)}


@mcp.tool()
def list_analyses() -> list[dict]:
    """List saved analyses with their id, job title, company, overall score and date,
    most recent first."""
    _ensure_dirs()
    out: list[dict] = []
    for p in sorted(ANALYSES_DIR.glob("*.json"), key=lambda p: p.stat().st_mtime, reverse=True):
        try:
            a = json.loads(p.read_text(encoding="utf-8"))
        except json.JSONDecodeError:
            continue
        m = a.get("metadata", {})
        out.append(
            {
                "id": a.get("id", p.stem),
                "jobTitle": m.get("jobTitle"),
                "company": m.get("company"),
                "candidateName": m.get("candidateName"),
                "overallScore": m.get("overallScore"),
                "analysisDate": m.get("analysisDate"),
            }
        )
    return out


@mcp.tool()
def get_analysis(analysis_id: str) -> dict:
    """Retrieve a previously saved analysis by its id."""
    _ensure_dirs()
    path = ANALYSES_DIR / f"{analysis_id}.json"
    if not path.exists():
        raise ValueError(f"No saved analysis with id '{analysis_id}'.")
    return json.loads(path.read_text(encoding="utf-8"))


@mcp.tool()
def compute_match_score(analysis: dict) -> dict:
    """Independently recompute the match score from the per-item matchScores using
    real arithmetic (the model self-reports an overallScore; this validates it).

    Returns an overall 0-100 score, a per-section breakdown, the gap count, and the
    difference vs. the model's self-reported overallScore.
    """
    sections = {
        "responsibilities": analysis.get("responsibilities", []),
        "requiredQualifications": analysis.get("requiredQualifications", []),
        "preferredQualifications": analysis.get("preferredQualifications", []),
    }

    def section_stats(items: list[dict]) -> dict:
        scores = [i.get("matchScore") for i in items if isinstance(i.get("matchScore"), (int, float))]
        if not scores:
            return {"count": 0, "avgScore5": None, "score100": None, "gaps": 0}
        avg5 = sum(scores) / len(scores)
        return {
            "count": len(scores),
            "avgScore5": round(avg5, 2),
            "score100": round(avg5 / 5 * 100),
            "gaps": sum(1 for s in scores if s <= 2),
        }

    breakdown = {name: section_stats(items) for name, items in sections.items()}

    all_scores = [
        i.get("matchScore")
        for i in _all_items(analysis)
        if isinstance(i.get("matchScore"), (int, float))
    ]
    if not all_scores:
        raise ValueError("No matchScore values found in the analysis items.")
    avg5 = sum(all_scores) / len(all_scores)
    computed = round(avg5 / 5 * 100)

    if avg5 >= 4.5:
        level = "exceptional"
    elif avg5 >= 3.5:
        level = "strong"
    elif avg5 >= 2.5:
        level = "partial"
    else:
        level = "weak"

    reported = analysis.get("metadata", {}).get("overallScore")
    return {
        "computedOverallScore": computed,
        "computedMatchLevel": level,
        "itemsScored": len(all_scores),
        "totalGaps": sum(1 for s in all_scores if s <= 2),
        "sectionBreakdown": breakdown,
        "modelReportedScore": reported,
        "delta": (computed - reported) if isinstance(reported, (int, float)) else None,
    }


# ── Prompts (reasoning, executed by the host's own model — no API key) ─────────


@mcp.prompt(title="Analyze JD vs. Resume")
def analyze_jd_vs_resume(
    job_description: str,
    candidate_name: str = "Candidate",
    resume_text: str = "",
) -> str:
    """Produce a structured JD-vs-resume match analysis (overall score, per-item
    scores, resume examples and talking points). If resume_text is omitted, the
    active resume (loaded via read_resume/save_resume) is used."""
    resume = (resume_text or "").strip() or _load_active_resume()
    if not resume:
        resume = "[No resume on file — ask the user to provide their resume, or call read_resume/save_resume first.]"
    return ANALYSIS_PROMPT.format(
        candidate_name=candidate_name,
        job_description=job_description,
        resume_text=resume,
    )


@mcp.prompt(title="Interview Questions to Ask")
def interview_questions(analysis_json: str = "") -> str:
    """Generate thoughtful, role-specific questions the candidate should ask the
    interviewer. Pass an analysis JSON or saved id; empty uses the latest saved one."""
    a = _resolve_analysis(analysis_json)
    meta = a.get("metadata", {})
    resp_summary = "\n".join(f"- {i.get('title','')}" for i in a.get("responsibilities", [])[:12])
    return INTERVIEW_QUESTIONS_PROMPT.format(
        candidate_name=meta.get("candidateName", "Candidate"),
        job_title=meta.get("jobTitle", "the role"),
        company=meta.get("company", "the company"),
        executive_summary=meta.get("executiveSummary", ""),
        overall_score=meta.get("overallScore", "?"),
        overall_match_level=meta.get("overallMatchLevel", "unknown"),
        responsibilities=resp_summary,
    )


@mcp.prompt(title="Skills Assessment")
def skills_assessment(analysis_json: str = "") -> str:
    """Derive a categorized skills assessment (with gaps) from an analysis. Pass an
    analysis JSON or saved id; empty uses the latest saved one."""
    a = _resolve_analysis(analysis_json)
    meta = a.get("metadata", {})
    items = _all_items(a)
    jd_reqs = "\n".join(f"- {i.get('title','')}: {i.get('description','')[:120]}" for i in items)
    evidence = "\n".join(
        f"- [{i.get('matchScore','?')}/5] {i.get('title','')}: "
        f"{'; '.join(i.get('resumeExamples', [])[:2])}"
        for i in items
    )
    return SKILLS_PROMPT.format(
        job_title=meta.get("jobTitle", "the role"),
        company=meta.get("company", "the company"),
        candidate_name=meta.get("candidateName", "Candidate"),
        jd_reqs=jd_reqs,
        evidence=evidence,
    )


@mcp.prompt(title="Start Mock Interview")
def mock_interview(analysis_json: str = "") -> str:
    """Kick off an interactive mock interview where the model plays the hiring
    manager and gives feedback after each answer. Pass an analysis JSON or saved id;
    empty uses the latest saved one."""
    a = _resolve_analysis(analysis_json)
    meta = a.get("metadata", {})
    items = _all_items(a)
    # Prioritize areas where the candidate is weaker, plus a couple of strengths.
    weak = [i for i in items if isinstance(i.get("matchScore"), (int, float)) and i["matchScore"] <= 3]
    focus = (weak or items)[:8]
    focus_areas = "\n".join(
        f"- {i.get('title','')} (match {i.get('matchScore','?')}/5)" for i in focus
    )
    return MOCK_INTERVIEW_PROMPT.format(
        candidate_name=meta.get("candidateName", "the candidate"),
        job_title=meta.get("jobTitle", "the role"),
        company=meta.get("company", "the company"),
        executive_summary=meta.get("executiveSummary", ""),
        overall_score=meta.get("overallScore", "?"),
        overall_match_level=meta.get("overallMatchLevel", "unknown"),
        focus_areas=focus_areas,
    )


def main() -> None:
    """Console-script entry point. Runs the server over stdio."""
    mcp.run()


if __name__ == "__main__":
    main()
