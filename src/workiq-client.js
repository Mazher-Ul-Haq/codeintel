/**
 * CodeIntel - WorkIQ MCP Client
 *
 * Connects to the Microsoft WorkIQ MCP server to pull Microsoft 365
 * data: meetings, emails, Teams messages, documents, and people.
 *
 * If WorkIQ is not configured, gracefully falls back to demo data so the
 * app can still run and demonstrate the integration pattern.
 *
 * Security: No credentials stored. WorkIQ handles its own auth flow.
 */

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

/**
 * Creates a WorkIQ MCP client that connects to the WorkIQ MCP server
 * @param {object} options - Configuration options
 * @param {string} [options.tenantId] - Microsoft Entra tenant ID
 * @returns {object} WorkIQ client with query methods
 */
export async function createWorkIQClient(options = {}) {
  let client = null;
  let connected = false;

  /**
   * Attempt to connect to the WorkIQ MCP server (with timeout)
   */
  async function connect() {
    // Skip connection if WorkIQ is explicitly disabled or no tenant ID
    if (process.env.WORKIQ_ENABLED !== 'true') {
      console.log('ℹ️  WorkIQ MCP disabled (set WORKIQ_ENABLED=true to enable)');
      console.log('   Using demo data for BI features');
      return false;
    }

    try {
      const args = ['-y', '@microsoft/workiq', 'mcp'];
      if (options.tenantId) {
        args.push('--tenant-id', options.tenantId);
      }

      const transport = new StdioClientTransport({
        command: 'npx',
        args,
      });

      client = new Client({
        name: 'codeintel',
        version: '1.0.0',
      });

      // Add a 15-second timeout so we don't hang forever
      const connectPromise = client.connect(transport);
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Connection timeout (15s)')), 15000)
      );

      await Promise.race([connectPromise, timeoutPromise]);
      connected = true;
      console.log('✅ Connected to WorkIQ MCP server');
      return true;
    } catch (error) {
      console.warn('⚠️  WorkIQ MCP not available:', error.message);
      console.warn('   Using demo data for BI features');
      connected = false;
      return false;
    }
  }

  /**
   * Call a WorkIQ tool
   */
  async function callTool(toolName, args = {}) {
    if (!connected || !client) {
      return null;
    }
    try {
      const result = await client.callTool({ name: toolName, arguments: args });
      return result;
    } catch (error) {
      console.warn(`WorkIQ tool "${toolName}" failed:`, error.message);
      return null;
    }
  }

  /**
   * Get upcoming meetings from Outlook calendar
   */
  async function getMeetings(query = 'my meetings this week') {
    const result = await callTool('ask', { question: query });
    if (result?.content?.[0]?.text) {
      return { source: 'workiq', data: result.content[0].text };
    }
    return { source: 'demo', data: generateDemoMeetings() };
  }

  /**
   * Get recent emails
   */
  async function getEmails(query = 'my recent important emails') {
    const result = await callTool('ask', { question: query });
    if (result?.content?.[0]?.text) {
      return { source: 'workiq', data: result.content[0].text };
    }
    return { source: 'demo', data: generateDemoEmails() };
  }

  /**
   * Get Teams messages
   */
  async function getTeamsMessages(query = 'recent messages in my Teams channels') {
    const result = await callTool('ask', { question: query });
    if (result?.content?.[0]?.text) {
      return { source: 'workiq', data: result.content[0].text };
    }
    return { source: 'demo', data: generateDemoTeamsMessages() };
  }

  /**
   * Get action items across Microsoft 365
   */
  async function getActionItems(query = 'my pending action items and tasks') {
    const result = await callTool('ask', { question: query });
    if (result?.content?.[0]?.text) {
      return { source: 'workiq', data: result.content[0].text };
    }
    return { source: 'demo', data: generateDemoActionItems() };
  }

  /**
   * Get team bandwidth / availability
   */
  async function getTeamBandwidth(query = 'team availability and workload this week') {
    const result = await callTool('ask', { question: query });
    if (result?.content?.[0]?.text) {
      return { source: 'workiq', data: result.content[0].text };
    }
    return { source: 'demo', data: generateDemoTeamBandwidth() };
  }

  /**
   * Free-form query to WorkIQ
   */
  async function ask(question) {
    const result = await callTool('ask', { question });
    if (result?.content?.[0]?.text) {
      return { source: 'workiq', data: result.content[0].text };
    }
    return { source: 'demo', data: `WorkIQ is not connected. To enable Microsoft 365 integration, install WorkIQ: npm install -g @microsoft/workiq` };
  }

  // Attempt connection
  await connect();

  return {
    connected,
    getMeetings,
    getEmails,
    getTeamsMessages,
    getActionItems,
    getTeamBandwidth,
    ask,
  };
}

// ═══════════════════════════════════════════════════════════
// Demo Data Generators (used when WorkIQ is not available)
// ═══════════════════════════════════════════════════════════

function generateDemoMeetings() {
  const now = new Date();
  return [
    {
      title: 'Sprint Planning - Q1 Roadmap',
      time: new Date(now.getTime() + 2 * 3600000).toISOString(),
      duration: '60 min',
      attendees: ['Alice Chen', 'Bob Martinez', 'Carol Wang', 'Dave Kim'],
      status: 'upcoming',
      actionItems: ['Review backlog priorities', 'Estimate new feature requests'],
      category: 'planning',
    },
    {
      title: 'Design Review: Dashboard Redesign',
      time: new Date(now.getTime() - 1 * 3600000).toISOString(),
      duration: '30 min',
      attendees: ['Alice Chen', 'Eve Johnson'],
      status: 'completed',
      actionItems: ['Finalize color palette', 'Update Figma prototypes'],
      category: 'review',
    },
    {
      title: '1:1 with Manager',
      time: new Date(now.getTime() + 26 * 3600000).toISOString(),
      duration: '30 min',
      attendees: ['Frank Lee'],
      status: 'upcoming',
      actionItems: ['Prepare progress update', 'Discuss career goals'],
      category: 'one-on-one',
    },
    {
      title: 'Client Demo: Phase 2 Features',
      time: new Date(now.getTime() + 50 * 3600000).toISOString(),
      duration: '45 min',
      attendees: ['Alice Chen', 'Bob Martinez', 'Client Team'],
      status: 'upcoming',
      actionItems: ['Prepare demo environment', 'Test all scenarios'],
      category: 'external',
    },
    {
      title: 'Engineering All-Hands',
      time: new Date(now.getTime() - 24 * 3600000).toISOString(),
      duration: '60 min',
      attendees: ['Engineering Team (25)'],
      status: 'completed',
      actionItems: ['Follow up on infrastructure migration timeline'],
      category: 'all-hands',
    },
    {
      title: 'Bug Triage Session',
      time: new Date(now.getTime() + 4 * 3600000).toISOString(),
      duration: '30 min',
      attendees: ['QA Team', 'Dev Leads'],
      status: 'upcoming',
      actionItems: ['Prioritize P1 bugs', 'Assign owners for critical fixes'],
      category: 'triage',
    },
  ];
}

function generateDemoEmails() {
  return [
    {
      subject: 'RE: Q1 Budget Approval',
      from: 'Sarah Thompson',
      preview: 'Budget has been approved. Please proceed with vendor onboarding...',
      time: '2 hours ago',
      importance: 'high',
      hasAttachment: true,
      category: 'finance',
    },
    {
      subject: 'Updated Project Timeline',
      from: 'Mike Rivera',
      preview: 'The timeline has been adjusted based on the new scope. Key milestones...',
      time: '4 hours ago',
      importance: 'normal',
      hasAttachment: true,
      category: 'project',
    },
    {
      subject: 'Security Review: Action Required',
      from: 'Security Team',
      preview: 'Please complete the security checklist for the new deployment by Friday...',
      time: '1 day ago',
      importance: 'high',
      hasAttachment: false,
      category: 'security',
    },
    {
      subject: 'Customer Feedback Summary - January',
      from: 'Product Analytics',
      preview: 'NPS score improved by 12 points. Top requests: dark mode, API...',
      time: '1 day ago',
      importance: 'normal',
      hasAttachment: true,
      category: 'analytics',
    },
    {
      subject: 'Team Offsite Planning',
      from: 'HR Coordinator',
      preview: 'Planning the quarterly team offsite. Please fill in the survey...',
      time: '2 days ago',
      importance: 'low',
      hasAttachment: false,
      category: 'team',
    },
  ];
}

function generateDemoTeamsMessages() {
  return [
    {
      channel: '#engineering',
      author: 'Alice Chen',
      message: 'Deployed v2.4.1 to staging. Performance improvements look solid — 40% faster load times.',
      time: '30 min ago',
      reactions: 8,
      thread: true,
    },
    {
      channel: '#general',
      author: 'Dave Kim',
      message: 'Reminder: Architecture review tomorrow at 2pm. Please review the RFC doc beforehand.',
      time: '1 hour ago',
      reactions: 3,
      thread: false,
    },
    {
      channel: '#incidents',
      author: 'SRE Bot',
      message: '🟢 All systems nominal. Last incident (DB latency) resolved 6 hours ago.',
      time: '2 hours ago',
      reactions: 5,
      thread: true,
    },
    {
      channel: '#product',
      author: 'Eve Johnson',
      message: 'Customer interview insights: users love the new dashboard but want more filtering options.',
      time: '3 hours ago',
      reactions: 12,
      thread: true,
    },
    {
      channel: '#engineering',
      author: 'Bob Martinez',
      message: 'PR #342 ready for review — adds the new MCP integration layer. Tests passing.',
      time: '4 hours ago',
      reactions: 4,
      thread: true,
    },
  ];
}

function generateDemoActionItems() {
  return [
    {
      task: 'Complete security review checklist',
      source: 'Email - Security Team',
      priority: 'high',
      dueDate: 'Friday',
      status: 'in-progress',
      assignee: 'You',
    },
    {
      task: 'Review and merge PR #342',
      source: 'Teams - #engineering',
      priority: 'high',
      dueDate: 'Today',
      status: 'pending',
      assignee: 'You',
    },
    {
      task: 'Prepare demo environment for client',
      source: 'Meeting - Client Demo',
      priority: 'medium',
      dueDate: 'Tomorrow',
      status: 'not-started',
      assignee: 'You',
    },
    {
      task: 'Update Figma prototypes with new palette',
      source: 'Meeting - Design Review',
      priority: 'medium',
      dueDate: 'This week',
      status: 'not-started',
      assignee: 'Eve Johnson',
    },
    {
      task: 'Estimate new feature requests for sprint',
      source: 'Meeting - Sprint Planning',
      priority: 'medium',
      dueDate: 'Tomorrow',
      status: 'pending',
      assignee: 'Team',
    },
    {
      task: 'Fill in team offsite survey',
      source: 'Email - HR',
      priority: 'low',
      dueDate: 'Next week',
      status: 'not-started',
      assignee: 'You',
    },
  ];
}

function generateDemoTeamBandwidth() {
  return [
    { name: 'Alice Chen', role: 'Tech Lead', meetingHours: 12, focusHours: 18, utilization: 78, availability: 'limited' },
    { name: 'Bob Martinez', role: 'Senior Dev', meetingHours: 6, focusHours: 28, utilization: 65, availability: 'available' },
    { name: 'Carol Wang', role: 'Dev', meetingHours: 8, focusHours: 24, utilization: 70, availability: 'available' },
    { name: 'Dave Kim', role: 'Dev', meetingHours: 10, focusHours: 20, utilization: 85, availability: 'busy' },
    { name: 'Eve Johnson', role: 'Designer', meetingHours: 14, focusHours: 14, utilization: 90, availability: 'overloaded' },
    { name: 'Frank Lee', role: 'Manager', meetingHours: 22, focusHours: 8, utilization: 92, availability: 'overloaded' },
  ];
}
