# Career Coach MCP Server

Turn any MCP-compatible agent — **Claude Desktop**, **Claude Code**, etc. — into a
career coach. Analyze how your resume matches a job description, get a categorized
skills assessment, prep sharp questions to ask your interviewer, and run an
interactive mock interview.

This is the [Career Coach](../) web app's brain, repackaged as a standard MCP server
so it works inside the agent you already use.

## Why it's keyless

The heavy reasoning is delivered as **MCP prompts**, which your *host model* (your
own Claude) runs. So:

- **No API key to configure.** No per-analysis cost beyond your existing Claude plan.
- **Deterministic helpers are tools** — reading a resume, fetching a job posting,
  saving/listing analyses, and recomputing the match score with real arithmetic.

> Want fully autonomous, chainable tools (so Claude can fetch → analyze → prep in one
> go without you invoking a prompt)? That's a planned **API-key mode**: each tool would
> call the Anthropic SDK directly. The prompt templates already live in
> `career_coach_mcp/prompts.py`, so adding tool wrappers is straightforward.

## What it exposes

### Prompts (the reasoning — invoke from your agent's prompt/command menu)
| Prompt | What it does |
| --- | --- |
| `analyze_jd_vs_resume` | Structured match analysis: overall score, per-item 1–5 scores, resume examples, talking points. Uses your active resume if you don't paste one. |
| `interview_questions` | 8–11 thoughtful, role-specific questions to ask the interviewer. |
| `skills_assessment` | Categorized skills (Technical / Domain / Process / Leadership / Certification) with gaps flagged. |
| `mock_interview` | Starts an interactive mock interview; the model plays the hiring manager and gives feedback after each answer. |

### Tools (deterministic, keyless)
| Tool | What it does |
| --- | --- |
| `read_resume(path)` | Read a resume file (.txt/.md/.pdf*) and store it as the active resume. |
| `save_resume(text)` | Store pasted resume text as the active resume. |
| `fetch_job_posting(url)` | Fetch + clean a job posting's text (best-effort; paste JD for JS-heavy sites). |
| `save_analysis(analysis)` | Persist an analysis result for later. |
| `list_analyses()` | List saved analyses (id, title, company, score, date). |
| `get_analysis(id)` | Retrieve a saved analysis. |
| `compute_match_score(analysis)` | Independently recompute the 0–100 score from per-item scores and compare to the model's self-reported score. |

\* PDF support needs the optional extra: `uv tool install 'career-coach-mcp[pdf]'`.

State is stored under `~/.career-coach/` (override with `CAREER_COACH_HOME`).

## Install

Published on PyPI as [`career-coach-mcp`](https://pypi.org/project/career-coach-mcp/).
With [`uv`](https://docs.astral.sh/uv/) installed, no clone is needed — `uvx` fetches
and runs it on demand.

### Claude Desktop
Add to your `claude_desktop_config.json` (Settings → Developer → Edit Config):

```json
{
  "mcpServers": {
    "career-coach": {
      "command": "uvx",
      "args": ["career-coach-mcp"]
    }
  }
}
```

For PDF resume support, use `"args": ["--from", "career-coach-mcp[pdf]", "career-coach-mcp"]`.

Restart Claude Desktop. The Career Coach tools appear under the 🔌 / tools menu, and
the prompts appear in the "+" / commands menu.

### Claude Code
```bash
claude mcp add career-coach -- uvx career-coach-mcp
```

### Run from source (for development)
```bash
cd mcp-server
uv run career-coach-mcp           # serves over stdio
uv run mcp dev career_coach_mcp/server.py   # opens the MCP Inspector UI
```

To point Claude at a local checkout instead of PyPI:
```bash
claude mcp add career-coach -- uv run --directory /path/to/mcp-server career-coach-mcp
```

## Typical flow

1. `read_resume("~/Documents/resume.pdf")` — load your resume once.
2. `fetch_job_posting("https://…")` *(or paste the JD)*.
3. Run the **analyze_jd_vs_resume** prompt with that JD → structured analysis.
4. `save_analysis(...)` the result.
5. `compute_match_score(...)` to sanity-check the score.
6. Run **interview_questions** / **skills_assessment** / **mock_interview** off the saved analysis.

## License
MIT
