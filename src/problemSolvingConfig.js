export const codingPlatforms = [
  { id: 'leetcode', name: 'LeetCode', short: 'LC', color: '#e9b44c', url: 'https://leetcode.com/u/' },
  { id: 'hackerrank', name: 'HackerRank', short: 'HR', color: '#64c99c', url: 'https://www.hackerrank.com/profile/' },
  { id: 'codeforces', name: 'Codeforces', short: 'CF', color: '#7bb4e8', url: 'https://codeforces.com/profile/' },
  { id: 'codechef', name: 'CodeChef', short: 'CC', color: '#c5a88c', url: 'https://www.codechef.com/users/' },
];

export const defaultProblemSolving = {
  showOnPortfolio: true,
  eyebrow: '[ PROBLEM SOLVING ]',
  title: 'A little better.',
  accent: 'Every problem.',
  description: 'The practice behind the projects. Problems solved, contests entered, and progress across four platforms.',
  platforms: {
    leetcode: { username: 'arnav_arya', enabled: true },
    hackerrank: { username: 'singharnav5577', enabled: true },
    codeforces: { username: 'arnav_arya1', enabled: true },
    codechef: { username: 'rag_bees_16', enabled: true },
  },
};

export function normalizeProblemSolving(value = {}) {
  return {
    ...defaultProblemSolving,
    ...value,
    platforms: Object.fromEntries(codingPlatforms.map(({ id }) => [id, {
      ...defaultProblemSolving.platforms[id], ...value.platforms?.[id],
    }])),
  };
}
