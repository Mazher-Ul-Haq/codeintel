/**
 * CodeIntel - Story Generator
 * 
 * Transforms raw GitHub repository data into engaging narratives.
 * Creates "chapters" of a repository's development journey,
 * contributor spotlights, and creative commit summaries.
 */

/**
 * Story archetypes for narrative variety
 */
const STORY_ARCHETYPES = [
  { tone: 'epic', opener: 'In a realm of endless code...', style: 'fantasy' },
  { tone: 'detective', opener: 'The repository held secrets waiting to be uncovered...', style: 'mystery' },
  { tone: 'adventure', opener: 'A journey of a thousand commits begins with a single push...', style: 'adventure' },
  { tone: 'documentary', opener: 'Behind the scenes of one of the most active projects...', style: 'documentary' },
  { tone: 'comedy', opener: 'You won\'t believe what these developers have been up to...', style: 'lighthearted' },
];

/**
 * Generate a creative title for a time period
 */
function generateChapterTitle(commits, index) {
  const titles = [
    'The Genesis',
    'Rising Action',
    'The Great Refactor',
    'Bug Hunters Unite',
    'Feature Frenzy',
    'The Merge Conflict Saga',
    'Dawn of a New Sprint',
    'Into the Unknown',
    'The Performance Crusade',
    'Documentation Days',
  ];

  if (commits.length === 0) return 'The Quiet Before the Storm';

  // Analyze commit messages to pick a fitting title
  const messages = commits.map(c => c.commit?.message?.toLowerCase() || '');
  const hasRefactor = messages.some(m => m.includes('refactor'));
  const hasFix = messages.some(m => m.includes('fix') || m.includes('bug'));
  const hasFeature = messages.some(m => m.includes('feat') || m.includes('add') || m.includes('new'));
  const hasDocs = messages.some(m => m.includes('doc') || m.includes('readme'));
  const hasPerf = messages.some(m => m.includes('perf') || m.includes('optim'));

  if (hasRefactor) return 'The Great Refactor';
  if (hasFix) return 'Bug Hunters Unite';
  if (hasFeature) return 'Feature Frenzy';
  if (hasDocs) return 'Documentation Days';
  if (hasPerf) return 'The Performance Crusade';

  return titles[index % titles.length];
}

/**
 * Generate contributor archetypes based on activity
 */
function getContributorArchetype(contributor, commits, prs) {
  const commitCount = contributor.contributions || 0;
  
  if (commitCount > 100) return { title: 'The Architect', emoji: '🏗️', description: 'A foundational force shaping the project\'s core' };
  if (commitCount > 50) return { title: 'The Veteran', emoji: '⚔️', description: 'A seasoned warrior of the codebase' };
  if (commitCount > 20) return { title: 'The Explorer', emoji: '🧭', description: 'Venturing into new territories of code' };
  if (commitCount > 10) return { title: 'The Artisan', emoji: '🎨', description: 'Crafting elegant solutions with care' };
  if (commitCount > 5) return { title: 'The Scout', emoji: '🔍', description: 'Keeping watch and making key contributions' };
  return { title: 'The Rising Star', emoji: '⭐', description: 'A new voice bringing fresh perspectives' };
}

/**
 * Generate a mood/energy reading for the repository
 */
function analyzeRepoMood(repo, commits, issues, prs) {
  const openIssues = issues.filter(i => i.state === 'open').length;
  const closedIssues = issues.filter(i => i.state === 'closed').length;
  const mergedPRs = prs.filter(p => p.merged_at).length;
  const recentCommits = commits.length;

  let energy = 0;
  let mood = 'calm';
  let emoji = '😌';
  let description = '';

  // Calculate energy score (0-100)
  energy = Math.min(100, (recentCommits * 2) + (mergedPRs * 5));

  if (energy > 80) {
    mood = 'on fire';
    emoji = '🔥';
    description = 'This repo is absolutely blazing! The team is shipping at warp speed.';
  } else if (energy > 60) {
    mood = 'energized';
    emoji = '⚡';
    description = 'High energy! Development is moving at a great pace.';
  } else if (energy > 40) {
    mood = 'steady';
    emoji = '💪';
    description = 'A solid, steady rhythm of development. Consistent and reliable.';
  } else if (energy > 20) {
    mood = 'reflective';
    emoji = '🤔';
    description = 'A thoughtful pace. Quality over quantity seems to be the motto.';
  } else {
    mood = 'hibernating';
    emoji = '💤';
    description = 'The repo is taking a rest. Perhaps gathering strength for the next big push.';
  }

  // Health score
  const healthScore = closedIssues > 0 
    ? Math.round((closedIssues / (openIssues + closedIssues)) * 100) 
    : 50;

  return { energy, mood, emoji, description, healthScore };
}

/**
 * Generate the full repository story
 */
export function generateRepositoryStory(repoData) {
  const { repo, commits, issues, pullRequests, contributors, languages } = repoData;

  // Pick a random story archetype
  const archetype = STORY_ARCHETYPES[Math.floor(Math.random() * STORY_ARCHETYPES.length)];
  
  // Analyze mood
  const mood = analyzeRepoMood(repo, commits, issues, pullRequests);

  // Generate chapter from commits
  const chapter = {
    number: 1,
    title: generateChapterTitle(commits, 0),
    commitCount: commits.length,
    highlights: commits.slice(0, 5).map(c => ({
      message: c.commit?.message?.split('\n')[0] || 'Silent commit',
      author: c.commit?.author?.name || c.author?.login || 'Anonymous',
      date: c.commit?.author?.date || null,
      sha: c.sha?.substring(0, 7) || '???',
    })),
  };

  // Generate contributor spotlights  
  const spotlights = (contributors || []).slice(0, 6).map((c, i) => {
    const archetype = getContributorArchetype(c, commits, pullRequests);
    return {
      login: c.login,
      avatarUrl: c.avatar_url,
      contributions: c.contributions,
      ...archetype,
    };
  });

  // Language breakdown for the "DNA" section
  const totalBytes = Object.values(languages || {}).reduce((sum, bytes) => sum + bytes, 0);
  const languageDna = Object.entries(languages || {}).map(([lang, bytes]) => ({
    language: lang,
    percentage: totalBytes > 0 ? Math.round((bytes / totalBytes) * 100) : 0,
    bytes,
  })).sort((a, b) => b.percentage - a.percentage);

  // PR journey stats
  const prStats = {
    total: pullRequests.length,
    open: pullRequests.filter(p => p.state === 'open').length,
    merged: pullRequests.filter(p => p.merged_at).length,
    closed: pullRequests.filter(p => p.state === 'closed' && !p.merged_at).length,
  };

  // Issue stats
  const issueStats = {
    total: issues.filter(i => !i.pull_request).length,
    open: issues.filter(i => !i.pull_request && i.state === 'open').length,
    closed: issues.filter(i => !i.pull_request && i.state === 'closed').length,
  };

  // Generate narrative summary
  const narrative = generateNarrative(repo, mood, chapter, spotlights, archetype);

  return {
    repo: {
      name: repo.full_name || repo.name,
      description: repo.description,
      stars: repo.stargazers_count,
      forks: repo.forks_count,
      watchers: repo.watchers_count,
      defaultBranch: repo.default_branch,
      createdAt: repo.created_at,
      updatedAt: repo.updated_at,
      homepage: repo.homepage,
    },
    archetype,
    mood,
    chapter,
    spotlights,
    languageDna,
    prStats,
    issueStats,
    narrative,
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Generate a narrative summary paragraph
 */
function generateNarrative(repo, mood, chapter, spotlights, archetype) {
  const repoName = repo.full_name || repo.name;
  const topContributor = spotlights[0];

  let narrative = `${archetype.opener}\n\n`;

  narrative += `**${repoName}** is a repository that pulses with ${mood.mood} energy ${mood.emoji}. `;

  if (repo.description) {
    narrative += `Described as "${repo.description}", it has captured the attention of `;
    narrative += `${repo.stargazers_count?.toLocaleString() || 0} stargazers and `;
    narrative += `${repo.forks_count?.toLocaleString() || 0} contributors who forked their own paths.\n\n`;
  }

  narrative += `In the latest chapter, "${chapter.title}", `;
  narrative += `the team delivered ${chapter.commitCount} commits. `;

  if (topContributor) {
    narrative += `Leading the charge is **${topContributor.login}** ${topContributor.emoji}, `;
    narrative += `${topContributor.description.toLowerCase()}, `;
    narrative += `with ${topContributor.contributions} contributions to the project.\n\n`;
  }

  narrative += `\n${mood.description}`;

  return narrative;
}

/**
 * Generate commit poetry - transforms commit messages into creative haiku-like format
 */
export function generateCommitPoetry(commits) {
  return commits.slice(0, 10).map(commit => {
    const message = commit.commit?.message?.split('\n')[0] || 'Silent change';
    const author = commit.commit?.author?.name || 'Anonymous';
    const date = commit.commit?.author?.date 
      ? new Date(commit.commit.author.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      : 'Timeless';

    // Create a poetic interpretation
    const words = message.split(' ');
    let poeticLine = '';
    
    if (message.toLowerCase().startsWith('fix')) {
      poeticLine = `🔧 A flaw was found, and swiftly mended`;
    } else if (message.toLowerCase().startsWith('feat') || message.toLowerCase().startsWith('add')) {
      poeticLine = `✨ New horizons opened, features ascended`;
    } else if (message.toLowerCase().startsWith('refactor')) {
      poeticLine = `🔄 The old made new, structure transcended`;
    } else if (message.toLowerCase().startsWith('doc')) {
      poeticLine = `📖 Words of wisdom, carefully penned`;
    } else if (message.toLowerCase().startsWith('test')) {
      poeticLine = `🧪 Trust verified, the code defended`;
    } else if (message.toLowerCase().includes('merge')) {
      poeticLine = `🤝 Two paths converged, now interblended`;
    } else {
      poeticLine = `💻 Code was written, intent intended`;
    }

    return {
      original: message,
      poetic: poeticLine,
      author,
      date,
      sha: commit.sha?.substring(0, 7),
    };
  });
}
