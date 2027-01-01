import { getProjects, sendJson } from '../server/vercel-data.mjs';

export default async function handler(request, response) {
  if (request.method !== 'GET') return sendJson(response, 405, { error: 'Method not allowed.' });
  const projects = await getProjects();
  return sendJson(response, 200, projects.filter((project) => project.published !== false));
}
