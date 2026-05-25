"""
Career Coach API — proxies requests through the claude CLI using your
Claude Code OAuth session. No separate API key required for local dev.

Run with: uvicorn main:app --reload
"""
import asyncio
import json
import os
import re
import shutil
from typing import Optional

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

# ── Request models ────────────────────────────────────────────────────────────

class AnalyzeRequest(BaseModel):
    job_description: str
    resume_text: str
    candidate_name: Optional[str] = "Candidate"

class SkillsMatchRequest(BaseModel):
    analysis: dict


class ChatMessage(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    messages: list[ChatMessage]
    system_prompt: str

# ── Endpoints ─────────────────────────────────────────────────────────────────

@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "auth": "claude_code_oauth",
        "claude_bin": CLAUDE_BIN,
    }

@app.post("/api/analyze")
async def analyze(request: AnalyzeRequest):
    prompt = ANALYSIS_PROMPT.format(
        candidate_name=request.candidate_name,
        job_description=request.job_description,
        resume_text=request.resume_text,
    )
    try:
        text = await run_claude(prompt)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    import re
    match = re.search(r"\{[\s\S]*\}", text)
    if not match:
        raise HTTPException(status_code=500, detail="No JSON in response")
    try:
        result = json.loads(match.group())
    except json.JSONDecodeError as e:
        raise HTTPException(status_code=500, detail=f"JSON parse error: {e}")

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

    m = re.search(r"\{[\s\S]*\}", text)
    if not m:
        raise HTTPException(status_code=500, detail="No JSON in response")
    try:
        return json.loads(m.group())
    except json.JSONDecodeError as e:
        raise HTTPException(status_code=500, detail=f"JSON parse error: {e}")


@app.post("/api/chat")
async def chat(request: ChatRequest):
    prompt = encode_conversation(request.messages)

    async def event_stream():
        async for chunk in stream_claude(prompt, request.system_prompt):
            yield chunk

    return StreamingResponse(event_stream(), media_type="text/plain")
