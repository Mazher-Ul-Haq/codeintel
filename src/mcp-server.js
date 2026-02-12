/**
 * CodeIntel - MCP Server
 *
 * Model Context Protocol server that exposes GitHub repository
 * analysis tools AND Business Intelligence tools for use with
 * GitHub Copilot and other MCP clients.
 *
 * Tools provided:
 * - analyze_repository: Full story generation for a repo
 * - get_repo_mood: Quick mood/energy analysis
 * - get_commit_poetry: Creative commit interpretations
 * - get_contributor_spotlights: Creative contributor profiles
 * - get_meeting_insights: Meeting analytics from Microsoft 365 via WorkIQ
 * - get_team_bandwidth: Team capacity analysis
 * - get_action_items: Prioritized action items across platforms
 * - get_cross_insights: Cross-platform intelligence combining GitHub + M365
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import dotenv from 'dotenv';
import { createGitHubClient } from './github-client.js';
import { generateRepositoryStory, generateCommitPoetry } from './story-generator.js';
import { createWorkIQClient } from './workiq-client.js';
import {
  analyzeMeetings,
  analyzeTeamBandwidth,
  analyzeActionItems,
  generateCrossInsights,
} from './team-intelligence.js';

// Load environment variables securely
dotenv.config();

const githubToken = process.env.GITHUB_TOKEN;
const github = createGitHubClient(githubToken);

// WorkIQ client (initialized lazily on first BI tool call)
let workiqClient = null;
async function getWorkIQ() {
  if (!workiqClient) {
    workiqClient = await createWorkIQClient({
      tenantId: process.env.WORKIQ_TENANT_ID,
    });
  }
  return workiqClient;
}

// Create the MCP server
const server = new McpServer({
  name: 'codeintel',
  version: '1.0.0',
  description: 'Team Intelligence Hub — combines GitHub repo analytics with Microsoft 365 insights via WorkIQ MCP for business intelligence',
});

/**
 * Helper to fetch all repo data
 */
async function fetchRepoData(owner, repo) {
  const [repoInfo, commits, issues, pullRequests, contributors, languages] = await Promise.all([
    github.getRepo(owner, repo),
    github.getCommits(owner, repo, { perPage: 30 }),
    github.getIssues(owner, repo, { perPage: 30 }),
    github.getPullRequests(owner, repo, { perPage: 30 }),
    github.getContributors(owner, repo, { perPage: 10 }),
    github.getLanguages(owner, repo),
  ]);

  return { repo: repoInfo, commits, issues, pullRequests, contributors, languages };
}

// Tool: Analyze a repository and generate a full narrative story
server.tool(
  'analyze_repository',
  'Analyze a GitHub repository and generate an engaging narrative story about its development journey, including mood analysis, contributor spotlights, and commit poetry',
  {
    owner: z.string().describe('GitHub repository owner/organization'),
    repo: z.string().describe('GitHub repository name'),
  },
  async ({ owner, repo }) => {
    try {
      const repoData = await fetchRepoData(owner, repo);
      const story = generateRepositoryStory(repoData);

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(story, null, 2),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: 'text',
            text: `Error analyzing repository ${owner}/${repo}: ${error.message}`,
          },
        ],
        isError: true,
      };
    }
  }
);

// Tool: Get repository mood/energy analysis
server.tool(
  'get_repo_mood',
  'Get a quick mood and energy analysis for a GitHub repository - shows if it is on fire, steady, or hibernating',
  {
    owner: z.string().describe('GitHub repository owner/organization'),
    repo: z.string().describe('GitHub repository name'),
  },
  async ({ owner, repo }) => {
    try {
      const repoData = await fetchRepoData(owner, repo);
      const story = generateRepositoryStory(repoData);

      const moodReport = `## ${story.repo.name} Mood Report ${story.mood.emoji}\n\n` +
        `**Energy Level**: ${story.mood.energy}/100\n` +
        `**Mood**: ${story.mood.mood}\n` +
        `**Vibe**: ${story.mood.description}\n` +
        `**Health Score**: ${story.mood.healthScore}%\n\n` +
        `Stars: ⭐ ${story.repo.stars?.toLocaleString() || 0} | ` +
        `Forks: 🍴 ${story.repo.forks?.toLocaleString() || 0}`;

      return {
        content: [{ type: 'text', text: moodReport }],
      };
    } catch (error) {
      return {
        content: [{ type: 'text', text: `Error: ${error.message}` }],
        isError: true,
      };
    }
  }
);

// Tool: Generate commit poetry
server.tool(
  'get_commit_poetry',
  'Transform recent commit messages into creative poetic interpretations',
  {
    owner: z.string().describe('GitHub repository owner/organization'),
    repo: z.string().describe('GitHub repository name'),
  },
  async ({ owner, repo }) => {
    try {
      const commits = await github.getCommits(owner, repo, { perPage: 10 });
      const poetry = generateCommitPoetry(commits);

      let output = `## 📜 Commit Poetry for ${owner}/${repo}\n\n`;
      poetry.forEach((poem, i) => {
        output += `### ${poem.sha} — ${poem.date}\n`;
        output += `> *${poem.poetic}*\n`;
        output += `> Original: "${poem.original}"\n`;
        output += `> — ${poem.author}\n\n`;
      });

      return {
        content: [{ type: 'text', text: output }],
      };
    } catch (error) {
      return {
        content: [{ type: 'text', text: `Error: ${error.message}` }],
        isError: true,
      };
    }
  }
);

// Tool: Get contributor spotlights
server.tool(
  'get_contributor_spotlights',
  'Generate creative character profiles for top repository contributors based on their activity patterns',
  {
    owner: z.string().describe('GitHub repository owner/organization'),
    repo: z.string().describe('GitHub repository name'),
  },
  async ({ owner, repo }) => {
    try {
      const repoData = await fetchRepoData(owner, repo);
      const story = generateRepositoryStory(repoData);

      let output = `## 🌟 Contributor Spotlights for ${owner}/${repo}\n\n`;
      story.spotlights.forEach((spotlight, i) => {
        output += `### ${spotlight.emoji} ${spotlight.login} — *${spotlight.title}*\n`;
        output += `${spotlight.description}\n`;
        output += `Contributions: ${spotlight.contributions}\n\n`;
      });

      return {
        content: [{ type: 'text', text: output }],
      };
    } catch (error) {
      return {
        content: [{ type: 'text', text: `Error: ${error.message}` }],
        isError: true,
      };
    }
  }
);

// ═══════════════════════════════════════════════════════════
// Business Intelligence Tools (WorkIQ MCP Integration)
// ═══════════════════════════════════════════════════════════

// Tool: Get meeting insights from Microsoft 365
server.tool(
  'get_meeting_insights',
  'Analyze meetings from Microsoft 365 via WorkIQ — shows meeting load, top collaborators, and action items. Helps detect meeting overload and optimize time.',
  {},
  async () => {
    try {
      const workiq = await getWorkIQ();
      const meetingsResult = await workiq.getMeetings();
      const meetings = Array.isArray(meetingsResult.data) ? meetingsResult.data : [];
      const insights = analyzeMeetings(meetings);

      let output = `## 📅 Meeting Insights ${insights.load.emoji}\n\n`;
      output += `**Source:** ${meetingsResult.source === 'workiq' ? 'Live Microsoft 365 data' : 'Demo data (connect WorkIQ for live)'}\n\n`;
      output += `| Metric | Value |\n|--------|-------|\n`;
      output += `| Total Meetings | ${insights.summary.total} |\n`;
      output += `| Total Hours | ${insights.summary.totalHours} |\n`;
      output += `| Daily Average | ${insights.summary.dailyAvgHours} hrs |\n`;
      output += `| Meeting Load | ${insights.load.level} ${insights.load.emoji} |\n\n`;
      output += `**${insights.load.advice}**\n\n`;

      if (insights.topCollaborators.length > 0) {
        output += `### Top Collaborators\n`;
        insights.topCollaborators.forEach(c => {
          output += `- ${c.name} (${c.meetings} meetings)\n`;
        });
      }

      if (insights.actionItems.length > 0) {
        output += `\n### Action Items from Meetings\n`;
        insights.actionItems.forEach(a => {
          output += `- [ ] ${a.task} *(${a.source})*\n`;
        });
      }

      return { content: [{ type: 'text', text: output }] };
    } catch (error) {
      return { content: [{ type: 'text', text: `Error: ${error.message}` }], isError: true };
    }
  }
);

// Tool: Get team bandwidth analysis
server.tool(
  'get_team_bandwidth',
  'Analyze team capacity and bandwidth from Microsoft 365 calendar data — shows utilization, focus time vs meeting time, and identifies overloaded team members',
  {},
  async () => {
    try {
      const workiq = await getWorkIQ();
      const bandwidthResult = await workiq.getTeamBandwidth();
      const teamData = Array.isArray(bandwidthResult.data) ? bandwidthResult.data : [];
      const bandwidth = analyzeTeamBandwidth(teamData);

      let output = `## 👥 Team Bandwidth ${bandwidth.health.emoji}\n\n`;
      output += `**Team Health:** ${bandwidth.health.status} | **Avg Utilization:** ${bandwidth.avgUtilization}%\n\n`;
      output += `| Member | Role | Meeting Hrs | Focus Hrs | Utilization | Status |\n`;
      output += `|--------|------|------------|-----------|-------------|--------|\n`;
      bandwidth.members.forEach(m => {
        output += `| ${m.name} | ${m.role} | ${m.meetingHours} | ${m.focusHours} | ${m.utilization}% | ${m.statusEmoji} ${m.availability} |\n`;
      });
      output += `\n**${bandwidth.health.advice}**\n`;

      return { content: [{ type: 'text', text: output }] };
    } catch (error) {
      return { content: [{ type: 'text', text: `Error: ${error.message}` }], isError: true };
    }
  }
);

// Tool: Get prioritized action items
server.tool(
  'get_action_items',
  'Get prioritized action items aggregated from meetings, emails, and Teams messages across Microsoft 365',
  {},
  async () => {
    try {
      const workiq = await getWorkIQ();
      const actionsResult = await workiq.getActionItems();
      const items = Array.isArray(actionsResult.data) ? actionsResult.data : [];
      const analysis = analyzeActionItems(items);

      let output = `## 📋 Action Items (${analysis.total} total, ${analysis.urgentCount} urgent)\n\n`;
      analysis.prioritized.forEach(a => {
        const icon = a.priority === 'high' ? '🔴' : a.priority === 'medium' ? '🟡' : '⚪';
        const statusIcon = a.status === 'in-progress' ? '🔄' : a.status === 'completed' ? '✅' : '⬜';
        output += `${statusIcon} ${icon} **${a.task}**\n`;
        output += `   Source: ${a.source} | Due: ${a.dueDate} | Assignee: ${a.assignee}\n\n`;
      });

      return { content: [{ type: 'text', text: output }] };
    } catch (error) {
      return { content: [{ type: 'text', text: `Error: ${error.message}` }], isError: true };
    }
  }
);

// Tool: Cross-platform intelligence
server.tool(
  'get_cross_insights',
  'Generate cross-platform intelligence by combining GitHub repository data with Microsoft 365 data — reveals how code activity and team communication patterns interact',
  {
    owner: z.string().describe('GitHub repository owner/organization'),
    repo: z.string().describe('GitHub repository name'),
  },
  async ({ owner, repo }) => {
    try {
      const [repoData, workiq] = await Promise.all([
        fetchRepoData(owner, repo),
        getWorkIQ(),
      ]);
      const story = generateRepositoryStory(repoData);

      const [meetingsResult, bandwidthResult, actionsResult] = await Promise.all([
        workiq.getMeetings(),
        workiq.getTeamBandwidth(),
        workiq.getActionItems(),
      ]);

      const meetingsData = Array.isArray(meetingsResult.data) ? meetingsResult.data : [];
      const bandwidthData = Array.isArray(bandwidthResult.data) ? bandwidthResult.data : [];
      const actionsData = Array.isArray(actionsResult.data) ? actionsResult.data : [];

      const meetingInsights = analyzeMeetings(meetingsData);
      const bandwidth = analyzeTeamBandwidth(bandwidthData);
      const actionItemAnalysis = analyzeActionItems(actionsData);
      const crossInsights = generateCrossInsights(story, meetingInsights, bandwidth, actionItemAnalysis);

      let output = `## 🔮 Cross-Platform Intelligence: ${owner}/${repo}\n\n`;
      output += `**Repo Energy:** ${story.mood.energy}/100 ${story.mood.emoji} | `;
      output += `**Meeting Load:** ${meetingInsights.load.level} ${meetingInsights.load.emoji} | `;
      output += `**Team Health:** ${bandwidth.health.status} ${bandwidth.health.emoji}\n\n`;

      crossInsights.forEach(insight => {
        output += `### ${insight.emoji} ${insight.title}\n${insight.detail}\n\n`;
      });

      return { content: [{ type: 'text', text: output }] };
    } catch (error) {
      return { content: [{ type: 'text', text: `Error: ${error.message}` }], isError: true };
    }
  }
);

// Resource: Repository story as a resource
server.resource(
  'repo-story',
  'codeintel://story/{owner}/{repo}',
  async (uri) => {
    const parts = uri.pathname.split('/').filter(Boolean);
    const owner = parts[0];
    const repo = parts[1];
    
    if (!owner || !repo) {
      return {
        contents: [{
          uri: uri.href,
          mimeType: 'text/plain',
          text: 'Invalid URI. Use format: codeintel://story/{owner}/{repo}',
        }],
      };
    }

    try {
      const repoData = await fetchRepoData(owner, repo);
      const story = generateRepositoryStory(repoData);

      return {
        contents: [{
          uri: uri.href,
          mimeType: 'application/json',
          text: JSON.stringify(story, null, 2),
        }],
      };
    } catch (error) {
      return {
        contents: [{
          uri: uri.href,
          mimeType: 'text/plain',
          text: `Error: ${error.message}`,
        }],
      };
    }
  }
);

// Start the MCP server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('CodeIntel MCP Server is running...');
}

main().catch(console.error);
