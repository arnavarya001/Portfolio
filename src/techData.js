// The admin's skill groups supply the names, order and count for both views.
const aliases = new Map([
  ['react', 'React.js'],
  ['jwt auth', 'JWT'],
  ['rag workflows', 'RAG'],
  ['data structures & algorithms', 'Data Structures & Algorithms'],
]);

export function buildTechStack(skills) {
  const names = new Map();
  const groups = skills.map(({ title, items }) => {
    const unique = [];
    for (const item of (Array.isArray(items) ? items : String(items || '').split(/[,\n]/))) {
      const label = item.trim();
      const name = aliases.get(label.toLowerCase()) || label;
      const key = name.toLowerCase();
      if (!name || names.has(key)) continue;
      names.set(key, name);
      unique.push(name);
    }
    return { title, items: unique };
  }).filter(group => group.items.length);
  return { groups, items: [...names.values()] };
}

// Exact keys keep C, C++ and CRUD distinct. All artwork is served locally.
export const logoFiles = {
  'c++': 'cplusplus', c: 'c', python: 'python', javascript: 'javascript', kotlin: 'kotlin',
  html5: 'html5', css3: 'css3', 'react.js': 'react', 'tailwind css': 'tailwindcss', ejs: 'ejs',
  'node.js': 'nodejs', 'express.js': 'express', mongodb: 'mongodb', jwt: 'jwt',
  numpy: 'numpy', pandas: 'pandas', matplotlib: 'matplotlib', seaborn: 'seaborn',
  langchain: 'langchain', git: 'git', github: 'github', 'vs code': 'vscode',
};
