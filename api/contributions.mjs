import { getSettings, requestUrl, sendJson } from '../server/vercel-data.mjs';

const contributionCache = new Map();
const FALLBACK_REPOSITORIES = [
  ['kubescape/kubescape', 16],
  ['phravins/QuantumBilling', 6],
  ['kjaid0341-creator/VEHICLE-MANAGEMENT-', 5],
  ['stdlib-js/stdlib', 3],
  ['sympy/sympy', 3],
  ['mindersec/minder', 2],
  ['rapid7/metasploit-framework', 2],
  ['sugarlabs/musicblocks', 2],
  ['kubernetes-sigs/headlamp', 1],
  ['arnavarya001/zulip', 1],
];

function repositoryFromName(fullName, count) {
  const [organization, ...nameParts] = fullName.split('/');
  const name = nameParts.join('/') || organization;
  return {
    organization,
    name,
    fullName,
    count,
    url: `https://github.com/${fullName}`,
    prs: [],
  };
}

function fallbackContributions(username) {
  return {
    username,
    total: FALLBACK_REPOSITORIES.reduce((sum, [, count]) => sum + count, 0),
    fetchedAt: new Date().toISOString(),
    repositories: FALLBACK_REPOSITORIES.map(([name, count]) => repositoryFromName(name, count)),
  };
}

async function fetchContributions(username) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'arnav-arya-portfolio',
  };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const mergedPullRequests = [];

  for (let page = 1; page <= 10; page += 1) {
    const query = encodeURIComponent(`author:${username} is:pr is:merged`);
    const response = await fetch(`https://api.github.com/search/issues?q=${query}&per_page=100&page=${page}`, { headers });
    if (!response.ok) throw new Error(`GitHub returned ${response.status}.`);
    const payload = await response.json();
    mergedPullRequests.push(...(payload.items || []));
    if (!payload.items || payload.items.length < 100) break;
  }

  const grouped = new Map();
  for (const pullRequest of mergedPullRequests) {
    const repositoryParts = (pullRequest.repository_url || '').split('/').filter(Boolean);
    const name = repositoryParts.at(-1);
    const organization = repositoryParts.at(-2);
    if (!organization || !name) continue;
    const fullName = `${organization}/${name}`;
    if (!grouped.has(fullName)) grouped.set(fullName, { organization, name, fullName, count: 0, url: `https://github.com/${fullName}`, prs: [] });
    const repository = grouped.get(fullName);
    repository.count += 1;
    repository.prs.push({ title: pullRequest.title, url: pullRequest.html_url, mergedAt: pullRequest.pull_request?.merged_at || null });
  }

  return {
    username,
    total: mergedPullRequests.length,
    fetchedAt: new Date().toISOString(),
    repositories: [...grouped.values()].sort((a, b) => b.count - a.count || a.fullName.localeCompare(b.fullName)),
  };
}

export default async function handler(request, response) {
  if (request.method !== 'GET') return sendJson(response, 405, { error: 'Method not allowed.' });
  const url = requestUrl(request);
  const settings = await getSettings();
  const username = String(url.searchParams.get('username') || settings.profile?.githubUsername || 'arnavarya001').trim() || 'arnavarya001';
  const force = url.searchParams.get('refresh') === '1';
  const cached = contributionCache.get(username);

  if (!force && cached && Date.now() - cached.createdAt < 10 * 60 * 1000) return sendJson(response, 200, cached.data);

  try {
    const data = await fetchContributions(username);
    contributionCache.set(username, { createdAt: Date.now(), data });
    return sendJson(response, 200, data);
  } catch (error) {
    const stale = cached?.data || (username.toLowerCase() === 'arnavarya001' ? fallbackContributions(username) : null);
    if (stale) return sendJson(response, 200, stale);
    return sendJson(response, 502, { error: error.message || 'GitHub contributions could not be loaded.' });
  }
}
