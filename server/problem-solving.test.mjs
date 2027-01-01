import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CACHE_TTL_MS, cleanProblemSolving, createProblemSolvingService, parseCodeChef, parseCodeforces, parseHackerRank, parseLeetCode } from './problem-solving.mjs';

const onlyLeetCode = { platforms: { leetcode: { username: 'test_user', enabled: true }, hackerrank: { enabled: false }, codeforces: { enabled: false }, codechef: { enabled: false } } };

test('accepted submissions are deduplicated by contest and problem, never by title alone', () => {
  const submission = (contestId, index, verdict = 'OK') => ({ verdict, problem: { contestId, index, name: 'Same title', rating: 800 } });
  const data = parseCodeforces({ rating: 781, rank: 'newbie' }, [submission(10, 'A'), submission(10, 'A'), submission(11, 'A'), submission(10, 'B', 'WRONG_ANSWER')], []);
  assert.equal(data.solved, 2);
  assert.equal(data.breakdown[0].value, 2);
  assert.equal(parseCodeforces({}, null, null).solved, null);
});

test('LeetCode distinguishes unrated, missing stats, zero, and an unknown user', () => {
  const data = parseLeetCode({ data: { matchedUser: { profile: { ranking: 5 }, submitStatsGlobal: { acSubmissionNum: [{ difficulty: 'All', count: 0 }] } }, userContestRanking: null } });
  assert.equal(data.solved, 0);
  assert.equal(data.metrics[1].value, 'Unrated');
  const incomplete = parseLeetCode({ data: { matchedUser: { profile: {} } }, errors: [{ message: 'Partial response' }] });
  assert.equal(incomplete.solved, null);
  assert.equal(incomplete.metrics[3].value, null);
  assert.equal(incomplete.partial, true);
  assert.throws(() => parseLeetCode({ data: { matchedUser: null } }), /not found/);
});

test('HackerRank ignores zero-score ranks and reports badge-track solves honestly', () => {
  const data = parseHackerRank({ model: { username: 'test' } }, { models: [{ badge_name: 'C++', solved: 2, stars: 1 }] }, [{ name: 'AI', practice: { score: 0, rank: 1 } }, { name: 'C++', practice: { score: 10, rank: 456 } }]);
  assert.equal(data.solved, 2);
  assert.equal(data.metrics[0].label, 'C++ rank');
  assert.equal(data.metrics[0].value, 456);
  assert.equal(parseHackerRank({ model: { username: 'test' } }, undefined, undefined).solved, null);
});

test('CodeChef uses main profile ranks rather than the contest or DSA rating', () => {
  const html = `<div>Global Rank: <strong>9</strong></div><h3>Total Problems Solved: 65</h3>
    <div id="rating-block-all"><div class="rating-number">1279</div><span>&#9733;</span><small>(Highest Rating 1300)</small>
      <li><a href="/ratings/all"><strong>69,648</strong></a> Global Rank</li><li><a><strong>66,863</strong></a> Country Rank</li></div>
    <div id="rating-block-dsa-monday"><div class="rating-number">1999</div></div>
    <script>var all_rating = [{"name":"A contest","rating":"1279","rank":"2199","end_date":"2026-12-16"}];</script>`;
  const data = parseCodeChef(html);
  assert.equal(data.solved, 65);
  assert.equal(data.metrics[0].value, 1279);
  assert.equal(data.metrics[1].value, 69648);
  assert.equal(data.metrics[3].value, 1300);
  assert.equal(data.history.length, 1);
  assert.throws(() => parseCodeChef('<html>Profile unavailable</html>'), /could not be read/);
});

test('handle validation cannot redirect platform fetches and disabled/empty handles do not fetch', async () => {
  assert.throws(() => cleanProblemSolving({ platforms: { leetcode: { username: 'https://example.com' } } }), /enter a handle/);
  assert.equal(cleanProblemSolving({ platforms: { leetcode: { username: '@alice' } } }).platforms.leetcode.username, 'alice');
  let calls = 0;
  const service = createProblemSolvingService({ loadPlatform: async () => { calls += 1; return {}; } });
  const data = await service.getStats({ ...onlyLeetCode, platforms: { ...onlyLeetCode.platforms, leetcode: { username: '', enabled: true } } });
  assert.equal(calls, 0);
  assert.equal(data.totalSolved, null);
  assert.equal(data.platforms[0].status, 'not-configured');
});

test('requests coalesce, cache respects cooldown, and outages retain original timestamp across restart', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'portfolio-stats-test-'));
  const cacheFile = join(directory, 'stats.json');
  let clock = 1_000_000;
  let calls = 0;
  const options = { cacheFile, now: () => clock, loadPlatform: async () => { calls += 1; if (calls > 1) throw new Error('Platform outage'); return { solved: 12, metrics: [], breakdown: [] }; } };
  try {
    const service = createProblemSolvingService(options);
    const [first, concurrent] = await Promise.all([service.getStats(onlyLeetCode), service.getStats(onlyLeetCode)]);
    assert.equal(calls, 1);
    assert.equal(concurrent.totalSolved, 12);
    await service.getStats(onlyLeetCode, { force: true });
    assert.equal(calls, 1);
    clock += CACHE_TTL_MS + 1;
    const stale = await service.getStats(onlyLeetCode);
    assert.equal(stale.platforms[0].status, 'stale');
    assert.equal(stale.platforms[0].fetchedAt, first.platforms[0].fetchedAt);
    assert.equal(stale.totalSolved, 12);
    const restarted = await createProblemSolvingService(options).getStats(onlyLeetCode);
    assert.equal(restarted.platforms[0].status, 'stale');
    assert.equal(calls, 2);
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test('one source failure does not hide other successful platforms or invent zero totals', async () => {
  const service = createProblemSolvingService({ loadPlatform: async (id) => { if (id === 'hackerrank') throw new Error('Unavailable'); return { solved: 3, metrics: [], breakdown: [] }; } });
  const data = await service.getStats();
  assert.equal(data.totalSolved, 9);
  assert.equal(data.availableCount, 3);
  assert.equal(data.partial, true);
  assert.equal(data.platforms.find((item) => item.id === 'hackerrank').status, 'error');
  assert.deepEqual(data.platforms.find((item) => item.id === 'hackerrank').metrics, []);
  assert.equal(data.platforms.find((item) => item.id === 'hackerrank').solved, null);
});
