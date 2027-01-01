import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

import {
  ArrowLeftRight, Boxes, Cable, CodeXml, FilePenLine, FileSearch, LibraryBig,
  MessageSquareCode, MonitorSmartphone, Network, Route, Workflow,
} from 'lucide-react';
import { logoFiles } from './techData.js';

const concepts = {
  stl: [LibraryBig, '#5797ef'],
  'data structures & algorithms': [Network, '#a980f2'],
  'responsive ui design': [MonitorSmartphone, '#26b8a6'],
  'rest apis': [ArrowLeftRight, '#eb8153'],
  'restful routing': [Route, '#bf85eb'],
  'crud operations': [FilePenLine, '#43b989'],
  'schema design': [Workflow, '#5797ef'],
  'database connectivity': [Cable, '#e4ab40'],
  rag: [FileSearch, '#26b8a6'],
  'prompt engineering': [MessageSquareCode, '#ed8197'],
  'vector databases': [Boxes, '#a980f2'],
};
const monochrome = new Set(['express', 'github', 'pandas', 'langchain']);

function Logo({ name }) {
  const [failed, setFailed] = useState(false);
  const key = name.toLowerCase();
  const slug = Object.hasOwn(logoFiles, key) && logoFiles[key];
  if (slug && !failed) {
    return (
      <img width="44" height="44" alt="" loading="lazy" decoding="async"
        className={monochrome.has(slug) ? 'ts-monochrome' : undefined}
        src={`/tech/${slug}.svg`} onError={() => setFailed(true)} />
    );
  }
  const [Icon, color] = Object.hasOwn(concepts, key) ? concepts[key] : [CodeXml, 'var(--acid)'];
  return <Icon size={44} color={color} strokeWidth={1.9} aria-hidden="true" />;
}

export default function TechStack({ stack, copy = {} }) {
  const reduce = useReducedMotion();
  const { groups, items } = stack;
  const count = items.length;
  const summary = (copy.summary || "EVERYTHING I'VE LEARNED · {count}").replace('{count}', count);

  return (
    <section className="ts" id="tech-stack" aria-labelledby="ts-t">
      <div className="rf-mono ts-top">
        <span>{copy.label || '[ TECH STACK ]'}</span>
        <span id="ts-t">{summary}</span>
      </div>

      {groups.map((g, gi) => (
        <div className="ts-group" key={`${gi}-${g.title}`}>
          <div className="ts-label">
            <span className="rf-mono">{String(gi + 1).padStart(2, '0')}</span>
            <h3>{g.title}</h3>
          </div>
          <div className="ts-body">
            {g.items.length > 0 && (
              <ul className="ts-grid">
                {g.items.map((name, k) => (
                  <motion.li
                    className="ts-tile"
                    key={name}
                    initial={reduce ? false : { opacity: 0, y: 28 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.3 }}
                    transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: k * 0.06 }}
                  >
                    <Logo name={name} />
                    <span className="rf-mono">{name}</span>
                  </motion.li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ))}
    </section>
  );
}
