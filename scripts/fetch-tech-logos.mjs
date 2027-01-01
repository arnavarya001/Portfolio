// Run npm run logos to refresh the locally served brand artwork.
import { mkdir, writeFile } from 'node:fs/promises';
import { logoFiles } from '../src/techData.js';

const directory = new URL('../public/tech/', import.meta.url);
const special = {
  ejs: 'https://cdn.simpleicons.org/ejs/B4CA65',
  express: 'https://cdn.simpleicons.org/express/ffffff',
  github: 'https://cdn.simpleicons.org/github/ffffff',
  langchain: 'https://cdn.simpleicons.org/langchain/ffffff',
  pandas: 'https://cdn.simpleicons.org/pandas/ffffff',
  jwt: 'https://cdn.jsdelivr.net/gh/gilbarbara/logos@main/logos/jwt-icon.svg',
  seaborn: 'https://seaborn.pydata.org/_static/logo-mark-lightbg.svg',
};

await mkdir(directory, { recursive: true });
for (const slug of Object.values(logoFiles)) {
  const url = special[slug] || `https://cdn.jsdelivr.net/gh/devicons/devicon@v2.17.0/icons/${slug}/${slug}-original.svg`;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
    const body = await response.text();
    if (!response.ok || !body.includes('<svg')) throw new Error(`Invalid SVG (HTTP ${response.status})`);
    await writeFile(new URL(slug + '.svg', directory), body);
    console.log('✓', slug);
  } catch (error) {
    console.error(slug, error.message);
    process.exitCode = 1;
  }
}
