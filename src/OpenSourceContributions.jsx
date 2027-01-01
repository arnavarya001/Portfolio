import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, GitPullRequest, Github, RefreshCw } from 'lucide-react';

const defaultCopy = {
  eyebrow: 'OPEN SOURCE · LIVE FROM GITHUB',
  title: 'Contributions in the',
  accent: 'open.',
  description: 'Merged pull requests, grouped by the organizations and repositories that accepted the work.',
  totalLabel: 'MERGED PRs',
  repositoryLabel: 'REPOSITORIES',
  viewLabel: 'View repository',
};

const defaultOrganizations = {
  lfx: ['kubescape', 'kubernetes-sigs', 'mindersec'],
  gsoc: ['sympy', 'sugarlabs', 'stdlib-js', 'rapid7', 'zulip'],
};

const defaultRepositories = {
  lfx: ['kubescape/kubescape', 'kubernetes-sigs/headlamp', 'mindersec/minder'],
  gsoc: ['rapid7/metasploit-framework', 'arnavarya001/zulip', 'stdlib-js/stdlib', 'sympy/sympy', 'sugarlabs/musicblocks'],
};

const repositoryOrganizations = {
  'kubescape/kubescape': 'Kubescape · LFX Mentorship',
  'mindersec/minder': 'Minder · LFX Mentorship',
  'kubernetes-sigs/headlamp': 'Headlamp · LFX Mentorship',
  'rapid7/metasploit-framework': 'Rapid7 · GSoC',
  'arnavarya001/zulip': 'Zulip · GSoC',
  'stdlib-js/stdlib': 'stdlib · GSoC',
  'sympy/sympy': 'SymPy · GSoC',
  'sugarlabs/musicblocks': 'Sugar Labs · GSoC',
};

const programLabels = { lfx: 'LFX Mentorship', gsoc: 'GSoC', other: 'Other open source' };

function normalizeList(value, fallback = []) {
  const list = Array.isArray(value) ? value : typeof value === 'string' ? value.split(/[\n,]/) : fallback;
  return list.map((item) => String(item).trim().toLowerCase()).filter(Boolean);
}

function getProgram(repository, content) {
  const fullName = String(repository.fullName || '').toLowerCase();
  const name = String(repository.name || '').toLowerCase();
  const organization = String(repository.organization || '').toLowerCase();
  const lfxOrganizations = normalizeList(content.lfxOrganizations, defaultOrganizations.lfx);
  const gsocOrganizations = normalizeList(content.gsocOrganizations, defaultOrganizations.gsoc);
  const lfxRepositories = normalizeList(content.lfxRepositories, defaultRepositories.lfx);
  const gsocRepositories = normalizeList(content.gsocRepositories, defaultRepositories.gsoc);

  if (lfxRepositories.includes(fullName) || lfxRepositories.includes(name) || lfxOrganizations.includes(organization)) return 'lfx';
  if (gsocRepositories.includes(fullName) || gsocRepositories.includes(name) || gsocOrganizations.includes(organization)) return 'gsoc';
  return 'other';
}

function groupByOrganization(repositories) {
  const groups = new Map();
  repositories.forEach((repository) => {
    const organization = repository.organization || repository.fullName?.split('/')[0] || repository.name;
    const current = groups.get(organization) || { organization, count: 0, repositories: [] };
    current.count += Number(repository.count) || 0;
    current.repositories.push(repository);
    groups.set(organization, current);
  });
  return [...groups.values()].sort((a, b) => b.count - a.count || a.organization.localeCompare(b.organization));
}

function getRepositoryOrganization(repository, content) {
  const fullName = String(repository.fullName || '').toLowerCase();
  if (repositoryOrganizations[fullName]) return repositoryOrganizations[fullName];
  const owner = repository.fullName?.split('/')[0] || repository.organization || 'Open source';
  return `${owner} · ${programLabels[getProgram(repository, content)]}`;
}

export default function OpenSourceContributions({ username = 'arnavarya001', enabled = true, content = {} }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const copy = { ...defaultCopy, ...content };
  const organizations = useMemo(() => groupByOrganization(data?.repositories || []), [data]);
  const repositories = useMemo(() => [...(data?.repositories || [])].sort((a, b) => Number(b.count) - Number(a.count) || a.name.localeCompare(b.name)), [data]);
  const description = (copy.description || defaultCopy.description).replace('{username}', username);

  useEffect(() => {
    if (!enabled || !username) return undefined;
    const controller = new AbortController();
    setError('');
    fetch(`/api/contributions?username=${encodeURIComponent(username)}`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error('GitHub contributions are unavailable right now.'))))
      .then(setData)
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message);
      });
    return () => controller.abort();
  }, [username, enabled]);

  if (!enabled) return null;

  return (
    <section className="section-wrap section-space oss-section" id="open-source" aria-labelledby="oss-title">
      <div className="oss-eyebrow-row">
        <span className="eyebrow"><span className="eyebrow-dot" /> {copy.eyebrow}</span>
        <span className="oss-live-state"><i /> LIVE DATA · GITHUB SEARCH API</span>
      </div>

      <div className="oss-title-row">
        <h2 className="section-title" id="oss-title">{copy.title} <span>{copy.accent}</span></h2>
        <p className="section-description">{description}</p>
      </div>

      {error && <div className="oss-empty"><GitPullRequest size={16} /> {error}</div>}
      {!error && !data && <div className="oss-empty"><RefreshCw size={16} className="spin" /> Fetching contributions from GitHub…</div>}
      {!error && data && organizations.length === 0 && <div className="oss-empty"><GitPullRequest size={16} /> No merged public pull requests found yet.</div>}

      {!error && data && organizations.length > 0 && <>
        <div className="oss-merge-overview" aria-label="Total merged pull requests">
          <div className="oss-merge-overview-head">
            <div>
              <span className="oss-highlight-kicker"><GitPullRequest size={14} /> MERGED CONTRIBUTIONS</span>
              <strong>{data.total}<span>{copy.totalLabel}</span></strong>
            </div>
            <p>{data.repositories.length} repositories across {organizations.length} organizations.</p>
          </div>
        </div>

        <div className="oss-repository-list" aria-label="All repositories and merged pull request counts">
          {repositories.map((repository, index) => <a className={`oss-repository-row oss-repository-row-${getProgram(repository, copy)}`} href={repository.url} target="_blank" rel="noreferrer" key={repository.fullName}>
            <span className="oss-row-index">{String(index + 1).padStart(2, '0')}</span>
            <span className="oss-row-repository">
              <strong>{repository.name} <ArrowUpRight size={14} /></strong>
              <small>{getRepositoryOrganization(repository, copy)}</small>
            </span>
            <span className="oss-row-count"><strong>{repository.count}</strong><small>MERGED</small></span>
            <Github className="oss-row-github" size={19} />
          </a>)}
        </div>
      </>}

      <div className="oss-bottomline">
        <span className="oss-refresh-note">{data?.fetchedAt ? <><RefreshCw size={12} /> Refreshed live from GitHub</> : 'Waiting for GitHub'}</span>
        <a className="oss-profile-link" href={`https://github.com/${username}`} target="_blank" rel="noreferrer">See @{username} on GitHub <ArrowUpRight size={14} /></a>
      </div>
    </section>
  );
}
