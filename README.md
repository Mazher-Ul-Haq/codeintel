# CodeIntel — Team Intelligence Hub

**A Business Intelligence & Analytics platform** that combines GitHub repository analytics with Microsoft 365 insights via WorkIQ MCP — providing team bandwidth analysis, meeting intelligence, action item tracking, and cross-platform insights. Built with GitHub Copilot and MCP integration.

![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)

---

## What It Does

CodeIntel is a **Team Intelligence Hub** that bridges the gap between code activity and team collaboration data:

### GitHub Analytics (Repository Intelligence)
- **Narrative Generation** — Creative, archetype-based stories about a repo's development journey
- **Contributor Spotlights** — Character archetypes (Architect, Veteran, Explorer, etc.) for top contributors
- **Commit Poetry** — Poetic interpretations of commit messages
- **Code DNA** — Language composition visualization
- **Repository Pulse** — Energy and health meters showing project momentum

### Microsoft 365 Analytics (via WorkIQ MCP)
- **Meeting Insights** — Analyzes meeting load, identifies top collaborators, extracts action items
- **Team Bandwidth** — Utilization tracking, availability distribution, and team health scores
- **Action Items** — Priority-ranked to-do extraction from meetings and communications
- **Cross-Platform Insights** — Correlates GitHub activity with M365 collaboration patterns (e.g., "High code activity + heavy meetings = potential burnout risk")

### CLI Tool
- **Quick terminal access** — Get team status, meeting insights, bandwidth, and action items without leaving the terminal
- **Commands**: `status`, `meetings`, `team`, `actions`, `insights`, `ask`

## Architecture

```
codeintel/
├── .env.example              # Environment variable template (safe to commit)
├── .gitignore                # Ensures .env and node_modules are not committed
├── package.json              # Project dependencies and CLI bin entry
├── .vscode/
│   └── mcp.json              # MCP server config for VS Code Copilot integration
├── src/
│   ├── server.js             # Express web server & REST API
│   ├── mcp-server.js         # MCP server (stdio, 8 tools)
│   ├── github-client.js      # Secure GitHub API wrapper
│   ├── story-generator.js    # Narrative & story engine
│   ├── workiq-client.js      # WorkIQ MCP client (with demo fallback)
│   ├── team-intelligence.js  # BI analytics engine
│   └── cli.js                # CLI tool for terminal access
└── public/
    ├── index.html            # Dashboard UI with BI sections
    ├── css/styles.css         # Dark-theme animated styles
    └── js/app.js              # Frontend logic & rendering
```

## Quick Start

### Prerequisites

- [Node.js](https://nodejs.org/) v18+ installed
- A GitHub account (optional: [Personal Access Token](https://github.com/settings/tokens) for higher API rate limits)
- Microsoft 365 account (optional: for WorkIQ MCP integration)

### Setup

1. **Navigate to the project:**
   ```bash
   cd starter-kits/1-creative-apps/codeintel
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment (optional but recommended):**
   ```bash
   # Copy the example env file
   cp .env.example .env

   # Edit .env and add your GitHub token
   # GITHUB_TOKEN=ghp_your_token_here
   #
   # For WorkIQ MCP (optional):
   # WORKIQ_ENABLED=true
   # WORKIQ_TENANT_ID=your_tenant_id
   ```
   > **Never commit the `.env` file.** It is already in `.gitignore`.

4. **Start the web dashboard:**
   ```bash
   npm start
   ```

5. **Open your browser:**
   Navigate to [http://localhost:3000](http://localhost:3000)

6. **Analyze a repo:**
   Enter any public GitHub repository (e.g., `microsoft/vscode`) and click **Analyze** to see both the creative story and the BI dashboard.

### Using the CLI

```bash
# Quick repo + team status
npm run cli -- status octocat/Hello-World

# Meeting insights
npm run cli -- meetings

# Team bandwidth
npm run cli -- team

# Action items
npm run cli -- actions

# Cross-platform insights (GitHub + M365)
npm run cli -- insights octocat/Hello-World
```

### Using as an MCP Server with GitHub Copilot

CodeIntel provides a full MCP server with **8 tools** for GitHub Copilot in VS Code:

1. The `.vscode/mcp.json` is already configured. Set your `GITHUB_TOKEN` environment variable.
2. Open VS Code Copilot Chat and the CodeIntel tools will be available.

## WorkIQ MCP Integration

CodeIntel integrates with [WorkIQ MCP](https://github.com/microsoft/work-iq-mcp) to access Microsoft 365 data:

- **Meetings & Calendar** — Extracts meeting patterns, load analysis, and action items
- **Teams & Email** — Communication pattern analysis
- **Team Bandwidth** — Availability and utilization tracking

### Setup WorkIQ MCP

1. **Admin consent**: A Microsoft Entra tenant admin must consent to the WorkIQ MCP application
2. **Configure**: Set `WORKIQ_ENABLED=true` and `WORKIQ_TENANT_ID` in your `.env`
3. **Fallback**: If WorkIQ is not configured, CodeIntel automatically falls back to demo data so the dashboard remains fully functional

## Security & Compliance

This project follows all security requirements from the Agents League starter kit:

- **No hardcoded secrets** — All credentials use environment variables
- **`.env` is gitignored** — Sensitive config never enters version control
- **`.env.example` has placeholder values only** — Safe to commit
- **No customer data or PII** — Uses only public GitHub API data; M365 data stays local
- **No Microsoft Confidential information** — Only General-level content
- **XSS protection** — All user-generated content is HTML-escaped before rendering
- **Input validation** — Repository input is validated before API calls
- **Error handling** — API errors are caught and shown gracefully, no stack traces exposed
- **Graceful degradation** — Works without WorkIQ MCP; falls back to demo data

## MCP Tools

CodeIntel exposes **8 MCP tools** for GitHub Copilot integration:

| Tool | Category | Description |
|------|----------|-------------|
| `analyze_repository` | GitHub | Full narrative story generation for any repo |
| `get_repo_mood` | GitHub | Quick mood and energy analysis |
| `get_commit_poetry` | GitHub | Transform commits into poetic interpretations |
| `get_contributor_spotlights` | GitHub | Creative character profiles for top contributors |
| `get_meeting_insights` | BI | Meeting load analysis and collaboration patterns |
| `get_team_bandwidth` | BI | Team utilization and availability tracking |
| `get_action_items` | BI | Priority-ranked action item extraction |
| `get_cross_insights` | BI | Correlate GitHub activity with M365 collaboration |

The MCP server uses stdio transport and works with any MCP-compatible client, including GitHub Copilot in VS Code.

## GitHub Copilot Usage

This project was built entirely with GitHub Copilot assistance:

- **Code generation** — Copilot generated the Express server, API clients, BI engine, and frontend
- **Architecture** — Used Copilot Chat for multi-MCP integration design and BI analytics patterns
- **MCP integration** — Copilot assisted with both MCP server (tool definitions) and MCP client (WorkIQ connection)
- **Security** — Copilot identified and helped fix XSS vulnerabilities and information disclosure issues
- **CLI tool** — Copilot generated the CLI command structure and terminal output formatting

## Evaluation Criteria Alignment

| Criteria | How CodeIntel Addresses It |
|----------|--------------------------|
| **Accuracy & Relevance** | Directly targets BI & Analytics category; integrates both WorkIQ MCP and GitHub MCP |
| **Reasoning & Multi-step** | Multi-source pipeline: GitHub API + WorkIQ MCP → analytics engine → cross-insights → visualization |
| **Creativity & Originality** | Unique cross-platform intelligence — correlates code activity with collaboration patterns |
| **User Experience** | Polished dashboard + CLI tool; dark-theme with animated utilization bars and priority indicators |
| **Reliability & Safety** | Input validation, XSS protection, graceful WorkIQ fallback, no hardcoded secrets |
| **MCP Integration** | Dual role: MCP server (8 tools for Copilot) + MCP client (consumes WorkIQ) |

## License

MIT — see the repository LICENSE file.
