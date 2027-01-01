import { resolve } from 'node:path';
import { writeFile } from 'node:fs/promises';
import { createProblemSolvingService } from '../server/problem-solving.mjs';
import { getSettings, requestUrl, sendJson } from '../server/vercel-data.mjs';

const cacheFile = resolve('/tmp', 'arnav-portfolio-problem-solving-cache.json');
const seedTimestamp = Date.now();
const seedFetchedAt = new Date(seedTimestamp).toISOString();
const seed = (data) => ({ schemaVersion: 1, attemptedAt: seedTimestamp, data: { ...data, fetchedAt: seedFetchedAt } });
const seededProblemSolving = {
  'leetcode:arnav_arya': seed({
    solved: 134,
    solvedLabel: 'Problems solved',
    metrics: [
      { label: 'Profile rank', value: 1359193, format: 'rank' },
      { label: 'Contest rating', value: 'Unrated', format: 'number' },
      { label: 'Contest rank', value: null, format: 'rank' },
      { label: 'Rated contests', value: 0, format: 'number' },
    ],
    breakdown: [{ label: 'Easy', value: 109 }, { label: 'Medium', value: 24 }, { label: 'Hard', value: 1 }],
    history: [],
    partial: false,
    note: '',
  }),
  'hackerrank:singharnav5577': seed({
    solved: 2,
    solvedLabel: 'Public track solves',
    metrics: [
      { label: 'C++ rank', value: 1433683, format: 'rank' },
      { label: 'Practice points', value: 15, format: 'number' },
      { label: 'Earned badges', value: 0, format: 'number' },
      { label: 'Badge stars', value: 0, format: 'number' },
    ],
    breakdown: [{ label: 'Problem Solving', value: 1, detail: '0 stars' }, { label: 'C++', value: 1, detail: '0 stars' }],
    tracks: [{ name: 'C++', score: 5, rank: 1433683 }, { name: 'Data Structures', score: 10, rank: 1661963 }],
    history: [],
    partial: false,
    note: 'Solves are the sum reported by public badge tracks; other activity may be excluded. Ranks belong to individual practice tracks.',
  }),
  'codeforces:arnav_arya1': seed({
    solved: 8,
    solvedLabel: 'Problems solved',
    metrics: [
      { label: 'Rating', value: 781, format: 'number' },
      { label: 'Best rating', value: 841, format: 'number' },
      { label: 'Rank title', value: 'newbie', format: 'text' },
      { label: 'Rated contests', value: 7, format: 'number' },
    ],
    breakdown: [{ label: '≤ 1000', value: 8 }, { label: '1100–1500', value: 0 }, { label: '1600+', value: 0 }, { label: 'Unrated', value: 0 }],
    history: [],
    partial: false,
    note: '',
  }),
  'codechef:rag_bees_16': seed({
    solved: 65,
    solvedLabel: 'Problems solved',
    metrics: [
      { label: 'Rating', value: 1279, format: 'number' },
      { label: 'Global rank', value: 67532, format: 'rank' },
      { label: 'Country rank', value: 64886, format: 'rank' },
      { label: 'Best rating', value: 1279, format: 'number' },
    ],
    breakdown: [{ label: 'Stars', value: 1 }, { label: 'Rated contests', value: 14 }],
    history: [],
    partial: false,
    note: '',
  }),
};
const problemSolving = createProblemSolvingService({
  cacheFile,
});
let cacheReady;

async function ensureCache() {
  if (!cacheReady) cacheReady = writeFile(cacheFile, JSON.stringify(seededProblemSolving)).catch(() => {});
  await cacheReady;
}

export default async function handler(request, response) {
  if (request.method !== 'GET') return sendJson(response, 405, { error: 'Method not allowed.' });
  try {
    await ensureCache();
    const settings = await getSettings();
    const url = requestUrl(request);
    const data = await problemSolving.getStats(settings.problemSolving, { force: url.searchParams.get('refresh') === '1' });
    return sendJson(response, 200, data);
  } catch (error) {
    return sendJson(response, 502, { error: error.message || 'Problem-solving stats could not be loaded.' });
  }
}
