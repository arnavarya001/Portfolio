import { readFile, mkdir, writeFile, rename } from 'node:fs/promises';
import { dirname } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { codingPlatforms, normalizeProblemSolving } from '../src/problemSolvingConfig.js';

export const CACHE_TTL_MS = 5 * 60 * 1000;
const REFRESH_COOLDOWN_MS = 30 * 1000;
const HANDLE = /^[a-zA-Z0-9_.-]{1,50}$/;
const number = (value) => value !== null && value !== undefined && String(value).trim() !== '' && Number.isFinite(Number(value)) ? Number(value) : null;
const metric = (label, value, format = 'number') => ({ label, value, format });

export function cleanProblemSolving(input, previous) {
  const value = normalizeProblemSolving({ ...previous, ...input, platforms: { ...previous?.platforms, ...input?.platforms } });
  const result = { showOnPortfolio: value.showOnPortfolio !== false, platforms: {} };
  for (const key of ['eyebrow', 'title', 'accent', 'description']) result[key] = String(value[key] ?? '').trim().slice(0, key === 'description' ? 700 : 180);
  for (const { id, name } of codingPlatforms) {
    const username = String(value.platforms[id].username ?? '').trim().replace(/^@/, '');
    if (username && !HANDLE.test(username)) throw new Error(`${name}: enter a handle using letters, numbers, underscores, dots or hyphens (max 50 characters).`);
    result.platforms[id] = { username, enabled: value.platforms[id].enabled !== false };
  }
  return result;
}

export function parseLeetCode(payload) {
  const user = payload.data?.matchedUser;
  if (!user) throw new Error('LeetCode profile was not found or is private.');
  const counts = user.submitStatsGlobal?.acSubmissionNum || [];
  const contest = payload.data.userContestRanking;
  const solved = number(counts.find((item) => item.difficulty === 'All')?.count);
  return {
    solved, solvedLabel: 'Problems solved',
    metrics: [
      metric('Profile rank', number(user.profile?.ranking), 'rank'),
      metric('Contest rating', contest ? number(contest.rating) : contest === null ? 'Unrated' : null),
      metric('Contest rank', number(contest?.globalRanking), 'rank'),
      metric('Rated contests', contest ? number(contest.attendedContestsCount) : contest === null ? 0 : null),
    ],
    breakdown: counts.filter((item) => item.difficulty !== 'All').map((item) => ({ label: item.difficulty, value: number(item.count) })),
    history: [],
    partial: solved === null || Boolean(payload.errors?.length),
    note: solved === null ? 'LeetCode did not return a solved count.' : (payload.errors?.length ? 'Some LeetCode fields are temporarily unavailable.' : ''),
  };
}

export function parseCodeforces(user, submissions, contests) {
  const solved = new Map();
  for (const submission of submissions || []) {
    if (submission.verdict !== 'OK' || !submission.problem?.index) continue;
    const problem = submission.problem;
    const contestId = problem.contestId ?? submission.contestId;
    const key = contestId !== undefined ? `${contestId}-${problem.index}` : `${problem.problemsetName || ''}-${problem.index}-${problem.name}`;
    solved.set(key, problem);
  }
  const buckets = { '≤ 1000': 0, '1100–1500': 0, '1600+': 0, Unrated: 0 };
  for (const problem of solved.values()) {
    const rating = number(problem.rating);
    buckets[rating === null ? 'Unrated' : rating <= 1000 ? '≤ 1000' : rating <= 1500 ? '1100–1500' : '1600+'] += 1;
  }
  return {
    solved: submissions ? solved.size : null, solvedLabel: 'Problems solved',
    metrics: [metric('Rating', number(user.rating) ?? 'Unrated'), metric('Best rating', number(user.maxRating)), metric('Rank title', user.rank || 'Unrated', 'text'), metric('Rated contests', contests?.length ?? null)],
    breakdown: submissions ? Object.entries(buckets).map(([label, value]) => ({ label, value })) : [],
    history: (contests || []).slice(-30).map((item) => ({ label: item.contestName, rating: item.newRating, rank: item.rank, date: new Date(item.ratingUpdateTimeSeconds * 1000).toISOString() })),
    note: '',
  };
}

export function parseHackerRank(profile, badges, scores) {
  if (!profile.model?.username) throw new Error('HackerRank profile was not found or is private.');
  const badgeList = Array.isArray(badges?.models) ? badges.models : null;
  const activeTracks = (Array.isArray(scores) ? scores : []).filter((track) => number(track.practice?.score) > 0);
  const bestTrack = [...activeTracks].filter((track) => number(track.practice?.rank) > 0).sort((a, b) => a.practice.rank - b.practice.rank)[0];
  return {
    solved: badgeList?.some((badge) => number(badge.solved) !== null) ? badgeList.reduce((sum, badge) => sum + (number(badge.solved) || 0), 0) : null,
    solvedLabel: 'Public track solves',
    metrics: [
      metric(bestTrack ? `${bestTrack.name} rank` : 'Practice track rank', number(bestTrack?.practice.rank), 'rank'),
      metric('Practice points', scores ? activeTracks.reduce((sum, track) => sum + Number(track.practice.score), 0) : null),
      metric('Earned badges', badgeList ? badgeList.filter((badge) => number(badge.stars) > 0).length : null),
      metric('Badge stars', badgeList ? badgeList.reduce((sum, badge) => sum + (number(badge.stars) || 0), 0) : null),
    ],
    breakdown: (badgeList || []).filter((badge) => number(badge.solved) > 0 || number(badge.stars) > 0).map((badge) => ({ label: badge.badge_name, value: number(badge.solved), detail: `${badge.stars || 0} stars` })),
    tracks: activeTracks.map((track) => ({ name: track.name, score: track.practice.score, rank: track.practice.rank })),
    history: [],
    note: 'Solves are the sum reported by public badge tracks; other activity may be excluded. Ranks belong to individual practice tracks.',
  };
}

export function parseCodeChef(html) {
  // Match the main rating block, excluding the separate DSA rating and contest ranks.
  const start = html.search(/id=["']rating-block(?:-all)?["']/);
  const block = start >= 0 ? html.slice(start).split(/id=["']rating-block-dsa/)[0] : '';
  const capture = (pattern, text = block) => number(text.match(pattern)?.[1]?.replace(/,/g, ''));
  const solved = capture(/Total Problems Solved:\s*([\d,]+)/i, html);
  const rating = capture(/class=["']rating-number["'][^>]*>\s*([\d,]+)/);
  if (solved === null && rating === null) throw new Error('CodeChef profile stats could not be read. The profile may be unavailable.');
  const historyText = html.match(/\bvar\s+all_rating\s*=\s*(\[[^;]*\])\s*;/)?.[1];
  let history = [];
  try { history = JSON.parse(historyText || '[]'); } catch { /* Other profile fields still remain usable. */ }
  return {
    solved, solvedLabel: 'Problems solved',
    metrics: [metric('Rating', rating), metric('Global rank', capture(/<strong[^>]*>\s*([\d,]+)\s*<\/strong>\s*<\/a>\s*Global Rank/i), 'rank'), metric('Country rank', capture(/<strong[^>]*>\s*([\d,]+)\s*<\/strong>\s*<\/a>\s*Country Rank/i), 'rank'), metric('Best rating', capture(/Highest Rating\s*([\d,]+)/i))],
    breakdown: [{ label: 'Stars', value: block ? (block.match(/&#9733;|★/g) || []).length : null }, { label: 'Rated contests', value: historyText ? history.length : null }],
    history: history.slice(-30).map((item) => ({ label: item.name, rating: number(item.rating), rank: number(item.rank), date: String(item.end_date || '').split(' ')[0] })),
    partial: solved === null || rating === null,
    note: solved === null ? 'CodeChef did not expose a total solved count.' : rating === null ? 'CodeChef rating details are temporarily unavailable.' : '',
  };
}

export function createProblemSolvingService({ cacheFile, fetchImpl = fetch, now = Date.now, loadPlatform, cfDelayMs = 2100 } = {}) {
  const cache = new Map();
  const pending = new Map();
  let diskLoaded;
  let writes = Promise.resolve();
  let cfQueue = Promise.resolve();
  let cfLastRequest = 0;

  async function request(url, options = {}) {
    const response = await fetchImpl(url, { ...options, signal: AbortSignal.timeout(18000), headers: { 'User-Agent': 'Portfolio-Public-Stats/1.0', Accept: 'application/json,text/html', ...options.headers } });
    if (!response.ok) throw new Error(response.status === 404 ? 'Profile was not found.' : `The platform is temporarily unavailable (HTTP ${response.status}).`);
    return response;
  }
  async function json(url, options) { return (await request(url, options)).json(); }
  function cf(method, params) {
    const task = cfQueue.then(async () => {
      const wait = cfDelayMs - (now() - cfLastRequest);
      if (wait > 0) await delay(wait);
      cfLastRequest = now();
      const result = await json(`https://codeforces.com/api/${method}?${new URLSearchParams(params)}`);
      if (result.status !== 'OK') throw new Error(result.comment || 'Codeforces could not return profile stats.');
      return result.result;
    });
    cfQueue = task.catch(() => {});
    return task;
  }
  async function provider(id, username) {
    const handle = encodeURIComponent(username);
    if (id === 'leetcode') {
      const payload = await json('https://leetcode.com/graphql/', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: 'query PortfolioStats($username: String!) { matchedUser(username: $username) { username profile { ranking } submitStatsGlobal { acSubmissionNum { difficulty count } } } userContestRanking(username: $username) { attendedContestsCount rating globalRanking } }', variables: { username } }),
      });
      return parseLeetCode(payload);
    }
    if (id === 'codechef') return parseCodeChef(await (await request(`https://www.codechef.com/users/${handle}`)).text());
    if (id === 'hackerrank') {
      const [profile, badges, scores] = await Promise.allSettled([
        json(`https://www.hackerrank.com/rest/contests/master/hackers/${handle}/profile`),
        json(`https://www.hackerrank.com/rest/hackers/${handle}/badges`),
        json(`https://www.hackerrank.com/rest/hackers/${handle}/scores_elo`),
      ]);
      if (profile.status === 'rejected') throw profile.reason;
      const data = parseHackerRank(profile.value, badges.value, scores.value);
      if (badges.status === 'rejected' || scores.status === 'rejected') data.partial = true;
      return data;
    }
    const [user] = await cf('user.info', { handles: username });
    if (!user) throw new Error('Codeforces profile was not found.');
    const issues = [];
    let submissions = [];
    try {
      // Read every page so repeat accepted submissions never inflate the solved count.
      for (let page = 0; page < 100; page += 1) {
        const items = await cf('user.status', { handle: username, from: page * 10000 + 1, count: 10000 });
        submissions.push(...items);
        if (items.length < 10000) break;
        if (page === 99) throw new Error('Submission history is too large to fully load.');
      }
    } catch { submissions = null; issues.push('Solved count is temporarily unavailable.'); }
    let contests = null;
    try { contests = await cf('user.rating', { handle: username }); } catch { issues.push('Contest history is temporarily unavailable.'); }
    return { ...parseCodeforces(user, submissions, contests), partial: issues.length > 0, note: issues.join(' ') };
  }
  async function loadDisk() {
    if (!diskLoaded) diskLoaded = (async () => {
      if (!cacheFile) return;
      try {
        const entries = JSON.parse(await readFile(cacheFile, 'utf8'));
        for (const [key, value] of Object.entries(entries)) {
          if (value?.schemaVersion === 1 && value?.data?.fetchedAt && Number.isFinite(value.attemptedAt)) cache.set(key, value);
        }
      } catch { /* First run or an unavailable cache should not stop live fetching. */ }
    })();
    return diskLoaded;
  }
  async function persist() {
    if (!cacheFile) return;
    writes = writes.catch(() => {}).then(async () => {
      await mkdir(dirname(cacheFile), { recursive: true });
      await writeFile(`${cacheFile}.tmp`, JSON.stringify(Object.fromEntries(cache)));
      await rename(`${cacheFile}.tmp`, cacheFile);
    });
    await writes.catch(() => {});
  }
  function present(cached, platform, username) {
    return { id: platform.id, name: platform.name, username, url: `${platform.url}${encodeURIComponent(username)}`, solved: null, metrics: [], breakdown: [], history: [], ...cached.data, status: cached.error ? (cached.data ? 'stale' : 'error') : cached.data?.partial ? 'partial' : 'ok', error: cached.error || null };
  }
  async function getPlatform(platform, config, force) {
    const { username, enabled } = config;
    const base = { id: platform.id, name: platform.name, username, url: username ? `${platform.url}${encodeURIComponent(username)}` : null };
    if (!enabled || !username) return { ...base, status: enabled ? 'not-configured' : 'disabled', solved: null, metrics: [], breakdown: [] };
    const key = `${platform.id}:${username}`;
    if (pending.has(key)) return pending.get(key);
    const existing = cache.get(key);
    const age = now() - (existing?.attemptedAt || 0);
    const ttl = existing?.error ? 60_000 : CACHE_TTL_MS;
    if (existing && age < (force ? REFRESH_COOLDOWN_MS : ttl)) return present(existing, platform, username);
    const task = (async () => {
      let entry;
      try {
        const data = await (loadPlatform || provider)(platform.id, username);
        entry = { schemaVersion: 1, attemptedAt: now(), data: { ...data, fetchedAt: new Date(now()).toISOString() } };
      } catch (error) {
        entry = { schemaVersion: 1, attemptedAt: now(), data: existing?.data || null, error: error.message || 'Unable to fetch public stats right now.' };
      }
      cache.set(key, entry);
      if (cache.size > 200) cache.delete(cache.keys().next().value);
      await persist();
      return present(entry, platform, username);
    })();
    pending.set(key, task);
    try { return await task; } finally { pending.delete(key); }
  }
  return {
    async getStats(config, { force = false } = {}) {
      const clean = cleanProblemSolving(config);
      await loadDisk();
      const platforms = await Promise.all(codingPlatforms.map((platform) => getPlatform(platform, clean.platforms[platform.id], force)));
      const enabled = platforms.filter((platform) => platform.status !== 'disabled');
      const available = enabled.filter((platform) => Number.isFinite(platform.solved));
      return {
        platforms: enabled,
        totalSolved: available.length ? available.reduce((sum, platform) => sum + platform.solved, 0) : null,
        availableCount: available.length,
        configuredCount: enabled.filter((platform) => platform.username).length,
        partial: enabled.some((platform) => platform.status !== 'ok' || platform.solved === null),
        refreshAfterSeconds: CACHE_TTL_MS / 1000,
        generatedAt: new Date(now()).toISOString(),
      };
    },
  };
}
