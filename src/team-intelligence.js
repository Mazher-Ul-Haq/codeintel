/**
 * CodeIntel - Team Intelligence Engine
 *
 * Aggregates and correlates data from GitHub (dev activity) and
 * Microsoft 365 via WorkIQ (meetings, emails, Teams) to produce
 * business intelligence insights: meeting analytics, team bandwidth,
 * action items, and trend detection.
 */

/**
 * Analyze meetings to generate insights
 */
export function analyzeMeetings(meetings) {
  const total = meetings.length;
  const upcoming = meetings.filter(m => m.status === 'upcoming').length;
  const completed = meetings.filter(m => m.status === 'completed').length;

  // Category breakdown
  const categories = {};
  meetings.forEach(m => {
    const cat = m.category || 'other';
    categories[cat] = (categories[cat] || 0) + 1;
  });

  // Total meeting hours
  const totalMinutes = meetings.reduce((sum, m) => {
    const mins = parseInt(m.duration) || 30;
    return sum + mins;
  }, 0);

  // All action items across meetings
  const actionItems = meetings.flatMap(m => 
    (m.actionItems || []).map(item => ({
      task: item,
      source: `Meeting: ${m.title}`,
      meetingTime: m.time,
    }))
  );

  // Meeting load assessment
  let loadLevel, loadEmoji, loadAdvice;
  const dailyMeetingHours = totalMinutes / 60 / 5; // assume 5-day week

  if (dailyMeetingHours > 5) {
    loadLevel = 'critical';
    loadEmoji = '🔴';
    loadAdvice = 'Meeting overload detected! Consider declining non-essential meetings and protecting focus time.';
  } else if (dailyMeetingHours > 3) {
    loadLevel = 'heavy';
    loadEmoji = '🟠';
    loadAdvice = 'Heavy meeting load. Try batching meetings to create focus blocks.';
  } else if (dailyMeetingHours > 1.5) {
    loadLevel = 'balanced';
    loadEmoji = '🟢';
    loadAdvice = 'Good meeting balance! Enough focus time for deep work.';
  } else {
    loadLevel = 'light';
    loadEmoji = '🔵';
    loadAdvice = 'Light meeting schedule. Great for focused development sprints!';
  }

  // Attendee frequency (who you meet with most)
  const attendeeFreq = {};
  meetings.forEach(m => {
    (m.attendees || []).forEach(a => {
      attendeeFreq[a] = (attendeeFreq[a] || 0) + 1;
    });
  });
  const topCollaborators = Object.entries(attendeeFreq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, count]) => ({ name, meetings: count }));

  return {
    summary: {
      total,
      upcoming,
      completed,
      totalHours: Math.round(totalMinutes / 60 * 10) / 10,
      dailyAvgHours: Math.round(dailyMeetingHours * 10) / 10,
    },
    load: { level: loadLevel, emoji: loadEmoji, advice: loadAdvice },
    categories,
    actionItems,
    topCollaborators,
  };
}

/**
 * Analyze team bandwidth from calendar and activity data
 */
export function analyzeTeamBandwidth(teamData) {
  const teamSize = teamData.length;

  // Average utilization
  const avgUtilization = Math.round(
    teamData.reduce((sum, m) => sum + m.utilization, 0) / teamSize
  );

  // Availability distribution
  const availability = {
    available: teamData.filter(m => m.availability === 'available').length,
    limited: teamData.filter(m => m.availability === 'limited').length,
    busy: teamData.filter(m => m.availability === 'busy').length,
    overloaded: teamData.filter(m => m.availability === 'overloaded').length,
  };

  // Team health
  const overloadedCount = availability.overloaded + availability.busy;
  let teamHealth, healthEmoji, healthAdvice;

  if (overloadedCount > teamSize * 0.5) {
    teamHealth = 'at-risk';
    healthEmoji = '🔴';
    healthAdvice = 'More than half the team is overloaded. Consider redistributing work or extending timelines.';
  } else if (overloadedCount > teamSize * 0.3) {
    teamHealth = 'stressed';
    healthEmoji = '🟠';
    healthAdvice = 'Several team members are stretched thin. Watch for burnout signals.';
  } else {
    teamHealth = 'healthy';
    healthEmoji = '🟢';
    healthAdvice = 'Team capacity looks good. Most members have reasonable workloads.';
  }

  // Meeting vs focus time ratio
  const avgMeetingHours = Math.round(
    teamData.reduce((sum, m) => sum + m.meetingHours, 0) / teamSize
  );
  const avgFocusHours = Math.round(
    teamData.reduce((sum, m) => sum + m.focusHours, 0) / teamSize
  );

  return {
    teamSize,
    avgUtilization,
    availability,
    health: { status: teamHealth, emoji: healthEmoji, advice: healthAdvice },
    avgMeetingHours,
    avgFocusHours,
    members: teamData.map(m => ({
      ...m,
      statusEmoji: getAvailabilityEmoji(m.availability),
    })),
  };
}

function getAvailabilityEmoji(status) {
  switch (status) {
    case 'available': return '🟢';
    case 'limited': return '🟡';
    case 'busy': return '🟠';
    case 'overloaded': return '🔴';
    default: return '⚪';
  }
}

/**
 * Prioritize and categorize action items from multiple sources
 */
export function analyzeActionItems(items) {
  const prioritized = [...items].sort((a, b) => {
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    return (priorityOrder[a.priority] || 2) - (priorityOrder[b.priority] || 2);
  });

  const byPriority = {
    high: items.filter(i => i.priority === 'high'),
    medium: items.filter(i => i.priority === 'medium'),
    low: items.filter(i => i.priority === 'low'),
  };

  const byStatus = {
    pending: items.filter(i => i.status === 'pending' || i.status === 'not-started'),
    inProgress: items.filter(i => i.status === 'in-progress'),
    completed: items.filter(i => i.status === 'completed'),
  };

  const overdue = items.filter(i => {
    if (!i.dueDate) return false;
    const due = i.dueDate.toLowerCase();
    return due === 'yesterday' || due === 'overdue';
  });

  return {
    total: items.length,
    prioritized,
    byPriority,
    byStatus,
    overdue,
    urgentCount: byPriority.high.length,
  };
}

/**
 * Correlate GitHub activity with Microsoft 365 communication patterns
 * to generate cross-platform intelligence insights
 */
export function generateCrossInsights(repoStory, meetingInsights, bandwidth, actionItems) {
  const insights = [];

  // Insight: High repo activity + heavy meeting load
  if (repoStory?.mood?.energy > 60 && meetingInsights?.load?.level === 'heavy') {
    insights.push({
      type: 'warning',
      emoji: '⚡',
      title: 'High Activity + Heavy Meetings',
      detail: 'The team is shipping fast while handling a heavy meeting load. Consider protecting more focus time to sustain velocity.',
    });
  }

  // Insight: Repo hibernating + team overloaded
  if (repoStory?.mood?.energy < 20 && bandwidth?.health?.status === 'at-risk') {
    insights.push({
      type: 'alert',
      emoji: '🚨',
      title: 'Low Dev Output + Overloaded Team',
      detail: 'Development has slowed while the team is overloaded — meetings and non-coding work may be crowding out engineering time.',
    });
  }

  // Insight: Many action items pending
  if (actionItems?.urgentCount > 3) {
    insights.push({
      type: 'warning',
      emoji: '📋',
      title: 'Action Item Pile-up',
      detail: `${actionItems.urgentCount} high-priority action items pending. Consider a triage session to unblock the team.`,
    });
  }

  // Insight: Good balance
  if (repoStory?.mood?.energy > 40 && bandwidth?.health?.status === 'healthy') {
    insights.push({
      type: 'positive',
      emoji: '✨',
      title: 'Healthy Team Rhythm',
      detail: 'Development activity and team capacity are well-balanced. The team is in a sustainable flow state.',
    });
  }

  // Insight: Top collaborator overlap
  if (meetingInsights?.topCollaborators?.length > 0 && repoStory?.spotlights?.length > 0) {
    const topMeetingPerson = meetingInsights.topCollaborators[0]?.name;
    const topCodePerson = repoStory.spotlights[0]?.login;
    if (topMeetingPerson && topCodePerson) {
      insights.push({
        type: 'info',
        emoji: '🤝',
        title: 'Key Players',
        detail: `Top collaborator in meetings: ${topMeetingPerson}. Top code contributor: ${topCodePerson}. Consider if knowledge is well-distributed.`,
      });
    }
  }

  // Always add at least one insight
  if (insights.length === 0) {
    insights.push({
      type: 'info',
      emoji: '📊',
      title: 'Intelligence Gathering',
      detail: 'Connect both GitHub and WorkIQ to unlock cross-platform insights that reveal how code activity and team communication patterns interact.',
    });
  }

  return insights;
}
