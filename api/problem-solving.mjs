import { resolve } from 'node:path';
import { writeFile } from 'node:fs/promises';
import { createProblemSolvingService } from '../server/problem-solving.mjs';
import cachedProblemSolving from '../server/data/problem-solving-cache.json' with { type: 'json' };
import { getSettings, requestUrl, sendJson } from '../server/vercel-data.mjs';

const cacheFile = resolve('/tmp', 'arnav-portfolio-problem-solving-cache.json');
const problemSolving = createProblemSolvingService({
  cacheFile,
});
let cacheReady;

async function ensureCache() {
  if (!cacheReady) cacheReady = writeFile(cacheFile, JSON.stringify(cachedProblemSolving)).catch(() => {});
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
