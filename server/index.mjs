import { createServer } from 'node:http';
import { randomBytes, randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanProblemSolving, createProblemSolvingService } from './problem-solving.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(__dirname, '..');
const dataDirectory = join(__dirname, 'data');
const dataFile = join(dataDirectory, 'projects.json');
const settingsFile = join(dataDirectory, 'site.json');
const publicDirectory = join(projectRoot, 'public');
const uploadsDirectory = join(publicDirectory, 'uploads');
const distDirectory = join(projectRoot, 'dist');
const port = Number(process.env.PORT || 3001);
const adminUsername = process.env.ADMIN_USERNAME || 'admin';
const adminPassword = process.env.ADMIN_PASSWORD || 'portfolio-admin';
const sessions = new Map();
const contributionCache = new Map();
const problemSolving = createProblemSolvingService({ cacheFile: join(dataDirectory, 'problem-solving-cache.json') });

const seedFiles = [join(projectRoot, 'src', 'projects.json'), join(projectRoot, 'src', 'cvProjects.json')];

async function readJson(file, fallback) {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch {
    return fallback;
  }
}

async function ensureStore() {
  await mkdir(dataDirectory, { recursive: true });
  if (existsSync(dataFile)) return;

  const [reviewed, cv] = await Promise.all(seedFiles.map((file) => readJson(file, [])));
  const seeded = [
    ...reviewed,
    ...cv.map((project) => ({ ...project, isCvEntry: true })),
  ].map((project, index) => ({
    ...project,
    id: project.id || `project-${project.sourceNumber || index + 1}-${randomBytes(3).toString('hex')}`,
    published: true,
  }));
  await writeFile(dataFile, JSON.stringify(seeded, null, 2));
}

async function ensureSettings() {
  await mkdir(dataDirectory, { recursive: true });
  if (existsSync(settingsFile)) return;
  const defaults = await readJson(join(projectRoot, 'src', 'site-data.json'), {});
  await writeFile(settingsFile, JSON.stringify(defaults, null, 2));
}

async function getProjects() {
  await ensureStore();
  return readJson(dataFile, []);
}

async function saveProjects(projects) {
  await writeFile(dataFile, JSON.stringify(projects, null, 2));
}

async function getSettings() {
  await ensureSettings();
  return readJson(settingsFile, {});
}

async function saveSettings(settings) {
  await writeFile(settingsFile, JSON.stringify(settings, null, 2));
}

function sendJson(response, status, payload) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(payload));
}

function parseCookies(request) {
  return Object.fromEntries((request.headers.cookie || '').split(';').filter(Boolean).map((part) => {
    const [key, ...value] = part.trim().split('=');
    return [key, decodeURIComponent(value.join('='))];
  }));
}

function currentSession(request) {
  const token = parseCookies(request).portfolio_session;
  return token ? sessions.get(token) : null;
}

function requireAdmin(request, response) {
  if (currentSession(request)) return true;
  sendJson(response, 401, { error: 'You must be logged in as an admin.' });
  return false;
}

async function readBody(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  if (!chunks.length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new Error('Request body must be valid JSON.');
  }
}

function cleanString(value, maxLength = 20000) {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function cleanList(value, maxItems = 40) {
  if (Array.isArray(value)) return value.map((item) => cleanString(item, 240)).filter(Boolean).slice(0, maxItems);
  if (typeof value === 'string') return value.split(/[,\n]/).map((item) => cleanString(item, 240)).filter(Boolean).slice(0, maxItems);
  return [];
}

function cleanObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [cleanString(key, 80), cleanString(item, 1200)]).filter(([key, item]) => key && item));
}

function cleanSettings(input, previous = {}) {
  const profile = { ...(previous.profile || {}), ...(input.profile || {}) };
  for (const key of Object.keys(profile)) profile[key] = Array.isArray(profile[key]) ? cleanList(profile[key]) : cleanString(profile[key], 6000);
  profile.roles = cleanList(input.profile?.roles ?? previous.profile?.roles, 12);

  const listOfObjects = (value, fallback = []) => (Array.isArray(value) ? value : fallback).map((item) => ({ ...item }));
  const skills = listOfObjects(input.skills, previous.skills).map((group) => ({
    title: cleanString(group.title, 120),
    number: cleanString(group.number, 12),
    icon: cleanString(group.icon, 80),
    items: cleanList(group.items, 40),
  })).filter((group) => group.title);
  const profiles = listOfObjects(input.profiles, previous.profiles).map((item) => ({
    name: cleanString(item.name, 120),
    handle: cleanString(item.handle, 160),
    description: cleanString(item.description, 500),
    href: cleanString(item.href, 500),
    icon: cleanString(item.icon, 80),
  })).filter((item) => item.name);
  const techStack = {
    ...(previous.techStack || {}),
    ...(input.techStack || {}),
    label: cleanString(input.techStack?.label ?? previous.techStack?.label, 160),
    summary: cleanString(input.techStack?.summary ?? previous.techStack?.summary, 240),
  };
  const openSource = {
    ...(previous.openSource || {}),
    ...(input.openSource || {}),
    eyebrow: cleanString(input.openSource?.eyebrow ?? previous.openSource?.eyebrow, 160),
    title: cleanString(input.openSource?.title ?? previous.openSource?.title, 180),
    accent: cleanString(input.openSource?.accent ?? previous.openSource?.accent, 120),
    description: cleanString(input.openSource?.description ?? previous.openSource?.description, 700),
    totalLabel: cleanString(input.openSource?.totalLabel ?? previous.openSource?.totalLabel, 80),
    repositoryLabel: cleanString(input.openSource?.repositoryLabel ?? previous.openSource?.repositoryLabel, 80),
    viewLabel: cleanString(input.openSource?.viewLabel ?? previous.openSource?.viewLabel, 120),
    lfxOrganizations: cleanList(input.openSource?.lfxOrganizations ?? previous.openSource?.lfxOrganizations, 80),
    gsocOrganizations: cleanList(input.openSource?.gsocOrganizations ?? previous.openSource?.gsocOrganizations, 80),
    lfxRepositories: cleanList(input.openSource?.lfxRepositories ?? previous.openSource?.lfxRepositories, 120),
    gsocRepositories: cleanList(input.openSource?.gsocRepositories ?? previous.openSource?.gsocRepositories, 120),
  };
  const certificatesCopy = {
    ...(previous.certificatesCopy || {}),
    ...(input.certificatesCopy || {}),
    eyebrow: cleanString(input.certificatesCopy?.eyebrow ?? previous.certificatesCopy?.eyebrow, 160),
    title: cleanString(input.certificatesCopy?.title ?? previous.certificatesCopy?.title, 180),
    accent: cleanString(input.certificatesCopy?.accent ?? previous.certificatesCopy?.accent, 120),
    description: cleanString(input.certificatesCopy?.description ?? previous.certificatesCopy?.description, 700),
  };
  const siteCopyKeys = ['brandTagline', 'warpBefore', 'warpAfter', 'profilesTitle', 'signLeft', 'signRight', 'contactEyebrow', 'contactStep', 'contactTitle', 'contactAccent', 'contactDescription', 'footerNote'];
  const siteCopy = { ...(previous.siteCopy || {}), ...(input.siteCopy || {}) };
  siteCopyKeys.forEach((key) => { siteCopy[key] = cleanString(input.siteCopy?.[key] ?? previous.siteCopy?.[key], 700); });
  const certificates = listOfObjects(input.certificates, previous.certificates).map((item) => ({
    id: cleanString(item.id, 120) || randomUUID(),
    title: cleanString(item.title, 180),
    issuer: cleanString(item.issuer, 180),
    date: cleanString(item.date, 80),
    description: cleanString(item.description, 1200),
    credentialId: cleanString(item.credentialId, 240),
    url: cleanString(item.url, 500),
    image: cleanString(item.image, 500),
    fileUrl: cleanString(item.fileUrl, 500),
    fileType: cleanString(item.fileType, 100),
    fileName: cleanString(item.fileName, 180),
    published: item.published !== false,
  })).filter((item) => item.title);

  return {
    ...previous,
    ...input,
    profile,
    aboutStory: listOfObjects(input.aboutStory, previous.aboutStory).map((item) => ({ t: cleanString(item.t, 180), d: cleanString(item.d, 1200) })).filter((item) => item.t),
    skills,
    profiles,
    techStack,
    openSource,
    certificatesCopy,
    siteCopy,
    problemSolving: cleanProblemSolving(input.problemSolving, previous.problemSolving),
    certificates,
    contributions: { ...(previous.contributions || {}), ...(input.contributions || {}), enabled: input.contributions?.enabled !== false, showOnPortfolio: input.contributions?.showOnPortfolio !== false },
    experience: { ...(previous.experience || {}), ...(input.experience || {}) },
  };
}

function projectFromInput(input, previous = {}) {
  const title = cleanString(input.title, 160);
  if (!title) throw new Error('Project title is required.');

  const sourceNumber = Number(previous.sourceNumber || input.sourceNumber || 0);
  const normalized = {
    ...previous,
    ...input,
    title,
    tagline: cleanString(input.tagline, 240),
    summary: cleanString(input.summary, 1200),
    overview: cleanString(input.overview, 5000),
    problem: cleanString(input.problem, 3000),
    features: cleanList(input.features),
    technologies: cleanList(input.technologies),
    categories: cleanList(input.categories),
    reviewNotes: cleanList(input.reviewNotes),
    technology: cleanObject(input.technology),
    preview: {
      ...cleanObject(previous.preview),
      ...cleanObject(input.preview),
      rows: cleanList(input.preview?.rows, 8),
      chips: cleanList(input.preview?.chips, 8),
    },
    repoUrl: cleanString(input.repoUrl, 500),
    liveUrl: cleanString(input.liveUrl, 500),
    difficulty: cleanString(input.difficulty, 80) || 'Unverified',
    isCvEntry: Boolean(input.isCvEntry),
    published: input.published !== false,
    sourceNumber,
  };

  return normalized;
}

function contentType(file) {
  return ({
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.pdf': 'application/pdf',
  })[extname(file).toLowerCase()] || 'application/octet-stream';
}

async function getGitHubContributions(username, forceRefresh = false) {
  const normalizedUsername = cleanString(username, 80) || 'arnavarya001';
  const cached = contributionCache.get(normalizedUsername);
  if (!forceRefresh && cached && Date.now() - cached.createdAt < 10 * 60 * 1000) return cached.data;

  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'arnav-arya-portfolio',
  };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const mergedPullRequests = [];

  for (let page = 1; page <= 10; page += 1) {
    const query = encodeURIComponent(`author:${normalizedUsername} is:pr is:merged`);
    const response = await fetch(`https://api.github.com/search/issues?q=${query}&per_page=100&page=${page}`, { headers });
    if (!response.ok) throw new Error(`GitHub returned ${response.status}.`);
    const payload = await response.json();
    mergedPullRequests.push(...(payload.items || []));
    if (!payload.items || payload.items.length < 100) break;
  }

  const grouped = new Map();
  for (const pullRequest of mergedPullRequests) {
    const repositoryUrl = pullRequest.repository_url || '';
    const repositoryParts = repositoryUrl.split('/').filter(Boolean);
    const name = repositoryParts.at(-1);
    const organization = repositoryParts.at(-2);
    if (!organization || !name) continue;
    const fullName = `${organization}/${name}`;
    if (!grouped.has(fullName)) grouped.set(fullName, { organization, name, fullName, count: 0, url: `https://github.com/${fullName}`, prs: [] });
    const repository = grouped.get(fullName);
    repository.count += 1;
    repository.prs.push({ title: pullRequest.title, url: pullRequest.html_url, mergedAt: pullRequest.pull_request?.merged_at || null });
  }

  const data = {
    username: normalizedUsername,
    total: mergedPullRequests.length,
    fetchedAt: new Date().toISOString(),
    repositories: [...grouped.values()].sort((a, b) => b.count - a.count || a.fullName.localeCompare(b.fullName)),
  };
  contributionCache.set(normalizedUsername, { createdAt: Date.now(), data });
  return data;
}

async function serveStatic(request, response) {
  if (!existsSync(distDirectory)) {
    sendJson(response, 404, { error: 'Production build not found. Run npm run build first.' });
    return;
  }

  const requestedPath = decodeURIComponent(new URL(request.url, `http://${request.headers.host || 'localhost'}`).pathname);
  const safePath = normalize(requestedPath).replace(/^([/\\])+/, '');
  let file = join(distDirectory, safePath || 'index.html');
  if (!file.startsWith(distDirectory) && !file.startsWith(publicDirectory)) {
    sendJson(response, 400, { error: 'Invalid path.' });
    return;
  }
  if (safePath.startsWith('uploads/')) {
    const publicUpload = join(publicDirectory, safePath);
    if (existsSync(publicUpload)) file = publicUpload;
  }
  if (!existsSync(file)) file = join(distDirectory, 'index.html');

  try {
    response.writeHead(200, { 'Content-Type': contentType(file), 'Cache-Control': 'no-cache' });
    response.end(await readFile(file));
  } catch {
    sendJson(response, 404, { error: 'Not found.' });
  }
}

async function handleApi(request, response, url) {
  const method = request.method || 'GET';
  const parts = url.pathname.split('/').filter(Boolean);
  const id = parts[2];

  if (method === 'GET' && url.pathname === '/api/health') return sendJson(response, 200, { ok: true });

  if (url.pathname === '/api/auth/login' && method === 'POST') {
    const body = await readBody(request);
    if (body.username !== adminUsername || body.password !== adminPassword) {
      return sendJson(response, 401, { error: 'Invalid username or password.' });
    }
    const token = randomBytes(32).toString('hex');
    sessions.set(token, { username: adminUsername, createdAt: Date.now() });
    response.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Set-Cookie': `portfolio_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=86400${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`,
    });
    return response.end(JSON.stringify({ authenticated: true, username: adminUsername }));
  }

  if (url.pathname === '/api/auth/logout' && method === 'POST') {
    const token = parseCookies(request).portfolio_session;
    if (token) sessions.delete(token);
    response.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Set-Cookie': 'portfolio_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0',
    });
    return response.end(JSON.stringify({ authenticated: false }));
  }

  if (url.pathname === '/api/auth/me' && method === 'GET') {
    const session = currentSession(request);
    return sendJson(response, 200, { authenticated: Boolean(session), username: session?.username || null });
  }

  if (url.pathname === '/api/settings' && method === 'GET') {
    return sendJson(response, 200, await getSettings());
  }

  if (url.pathname === '/api/settings' && method === 'PUT') {
    if (!requireAdmin(request, response)) return;
    const body = await readBody(request);
    const current = await getSettings();
    const settings = cleanSettings(body, current);
    await saveSettings(settings);
    return sendJson(response, 200, settings);
  }

  if (url.pathname === '/api/problem-solving' && method === 'GET') {
    const settings = await getSettings();
    return sendJson(response, 200, await problemSolving.getStats(settings.problemSolving, { force: url.searchParams.get('refresh') === '1' }));
  }

  if (url.pathname === '/api/problem-solving/preview' && method === 'POST') {
    if (!requireAdmin(request, response)) return;
    const body = await readBody(request);
    return sendJson(response, 200, await problemSolving.getStats(body, { force: true }));
  }

  if (url.pathname === '/api/contributions' && method === 'GET') {
    try {
      const settings = await getSettings();
      const username = url.searchParams.get('username') || settings.profile?.githubUsername || 'arnavarya001';
      return sendJson(response, 200, await getGitHubContributions(username, url.searchParams.get('refresh') === '1'));
    } catch (error) {
      return sendJson(response, 502, { error: error.message || 'GitHub contributions could not be loaded.' });
    }
  }

  if (url.pathname === '/api/uploads' && method === 'POST') {
    if (!requireAdmin(request, response)) return;
    const body = await readBody(request);
    const kind = ['resume', 'profile', 'certificate'].includes(body.kind) ? body.kind : '';
    const allowed = kind === 'resume'
      ? { 'application/pdf': '.pdf' }
      : kind === 'certificate'
        ? { 'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' }
        : { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/svg+xml': '.svg' };
    const mimeType = cleanString(body.mimeType, 100).toLowerCase();
    const encoded = cleanString(body.data, 16 * 1024 * 1024).replace(/^data:[^;]+;base64,/, '');
    if (!kind || !allowed[mimeType] || !encoded) return sendJson(response, 400, { error: 'Choose a valid image, certificate file, or PDF resume.' });
    const buffer = Buffer.from(encoded, 'base64');
    const maxBytes = kind === 'resume' ? 8 * 1024 * 1024 : kind === 'certificate' ? 12 * 1024 * 1024 : 5 * 1024 * 1024;
    if (buffer.length > maxBytes) return sendJson(response, 413, { error: `The ${kind} file is too large.` });
    await mkdir(uploadsDirectory, { recursive: true });
    const fileName = kind === 'certificate' ? `certificate-${randomUUID()}${allowed[mimeType]}` : `${kind}${allowed[mimeType]}`;
    const publicPath = join(uploadsDirectory, fileName);
    await writeFile(publicPath, buffer);
    if (existsSync(distDirectory)) {
      const distUploads = join(distDirectory, 'uploads');
      await mkdir(distUploads, { recursive: true });
      await writeFile(join(distUploads, fileName), buffer);
    }
    return sendJson(response, 201, { url: `/uploads/${fileName}`, kind, mimeType, fileName: cleanString(body.fileName, 180) || fileName });
  }

  if (url.pathname === '/api/projects' && method === 'GET') {
    const projects = await getProjects();
    const admin = Boolean(currentSession(request));
    return sendJson(response, 200, admin ? projects : projects.filter((project) => project.published !== false));
  }

  if (url.pathname === '/api/projects' && method === 'POST') {
    if (!requireAdmin(request, response)) return;
    const body = await readBody(request);
    const projects = await getProjects();
    const nextNumber = projects.reduce((max, project) => Math.max(max, Number(project.sourceNumber) || 0), 0) + 1;
    const project = projectFromInput({ ...body, sourceNumber: nextNumber }, { id: randomUUID() });
    projects.push(project);
    await saveProjects(projects);
    return sendJson(response, 201, project);
  }

  if (parts[0] === 'api' && parts[1] === 'projects' && id && method === 'PUT') {
    if (!requireAdmin(request, response)) return;
    const body = await readBody(request);
    const projects = await getProjects();
    const index = projects.findIndex((project) => project.id === id);
    if (index < 0) return sendJson(response, 404, { error: 'Project not found.' });
    const project = projectFromInput(body, projects[index]);
    projects[index] = project;
    await saveProjects(projects);
    return sendJson(response, 200, project);
  }

  if (parts[0] === 'api' && parts[1] === 'projects' && id && method === 'DELETE') {
    if (!requireAdmin(request, response)) return;
    const projects = await getProjects();
    const next = projects.filter((project) => project.id !== id);
    if (next.length === projects.length) return sendJson(response, 404, { error: 'Project not found.' });
    await saveProjects(next);
    return sendJson(response, 200, { deleted: true });
  }

  return sendJson(response, 404, { error: 'API route not found.' });
}

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);
    if (url.pathname.startsWith('/api/')) {
      await handleApi(request, response, url);
      return;
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      sendJson(response, 405, { error: 'Method not allowed.' });
      return;
    }
    await serveStatic(request, response);
  } catch (error) {
    sendJson(response, 400, { error: error.message || 'Request failed.' });
  }
});

server.listen(port, () => {
  console.log(`Portfolio backend running at http://localhost:${port}`);
  console.log(`Admin login: ${adminUsername} / ${process.env.ADMIN_PASSWORD ? '[ADMIN_PASSWORD]' : adminPassword}`);
});

