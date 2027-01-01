import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronDown, RefreshCw } from 'lucide-react';
import { codingPlatforms, normalizeProblemSolving } from './problemSolvingConfig.js';
import './problem-solving.css';

const numeric = (value) => typeof value === 'number' && Number.isFinite(value);
const formatNumber = (value) => numeric(value) ? Math.round(value).toLocaleString('en-US') : '—';
const statuses = { ok: 'Synced', partial: 'Some stats unavailable', stale: 'Last saved stats', error: 'Unable to sync', 'not-configured': 'Handle not set' };

function RatingHistory({ history }) {
  const points = history.filter((point) => numeric(point.rating));
  if (points.length < 2) return null;
  const min = Math.min(...points.map((point) => point.rating));
  const max = Math.max(...points.map((point) => point.rating));
  const coords = points.map((point, index) => `${4 + index / (points.length - 1) * 292},${48 - ((point.rating - min) / (max - min || 1)) * 40}`).join(' ');
  return (
    <div className="ps-history">
      <div><span>Rating history</span><span>{points.length} latest contests</span></div>
      <svg viewBox="0 0 300 56" role="img" aria-label={`Rating history: ${points[0].rating} to ${points.at(-1).rating} over ${points.length} contests`}>
        <path d="M4 50H296" className="ps-chart-baseline" />
        <polyline points={coords} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function PlatformPanel({ definition, data, loading }) {
  const isWaiting = loading && !data;
  const stat = data || { username: '', solved: null, metrics: [], breakdown: [], status: 'not-configured' };
  return (
    <article className={`ps-platform${isWaiting ? ' ps-is-loading' : ''}`} style={{ '--platform-accent': definition.color }} aria-labelledby={`ps-${definition.id}`}>
      <header className="ps-platform-header">
        <span className="ps-platform-mark" aria-hidden="true">{definition.short}</span>
        <div><h3 id={`ps-${definition.id}`}>{definition.name}</h3><span className="ps-handle">{stat.username ? `@${stat.username}` : isWaiting ? 'Fetching public profile…' : 'Add a handle in admin'}</span></div>
        {stat.url && <a className="ps-profile-link" href={stat.url} target="_blank" rel="noreferrer" aria-label={`Open ${definition.name} profile`}><ArrowUpRight size={19} /></a>}
      </header>
      <div className="ps-platform-body">
        <div className="ps-solved"><strong>{formatNumber(stat.solved)}</strong><span>{stat.solvedLabel || 'Problems solved'}</span></div>
        <dl className="ps-metrics">
          {(stat.metrics?.length ? stat.metrics : ['Rating', 'Rank', 'Contests', 'Best rating'].map((label) => ({ label, value: null }))).map((item) => (
            <div key={item.label}><dt>{item.label}</dt><dd>{item.value === null || item.value === undefined ? '—' : numeric(item.value) ? `${item.format === 'rank' ? '#' : ''}${formatNumber(item.value)}` : item.value}</dd></div>
          ))}
        </dl>
      </div>
      {stat.breakdown?.length > 0 && <div className="ps-breakdown" aria-label={`${definition.name} problem breakdown`}>
        {stat.breakdown.map((item) => <div key={item.label}><span>{item.label}</span><strong>{formatNumber(item.value)}</strong>{item.detail && <small>{item.detail}</small>}</div>)}
      </div>}
      <RatingHistory history={stat.history || []} />
      {stat.tracks?.length > 0 && <details className="ps-track-details"><summary>Practice track standings <ChevronDown size={14} /></summary><dl>{stat.tracks.map((track) => <div key={track.name}><dt>{track.name}</dt><dd>#{formatNumber(track.rank)} <span>· {formatNumber(track.score)} pts</span></dd></div>)}</dl></details>}
      {stat.history?.length > 0 && <details className="ps-track-details"><summary>Recent contest results <ChevronDown size={14} /></summary><dl>{stat.history.slice(-3).reverse().map((contest, index) => <div key={`${contest.label}-${index}`}><dt>{contest.label}<small>{contest.date?.slice(0, 10)}</small></dt><dd>{numeric(contest.rank) ? `#${formatNumber(contest.rank)}` : '—'}<span> · {formatNumber(contest.rating)} rating</span></dd></div>)}</dl></details>}
      {stat.note && <p className="ps-source-note">{stat.note}</p>}
      {stat.error && <p className="ps-source-note ps-source-error">{stat.error} {stat.status === 'stale' ? 'Showing the last successful fetch.' : 'Try refreshing, or check the handle in admin.'}</p>}
      <footer className={`ps-platform-footer ps-status-${stat.status}`}>
        <span><i />{isWaiting ? 'Syncing…' : statuses[stat.status] || 'Waiting for data'}</span>
        {stat.fetchedAt && <time dateTime={stat.fetchedAt} title={new Date(stat.fetchedAt).toLocaleString()}>Updated {new Date(stat.fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time>}
      </footer>
    </article>
  );
}

export function ProblemSolvingView({ settings, data, loading = false, error = '', onRefresh, preview = false }) {
  const config = normalizeProblemSolving(settings);
  const definitions = codingPlatforms.filter(({ id }) => config.platforms[id].enabled);
  const platforms = data?.platforms || [];
  const availableCount = platforms.filter((platform) => numeric(platform.solved)).length;
  return (
    <section className={`section-wrap section-space ps-section${preview ? ' ps-preview' : ''}`} id={preview ? 'problem-solving-preview' : 'problem-solving'} aria-labelledby={preview ? 'ps-preview-title' : 'ps-title'} aria-busy={loading}>
      <div className="ps-eyebrow-row"><span className="rf-mono">{config.eyebrow}</span><span className="ps-sync-label">{loading ? 'SYNCING PROFILES' : 'PRACTICE / CONTESTS / PROGRESS'}</span></div>
      <div className="ps-heading"><h2 id={preview ? 'ps-preview-title' : 'ps-title'}>{config.title}<br /><em>{config.accent}</em></h2><p>{config.description}</p></div>
      <div className="ps-overview">
        <div className="ps-total"><strong>{formatNumber(data?.totalSolved)}</strong><span>Reported solves<br /><small>across {availableCount} of {definitions.length} platforms</small></span></div>
        <div className="ps-overview-note">One problem at a time.<br /><span>Public stats · auto-refresh every 5 minutes</span></div>
        {onRefresh && <button className="ps-refresh" type="button" onClick={onRefresh} disabled={loading}><RefreshCw size={14} className={loading ? 'spin' : ''} />{loading ? 'Syncing…' : 'Refresh stats'}</button>}
      </div>
      <div className="ps-announcement" role="status" aria-live="polite">{error || (loading ? 'Fetching the latest public stats…' : data?.partial ? 'Some stats are unavailable or use limited public data. See each platform for details.' : '')}</div>
      {definitions.length ? <div className="ps-grid">{definitions.map((definition) => {
        const username = config.platforms[definition.id].username;
        const platform = platforms.find((item) => item.id === definition.id);
        const placeholder = { username, url: username ? `${definition.url}${encodeURIComponent(username)}` : null, solved: null, metrics: [], breakdown: [], status: username ? 'error' : 'not-configured' };
        return <PlatformPanel key={definition.id} definition={definition} data={platform || (loading ? null : placeholder)} loading={loading} />;
      })}</div> : <p className="ps-empty">No platforms connected yet. Enable a platform in the admin panel to start tracking.</p>}
      <p className="ps-total-note">Totals add the counts reported by each platform; the same problem can appear on more than one platform. HackerRank reports public track solves. Last saved stats are marked when a platform is unavailable.</p>
    </section>
  );
}

export default function ProblemSolvingSection({ settings }) {
  const config = normalizeProblemSolving(settings);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const pending = useRef(null);
  const configKey = JSON.stringify(config.platforms);
  const load = useCallback(async (force = false) => {
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`/api/problem-solving${force ? '?refresh=1' : ''}`, { signal: controller.signal });
      if (!response.ok) throw new Error('Stats could not be refreshed. Please try again.');
      const result = await response.json();
      if (!controller.signal.aborted) setData(result);
    } catch (requestError) {
      if (!controller.signal.aborted) setError(requestError.message);
    } finally {
      if (pending.current === controller) pending.current = null;
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!config.showOnPortfolio) return undefined;
    setData(null);
    load();
    const refreshVisible = () => { if (document.visibilityState === 'visible') load(); };
    const timer = window.setInterval(refreshVisible, 5 * 60 * 1000);
    window.addEventListener('focus', refreshVisible);
    document.addEventListener('visibilitychange', refreshVisible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refreshVisible);
      document.removeEventListener('visibilitychange', refreshVisible);
      pending.current?.abort();
      pending.current = null;
    };
  }, [configKey, config.showOnPortfolio, load]);

  if (!config.showOnPortfolio) return null;
  return <ProblemSolvingView settings={config} data={data} loading={loading} error={error} onRefresh={() => load(true)} />;
}
