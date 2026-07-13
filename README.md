# Career Coach

[![MIT License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**Career Coach** is an AI-powered assistant designed to optimize your job application process. It matches your resume against job descriptions, provides custom skills gap analyses, guides you through interactive mock interviews, and helps you build personalized portfolios or professional resumes.

This repository serves as a unified workspace containing the core React web application, a Python FastAPI backend, a Model Context Protocol (MCP) server, and an installer for agentic CLI integrations.

---

## 🚀 Three Ways to Use Career Coach

Career Coach can be run as a **local web application**, used as an **agentic CLI skill**, or configured as an **MCP (Model Context Protocol) server** inside your favorite AI assistant.

### 1. The Web Application (Local Server)
The quickest way to launch the full graphical web application is using the universal startup script.

```bash
# Clone the repository (if not already done)
git clone https://github.com/fefoabreu/career-coach.git
cd career-coach

# Run the startup script
./start.sh
```

**What `start.sh` does automatically:**
- Installs all frontend dependencies (`npm install` inside `app/`).
- Checks for the `claude` CLI.
  - **With Claude CLI**: Configures the backend to use your active OAuth/Claude session (no API key needed).
  - **Without Claude CLI**: Starts the frontend in standalone mode (prompts for your Anthropic API key in the browser).
- Creates a Python virtual environment and installs backend dependencies (`api/requirements.txt`).
- Spins up the FastAPI backend on port `8001` and Vite frontend on port `5173`.
- Opens **http://localhost:5173/career-coach/** in your default browser.

---

### 2. The Model Context Protocol (MCP) Server
Turn any MCP-compatible agent (such as **Claude Desktop** or **Claude Code**) into a career coach. The server exposes prompts (e.g., mock interviews, skills assessments) and tools (e.g., reading resumes, fetching job postings).

#### Claude Desktop Setup
Add this to your `claude_desktop_config.json` (Settings → Developer → Edit Config):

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
*(For PDF resume support, use: `"args": ["--from", "career-coach-mcp[pdf]", "career-coach-mcp"]`)*

#### Claude Code Setup
```bash
claude mcp add career-coach -- uvx career-coach-mcp
```

For more details on MCP tooling, prompts, or running from source, refer to the [MCP Server README](mcp-server/README.md).

---

### 3. Agent CLI Skill Installer
If you are using CLI agents like **Claude Code**, **Codex**, or **Gemini CLI**, you can install the `/career-coach` skill globally using the universal installer script:

```bash
curl -fsSL https://raw.githubusercontent.com/fefoabreu/career-coach/main/install-skill.sh | bash
```

Once installed, simply type `/career-coach` in your CLI agent terminal to launch or query the tool.

---

## 🛠️ Features & Capabilities

- 📊 **Resume vs. JD Matching**: Upload or paste your resume and a job description to receive granular compatibility scores, categorized by responsibilities and qualifications.
- 🎯 **Skills Match Grid**: A visual representation showing which required skills are met, partially met, or missing, with actionable advice to close the gaps.
- 🗣️ **Interactive Mock Interview (Hot Seat)**: Practice interviewing with a simulated hiring manager. The AI gives feedback after every response.
- 📝 **Resume & Portfolio Builders**: Build polished resume PDFs or deploy customized personal websites.
- 👥 **Recruiter Mode**: Access a dedicated recruiter workspace to manage dossiers, evaluate candidate submissions, and send assessments.
- 📈 **Local Telemetry & Tracing**: Built-in optional support for Datadog APM (backend tracing) and Datadog RUM (frontend user metrics).

---

## 📁 Repository Structure

```
career-coach/
├── .claude/                # Claude-specific configurations and skills
│   └── skills/career-coach/SKILL.md  # Main prompt & orchestration rules
├── .gemini/                # Gemini-specific configurations and commands
├── agents/                 # Onboarding documents and agents directives
├── api/                    # Python FastAPI Backend
│   ├── main.py             # Server endpoints & LLM coordination logic
│   ├── requirements.txt    # Backend dependencies
│   └── .env.example        # Environment template for Anthropic & Datadog
├── app/                    # React + Vite Frontend
│   ├── src/                # Components (Builders, Interview Prep, Recruiter, etc.)
│   ├── package.json        # Frontend dependencies (React, Supabase, Lucide, Datadog RUM)
│   └── tailwind.config.js  # Styling variables
├── design/                 # UX/UI guidelines and design blueprints
├── design_handoff_navigation_revamp/  # Design assets and prototypes
├── mcp-server/             # Model Context Protocol Server (Python package)
│   ├── career_coach_mcp/   # Server entry points, prompts, and tools
│   └── pyproject.toml      # Build instructions and package metadata
├── supabase/               # Local Supabase config and DB migrations
│   ├── config.toml         # Local container config
│   └── migrations/         # SQL schemas (onboarding, resumes, analyses, pro access)
├── start.sh                # Main executable startup script
└── install-skill.sh        # universal agent skill installer script
```

---

## 💻 Manual Setup & Local Development

Should you wish to run the app manually or customize it, follow the component guides below.

### Prerequisites
- Node.js (v18+)
- Python (v3.10+)
- Supabase CLI (if working with local migrations)

### 1. Backend Manual Setup
```bash
cd api
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# Copy and configure the environment variables
cp .env.example .env
```
Edit `api/.env` and add your `ANTHROPIC_API_KEY`.
Start the backend server:
```bash
uvicorn main:app --port 8001 --reload
```

### 2. Frontend Manual Setup
```bash
cd app
npm install

# Copy and configure the environment variables if needed
# By default, app/.env.production points to public-safe Supabase configuration
```
Start the frontend development server:
```bash
npm run dev
```

### 3. Supabase Migrations
If modifying the database schema, make sure you have the Supabase CLI installed, then run:
```bash
cd supabase
supabase start
supabase db reset  # Applies migrations located in supabase/migrations/
```

---

## 📊 Telemetry & Monitoring (Optional)

The application supports logging and tracing through **Datadog**:

- **Backend APM**: Tracing is automatically activated when `start.sh` detects a Datadog agent (`DD_AGENT_HOST` environment variable is set) and `ddtrace-run` is available in the virtual environment.
- **Frontend RUM**: Set `VITE_DD_APPLICATION_ID` and `VITE_DD_CLIENT_TOKEN` in the frontend environment configurations to monitor page views and user sessions.

---

## 📄 License

This project is licensed under the MIT License. See [mcp-server/README.md](mcp-server/README.md) or the LICENSE file for details.
