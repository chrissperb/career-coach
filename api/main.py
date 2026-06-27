"""
Career Coach API — proxies requests through the claude CLI using your
Claude Code OAuth session. No separate API key required for local dev.

Run with: uvicorn main:app --reload
"""
import asyncio
import json
import logging
import os
import re
import shutil
import time
from typing import Optional
from urllib.parse import urlparse, unquote

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

app = FastAPI(title="Career Coach API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Observability ────────────────────────────────────────────────────────────
# Per-request latency/status logging. Distributed tracing (Datadog APM) is layered
# on by running uvicorn under `ddtrace-run` (see start.sh), which auto-instruments
# FastAPI — no code change needed beyond this structured log line.
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
logger = logging.getLogger("career_coach")


@app.middleware("http")
async def log_requests(request, call_next):
    start = time.perf_counter()
    try:
        response = await call_next(request)
    except Exception:
        ms = (time.perf_counter() - start) * 1000
        logger.exception("request_failed path=%s ms=%.1f", request.url.path, ms)
        raise
    ms = (time.perf_counter() - start) * 1000
    logger.info("request path=%s status=%s ms=%.1f", request.url.path, response.status_code, ms)
    return response

CLAUDE_BIN = shutil.which("claude") or "claude"

# ── Shared subprocess helpers ────────────────────────────────────────────────

BASE_FLAGS = [
    "--no-session-persistence",
    "--tools", "",          # disable all tools — pure generation only
]

async def run_claude(prompt: str, system_prompt: str = "") -> str:
    """Run claude -p and return the full text result."""
    cmd = [CLAUDE_BIN, "-p", "--output-format", "json"] + BASE_FLAGS
    if system_prompt:
        cmd += ["--system-prompt", system_prompt]

    proc = await asyncio.create_subprocess_exec(
        *cmd,
        stdin=asyncio.subprocess.PIPE,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )
    stdout, stderr = await proc.communicate(input=prompt.encode())
    if proc.returncode != 0:
        raise RuntimeError(stderr.decode().strip() or "claude CLI returned non-zero exit code")

    data = json.loads(stdout.decode())
    if data.get("is_error"):
        raise RuntimeError(data.get("result", "Unknown error from claude CLI"))
    return data["result"]


async def stream_claude(prompt: str, system_prompt: str = ""):
    """Stream text from claude -p via stream-json, yielding raw text chunks."""
    cmd = (
        [CLAUDE_BIN, "-p", "--output-format", "stream-json", "--verbose"]
        + BASE_FLAGS
    )
    if system_prompt:
        cmd += ["--system-prompt", system_prompt]

    proc = await asyncio.create_subprocess_exec(
        *cmd,
        stdin=asyncio.subprocess.PIPE,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )
    proc.stdin.write(prompt.encode())
    await proc.stdin.drain()
    proc.stdin.close()

    async for raw in proc.stdout:
        line = raw.decode().strip()
        if not line:
            continue
        try:
            event = json.loads(line)
        except json.JSONDecodeError:
            continue
        if event.get("type") == "assistant":
            for block in event.get("message", {}).get("content", []):
                if isinstance(block, dict) and block.get("type") == "text":
                    yield block["text"]

    await proc.wait()

# ── Conversation encoding (multi-turn → single prompt) ───────────────────────

def encode_conversation(messages: list) -> str:
    if len(messages) == 1:
        return messages[0].content

    history = []
    for msg in messages[:-1]:
        label = "User" if msg.role == "user" else "Assistant"
        history.append(f"{label}: {msg.content}")

    latest = messages[-1].content
    return (
        "\n\n".join(history)
        + f"\n\n---\nConversation history above. Latest user message:\n\n{latest}"
        + "\n\nRespond as the assistant, continuing naturally from the conversation."
    )

# ── Analysis prompt ───────────────────────────────────────────────────────────

ANALYSIS_PROMPT = """\
You are an expert career coach and talent analyst. Analyze the job description \
against the candidate's resume and return a detailed JSON assessment.

CANDIDATE: {candidate_name}

JOB DESCRIPTION:
{job_description}

RESUME:
{resume_text}

Return ONLY valid JSON matching this exact structure:
{{
  "id": "auto",
  "metadata": {{
    "jobTitle": "<title>", "company": "<company>", "jobNumber": "",
    "location": "<location>", "worksite": "<worksite>", "postedDate": "",
    "candidateName": "{candidate_name}",
    "analysisDate": "<today YYYY-MM-DD>",
    "overallScore": <0-100>, "overallMatchLevel": "<exceptional|strong|partial|weak>",
    "executiveSummary": "<2-3 sentence summary>"
  }},
  "responsibilities": [{{
    "id": "r1", "title": "<short title>", "description": "<full JD text>",
    "matchScore": <1-5>, "matchLevel": "<exceptional|strong|partial|limited|gap>",
    "resumeExamples": ["<specific example>"],
    "talkingPoints": ["<interview tip>"],
    "notes": "", "userMatchScore": null
  }}],
  "requiredQualifications": [ <same structure, id "rq1"...> ],
  "preferredQualifications": [ <same structure, id "pq1"...> ]
}}

Scoring: 5=exceptional, 4=strong, 3=partial, 2=limited, 1=gap.
2-3 resume examples and 2-3 interview tips per item. Return ONLY the JSON.\
"""

# ── Interviewer-questions prompt ──────────────────────────────────────────────

INTERVIEW_QUESTIONS_PROMPT = """\
You are an executive interview coach prepping {candidate_name} for an interview for \
the role of {job_title} at {company}. At the end of an interview the candidate gets to \
ask their own questions. Generate the questions {candidate_name} should ASK the \
interviewer — but make every question grow out of how THIS candidate matches THIS \
specific role, so the set looks nothing like the questions you'd write for any other job.

Overall match: {overall_score}/100 ({overall_match_level}).
The role in one line: {executive_summary}

Here is the candidate's per-item match, split the same three ways the Job Match scoring \
does. Anchor questions in these EXACT items by name — never fall back to generic \
interview themes.

STRENGTHS — strong match; let the candidate showcase depth and judgment here:
{strengths}

GROWTH — solid but a stretch; ramping up, what good looks like, who to learn from:
{growth}

GAPS — weaker match; proactively surface expectations and what support exists, \
signaling self-awareness rather than insecurity:
{gaps}

Write the questions in three segments, each tagged with its category:
- "Strengths" (~3-4): questions that open the door for the candidate to demonstrate one \
  of the strength items above, or probe how the team puts that strength to work.
- "Growth" (~3-4): questions about ramping into the growth items — what success looks \
  like in the first 6-12 months, who the high performers are to learn from, how the team \
  supports getting there.
- "Gaps" (~2-3): questions that name a gap area and ask how the team onboards, trains, or \
  sets expectations there — showing the candidate is already thinking about closing it.

Weight the set to the candidate's profile: a high overall match leans into Strengths and \
Growth; a lower match needs more Gaps questions. Skip a segment only if it genuinely has \
no items. 9-12 questions total. Phrase every question in the first person, referencing the \
specific item by name, the natural way a thoughtful senior candidate would say it out \
loud — no generic filler.

Also tag each question with the single best-fit "topic" — what the question is really about:
- "Success & Impact" — what success and impact look like (first 6-12 months), the bar, and \
  who the high performers are to learn from.
- "Role & Environment" — the industry, customers, and day-to-day delivery environment.
- "Team & Culture" — who they report to, the skip-level leader, team dynamics, and culture.
- "Role-Specific" — sharp specifics unique to this JD that don't fit the three above.

Return ONLY valid JSON matching this exact structure:
{{
  "questions": [
    {{
      "category": "<Strengths|Growth|Gaps>",
      "topic": "<Success & Impact|Role & Environment|Team & Culture|Role-Specific>",
      "question": "<the question, first person, names the specific item>",
      "why": "<one short sentence: what this surfaces or signals>"
    }}
  ]
}}
Return ONLY the JSON.\
"""

# ── Request models ────────────────────────────────────────────────────────────

class AnalyzeRequest(BaseModel):
    job_description: str
    resume_text: str
    candidate_name: Optional[str] = "Candidate"
    lang: Optional[str] = "en"

class SkillsMatchRequest(BaseModel):
    analysis: dict
    lang: Optional[str] = "en"


class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    messages: list[ChatMessage]
    system_prompt: str

# ── Endpoints ─────────────────────────────────────────────────────────────────

_BROWSER_HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
}

def _smartrecruiters_api_url(url: str) -> Optional[str]:
    """Convert a SmartRecruiters job URL to its public API equivalent."""
    # https://jobs.smartrecruiters.com/{Company}/{jobId}-{slug}
    m = re.match(r"https?://jobs\.smartrecruiters\.com/([^/]+)/(\d+)", url)
    if m:
        return f"https://api.smartrecruiters.com/v1/companies/{m.group(1)}/postings/{m.group(2)}"
    return None

def _smartrecruiters_to_text(data: dict) -> str:
    """Convert SmartRecruiters API JSON to plain text."""
    meta = data.get("metadata") or {}
    sections = (data.get("jobAd") or {}).get("sections") or {}
    parts = [
        f"{data.get('name', '')} — {(data.get('company') or {}).get('name', '')}",
        f"Location: {(data.get('location') or {}).get('fullLocation', '')}",
    ]
    for key in ("companyDescription", "jobDescription", "qualifications", "additionalInformation"):
        sec = sections.get(key) or {}
        title = sec.get("title", key)
        text = re.sub(r"<[^>]+>", " ", sec.get("text", ""))
        text = re.sub(r"\s+", " ", text).strip()
        if text:
            parts.append(f"\n{title}\n{text}")
    return "\n".join(parts)

def _html_to_text(html: str) -> str:
    from html.parser import HTMLParser
    class _P(HTMLParser):
        def __init__(self):
            super().__init__()
            self.skip = False
            self.chunks = []
        def handle_starttag(self, tag, attrs):
            if tag in ("script", "style", "nav", "footer", "header", "aside", "noscript", "iframe", "svg"):
                self.skip = True
        def handle_endtag(self, tag):
            if tag in ("script", "style", "nav", "footer", "header", "aside", "noscript", "iframe", "svg"):
                self.skip = False
        def handle_data(self, data):
            if not self.skip:
                self.chunks.append(data)
    p = _P()
    p.feed(html)
    text = " ".join(p.chunks)
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def _jsonld_jobposting(html: str) -> Optional[str]:
    """Pull a JobPosting out of any embedded JSON-LD. Most ATS career pages
    (iCIMS, Greenhouse, Workday, etc.) render the body via JavaScript but still
    ship a complete <script type="application/ld+json"> JobPosting, so this
    recovers the real description when the visible HTML is just page chrome.
    Returns clean text, or None if no substantive posting is found."""
    from html import unescape

    def find_posting(node):
        if isinstance(node, dict):
            types = node.get("@type")
            types = types if isinstance(types, list) else [types]
            if "JobPosting" in types:
                return node
            for v in node.values():
                hit = find_posting(v)
                if hit:
                    return hit
        elif isinstance(node, list):
            for v in node:
                hit = find_posting(v)
                if hit:
                    return hit
        return None

    blocks = re.findall(
        r'<script[^>]*type=["\']application/ld\+json["\'][^>]*>(.*?)</script>',
        html, re.S | re.I,
    )
    for block in blocks:
        try:
            posting = find_posting(json.loads(block.strip()))
        except (json.JSONDecodeError, ValueError):
            continue
        if not posting:
            continue
        desc = re.sub(r"<[^>]+>", " ", unescape(posting.get("description") or ""))
        desc = re.sub(r"[ \t]+", " ", desc)
        desc = re.sub(r"\n{3,}", "\n\n", desc).strip()
        if len(desc) < 200:          # too thin to trust — fall back to HTML scrape
            continue
        org = posting.get("hiringOrganization")
        company = org.get("name") if isinstance(org, dict) else org
        header = [
            f"Job Title: {posting['title']}" if posting.get("title") else "",
            f"Company: {company}" if company else "",
        ]
        return "\n".join(h for h in header if h) + ("\n\n" if any(header) else "") + desc
    return None


class FetchURLRequest(BaseModel):
    url: str

_BLOCKED_HOSTS = {
    "linkedin.com": (
        "LinkedIn blocks all automated access. To use your profile: "
        "go to your LinkedIn profile → More → Save to PDF, then upload that PDF here."
    ),
    "www.linkedin.com": (
        "LinkedIn blocks all automated access. To use your profile: "
        "go to your LinkedIn profile → More → Save to PDF, then upload that PDF here."
    ),
}

@app.post("/api/fetch-url")
async def fetch_url(request: FetchURLRequest):
    url = request.url.strip()
    if not url.startswith(("http://", "https://")):
        raise HTTPException(status_code=400, detail="URL must start with http:// or https://")

    hostname = urlparse(url).hostname or ""
    if hostname in _BLOCKED_HOSTS:
        raise HTTPException(status_code=422, detail=_BLOCKED_HOSTS[hostname])

    # SmartRecruiters: use their public JSON API — bypasses Cloudflare entirely
    sr_api = _smartrecruiters_api_url(url)
    if sr_api:
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.get(sr_api, headers={"Accept": "application/json"})
        if resp.status_code != 200:
            raise HTTPException(status_code=502, detail=f"SmartRecruiters API returned {resp.status_code}")
        text = _smartrecruiters_to_text(resp.json())
        return {"text": text, "chars": len(text), "source": "smartrecruiters_api"}

    # Generic fallback: fetch with browser-like headers
    async with httpx.AsyncClient(timeout=20, follow_redirects=True) as client:
        try:
            resp = await client.get(url, headers=_BROWSER_HEADERS)
        except httpx.TimeoutException:
            raise HTTPException(status_code=504, detail="Request timed out — the page took too long to respond.")
        except httpx.RequestError as e:
            raise HTTPException(status_code=502, detail=f"Failed to reach {urlparse(url).hostname}: {e}")

    if resp.status_code != 200:
        raise HTTPException(status_code=502, detail=f"Page returned HTTP {resp.status_code}")

    # Prefer a structured JobPosting (JSON-LD) when present — it survives
    # JS-rendered pages whose visible HTML is only navigation/footer chrome.
    jobposting = _jsonld_jobposting(resp.text)
    if jobposting:
        return {"text": jobposting, "chars": len(jobposting), "source": "jsonld"}

    text = _html_to_text(resp.text)
    if len(text) < 80:
        raise HTTPException(
            status_code=422,
            detail="Very little text found — the page may require login, render via JavaScript, or block scrapers. Try pasting the text directly."
        )
    return {"text": text, "chars": len(text), "source": "html"}


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "auth": "claude_code_oauth",
        "claude_bin": CLAUDE_BIN,
    }

# ── Robust JSON extraction from model output ─────────────────────────────────
# Models occasionally wrap JSON in a ```json fence, add // comments or trailing
# commas, or emit a stray "{" in a preamble before the real object. A greedy
# {.*} + json.loads breaks on all of these, so parse defensively.

def _strip_fences(text: str) -> str:
    fence = re.search(r"```(?:json)?\s*([\s\S]*?)```", text)
    return fence.group(1) if fence else text

def _strip_comments(s: str) -> str:
    out, i, n, in_str, quote = [], 0, len(s), False, ""
    while i < n:
        c = s[i]
        if in_str:
            out.append(c)
            if c == "\\" and i + 1 < n:
                out.append(s[i + 1]); i += 2; continue
            if c == quote:
                in_str = False
            i += 1; continue
        if c == '"':
            in_str = True; quote = c; out.append(c); i += 1; continue
        if c == "/" and i + 1 < n and s[i + 1] == "/":
            while i < n and s[i] != "\n":
                i += 1
            continue
        if c == "/" and i + 1 < n and s[i + 1] == "*":
            i += 2
            while i + 1 < n and not (s[i] == "*" and s[i + 1] == "/"):
                i += 1
            i += 2; continue
        out.append(c); i += 1
    return "".join(out)

def _remove_trailing_commas(s: str) -> str:
    return re.sub(r",(\s*[}\]])", r"\1", s)

def _balanced_from(s: str, start: int):
    depth, in_str, quote, i = 0, False, "", start
    while i < len(s):
        c = s[i]
        if in_str:
            if c == "\\":
                i += 2; continue
            if c == quote:
                in_str = False
        else:
            if c == '"':
                in_str = True; quote = c
            elif c in "{[":
                depth += 1
            elif c in "}]":
                depth -= 1
                if depth == 0:
                    return s[start:i + 1]
        i += 1
    return None

def parse_model_json(text: str):
    """Return the largest parseable JSON object/array in `text`, or None."""
    best, best_len = None, -1
    for source in (_strip_fences(text), text):
        for start, ch in enumerate(source):
            if ch not in "{[":
                continue
            block = _balanced_from(source, start)
            if not block or len(block) < 2:
                continue
            for attempt in (block, _remove_trailing_commas(_strip_comments(block))):
                try:
                    val = json.loads(attempt)
                except json.JSONDecodeError:
                    continue
                if isinstance(val, (dict, list)) and len(attempt) > best_len:
                    best, best_len = val, len(attempt)
                break
        if best is not None:
            break
    return best


@app.post("/api/analyze")
async def analyze(request: AnalyzeRequest):
    prompt = ANALYSIS_PROMPT.format(
        candidate_name=request.candidate_name,
        job_description=request.job_description,
        resume_text=request.resume_text,
    )
    if request.lang == "pt":
        prompt += (
            "\n\nIMPORTANT — LANGUAGE: Write every human-readable text value in "
            "Brazilian Portuguese (pt-BR). Keep all JSON keys and enum values "
            "(matchLevel, overallMatchLevel, category) EXACTLY in English."
        )
    try:
        text = await run_claude(prompt)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    result = parse_model_json(text)
    if not isinstance(result, dict):
        if "{" not in text:
            # No JSON attempted — the model returned prose, almost always because
            # the JD or resume had no usable content (e.g. a URL that scraped to
            # page chrome).
            raise HTTPException(
                status_code=422,
                detail="Couldn't read a usable job description or resume. If you used a link, the page may render via JavaScript or block scrapers — open it and save it as a PDF, then upload that instead.",
            )
        raise HTTPException(status_code=502, detail="The model's response couldn't be read as JSON. Please try again.")

    result["id"] = f"analysis_{os.urandom(4).hex()}"
    return result

@app.post("/api/skills-match")
async def skills_match(request: SkillsMatchRequest):
    a = request.analysis
    meta = a.get("metadata", {})
    all_items = (
        a.get("responsibilities", []) +
        a.get("requiredQualifications", []) +
        a.get("preferredQualifications", [])
    )
    jd_reqs = "\n".join(f"- {i['title']}: {i['description'][:120]}" for i in all_items)
    evidence  = "\n".join(
        f"- [{i['matchScore']}/5] {i['title']}: {'; '.join(i.get('resumeExamples', [])[:2])}"
        for i in all_items
    )
    candidate_name = meta.get("candidateName", "Candidate")
    prompt = f"""You are a career analyst. Based on the job requirements and the candidate's demonstrated experience, produce a skills assessment.

JOB: {meta.get('jobTitle')} at {meta.get('company')}
CANDIDATE: {candidate_name}

JD REQUIREMENTS:
{jd_reqs}

CANDIDATE EVIDENCE (resume examples with match scores from analysis):
{evidence}

Infer the candidate's skills from their resume evidence above. Also flag any JD-required skills that have no evidence (mark as gaps).

Return ONLY valid JSON:
{{
  "skills": [
    {{
      "name": "<concise skill name>",
      "category": "<Technical|Domain|Process|Leadership|Certification>",
      "matchLevel": "<exceptional|strong|partial|gap>",
      "matchScore": <1-5>,
      "candidateEvidence": "<one sentence drawn from the evidence above>",
      "jdRequirement": "<which JD requirement this maps to>"
    }}
  ]
}}

Order each category: exceptional → strong → partial → gap.
Return ONLY the JSON."""

    try:
        text = await run_claude(prompt)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    result = parse_model_json(text)
    if result is None:
        raise HTTPException(status_code=502, detail="The model did not return a valid result. Please try again.")
    return result


@app.post("/api/interview-questions")
async def interview_questions(request: SkillsMatchRequest):
    """Generate thoughtful questions the candidate can ask the interviewer,
    tailored to this specific job description and the candidate's match."""
    a = request.analysis
    meta = a.get("metadata", {})
    candidate_name = meta.get("candidateName", "Candidate")

    # Split into the same three score bands the Job Match uses so questions are
    # anchored to THIS candidate-vs-role fit rather than generic interview themes.
    items = []
    for key in ("responsibilities", "requiredQualifications", "preferredQualifications"):
        for i in a.get(key, []) or []:
            title = (i.get("title") or "").strip()
            score = i.get("userMatchScore", i.get("matchScore"))
            if title and score is not None:
                items.append({"title": title, "score": score})

    def fmt(rows):
        return "\n".join(f"- {r['title']}" for r in rows) if rows else "- (none stood out here)"

    strengths = fmt(sorted([i for i in items if i["score"] >= 4], key=lambda r: -r["score"])[:6])
    growth = fmt([i for i in items if i["score"] == 3][:5])
    gaps = fmt(sorted([i for i in items if i["score"] <= 2], key=lambda r: r["score"])[:6])

    prompt = INTERVIEW_QUESTIONS_PROMPT.format(
        candidate_name=candidate_name,
        job_title=meta.get("jobTitle", "the role"),
        company=meta.get("company", "the company"),
        executive_summary=meta.get("executiveSummary", ""),
        overall_score=meta.get("overallScore", "?"),
        overall_match_level=meta.get("overallMatchLevel", "unknown"),
        strengths=strengths,
        growth=growth,
        gaps=gaps,
    )
    if request.lang == "pt":
        prompt += (
            '\n\nWrite the "question" and "why" fields in Brazilian Portuguese '
            '(pt-BR). Keep the "category" and "topic" fields EXACTLY in English.'
        )

    try:
        text = await run_claude(prompt)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    result = parse_model_json(text)
    if result is None:
        raise HTTPException(status_code=502, detail="The model did not return a valid result. Please try again.")
    return result


@app.post("/api/chat")
async def chat(request: ChatRequest):
    prompt = encode_conversation(request.messages)

    async def event_stream():
        async for chunk in stream_claude(prompt, request.system_prompt):
            yield chunk

    return StreamingResponse(event_stream(), media_type="text/plain")
