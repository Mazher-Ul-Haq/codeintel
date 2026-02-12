#!/usr/bin/env node

/**
 * CodeIntel CLI - Team Intelligence from the Command Line
 *
 * A CLI tool that provides quick team intelligence insights
 * by combining GitHub repository data with Microsoft 365 data
 * via WorkIQ MCP.
 *
 * Usage:
 *   npx codeintel status <owner/repo>     - Quick repo pulse
 *   npx codeintel meetings                - Meeting insights
 *   npx codeintel team                    - Team bandwidth
 *   npx codeintel actions                 - Action items
 *   npx codeintel insights <owner/repo>   - Cross-platform intelligence
 *   npx codeintel ask "<question>"         - Ask WorkIQ a question
 *
 * Security: Reads GITHUB_TOKEN from environment. Never stores credentials.
 */

import dotenv from 'dotenv';
import { createGitHubClient } from './github-client.js';
import { generateRepositoryStory } from './story-generator.js';
import { createWorkIQClient } from './workiq-client.js';
import {
  analyzeMeetings,
  analyzeTeamBandwidth,
  analyzeActionItems,
  generateCrossInsights,
} from './team-intelligence.js';

dotenv.config();

// ═══════════════ Terminal Formatting Helpers ═══════════════

const BOLD = '\x1b[1m';
const DIM = '\x1b[2m';
const RESET = '\x1b[0m';
const CYAN = '\x1b[36m';
const GREEN = '\x1b[32m';
const YELLOW = '\x1b[33m';
const RED = '\x1b[31m';
const MAGENTA = '\x1b[35m';
const BLUE = '\x1b[34m';

function header(title) {
  console.log(`\n${BOLD}${CYAN}━━━ ${title} ━━━${RESET}\n`);
}

function subheader(title) {
  console.log(`  ${BOLD}${title}${RESET}`);
}

function item(emoji, label, value) {
  console.log(`  ${emoji} ${DIM}${label}:${RESET} ${value}`);
}

function divider() {
  console.log(`${DIM}  ─────────────────────────────────────${RESET}`);
}

function priorityColor(priority) {
  if (priority === 'high') return RED;
  if (priority === 'medium') return YELLOW;
  return DIM;
}

// ═══════════════ Commands ═══════════════

/**
 * Show repository pulse / status
 */
async function cmdStatus(repoArg) {
  if (!repoArg) {
    console.error(`${RED}Usage: codeintel status <owner/repo>${RESET}`);
    process.exit(1);
  }

  const [owner, repo] = repoArg.split('/');
  if (!owner || !repo) {
    console.error(`${RED}Invalid format. Use: owner/repo${RESET}`);
    process.exit(1);
  }

  header(`CodeIntel Status: ${owner}/${repo}`);
  console.log(`${DIM}  Fetching repository data...${RESET}`);

  const github = createGitHubClient(process.env.GITHUB_TOKEN);

  try {
    const [repoInfo, commits, issues, pullRequests, contributors, languages] = await Promise.all([
      github.getRepo(owner, repo),
      github.getCommits(owner, repo, { perPage: 30 }),
      github.getIssues(owner, repo, { perPage: 30 }),
      github.getPullRequests(owner, repo, { perPage: 30 }),
      github.getContributors(owner, repo, { perPage: 10 }),
      github.getLanguages(owner, repo),
    ]);

    const story = generateRepositoryStory({
      repo: repoInfo, commits, issues, pullRequests, contributors, languages,
    });

    subheader(`${story.mood.emoji} ${story.repo.name} — ${story.mood.mood.toUpperCase()}`);
    console.log();
    item('⭐', 'Stars', story.repo.stars?.toLocaleString() || '0');
    item('🍴', 'Forks', story.repo.forks?.toLocaleString() || '0');
    item('⚡', 'Energy', `${story.mood.energy}/100`);
    item('💚', 'Health', `${story.mood.healthScore}%`);
    divider();
    item('📝', 'Recent Commits', story.chapter.commitCount);
    item('🔀', 'Pull Requests', `${story.prStats.open} open, ${story.prStats.merged} merged`);
    item('🐛', 'Issues', `${story.issueStats.open} open, ${story.issueStats.closed} closed`);
    divider();
    subheader(`📖 ${story.chapter.title}`);
    story.chapter.highlights.slice(0, 3).forEach(h => {
      console.log(`    ${DIM}${h.sha}${RESET} ${h.message}`);
    });

    console.log(`\n  ${DIM}${story.mood.description}${RESET}\n`);
  } catch (error) {
    console.error(`\n  ${RED}Error: ${error.message}${RESET}\n`);
    process.exit(1);
  }
}

/**
 * Show meeting insights
 */
async function cmdMeetings() {
  header('CodeIntel Meeting Insights');
  console.log(`${DIM}  Connecting to Microsoft 365...${RESET}`);

  const workiq = await createWorkIQClient({
    tenantId: process.env.WORKIQ_TENANT_ID,
  });

  const meetingsResult = await workiq.getMeetings();
  const meetings = Array.isArray(meetingsResult.data) ? meetingsResult.data : [];
  const insights = analyzeMeetings(meetings);

  const sourceLabel = meetingsResult.source === 'workiq'
    ? `${GREEN}Live M365 data${RESET}`
    : `${YELLOW}Demo data (connect WorkIQ for live data)${RESET}`;
  console.log(`  ${DIM}Source:${RESET} ${sourceLabel}\n`);

  subheader(`${insights.load.emoji} Meeting Load: ${insights.load.level.toUpperCase()}`);
  console.log();
  item('📅', 'Total Meetings', insights.summary.total);
  item('⏰', 'Total Hours', insights.summary.totalHours);
  item('📊', 'Daily Avg', `${insights.summary.dailyAvgHours} hrs`);
  item('✅', 'Completed', insights.summary.completed);
  item('⏳', 'Upcoming', insights.summary.upcoming);
  divider();
  console.log(`  ${DIM}${insights.load.advice}${RESET}`);

  if (insights.topCollaborators.length > 0) {
    console.log();
    subheader('🤝 Top Collaborators');
    insights.topCollaborators.forEach(c => {
      console.log(`    ${c.name} (${c.meetings} meetings)`);
    });
  }

  if (insights.actionItems.length > 0) {
    console.log();
    subheader('📋 Meeting Action Items');
    insights.actionItems.slice(0, 5).forEach(a => {
      console.log(`    • ${a.task} ${DIM}(${a.source})${RESET}`);
    });
  }

  console.log();
}

/**
 * Show team bandwidth analysis
 */
async function cmdTeam() {
  header('CodeIntel Team Bandwidth');
  console.log(`${DIM}  Analyzing team capacity...${RESET}`);

  const workiq = await createWorkIQClient({
    tenantId: process.env.WORKIQ_TENANT_ID,
  });

  const bandwidthResult = await workiq.getTeamBandwidth();
  const teamData = Array.isArray(bandwidthResult.data) ? bandwidthResult.data : [];
  const bandwidth = analyzeTeamBandwidth(teamData);

  const sourceLabel = bandwidthResult.source === 'workiq'
    ? `${GREEN}Live M365 data${RESET}`
    : `${YELLOW}Demo data${RESET}`;
  console.log(`  ${DIM}Source:${RESET} ${sourceLabel}\n`);

  subheader(`${bandwidth.health.emoji} Team Health: ${bandwidth.health.status.toUpperCase()}`);
  console.log();
  item('👥', 'Team Size', bandwidth.teamSize);
  item('📊', 'Avg Utilization', `${bandwidth.avgUtilization}%`);
  item('📅', 'Avg Meeting Hrs/wk', bandwidth.avgMeetingHours);
  item('🎯', 'Avg Focus Hrs/wk', bandwidth.avgFocusHours);
  divider();

  subheader('Members');
  bandwidth.members.forEach(m => {
    const bar = '█'.repeat(Math.round(m.utilization / 10)) + '░'.repeat(10 - Math.round(m.utilization / 10));
    console.log(`    ${m.statusEmoji} ${m.name.padEnd(16)} ${DIM}${m.role.padEnd(12)}${RESET} ${bar} ${m.utilization}%`);
  });

  console.log(`\n  ${DIM}${bandwidth.health.advice}${RESET}\n`);
}

/**
 * Show action items
 */
async function cmdActions() {
  header('CodeIntel Action Items');

  const workiq = await createWorkIQClient({
    tenantId: process.env.WORKIQ_TENANT_ID,
  });

  const actionsResult = await workiq.getActionItems();
  const items = Array.isArray(actionsResult.data) ? actionsResult.data : [];
  const analysis = analyzeActionItems(items);

  item('📋', 'Total', analysis.total);
  item('🔴', 'Urgent', analysis.urgentCount);
  item('⏳', 'Pending', analysis.byStatus.pending.length);
  item('🔄', 'In Progress', analysis.byStatus.inProgress.length);
  divider();

  analysis.prioritized.forEach(a => {
    const color = priorityColor(a.priority);
    const statusIcon = a.status === 'in-progress' ? '🔄' : a.status === 'completed' ? '✅' : '⬜';
    console.log(`    ${statusIcon} ${color}[${a.priority.toUpperCase()}]${RESET} ${a.task}`);
    console.log(`       ${DIM}${a.source} · Due: ${a.dueDate} · ${a.assignee}${RESET}`);
  });

  console.log();
}

/**
 * Show cross-platform intelligence insights
 */
async function cmdInsights(repoArg) {
  header('CodeIntel Cross-Platform Intelligence');

  let repoStory = null;
  if (repoArg) {
    const [owner, repo] = repoArg.split('/');
    if (owner && repo) {
      console.log(`${DIM}  Fetching GitHub data for ${owner}/${repo}...${RESET}`);
      const github = createGitHubClient(process.env.GITHUB_TOKEN);
      try {
        const [repoInfo, commits, issues, pullRequests, contributors, languages] = await Promise.all([
          github.getRepo(owner, repo),
          github.getCommits(owner, repo, { perPage: 30 }),
          github.getIssues(owner, repo, { perPage: 30 }),
          github.getPullRequests(owner, repo, { perPage: 30 }),
          github.getContributors(owner, repo, { perPage: 10 }),
          github.getLanguages(owner, repo),
        ]);
        repoStory = generateRepositoryStory({
          repo: repoInfo, commits, issues, pullRequests, contributors, languages,
        });
      } catch (error) {
        console.warn(`  ${YELLOW}Could not fetch repo: ${error.message}${RESET}`);
      }
    }
  }

  console.log(`${DIM}  Fetching Microsoft 365 data...${RESET}`);
  const workiq = await createWorkIQClient({
    tenantId: process.env.WORKIQ_TENANT_ID,
  });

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
  const actionItems = analyzeActionItems(actionsData);
  const crossInsights = generateCrossInsights(repoStory, meetingInsights, bandwidth, actionItems);

  crossInsights.forEach(insight => {
    const color = insight.type === 'alert' ? RED
      : insight.type === 'warning' ? YELLOW
      : insight.type === 'positive' ? GREEN
      : BLUE;
    console.log(`  ${insight.emoji} ${color}${BOLD}${insight.title}${RESET}`);
    console.log(`    ${insight.detail}`);
    console.log();
  });
}

/**
 * Ask WorkIQ a free-form question
 */
async function cmdAsk(question) {
  if (!question) {
    console.error(`${RED}Usage: codeintel ask "<your question>"${RESET}`);
    process.exit(1);
  }

  header('CodeIntel Ask');
  console.log(`${DIM}  Question: ${question}${RESET}`);
  console.log(`${DIM}  Connecting to WorkIQ...${RESET}\n`);

  const workiq = await createWorkIQClient({
    tenantId: process.env.WORKIQ_TENANT_ID,
  });

  const result = await workiq.ask(question);
  console.log(`  ${result.data}\n`);
}

// ═══════════════ Main ═══════════════

function showHelp() {
  console.log(`
${BOLD}${CYAN}CodeIntel CLI${RESET} — Team Intelligence from the Command Line

${BOLD}Usage:${RESET}
  node src/cli.js ${GREEN}<command>${RESET} [options]

${BOLD}Commands:${RESET}
  ${GREEN}status${RESET} <owner/repo>     Repository pulse and health check
  ${GREEN}meetings${RESET}                Meeting insights from Microsoft 365
  ${GREEN}team${RESET}                    Team bandwidth and capacity analysis
  ${GREEN}actions${RESET}                 Prioritized action items across platforms
  ${GREEN}insights${RESET} [owner/repo]   Cross-platform intelligence report
  ${GREEN}ask${RESET} "<question>"         Ask WorkIQ a natural language question

${BOLD}Environment:${RESET}
  GITHUB_TOKEN         GitHub personal access token
  WORKIQ_TENANT_ID     Microsoft Entra tenant ID (optional)

${BOLD}Examples:${RESET}
  node src/cli.js status microsoft/vscode
  node src/cli.js meetings
  node src/cli.js insights microsoft/vscode
  node src/cli.js ask "What meetings do I have tomorrow?"
`);
}

const [, , command, ...args] = process.argv;

switch (command) {
  case 'status':
    cmdStatus(args[0]);
    break;
  case 'meetings':
    cmdMeetings();
    break;
  case 'team':
    cmdTeam();
    break;
  case 'actions':
    cmdActions();
    break;
  case 'insights':
    cmdInsights(args[0]);
    break;
  case 'ask':
    cmdAsk(args.join(' '));
    break;
  case 'help':
  case '--help':
  case '-h':
    showHelp();
    break;
  default:
    showHelp();
    break;
}
