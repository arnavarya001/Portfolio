import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import settingsData from './data/site.json' with { type: 'json' };
import projectsData from './data/projects.json' with { type: 'json' };

const projectRoot = resolve(process.cwd());

async function readJson(candidates, fallback) {
  for (const candidate of candidates) {
    try {
      return JSON.parse(await readFile(resolve(projectRoot, candidate), 'utf8'));
    } catch {
      // Try the next source. Vercel may bundle only the files explicitly included.
    }
  }
  return fallback;
}

export function getSettings() {
  return readJson(['server/data/site.json', 'src/site-data.json'], settingsData);
}

export function getProjects() {
  return readJson(['server/data/projects.json', 'src/projects.json'], projectsData);
}

export function sendJson(response, status, payload) {
  response.statusCode = status;
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  response.end(JSON.stringify(payload));
}

export function requestUrl(request) {
  return new URL(request.url || '/', 'https://portfolio-api.invalid');
}
