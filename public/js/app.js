/**
 * CodeIntel - Frontend Application
 * 
 * Handles UI interactions, API calls, and renders the repository
 * story dashboard with animations and creative visualizations.
 */

// Language color palette for the DNA chart
const LANG_COLORS = {
  JavaScript: '#f1e05a',
  TypeScript: '#3178c6',
  Python: '#3572A5',
  Java: '#b07219',
  'C++': '#f34b7d',
  C: '#555555',
  'C#': '#178600',
  Go: '#00ADD8',
  Rust: '#dea584',
  Ruby: '#701516',
  PHP: '#4F5D95',
  Swift: '#F05138',
  Kotlin: '#A97BFF',
  Dart: '#00B4AB',
  HTML: '#e34c26',
  CSS: '#563d7c',
  Shell: '#89e051',
  Lua: '#000080',
  Scala: '#c22d40',
  R: '#198CE7',
  Vue: '#41b883',
  Svelte: '#ff3e00',
  SCSS: '#c6538c',
  Dockerfile: '#384d54',
  Makefile: '#427819',
};

function getLanguageColor(lang) {
  return LANG_COLORS[lang] || '#8b949e';
}

// State
let currentStory = null;

/**
 * Quick pick a repository from the welcome screen
 */
function quickPick(repo) {
  document.getElementById('repoInput').value = repo;
  analyzeRepo();
}

/**
 * Main analysis function - fetches story data and renders dashboard
 */
async function analyzeRepo() {
  const input = document.getElementById('repoInput').value.trim();
  
  // Validate input format
  const match = input.match(/^([a-zA-Z0-9._-]+)\/([a-zA-Z0-9._-]+)$/);
  if (!match) {
    showError('Please enter a valid repository in the format: owner/repo (e.g., microsoft/vscode)');
    return;
  }

  const [, owner, repo] = match;

  // Show loading state
  showLoading();

  try {
    const response = await fetch(`/api/story/${owner}/${repo}`);
    const data = await response.json();

    if (!data.success) {
      showError(data.error || 'Failed to analyze repository');
      return;
    }

    currentStory = data.story;
    renderDashboard(data.story);

    // Also load commit poetry and BI data in parallel
    loadPoetry(owner, repo);
    loadBusinessIntelligence(owner, repo);
  } catch (error) {
    showError('Network error. Please make sure the server is running and try again.');
  }
}

/**
 * Load commit poetry separately
 */
async function loadPoetry(owner, repo) {
  try {
    const response = await fetch(`/api/poetry/${owner}/${repo}`);
    const data = await response.json();
    if (data.success) {
      renderPoetry(data.poetry);
    }
  } catch (error) {
    console.error('Failed to load poetry:', error);
  }
}

/**
 * Show/hide UI states
 */
function showLoading() {
  document.getElementById('welcomeState').classList.add('hidden');
  document.getElementById('errorState').classList.add('hidden');
  document.getElementById('dashboard').classList.add('hidden');
  document.getElementById('loadingState').classList.remove('hidden');

  // Update button state
  const btn = document.getElementById('analyzeBtn');
  btn.querySelector('.btn-text').classList.add('hidden');
  btn.querySelector('.btn-loader').classList.remove('hidden');
  btn.disabled = true;
}

function showDashboard() {
  document.getElementById('welcomeState').classList.add('hidden');
  document.getElementById('loadingState').classList.add('hidden');
  document.getElementById('errorState').classList.add('hidden');
  document.getElementById('dashboard').classList.remove('hidden');
  resetButton();
}

function showError(message) {
  document.getElementById('welcomeState').classList.add('hidden');
  document.getElementById('loadingState').classList.add('hidden');
  document.getElementById('dashboard').classList.add('hidden');
  document.getElementById('errorState').classList.remove('hidden');
  document.getElementById('errorMessage').textContent = message;
  resetButton();
}

function dismissError() {
  document.getElementById('errorState').classList.add('hidden');
  document.getElementById('welcomeState').classList.remove('hidden');
}

function resetButton() {
  const btn = document.getElementById('analyzeBtn');
  btn.querySelector('.btn-text').classList.remove('hidden');
  btn.querySelector('.btn-loader').classList.add('hidden');
  btn.disabled = false;
}

/**
 * Render the full dashboard
 */
function renderDashboard(story) {
  // Repo header
  document.getElementById('repoName').textContent = story.repo.name;
  document.getElementById('repoDescription').textContent = story.repo.description || 'No description provided';
  document.getElementById('repoStars').textContent = (story.repo.stars || 0).toLocaleString();
  document.getElementById('repoForks').textContent = (story.repo.forks || 0).toLocaleString();
  document.getElementById('repoWatchers').textContent = (story.repo.watchers || 0).toLocaleString();

  // Mood badge
  document.getElementById('moodEmoji').textContent = story.mood.emoji;
  document.getElementById('moodLabel').textContent = story.mood.mood;
  document.getElementById('moodDescription').textContent = story.mood.description;

  // Energy bars (animate after render)
  showDashboard();

  requestAnimationFrame(() => {
    setTimeout(() => {
      document.getElementById('energyBar').style.width = `${story.mood.energy}%`;
      document.getElementById('energyValue').textContent = story.mood.energy;
      document.getElementById('healthBar').style.width = `${story.mood.healthScore}%`;
      document.getElementById('healthValue').textContent = `${story.mood.healthScore}%`;
    }, 200);
  });

  // Narrative
  renderNarrative(story.narrative);

  // Language DNA
  renderDnaChart(story.languageDna);

  // Contributor Spotlights
  renderSpotlights(story.spotlights);

  // Chapter
  renderChapter(story.chapter);

  // Stats
  renderStats(story);
}

/**
 * Render the narrative story with markdown-like formatting
 * Escapes HTML first to prevent XSS, then applies safe formatting
 */
function renderNarrative(narrative) {
  const container = document.getElementById('narrativeContent');
  // Escape HTML first to prevent XSS, then apply safe bold formatting
  const escaped = escapeHtml(narrative);
  const html = escaped
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>');
  container.innerHTML = html;
}

/**
 * Render the Code DNA chart
 */
function renderDnaChart(languages) {
  const container = document.getElementById('dnaChart');
  container.innerHTML = '';

  languages.slice(0, 8).forEach((lang, i) => {
    const row = document.createElement('div');
    row.className = 'dna-bar-row';

    const color = getLanguageColor(lang.language);

    row.innerHTML = `
      <span class="dna-lang">${escapeHtml(lang.language)}</span>
      <div class="dna-bar-track">
        <div class="dna-bar-fill" style="background: ${escapeHtml(color)}; width: 0%;" data-width="${Number(lang.percentage)}"></div>
      </div>
      <span class="dna-percent">${Number(lang.percentage)}%</span>
    `;

    container.appendChild(row);

    // Animate bar
    requestAnimationFrame(() => {
      setTimeout(() => {
        row.querySelector('.dna-bar-fill').style.width = `${lang.percentage}%`;
      }, 300 + i * 100);
    });
  });
}

/**
 * Render Contributor Spotlights
 */
function renderSpotlights(spotlights) {
  const grid = document.getElementById('spotlightsGrid');
  grid.innerHTML = '';

  spotlights.forEach(s => {
    const card = document.createElement('div');
    card.className = 'spotlight-card';
    card.innerHTML = `
      <img class="spotlight-avatar" src="${escapeHtml(s.avatarUrl)}" alt="${escapeHtml(s.login)}" loading="lazy" />
      <div class="spotlight-name">${escapeHtml(s.login)}</div>
      <div class="spotlight-title">${escapeHtml(s.emoji)} ${escapeHtml(s.title)}</div>
      <div class="spotlight-desc">${escapeHtml(s.description)}</div>
      <div class="spotlight-contributions">${Number(s.contributions)} contributions</div>
    `;
    grid.appendChild(card);
  });
}

/**
 * Render Commit Poetry
 */
function renderPoetry(poetry) {
  const list = document.getElementById('poetryList');
  list.innerHTML = '';

  poetry.forEach(poem => {
    const item = document.createElement('div');
    item.className = 'poetry-item';
    item.innerHTML = `
      <div class="poetry-poetic">${escapeHtml(poem.poetic)}</div>
      <div class="poetry-original">"${escapeHtml(poem.original)}"</div>
      <div class="poetry-meta">
        <span>${escapeHtml(poem.author)}</span>
        <span>${escapeHtml(poem.sha)} · ${escapeHtml(poem.date)}</span>
      </div>
    `;
    list.appendChild(item);
  });
}

/**
 * Render Chapter Highlights
 */
function renderChapter(chapter) {
  document.getElementById('chapterTitle').textContent = chapter.title;
  const container = document.getElementById('chapterCommits');
  container.innerHTML = '';

  chapter.highlights.forEach(commit => {
    const item = document.createElement('div');
    item.className = 'commit-item';
    item.innerHTML = `
      <span class="commit-sha">${escapeHtml(commit.sha)}</span>
      <span class="commit-message">${escapeHtml(commit.message)}</span>
      <span class="commit-author">${escapeHtml(commit.author)}</span>
    `;
    container.appendChild(item);
  });
}

/**
 * Render Stats
 */
function renderStats(story) {
  document.getElementById('prTotal').textContent = story.prStats.total;
  document.getElementById('prOpen').textContent = `${story.prStats.open} open`;
  document.getElementById('prMerged').textContent = `${story.prStats.merged} merged`;

  document.getElementById('issueTotal').textContent = story.issueStats.total;
  document.getElementById('issueOpen').textContent = `${story.issueStats.open} open`;
  document.getElementById('issueClosed').textContent = `${story.issueStats.closed} closed`;

  document.getElementById('commitCount').textContent = story.chapter.commitCount;
}

/**
 * Escape HTML to prevent XSS
 */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Handle Enter key in search input
 */
document.getElementById('repoInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    analyzeRepo();
  }
});

// ════════════════════════════════════════════════════════════════════
// Business Intelligence (WorkIQ MCP Integration)
// ════════════════════════════════════════════════════════════════════

/**
 * Load all BI data in parallel
 */
async function loadBusinessIntelligence(owner, repo) {
  try {
    const [meetingRes, bandwidthRes, actionsRes, insightsRes] = await Promise.all([
      fetch('/api/meetings').then(r => r.json()),
      fetch('/api/team-bandwidth').then(r => r.json()),
      fetch('/api/action-items').then(r => r.json()),
      fetch(`/api/insights/${owner}/${repo}`).then(r => r.json()),
    ]);

    // Source label
    const src = meetingRes.source === 'workiq' ? 'Live Microsoft 365 data via WorkIQ' : 'Demo data — install WorkIQ MCP for live M365 data';
    document.getElementById('biSourceLabel').textContent = src;

    if (meetingRes.success) renderMeetingInsights(meetingRes);
    if (bandwidthRes.success) renderBandwidth(bandwidthRes.bandwidth);
    if (actionsRes.success) renderActionItems(actionsRes.actionItems);
    if (insightsRes.success && insightsRes.crossInsights) renderCrossInsights(insightsRes.crossInsights);
  } catch (error) {
    console.error('Failed to load BI data:', error);
    document.getElementById('biSourceLabel').textContent = 'Could not load M365 data';
  }
}

/**
 * Render Meeting Insights
 */
function renderMeetingInsights(data) {
  const insights = data.insights;
  if (!insights) return;

  // Meeting load header
  const loadEl = document.getElementById('meetingLoad');
  loadEl.innerHTML = `
    <span class="meeting-load-emoji">${escapeHtml(insights.load.emoji)}</span>
    <div class="meeting-load-info">
      <h4>Meeting Load: ${escapeHtml(insights.load.level.toUpperCase())}</h4>
      <p class="meeting-load-advice">${escapeHtml(insights.load.advice)}</p>
    </div>
  `;

  // Stats
  const statsEl = document.getElementById('meetingStats');
  statsEl.innerHTML = `
    <div class="meeting-stat"><div class="meeting-stat-value">${Number(insights.summary.total)}</div><div class="meeting-stat-label">Total</div></div>
    <div class="meeting-stat"><div class="meeting-stat-value">${Number(insights.summary.totalHours)}</div><div class="meeting-stat-label">Hours</div></div>
    <div class="meeting-stat"><div class="meeting-stat-value">${Number(insights.summary.dailyAvgHours)}</div><div class="meeting-stat-label">Daily Avg (hrs)</div></div>
    <div class="meeting-stat"><div class="meeting-stat-value">${Number(insights.summary.upcoming)}</div><div class="meeting-stat-label">Upcoming</div></div>
    <div class="meeting-stat"><div class="meeting-stat-value">${Number(insights.summary.completed)}</div><div class="meeting-stat-label">Completed</div></div>
  `;

  // Top collaborators
  const collabEl = document.getElementById('topCollaborators');
  if (insights.topCollaborators && insights.topCollaborators.length > 0) {
    let html = '<h4>🤝 Top Collaborators</h4><div class="collaborator-list">';
    insights.topCollaborators.forEach(c => {
      html += `<span class="collaborator-chip">${escapeHtml(c.name)} <span class="collab-count">${Number(c.meetings)}</span></span>`;
    });
    html += '</div>';
    collabEl.innerHTML = html;
  }
}

/**
 * Render Team Bandwidth
 */
function renderBandwidth(bandwidth) {
  if (!bandwidth) return;

  // Health header
  const healthEl = document.getElementById('bandwidthHealth');
  healthEl.innerHTML = `
    <span class="bandwidth-health-emoji">${escapeHtml(bandwidth.health.emoji)}</span>
    <div class="bandwidth-health-info">
      <h4>Team Health: ${escapeHtml(bandwidth.health.status.toUpperCase())} · Avg Utilization: ${Number(bandwidth.avgUtilization)}%</h4>
      <p class="bandwidth-health-advice">${escapeHtml(bandwidth.health.advice)}</p>
    </div>
  `;

  // Members
  const membersEl = document.getElementById('bandwidthMembers');
  membersEl.innerHTML = '';
  bandwidth.members.forEach((m, i) => {
    const barColor = m.utilization > 85 ? 'red' : m.utilization > 70 ? 'yellow' : 'green';
    const row = document.createElement('div');
    row.className = 'bw-member-row';
    row.innerHTML = `
      <span class="bw-member-status">${escapeHtml(m.statusEmoji)}</span>
      <span class="bw-member-name">${escapeHtml(m.name)}</span>
      <span class="bw-member-role">${escapeHtml(m.role)}</span>
      <div class="bw-bar-track"><div class="bw-bar-fill ${barColor}" style="width: 0%" data-width="${Number(m.utilization)}"></div></div>
      <span class="bw-percent">${Number(m.utilization)}%</span>
    `;
    membersEl.appendChild(row);

    // Animate
    requestAnimationFrame(() => {
      setTimeout(() => {
        row.querySelector('.bw-bar-fill').style.width = `${m.utilization}%`;
      }, 400 + i * 80);
    });
  });
}

/**
 * Render Action Items
 */
function renderActionItems(analysis) {
  if (!analysis) return;

  // Summary badges
  const summaryEl = document.getElementById('actionsSummary');
  summaryEl.innerHTML = `
    <span class="action-count-badge urgent">🔴 ${Number(analysis.urgentCount)} Urgent</span>
    <span class="action-count-badge pending">⏳ ${Number(analysis.byStatus.pending.length)} Pending</span>
    <span class="action-count-badge progress">🔄 ${Number(analysis.byStatus.inProgress.length)} In Progress</span>
  `;

  // Items list
  const listEl = document.getElementById('actionsList');
  listEl.innerHTML = '';
  analysis.prioritized.forEach(a => {
    const statusIcon = a.status === 'in-progress' ? '🔄' : a.status === 'completed' ? '✅' : '⬜';
    const row = document.createElement('div');
    row.className = `action-row ${a.priority || ''}`;
    row.innerHTML = `
      <span class="action-status-icon">${statusIcon}</span>
      <div class="action-content">
        <div class="action-task">${escapeHtml(a.task)}</div>
        <div class="action-meta">${escapeHtml(a.source)} · Due: ${escapeHtml(a.dueDate)} · ${escapeHtml(a.assignee)}</div>
      </div>
    `;
    listEl.appendChild(row);
  });
}

/**
 * Render Cross-Platform Insights
 */
function renderCrossInsights(insights) {
  if (!insights || insights.length === 0) return;

  const listEl = document.getElementById('insightsList');
  listEl.innerHTML = '';
  insights.forEach(insight => {
    const item = document.createElement('div');
    item.className = `insight-item ${insight.type || 'info'}`;
    item.innerHTML = `
      <span class="insight-emoji">${escapeHtml(insight.emoji)}</span>
      <div>
        <div class="insight-title">${escapeHtml(insight.title)}</div>
        <div class="insight-detail">${escapeHtml(insight.detail)}</div>
      </div>
    `;
    listEl.appendChild(item);
  });
}
