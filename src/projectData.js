import portfolioProjects from './projects.json';
import cvProjects from './cvProjects.json';

const tierFor = (score) => (score >= 85 ? 'S' : score >= 70 ? 'A' : score >= 50 ? 'B' : 'C');

const asArray = (value) => (Array.isArray(value) ? value : []);

export function normalizeProject(project, index = 0) {
  const scoreBreakdown = project?.scoreBreakdown && typeof project.scoreBreakdown === 'object'
    ? project.scoreBreakdown
    : {};
  const score = Object.values(scoreBreakdown).reduce(
    (total, value) => total + (Number.isFinite(Number(value)) ? Number(value) : 0),
    0,
  );

  return {
    ...project,
    id: project?.id || `project-${project?.sourceNumber || index + 1}`,
    title: project?.title || 'Untitled project',
    tagline: project?.tagline || '',
    summary: project?.summary || '',
    overview: project?.overview || project?.summary || '',
    problem: project?.problem || '',
    features: asArray(project?.features),
    technologies: asArray(project?.technologies),
    categories: asArray(project?.categories),
    reviewNotes: asArray(project?.reviewNotes),
    technology: project?.technology && typeof project.technology === 'object' ? project.technology : {},
    preview: project?.preview && typeof project.preview === 'object' ? project.preview : {},
    scoreBreakdown,
    score,
    tier: tierFor(score),
    isCvEntry: Boolean(project?.isCvEntry),
    published: project?.published !== false,
  };
}

export function buildProjectCollections(projects) {
  const normalized = asArray(projects).map(normalizeProject);
  const scoredProjects = normalized
    .filter((project) => !project.isCvEntry)
    .sort((a, b) => b.score - a.score || (a.sourceNumber || 0) - (b.sourceNumber || 0));

  return {
    scoredProjects,
    allProjectsWithScores: [
      ...scoredProjects,
      ...normalized.filter((project) => project.isCvEntry),
    ],
  };
}

export const fallbackProjects = [
  ...portfolioProjects,
  ...cvProjects.map((project) => ({ ...project, isCvEntry: true })),
];

export const { scoredProjects, allProjectsWithScores } = buildProjectCollections(fallbackProjects);

