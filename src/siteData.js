import defaults from './site-data.json';
import { normalizeProblemSolving } from './problemSolvingConfig.js';

export const fallbackSettings = defaults;

export function normalizeSettings(settings = {}) {
  return {
    ...defaults,
    ...settings,
    profile: { ...defaults.profile, ...(settings.profile || {}) },
    aboutStory: Array.isArray(settings.aboutStory) ? settings.aboutStory : defaults.aboutStory,
    skills: Array.isArray(settings.skills) ? settings.skills : defaults.skills,
    profiles: Array.isArray(settings.profiles) ? settings.profiles : defaults.profiles,
    techStack: { ...defaults.techStack, ...(settings.techStack || {}) },
    openSource: { ...defaults.openSource, ...(settings.openSource || {}) },
    certificatesCopy: { ...defaults.certificatesCopy, ...(settings.certificatesCopy || {}) },
    siteCopy: { ...defaults.siteCopy, ...(settings.siteCopy || {}) },
    problemSolving: normalizeProblemSolving(settings.problemSolving),
    certificates: Array.isArray(settings.certificates) ? settings.certificates : [],
    contributions: { ...defaults.contributions, ...(settings.contributions || {}) },
    experience: { ...defaults.experience, ...(settings.experience || {}) },
  };
}
