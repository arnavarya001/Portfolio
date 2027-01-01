import { resolve } from 'node:path';
import { createProblemSolvingService } from '../server/problem-solving.mjs';
import { getSettings, requestUrl, sendJson } from '../server/vercel-data.mjs';

const problemSolving = createProblemSolvingService({
  cacheFile: resolve(process.cwd(), 'server/data/problem-solving-cache.json'),
});

export default async function handler(request, response) {
  if (request.method !== 'GET') return sendJson(response, 405, { error: 'Method not allowed.' });
  try {
    const settings = await getSettings();
    const url = requestUrl(request);
    const data = await problemSolving.getStats(settings.problemSolving, { force: url.searchParams.get('refresh') === '1' });
    return sendJson(response, 200, data);
  } catch (error) {
    return sendJson(response, 502, { error: error.message || 'Problem-solving stats could not be loaded.' });
  }
}
