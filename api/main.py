"""
Career Coach API — backend proxy for Claude API calls.
Keeps the API key server-side. Run with: uvicorn main:app --reload
"""
import os
import json
from typing import Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
import anthropic
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="Career Coach API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_client():
    key = os.environ.get("ANTHROPIC_API_KEY")
    if not key:
        raise HTTPException(status_code=500, detail="ANTHROPIC_API_KEY not configured")
    return anthropic.Anthropic(api_key=key)


class AnalyzeRequest(BaseModel):
    job_description: str
    resume_text: str
    candidate_name: Optional[str] = "Candidate"


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    messages: list[ChatMessage]
    system_prompt: str


ANALYSIS_PROMPT = """You are an expert career coach. Analyze the job description against this resume and produce a detailed JSON assessment.

CANDIDATE: {candidate_name}

JOB DESCRIPTION:
{job_description}

RESUME:
{resume_text}

Return ONLY valid JSON matching this exact structure:
{{
  "id": "auto_{candidate_name}",
  "metadata": {{
    "jobTitle": "<job title>",
    "company": "<company>",
    "jobNumber": "",
    "location": "<location>",
    "worksite": "<worksite>",
    "postedDate": "",
    "candidateName": "{candidate_name}",
    "analysisDate": "<today YYYY-MM-DD>",
    "overallScore": <0-100>,
    "overallMatchLevel": "<exceptional|strong|partial|weak>",
    "executiveSummary": "<2-3 sentence summary>"
  }},
  "responsibilities": [
    {{
      "id": "r1",
      "title": "<short title>",
      "description": "<full JD text>",
      "matchScore": <1-5>,
      "matchLevel": "<exceptional|strong|partial|limited|gap>",
      "resumeExamples": ["<specific resume example>"],
      "talkingPoints": ["<interview coaching tip>"],
      "notes": "",
      "userMatchScore": null
    }}
  ],
  "requiredQualifications": [ <same structure, id: "rq1"...> ],
  "preferredQualifications": [ <same structure, id: "pq1"...> ]
}}

Scoring: 5=exceptional, 4=strong, 3=partial, 2=limited, 1=gap.
Include at least 2-3 specific examples per item and 2-3 interview tips.
Return ONLY the JSON."""


@app.post("/api/analyze")
async def analyze(request: AnalyzeRequest):
    client = get_client()
    prompt = ANALYSIS_PROMPT.format(
        candidate_name=request.candidate_name,
        job_description=request.job_description,
        resume_text=request.resume_text,
    )
    message = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=8192,
        messages=[{"role": "user", "content": prompt}],
    )
    content = message.content[0].text
    try:
        import re
        json_match = re.search(r'\{[\s\S]*\}', content)
        if not json_match:
            raise ValueError("No JSON in response")
        result = json.loads(json_match.group())
        result["id"] = f"analysis_{os.urandom(4).hex()}"
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to parse analysis: {str(e)}")


@app.post("/api/chat")
async def chat(request: ChatRequest):
    client = get_client()

    def event_stream():
        with client.messages.stream(
            model="claude-sonnet-4-6",
            max_tokens=1024,
            system=request.system_prompt,
            messages=[{"role": m.role, "content": m.content} for m in request.messages],
        ) as stream:
            for text in stream.text_stream:
                yield text

    return StreamingResponse(event_stream(), media_type="text/plain")


@app.get("/api/health")
def health():
    key = os.environ.get("ANTHROPIC_API_KEY")
    return {"status": "ok", "api_key_configured": bool(key)}
