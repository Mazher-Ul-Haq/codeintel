/**
 * CodeIntel - Express Web Server
 * 
 * Serves the CodeIntel web dashboard and provides REST API endpoints
 * for the frontend to consume repository story data.
 * 
 * Security: All sensitive configuration is loaded from environment
 * variables. No credentials are hardcoded.
 */

import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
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

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || 'localhost';

// Create GitHub client with token from environment
const githubToken = process.env.GITHUB_TOKEN;
const github = createGitHubClient(githubToken);

// Serve static files
app.use(express.static(join(__dirname, '..', 'public')));
app.use(express.json());

/**
 * Health check endpoint
 */
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'CodeIntel',
    version: '1.0.0',
  });
});

/**
 * Analyze a repository and get the full story
 * GET /api/story/:owner/:repo
 */
app.get('/api/story/:owner/:repo', async (req, res) => {
  const { owner, repo } = req.params;

  try {
    const [repoInfo, commits, issues, pullRequests, contributors, languages] = await Promise.all([
      github.getRepo(owner, repo),
      github.getCommits(owner, repo, { perPage: 30 }),
      github.getIssues(owner, repo, { perPage: 30 }),
      github.getPullRequests(owner, repo, { perPage: 30 }),
      github.getContributors(owner, repo, { perPage: 10 }),
      github.getLanguages(owner, repo),
    ]);

    const repoData = { repo: repoInfo, commits, issues, pullRequests, contributors, languages };
    const story = generateRepositoryStory(repoData);

    res.json({ success: true, story });
  } catch (error) {
    console.error(`Error analyzing ${owner}/${repo}:`, error.message);
    res.status(error.message.includes('404') ? 404 : 500).json({
      success: false,
      error: error.message.includes('404')
        ? `Repository ${owner}/${repo} not found`
        : 'Failed to analyze repository. Please check your GitHub token and try again.',
    });
  }
});

/**
 * Get commit poetry for a repository
 * GET /api/poetry/:owner/:repo
 */
app.get('/api/poetry/:owner/:repo', async (req, res) => {
  const { owner, repo } = req.params;

  try {
    const commits = await github.getCommits(owner, repo, { perPage: 10 });
    const poetry = generateCommitPoetry(commits);
    res.json({ success: true, poetry });
  } catch (error) {
    console.error(`Error fetching poetry for ${owner}/${repo}:`, error.message);
    res.status(500).json({ success: false, error: 'Failed to generate commit poetry' });
  }
});

/**
 * Get repository languages
 * GET /api/languages/:owner/:repo
 */
app.get('/api/languages/:owner/:repo', async (req, res) => {
  const { owner, repo } = req.params;

  try {
    const languages = await github.getLanguages(owner, repo);
    res.json({ success: true, languages });
  } catch (error) {
    console.error(`Error fetching languages for ${owner}/${repo}:`, error.message);
    res.status(500).json({ success: false, error: 'Failed to fetch languages' });
  }
});

// ═══════════════════════════════════════════════════════════════
// Business Intelligence API Endpoints (WorkIQ MCP Integration)
// ═══════════════════════════════════════════════════════════════

// Lazy-initialized WorkIQ client
let workiqClient = null;
async function getWorkIQ() {
  if (!workiqClient) {
    workiqClient = await createWorkIQClient({
      tenantId: process.env.WORKIQ_TENANT_ID,
    });
  }
  return workiqClient;
}

/**
 * Get meeting insights
 * GET /api/meetings
 */
app.get('/api/meetings', async (req, res) => {
  try {
    const workiq = await getWorkIQ();
    const meetingsResult = await workiq.getMeetings();
    const meetings = Array.isArray(meetingsResult.data) ? meetingsResult.data : [];
    const insights = analyzeMeetings(meetings);
    res.json({
      success: true,
      source: meetingsResult.source,
      meetings: meetings,
      insights,
    });
  } catch (error) {
    console.error('Error fetching meetings:', error.message);
    res.status(500).json({ success: false, error: 'Failed to fetch meeting insights' });
  }
});

/**
 * Get team bandwidth analysis
 * GET /api/team-bandwidth
 */
app.get('/api/team-bandwidth', async (req, res) => {
  try {
    const workiq = await getWorkIQ();
    const bandwidthResult = await workiq.getTeamBandwidth();
    const teamData = Array.isArray(bandwidthResult.data) ? bandwidthResult.data : [];
    const analysis = analyzeTeamBandwidth(teamData);
    res.json({
      success: true,
      source: bandwidthResult.source,
      bandwidth: analysis,
    });
  } catch (error) {
    console.error('Error fetching team bandwidth:', error.message);
    res.status(500).json({ success: false, error: 'Failed to analyze team bandwidth' });
  }
});

/**
 * Get prioritized action items
 * GET /api/action-items
 */
app.get('/api/action-items', async (req, res) => {
  try {
    const workiq = await getWorkIQ();
    const actionsResult = await workiq.getActionItems();
    const items = Array.isArray(actionsResult.data) ? actionsResult.data : [];
    const analysis = analyzeActionItems(items);
    res.json({
      success: true,
      source: actionsResult.source,
      actionItems: analysis,
    });
  } catch (error) {
    console.error('Error fetching action items:', error.message);
    res.status(500).json({ success: false, error: 'Failed to fetch action items' });
  }
});

/**
 * Get cross-platform intelligence (combines GitHub + M365)
 * GET /api/insights/:owner/:repo
 */
app.get('/api/insights/:owner/:repo', async (req, res) => {
  const { owner, repo } = req.params;

  try {
    // Fetch GitHub data and M365 data in parallel
    const workiq = await getWorkIQ();

    const [repoInfo, commits, issues, pullRequests, contributors, languages, meetingsResult, bandwidthResult, actionsResult] = await Promise.all([
      github.getRepo(owner, repo),
      github.getCommits(owner, repo, { perPage: 30 }),
      github.getIssues(owner, repo, { perPage: 30 }),
      github.getPullRequests(owner, repo, { perPage: 30 }),
      github.getContributors(owner, repo, { perPage: 10 }),
      github.getLanguages(owner, repo),
      workiq.getMeetings(),
      workiq.getTeamBandwidth(),
      workiq.getActionItems(),
    ]);

    const repoData = { repo: repoInfo, commits, issues, pullRequests, contributors, languages };
    const story = generateRepositoryStory(repoData);

    const meetingsData = Array.isArray(meetingsResult.data) ? meetingsResult.data : [];
    const bandwidthData = Array.isArray(bandwidthResult.data) ? bandwidthResult.data : [];
    const actionsData = Array.isArray(actionsResult.data) ? actionsResult.data : [];

    const meetingInsights = analyzeMeetings(meetingsData);
    const bandwidth = analyzeTeamBandwidth(bandwidthData);
    const actionItemAnalysis = analyzeActionItems(actionsData);
    const crossInsights = generateCrossInsights(story, meetingInsights, bandwidth, actionItemAnalysis);

    res.json({
      success: true,
      story,
      meetingInsights,
      bandwidth,
      actionItems: actionItemAnalysis,
      crossInsights,
    });
  } catch (error) {
    console.error(`Error generating insights for ${owner}/${repo}:`, error.message);
    res.status(500).json({ success: false, error: 'Failed to generate cross-platform insights' });
  }
});

// Start server
app.listen(PORT, HOST, () => {
  console.log(`\n🚀 CodeIntel Team Intelligence Hub`);
  console.log(`   http://${HOST}:${PORT}`);
  console.log(`\n📊 API Endpoints:`);
  console.log(`   GET /api/story/{owner}/{repo}       → Repository story`);
  console.log(`   GET /api/poetry/{owner}/{repo}      → Commit poetry`);
  console.log(`   GET /api/meetings                   → Meeting insights`);
  console.log(`   GET /api/team-bandwidth             → Team bandwidth`);
  console.log(`   GET /api/action-items               → Action items`);
  console.log(`   GET /api/insights/{owner}/{repo}    → Cross-platform intelligence`);
  console.log(`\n${githubToken && githubToken !== 'your_github_token_here' ? '✅ GitHub token configured' : '⚠️  No GitHub token — set GITHUB_TOKEN in .env'}`);
  console.log(`💼 WorkIQ MCP will connect on first BI request\n`);
});
