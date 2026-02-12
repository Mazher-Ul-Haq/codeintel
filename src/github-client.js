/**
 * CodeIntel - GitHub API Client
 * 
 * Provides a secure wrapper around the GitHub REST API.
 * All authentication is handled via environment variables.
 * No credentials are ever hardcoded.
 */

const GITHUB_API_BASE = 'https://api.github.com';

/**
 * Creates an authenticated GitHub API client
 * @param {string} token - GitHub personal access token (from env var)
 * @returns {object} GitHub API client methods
 */
export function createGitHubClient(token) {
  const headers = {
    'Accept': 'application/vnd.github.v3+json',
    'User-Agent': 'CodeIntel/1.0',
  };

  if (token && token !== 'your_github_token_here') {
    headers['Authorization'] = `Bearer ${token}`;
  }

  async function apiRequest(endpoint, params = {}) {
    const url = new URL(`${GITHUB_API_BASE}${endpoint}`);
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        url.searchParams.set(key, String(value));
      }
    });

    const response = await fetch(url.toString(), { headers });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(`GitHub API error ${response.status}: ${errorBody}`);
    }

    return response.json();
  }

  return {
    /**
     * Get repository information
     */
    async getRepo(owner, repo) {
      return apiRequest(`/repos/${owner}/${repo}`);
    },

    /**
     * Get recent commits for a repository
     */
    async getCommits(owner, repo, { perPage = 30, page = 1, since, until } = {}) {
      return apiRequest(`/repos/${owner}/${repo}/commits`, {
        per_page: perPage,
        page,
        since,
        until,
      });
    },

    /**
     * Get pull requests
     */
    async getPullRequests(owner, repo, { state = 'all', perPage = 30, page = 1, sort = 'updated', direction = 'desc' } = {}) {
      return apiRequest(`/repos/${owner}/${repo}/pulls`, {
        state,
        per_page: perPage,
        page,
        sort,
        direction,
      });
    },

    /**
     * Get issues
     */
    async getIssues(owner, repo, { state = 'all', perPage = 30, page = 1, sort = 'updated', direction = 'desc' } = {}) {
      return apiRequest(`/repos/${owner}/${repo}/issues`, {
        state,
        per_page: perPage,
        page,
        sort,
        direction,
      });
    },

    /**
     * Get contributors
     */
    async getContributors(owner, repo, { perPage = 30, page = 1 } = {}) {
      return apiRequest(`/repos/${owner}/${repo}/contributors`, {
        per_page: perPage,
        page,
      });
    },

    /**
     * Get commit activity (weekly)
     */
    async getCommitActivity(owner, repo) {
      return apiRequest(`/repos/${owner}/${repo}/stats/commit_activity`);
    },

    /**
     * Get languages used in the repository
     */
    async getLanguages(owner, repo) {
      return apiRequest(`/repos/${owner}/${repo}/languages`);
    },

    /**
     * Get repository releases
     */
    async getReleases(owner, repo, { perPage = 10, page = 1 } = {}) {
      return apiRequest(`/repos/${owner}/${repo}/releases`, {
        per_page: perPage,
        page,
      });
    },
  };
}
