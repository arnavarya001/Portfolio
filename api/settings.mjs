import { getSettings, sendJson } from '../server/vercel-data.mjs';

export default async function handler(request, response) {
  if (request.method !== 'GET') return sendJson(response, 405, { error: 'Method not allowed.' });
  return sendJson(response, 200, await getSettings());
}
