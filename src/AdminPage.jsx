import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Award, Check, CodeXml, ExternalLink, FileUp, ImagePlus, LogOut, Plus, RefreshCw, Save, Settings2, Trash2, X } from 'lucide-react';
import './admin.css';
import { fallbackSettings, normalizeSettings } from './siteData.js';
import { codingPlatforms, normalizeProblemSolving } from './problemSolvingConfig.js';
import { ProblemSolvingView } from './ProblemSolvingSection.jsx';

const emptyProject = {
  title: '',
  tagline: '',
  summary: '',
  overview: '',
  problem: '',
  features: '',
  technologies: '',
  categories: '',
  difficulty: 'Intermediate',
  repoUrl: '',
  liveUrl: '',
  published: true,
  isCvEntry: false,
  technology: { frontend: '', backend: '', database: '', architecture: '' },
  preview: { brand: '', headline: '', image: '', rows: '', chips: '', imageLabel: '' },
  reviewNotes: '',
};

const splitLines = (value) => (Array.isArray(value) ? value.join('\n') : value || '');
const splitComma = (value) => (Array.isArray(value) ? value.join(', ') : value || '');

function toFormProject(project) {
  if (!project) return { ...emptyProject, technology: { ...emptyProject.technology }, preview: { ...emptyProject.preview } };
  return {
    ...emptyProject,
    ...project,
    features: splitLines(project.features),
    technologies: splitComma(project.technologies),
    categories: splitComma(project.categories),
    reviewNotes: splitLines(project.reviewNotes),
    technology: { ...emptyProject.technology, ...(project.technology || {}) },
    preview: {
      ...emptyProject.preview,
      ...(project.preview || {}),
      rows: splitLines(project.preview?.rows),
      chips: splitComma(project.preview?.chips),
    },
  };
}

function toApiProject(form) {
  return {
    ...form,
    features: form.features,
    technologies: form.technologies,
    categories: form.categories,
    reviewNotes: form.reviewNotes,
    technology: form.technology,
    preview: form.preview,
  };
}

async function request(url, options = {}) {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || 'Request failed.');
  return body;
}

function Field({ label, name, value, onChange, multiline = false, ...props }) {
  const Input = multiline ? 'textarea' : 'input';
  return (
    <label className="admin-field">
      <span>{label}</span>
      <Input name={name} value={value ?? ''} onChange={onChange} {...props} />
    </label>
  );
}

function Login({ onLoggedIn }) {
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const session = await request('/api/auth/login', { method: 'POST', body: JSON.stringify(form) });
      onLoggedIn(session);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="admin-shell admin-login-shell">
      <div className="admin-login-card">
        <a className="admin-back-link" href="/"><ArrowLeft size={15} /> Back to portfolio</a>
        <span className="admin-eyebrow">PRIVATE WORKSPACE · ADMIN</span>
        <h1>Keep the portfolio<br /><em>in motion.</em></h1>
        <p className="admin-muted">Sign in to add, edit, publish, or remove projects without touching the source files.</p>
        <form className="admin-form" onSubmit={submit}>
          <Field label="Username" name="username" value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} autoComplete="username" required />
          <Field label="Password" name="password" type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} autoComplete="current-password" required />
          {error && <p className="admin-error">{error}</p>}
          <button className="admin-primary-button" type="submit" disabled={busy}>{busy ? 'Checking access…' : 'Enter admin'}</button>
        </form>
        <p className="admin-hint">Local default: <code>admin</code> / <code>portfolio-admin</code>. Set <code>ADMIN_USERNAME</code> and <code>ADMIN_PASSWORD</code> before deploying.</p>
      </div>
    </main>
  );
}

function ProjectEditor({ project, onSaved, onCancel }) {
  const [form, setForm] = useState(() => toFormProject(project));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const update = (name, value) => setForm((current) => ({ ...current, [name]: value }));
  const updateNested = (group, name, value) => setForm((current) => ({ ...current, [group]: { ...current[group], [name]: value } }));

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const saved = await request(project ? `/api/projects/${project.id}` : '/api/projects', {
        method: project ? 'PUT' : 'POST',
        body: JSON.stringify(toApiProject(form)),
      });
      onSaved(saved);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="admin-editor" onSubmit={submit}>
      <div className="admin-editor-heading">
        <div><span className="admin-eyebrow">{project ? 'EDIT PROJECT' : 'NEW PROJECT'}</span><h2>{project ? project.title : 'Add a project'}</h2></div>
        <button className="admin-icon-button" type="button" onClick={onCancel} aria-label="Close editor"><X size={18} /></button>
      </div>
      <div className="admin-form-grid">
        <Field label="Title *" name="title" value={form.title} onChange={(event) => update('title', event.target.value)} required />
        <Field label="Tagline" name="tagline" value={form.tagline} onChange={(event) => update('tagline', event.target.value)} />
        <Field label="Short summary" name="summary" value={form.summary} onChange={(event) => update('summary', event.target.value)} multiline rows="3" className="admin-span-2" />
        <Field label="Overview" name="overview" value={form.overview} onChange={(event) => update('overview', event.target.value)} multiline rows="4" className="admin-span-2" />
        <Field label="Problem & approach" name="problem" value={form.problem} onChange={(event) => update('problem', event.target.value)} multiline rows="3" className="admin-span-2" />
        <Field label="Features (one per line)" name="features" value={form.features} onChange={(event) => update('features', event.target.value)} multiline rows="6" />
        <Field label="Technologies (comma separated)" name="technologies" value={form.technologies} onChange={(event) => update('technologies', event.target.value)} multiline rows="6" />
        <Field label="Categories (comma separated)" name="categories" value={form.categories} onChange={(event) => update('categories', event.target.value)} />
        <label className="admin-field"><span>Difficulty</span><select value={form.difficulty} onChange={(event) => update('difficulty', event.target.value)}><option>Advanced</option><option>Intermediate</option><option>Beginner</option><option>Unverified</option></select></label>
        <Field label="GitHub / source URL" name="repoUrl" type="url" value={form.repoUrl} onChange={(event) => update('repoUrl', event.target.value)} />
        <Field label="Live demo URL" name="liveUrl" type="url" value={form.liveUrl} onChange={(event) => update('liveUrl', event.target.value)} />
      </div>

      <div className="admin-subsection"><span className="admin-eyebrow">DETAIL ARCHITECTURE</span><div className="admin-form-grid"><Field label="Frontend" value={form.technology.frontend} onChange={(event) => updateNested('technology', 'frontend', event.target.value)} /><Field label="Backend" value={form.technology.backend} onChange={(event) => updateNested('technology', 'backend', event.target.value)} /><Field label="Database" value={form.technology.database} onChange={(event) => updateNested('technology', 'database', event.target.value)} /><Field label="Architecture" value={form.technology.architecture} onChange={(event) => updateNested('technology', 'architecture', event.target.value)} multiline rows="3" className="admin-span-2" /></div></div>
      <div className="admin-subsection"><span className="admin-eyebrow">PREVIEW CARD</span><div className="admin-form-grid"><Field label="Brand label" value={form.preview.brand} onChange={(event) => updateNested('preview', 'brand', event.target.value)} /><Field label="Preview headline" value={form.preview.headline} onChange={(event) => updateNested('preview', 'headline', event.target.value)} /><Field label="Image path or URL" value={form.preview.image} onChange={(event) => updateNested('preview', 'image', event.target.value)} /><Field label="Image alt label" value={form.preview.imageLabel} onChange={(event) => updateNested('preview', 'imageLabel', event.target.value)} /><Field label="Preview rows (one per line)" value={form.preview.rows} onChange={(event) => updateNested('preview', 'rows', event.target.value)} multiline rows="4" /><Field label="Preview chips (comma separated)" value={form.preview.chips} onChange={(event) => updateNested('preview', 'chips', event.target.value)} multiline rows="4" /></div></div>
      <div className="admin-subsection"><span className="admin-eyebrow">OPTIONAL NOTES</span><Field label="Engineering notes (one per line)" value={form.reviewNotes} onChange={(event) => update('reviewNotes', event.target.value)} multiline rows="4" /></div>

      <div className="admin-editor-footer">
        <div className="admin-checks"><label><input type="checkbox" checked={form.published} onChange={(event) => update('published', event.target.checked)} /> Published on portfolio</label><label><input type="checkbox" checked={form.isCvEntry} onChange={(event) => update('isCvEntry', event.target.checked)} /> CV-listed / unranked</label></div>
        {error && <p className="admin-error">{error}</p>}
        <div className="admin-button-row"><button className="admin-secondary-button" type="button" onClick={onCancel}>Cancel</button><button className="admin-primary-button" type="submit" disabled={busy}><Save size={15} />{busy ? 'Saving…' : 'Save project'}</button></div>
      </div>
    </form>
  );
}

const clone = (value) => JSON.parse(JSON.stringify(value));
const linesToArray = (value) => value.split(/\n/).map((item) => item.trim()).filter(Boolean);
const commaToArray = (value) => value.split(/[,\n]/).map((item) => item.trim()).filter(Boolean);

function SiteEditor({ settings, onSaved, onNotice }) {
  const [form, setForm] = useState(() => clone(normalizeSettings(settings || fallbackSettings)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [githubPreview, setGithubPreview] = useState(null);
  const [githubLoading, setGithubLoading] = useState(false);

  useEffect(() => { setForm(clone(normalizeSettings(settings || fallbackSettings))); }, [settings]);

  const updateProfile = (name, value) => setForm((current) => ({ ...current, profile: { ...current.profile, [name]: value } }));
  const updateBlock = (blockName, name, value) => setForm((current) => ({ ...current, [blockName]: { ...current[blockName], [name]: value } }));
  const updateListItem = (listName, index, name, value) => setForm((current) => ({ ...current, [listName]: current[listName].map((item, itemIndex) => itemIndex === index ? { ...item, [name]: value } : item) }));
  const removeListItem = (listName, index) => setForm((current) => ({ ...current, [listName]: current[listName].filter((_, itemIndex) => itemIndex !== index) }));

  async function save(next = form, message = 'Site content saved.') {
    setBusy(true);
    setError('');
    try {
      const saved = await request('/api/settings', { method: 'PUT', body: JSON.stringify(next) });
      setForm(clone(saved));
      onSaved(saved, message);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function upload(kind, event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const uploadResult = await request('/api/uploads', { method: 'POST', body: JSON.stringify({ kind, fileName: file.name, mimeType: file.type, data: String(dataUrl).split(',')[1] }) });
      const next = { ...form, profile: { ...form.profile, [kind === 'profile' ? 'profileImage' : 'resumeUrl']: uploadResult.url } };
      await save(next, kind === 'profile' ? 'Profile picture updated.' : 'Resume updated. It will open in a new tab now.');
    } catch (requestError) {
      setError(requestError.message || 'Upload failed.');
      setBusy(false);
    }
  }

  async function refreshContributions() {
    setGithubLoading(true);
    try {
      setGithubPreview(await request(`/api/contributions?username=${encodeURIComponent(form.profile.githubUsername)}&refresh=1`));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setGithubLoading(false);
    }
  }

  return (
    <form className="admin-editor admin-settings-editor" onSubmit={(event) => { event.preventDefault(); save(); }}>
      <div className="admin-editor-heading"><div><span className="admin-eyebrow">SITE & MEDIA</span><h2>Edit everything around your work.</h2></div><Settings2 size={21} className="admin-heading-icon" /></div>
      {error && <p className="admin-error">{error}</p>}

      <div className="admin-settings-section"><span className="admin-eyebrow">PROFILE & INTRO</span><div className="admin-form-grid">
        <Field label="Name" value={form.profile.name} onChange={(event) => updateProfile('name', event.target.value)} />
        <Field label="Role / kicker" value={form.profile.roleKicker} onChange={(event) => updateProfile('roleKicker', event.target.value)} />
        <Field label="Hero kicker" value={form.profile.heroKicker} onChange={(event) => updateProfile('heroKicker', event.target.value)} />
        <Field label="Location" value={form.profile.location} onChange={(event) => updateProfile('location', event.target.value)} />
        <Field label="Hero intro" value={form.profile.heroIntro} onChange={(event) => updateProfile('heroIntro', event.target.value)} multiline rows="3" className="admin-span-2" />
        <Field label="About paragraph" value={form.profile.aboutLead} onChange={(event) => updateProfile('aboutLead', event.target.value)} multiline rows="4" className="admin-span-2" />
        <Field label="Roles (one per line)" value={form.profile.roles.join('\n')} onChange={(event) => updateProfile('roles', linesToArray(event.target.value))} multiline rows="3" />
        <Field label="Focus" value={form.profile.focus} onChange={(event) => updateProfile('focus', event.target.value)} multiline rows="3" />
        <Field label="Approach" value={form.profile.approach} onChange={(event) => updateProfile('approach', event.target.value)} />
        <Field label="Built-so-far caption" value={form.profile.builtSoFar} onChange={(event) => updateProfile('builtSoFar', event.target.value)} />
      </div></div>

      <div className="admin-settings-section"><span className="admin-eyebrow">PROFILE PICTURE & RESUME</span><div className="admin-media-grid">
        <div className="admin-upload-card"><div className="admin-media-preview">{form.profile.profileImage ? <img src={form.profile.profileImage} alt="Current profile" /> : <ImagePlus size={22} />}</div><div><strong>Profile picture</strong><small>JPG, PNG, WEBP or SVG · max 5 MB</small><label className="admin-upload-button"><ImagePlus size={14} /> Upload new<input type="file" accept="image/jpeg,image/png,image/webp,image/svg+xml" onChange={(event) => upload('profile', event)} /></label></div></div>
        <div className="admin-upload-card"><div className="admin-media-preview admin-file-preview"><FileUp size={22} /></div><div><strong>Resume / CV</strong><small>PDF · max 8 MB · public link opens in a new tab</small><div className="admin-upload-actions"><label className="admin-upload-button"><FileUp size={14} /> Upload updated<input type="file" accept="application/pdf" onChange={(event) => upload('resume', event)} /></label>{form.profile.resumeUrl && <a className="admin-secondary-button admin-small-button" href={form.profile.resumeUrl} target="_blank" rel="noreferrer"><ExternalLink size={13} /> View</a>}</div></div></div>
      </div></div>

      <div className="admin-settings-section"><span className="admin-eyebrow">CONTACT & SOCIAL</span><div className="admin-form-grid">
        <Field label="Email" type="email" value={form.profile.email} onChange={(event) => updateProfile('email', event.target.value)} />
        <Field label="Status" value={form.profile.status} onChange={(event) => updateProfile('status', event.target.value)} />
        <Field label="GitHub URL" type="url" value={form.profile.githubUrl} onChange={(event) => updateProfile('githubUrl', event.target.value)} />
        <Field label="LinkedIn URL" type="url" value={form.profile.linkedinUrl} onChange={(event) => updateProfile('linkedinUrl', event.target.value)} />
        <Field label="GitHub username for live contributions" value={form.profile.githubUsername} onChange={(event) => updateProfile('githubUsername', event.target.value)} />
        <label className="admin-toggle-field"><input type="checkbox" checked={form.contributions.showOnPortfolio !== false} onChange={(event) => setForm((current) => ({ ...current, contributions: { ...current.contributions, showOnPortfolio: event.target.checked } }))} /><span>Show Open Source section on portfolio</span></label>
      </div><div className="admin-github-preview"><div><strong>GitHub contribution preview</strong><small>Fetches merged public pull requests grouped by organization and repository.</small></div><button className="admin-secondary-button admin-small-button" type="button" onClick={refreshContributions} disabled={githubLoading}><RefreshCw size={13} /> {githubLoading ? 'Refreshing…' : 'Refresh now'}</button>{githubPreview && <span className="admin-github-result">{githubPreview.total} merged PRs · {githubPreview.repositories.length} repositories</span>}</div></div>

      <div className="admin-settings-section"><span className="admin-eyebrow">EDUCATION DETAILS</span><div className="admin-form-grid"><Field label="Education" value={form.profile.education} onChange={(event) => updateProfile('education', event.target.value)} /><Field label="Education meta / school" value={form.profile.educationMeta} onChange={(event) => updateProfile('educationMeta', event.target.value)} /></div></div>

      <div className="admin-settings-section"><div className="admin-section-row"><span className="admin-eyebrow">ABOUT STORY</span><button className="admin-add-button admin-small-button" type="button" onClick={() => setForm((current) => ({ ...current, aboutStory: [...current.aboutStory, { t: 'New thought', d: '' }] }))}><Plus size={13} /> Add story card</button></div>{form.aboutStory.map((item, index) => <div className="admin-repeat-row" key={`${item.t}-${index}`}><Field label="Title" value={item.t} onChange={(event) => setForm((current) => ({ ...current, aboutStory: current.aboutStory.map((story, storyIndex) => storyIndex === index ? { ...story, t: event.target.value } : story) }))} /><Field label="Description" value={item.d} onChange={(event) => setForm((current) => ({ ...current, aboutStory: current.aboutStory.map((story, storyIndex) => storyIndex === index ? { ...story, d: event.target.value } : story) }))} multiline rows="2" /><button className="admin-delete-list-button" type="button" onClick={() => removeListItem('aboutStory', index)} aria-label="Remove story card"><Trash2 size={15} /></button></div>)}</div>

      <div className="admin-settings-section"><div className="admin-section-row"><span className="admin-eyebrow">SKILL GROUPS</span><button className="admin-add-button admin-small-button" type="button" onClick={() => setForm((current) => ({ ...current, skills: [...current.skills, { title: 'New skill group', number: String(current.skills.length + 1).padStart(2, '0'), icon: 'Layers3', items: [] }] }))}><Plus size={13} /> Add group</button></div>{form.skills.map((group, index) => <div className="admin-repeat-row" key={index}><Field label="Group" value={group.title} onChange={(event) => updateListItem('skills', index, 'title', event.target.value)} /><Field label="Items (comma separated)" value={Array.isArray(group.items) ? group.items.join(', ') : group.items} onChange={(event) => updateListItem('skills', index, 'items', event.target.value)} multiline rows="2" /><button className="admin-delete-list-button" type="button" onClick={() => removeListItem('skills', index)} aria-label="Remove skill group"><Trash2 size={15} /></button></div>)}</div>

      <div className="admin-settings-section"><span className="admin-eyebrow">TECH STACK COPY</span><div className="admin-form-grid"><Field label="Top label" value={form.techStack.label} onChange={(event) => updateBlock('techStack', 'label', event.target.value)} /><Field label="Top summary" value={form.techStack.summary} onChange={(event) => updateBlock('techStack', 'summary', event.target.value)} placeholder="Use {count} for the live item count" /></div></div>

      <div className="admin-settings-section"><div className="admin-section-row"><span className="admin-eyebrow">PUBLIC PROFILES</span><button className="admin-add-button admin-small-button" type="button" onClick={() => setForm((current) => ({ ...current, profiles: [...current.profiles, { name: 'New profile', handle: '', description: '', href: '', icon: 'CodeXml' }] }))}><Plus size={13} /> Add profile</button></div>{form.profiles.map((profile, index) => <div className="admin-repeat-row admin-profile-repeat" key={`${profile.name}-${index}`}><Field label="Name" value={profile.name} onChange={(event) => updateListItem('profiles', index, 'name', event.target.value)} /><Field label="Handle" value={profile.handle} onChange={(event) => updateListItem('profiles', index, 'handle', event.target.value)} /><Field label="URL" value={profile.href} onChange={(event) => updateListItem('profiles', index, 'href', event.target.value)} /><button className="admin-delete-list-button" type="button" onClick={() => removeListItem('profiles', index)} aria-label="Remove profile"><Trash2 size={15} /></button></div>)}</div>

      <div className="admin-settings-section"><span className="admin-eyebrow">OPEN SOURCE COPY</span><div className="admin-form-grid"><Field label="Eyebrow" value={form.openSource.eyebrow} onChange={(event) => updateBlock('openSource', 'eyebrow', event.target.value)} /><Field label="Accent word" value={form.openSource.accent} onChange={(event) => updateBlock('openSource', 'accent', event.target.value)} /><Field label="Heading" value={form.openSource.title} onChange={(event) => updateBlock('openSource', 'title', event.target.value)} /><Field label="Total label" value={form.openSource.totalLabel} onChange={(event) => updateBlock('openSource', 'totalLabel', event.target.value)} /><Field label="Repository column label" value={form.openSource.repositoryLabel} onChange={(event) => updateBlock('openSource', 'repositoryLabel', event.target.value)} /><Field label="View repository label" value={form.openSource.viewLabel} onChange={(event) => updateBlock('openSource', 'viewLabel', event.target.value)} /><Field label="LFX organizations" value={Array.isArray(form.openSource.lfxOrganizations) ? form.openSource.lfxOrganizations.join(', ') : form.openSource.lfxOrganizations || ''} onChange={(event) => updateBlock('openSource', 'lfxOrganizations', event.target.value)} placeholder="kubescape, kubernetes-sigs, mindersec" /><Field label="GSoC organizations" value={Array.isArray(form.openSource.gsocOrganizations) ? form.openSource.gsocOrganizations.join(', ') : form.openSource.gsocOrganizations || ''} onChange={(event) => updateBlock('openSource', 'gsocOrganizations', event.target.value)} placeholder="sympy, sugarlabs, stdlib-js, rapid7, zulip" /><Field label="LFX repositories" value={Array.isArray(form.openSource.lfxRepositories) ? form.openSource.lfxRepositories.join(', ') : form.openSource.lfxRepositories || ''} onChange={(event) => updateBlock('openSource', 'lfxRepositories', event.target.value)} placeholder="org/repository, one per comma" /><Field label="GSoC repositories" value={Array.isArray(form.openSource.gsocRepositories) ? form.openSource.gsocRepositories.join(', ') : form.openSource.gsocRepositories || ''} onChange={(event) => updateBlock('openSource', 'gsocRepositories', event.target.value)} placeholder="org/repository, one per comma" /><Field label="Description" value={form.openSource.description} onChange={(event) => updateBlock('openSource', 'description', event.target.value)} multiline rows="3" className="admin-span-2" placeholder="Use {username} for the GitHub username" /></div></div>

      <div className="admin-settings-section"><span className="admin-eyebrow">CERTIFICATES COPY</span><div className="admin-form-grid"><Field label="Eyebrow" value={form.certificatesCopy.eyebrow} onChange={(event) => updateBlock('certificatesCopy', 'eyebrow', event.target.value)} /><Field label="Accent word" value={form.certificatesCopy.accent} onChange={(event) => updateBlock('certificatesCopy', 'accent', event.target.value)} /><Field label="Heading" value={form.certificatesCopy.title} onChange={(event) => updateBlock('certificatesCopy', 'title', event.target.value)} /><Field label="Description" value={form.certificatesCopy.description} onChange={(event) => updateBlock('certificatesCopy', 'description', event.target.value)} multiline rows="3" className="admin-span-2" /></div></div>

      <div className="admin-settings-section"><span className="admin-eyebrow">SITE COPY</span><div className="admin-form-grid">
        <Field label="Brand tagline" value={form.siteCopy.brandTagline} onChange={(event) => updateBlock('siteCopy', 'brandTagline', event.target.value)} />
        <Field label="Profiles heading" value={form.siteCopy.profilesTitle} onChange={(event) => updateBlock('siteCopy', 'profilesTitle', event.target.value)} />
        <Field label="Warp: before" value={form.siteCopy.warpBefore} onChange={(event) => updateBlock('siteCopy', 'warpBefore', event.target.value)} />
        <Field label="Warp: after" value={form.siteCopy.warpAfter} onChange={(event) => updateBlock('siteCopy', 'warpAfter', event.target.value)} />
        <Field label="Sign bar: left" value={form.siteCopy.signLeft} onChange={(event) => updateBlock('siteCopy', 'signLeft', event.target.value)} />
        <Field label="Sign bar: right" value={form.siteCopy.signRight} onChange={(event) => updateBlock('siteCopy', 'signRight', event.target.value)} />
        <Field label="Contact eyebrow" value={form.siteCopy.contactEyebrow} onChange={(event) => updateBlock('siteCopy', 'contactEyebrow', event.target.value)} />
        <Field label="Contact step" value={form.siteCopy.contactStep} onChange={(event) => updateBlock('siteCopy', 'contactStep', event.target.value)} />
        <Field label="Contact title" value={form.siteCopy.contactTitle} onChange={(event) => updateBlock('siteCopy', 'contactTitle', event.target.value)} />
        <Field label="Contact accent" value={form.siteCopy.contactAccent} onChange={(event) => updateBlock('siteCopy', 'contactAccent', event.target.value)} />
        <Field label="Contact description" value={form.siteCopy.contactDescription} onChange={(event) => updateBlock('siteCopy', 'contactDescription', event.target.value)} multiline rows="3" className="admin-span-2" />
        <Field label="Footer note" value={form.siteCopy.footerNote} onChange={(event) => updateBlock('siteCopy', 'footerNote', event.target.value)} className="admin-span-2" />
      </div></div>

      <div className="admin-editor-footer"><span className="admin-muted">Public changes are stored by the backend.</span><div className="admin-button-row"><button className="admin-primary-button" type="submit" disabled={busy}><Save size={15} />{busy ? 'Saving…' : 'Save site content'}</button></div></div>
    </form>
  );
}

function ProblemSolvingEditor({ settings, onSaved }) {
  const [form, setForm] = useState(() => normalizeProblemSolving(settings.problemSolving));
  const [preview, setPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { setForm(normalizeProblemSolving(settings.problemSolving)); }, [settings.problemSolving]);
  const update = (key, value) => { setForm((current) => ({ ...current, [key]: value })); setPreview(null); };
  const updatePlatform = (id, key, value) => { setForm((current) => ({ ...current, platforms: { ...current.platforms, [id]: { ...current.platforms[id], [key]: value } } })); setPreview(null); };

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const saved = await request('/api/settings', { method: 'PUT', body: JSON.stringify({ ...settings, problemSolving: form }) });
      onSaved(saved, 'Problem solving settings saved. Your portfolio will fetch stats for these handles.');
    } catch (requestError) { setError(requestError.message); } finally { setSaving(false); }
  }
  async function fetchPreview() {
    setFetching(true);
    setError('');
    try { setPreview(await request('/api/problem-solving/preview', { method: 'POST', body: JSON.stringify(form) })); }
    catch (requestError) { setError(requestError.message); }
    finally { setFetching(false); }
  }
  return (
    <form className="admin-editor admin-settings-editor" onSubmit={save}>
      <div className="admin-editor-heading"><div><span className="admin-eyebrow">PROBLEM SOLVING</span><h2>Your practice, connected.</h2><p className="admin-muted">Connect public handles to fetch solved counts, ratings and platform-specific ranks automatically.</p></div><CodeXml size={23} className="admin-heading-icon" /></div>
      {error && <p className="admin-error" role="alert">{error}</p>}
      <label className="admin-toggle-field"><input type="checkbox" checked={form.showOnPortfolio} onChange={(event) => update('showOnPortfolio', event.target.checked)} /><span>Show Problem Solving section on portfolio</span></label>
      <div className="admin-settings-section"><span className="admin-eyebrow">PLATFORM HANDLES</span>
        {codingPlatforms.map(({ id, name }) => <div className="ps-admin-platform" key={id}>
          <Field label={`${name} handle`} value={form.platforms[id].username} onChange={(event) => updatePlatform(id, 'username', event.target.value)} maxLength="50" pattern="[a-zA-Z0-9_.@\-]+" placeholder="Your public username" />
          <label className="admin-toggle-field"><input type="checkbox" checked={form.platforms[id].enabled} onChange={(event) => updatePlatform(id, 'enabled', event.target.checked)} /><span>Show {name}</span></label>
        </div>)}
        <p className="admin-hint">Enter handles rather than profile URLs. Clear a handle to disconnect it. Fetch preview checks your entries before saving.</p>
      </div>
      <div className="admin-settings-section"><span className="admin-eyebrow">SECTION COPY</span><div className="admin-form-grid">
        <Field label="Problem solving label" value={form.eyebrow} onChange={(event) => update('eyebrow', event.target.value)} />
        <Field label="Problem solving title" value={form.title} onChange={(event) => update('title', event.target.value)} />
        <Field label="Problem solving accent" value={form.accent} onChange={(event) => update('accent', event.target.value)} />
        <Field label="Problem solving description" value={form.description} onChange={(event) => update('description', event.target.value)} multiline rows="3" />
      </div></div>
      <div className="admin-editor-footer"><span className="admin-muted">Refreshes automatically every 5 minutes. No platform passwords needed.</span><div className="admin-button-row"><button className="admin-secondary-button" type="button" onClick={fetchPreview} disabled={fetching || saving}><RefreshCw size={15} className={fetching ? 'spin' : ''} />{fetching ? 'Fetching…' : 'Fetch preview'}</button><button className="admin-primary-button" type="submit" disabled={saving || fetching}><Save size={15} />{saving ? 'Saving…' : 'Save problem solving'}</button></div></div>
      {(preview || fetching) && <ProblemSolvingView settings={form} data={preview} loading={fetching} preview />}
    </form>
  );
}

function CertificatesEditor({ settings, onSaved }) {
  const [certificates, setCertificates] = useState(() => clone(settings.certificates || []));
  const [draft, setDraft] = useState({ title: '', issuer: '', date: '', description: '', url: '', image: '', fileUrl: '', fileType: '', fileName: '', published: true });
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => setCertificates(clone(settings.certificates || [])), [settings.certificates]);

  function reset() { setDraft({ title: '', issuer: '', date: '', description: '', url: '', image: '', fileUrl: '', fileType: '', fileName: '', published: true }); setEditingId(null); }
  function edit(certificate) { setEditingId(certificate.id); setDraft({ ...certificate }); }
  async function uploadCertificate(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const uploadResult = await request('/api/uploads', { method: 'POST', body: JSON.stringify({ kind: 'certificate', fileName: file.name, mimeType: file.type, data: String(dataUrl).split(',')[1] }) });
      setDraft((current) => ({ ...current, fileUrl: uploadResult.url, fileType: uploadResult.mimeType, fileName: uploadResult.fileName || file.name }));
    } catch (requestError) {
      setError(requestError.message || 'Certificate upload failed.');
    } finally {
      event.target.value = '';
      setBusy(false);
    }
  }
  async function saveCertificate(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const certificate = { ...draft, id: editingId || `certificate-${Date.now()}` };
    const next = editingId ? certificates.map((item) => item.id === editingId ? certificate : item) : [certificate, ...certificates];
    try {
      const saved = await request('/api/settings', { method: 'PUT', body: JSON.stringify({ ...settings, certificates: next }) });
      setCertificates(saved.certificates || next);
      reset();
      onSaved(saved, 'Certificate saved.');
    } catch (requestError) { setError(requestError.message); } finally { setBusy(false); }
  }
  async function remove(certificate) {
    if (!window.confirm(`Delete “${certificate.title}”?`)) return;
    const next = certificates.filter((item) => item.id !== certificate.id);
    try {
      const saved = await request('/api/settings', { method: 'PUT', body: JSON.stringify({ ...settings, certificates: next }) });
      setCertificates(saved.certificates || next);
      onSaved(saved, 'Certificate removed.');
    } catch (requestError) { setError(requestError.message); }
  }

  return <section className="admin-editor admin-certificate-editor"><div className="admin-editor-heading"><div><span className="admin-eyebrow">CERTIFICATES</span><h2>Add your credentials.</h2></div><Award size={21} className="admin-heading-icon" /></div><div className="admin-certificate-layout"><div className="admin-certificate-list">{certificates.length ? certificates.map((certificate) => <div className="admin-certificate-row" key={certificate.id}><div><strong>{certificate.title}</strong><small>{certificate.issuer || 'Issuer not added'} · {certificate.date || 'Date not added'}{certificate.fileUrl ? ' · File attached' : ''}</small></div><div className="admin-button-row"><button className="admin-secondary-button admin-small-button" type="button" onClick={() => edit(certificate)}>Edit</button><button className="admin-delete-list-button" type="button" onClick={() => remove(certificate)} aria-label={`Delete ${certificate.title}`}><Trash2 size={14} /></button></div></div>) : <div className="admin-empty-state admin-inline-empty">No certificates yet.</div>}</div><form className="admin-certificate-form" onSubmit={saveCertificate}><span className="admin-eyebrow">{editingId ? 'EDIT CREDENTIAL' : 'NEW CREDENTIAL'}</span><Field label="Certificate title *" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} required /><Field label="Issuer / organization" value={draft.issuer} onChange={(event) => setDraft({ ...draft, issuer: event.target.value })} /><Field label="Date" value={draft.date} onChange={(event) => setDraft({ ...draft, date: event.target.value })} /><Field label="Credential URL" type="url" value={draft.url} onChange={(event) => setDraft({ ...draft, url: event.target.value })} /><Field label="Image URL (optional)" value={draft.image} onChange={(event) => setDraft({ ...draft, image: event.target.value })} /><div className="admin-certificate-upload"><span className="admin-eyebrow">ATTACH CERTIFICATE FILE</span><small>Upload the certificate PDF or image · max 12 MB. After uploading, click Save certificate.</small><div className="admin-upload-actions"><label className="admin-upload-button"><FileUp size={14} /> {draft.fileUrl ? 'Replace file' : 'Upload certificate'}<input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" onChange={uploadCertificate} /></label>{draft.fileUrl && <a className="admin-secondary-button admin-small-button" href={draft.fileUrl} target="_blank" rel="noreferrer"><ExternalLink size={13} /> View file</a>}</div>{draft.fileName && <span className="admin-uploaded-file">{draft.fileName}</span>}</div><Field label="Description" value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} multiline rows="4" /><label className="admin-checks"><input type="checkbox" checked={draft.published} onChange={(event) => setDraft({ ...draft, published: event.target.checked })} /> Published on portfolio</label>{error && <p className="admin-error">{error}</p>}<div className="admin-button-row"><button className="admin-secondary-button" type="button" onClick={reset}>Clear</button><button className="admin-primary-button" type="submit" disabled={busy}><Save size={14} />{busy ? 'Saving…' : 'Save certificate'}</button></div></form></div></section>;
}

function ProjectList({ projects, selectedId, onSelect, onNew, onDelete }) {
  const publishedCount = useMemo(() => projects.filter((project) => project.published !== false).length, [projects]);
  return (
    <aside className="admin-project-list">
      <div className="admin-list-heading"><div><span className="admin-eyebrow">CONTENT LIBRARY</span><h2>Projects <small>{projects.length}</small></h2></div><button className="admin-add-button" type="button" onClick={onNew}><Plus size={15} /> Add</button></div>
      <p className="admin-list-summary">{publishedCount} published · {projects.length - publishedCount} hidden</p>
      <div className="admin-project-items">
        {projects.map((project) => (
          <div className={`admin-project-item${selectedId === project.id ? ' is-selected' : ''}`} key={project.id}>
            <button type="button" onClick={() => onSelect(project)}><span className="admin-project-status" data-published={project.published !== false} /><span><strong>{project.title}</strong><small>{project.technologies?.slice(0, 2).join(' · ') || 'No stack added'}</small></span></button>
            <button className="admin-delete-list-button" type="button" onClick={() => onDelete(project)} aria-label={`Delete ${project.title}`}><Trash2 size={14} /></button>
          </div>
        ))}
      </div>
    </aside>
  );
}

function Dashboard({ session, onLogout }) {
  const [projects, setProjects] = useState([]);
  const [settings, setSettings] = useState(null);
  const [editing, setEditing] = useState(null);
  const [activePanel, setActivePanel] = useState('projects');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadContent() {
    setLoading(true);
    try {
      const [projectData, settingsData] = await Promise.all([request('/api/projects'), request('/api/settings')]);
      setProjects(projectData);
      setSettings(normalizeSettings(settingsData));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadContent(); }, []);

  async function removeProject(project) {
    if (!window.confirm(`Delete “${project.title}”? This cannot be undone.`)) return;
    try {
      await request(`/api/projects/${project.id}`, { method: 'DELETE' });
      setProjects((current) => current.filter((item) => item.id !== project.id));
      if (editing?.id === project.id) setEditing(null);
      setNotice('Project deleted.');
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  function saved(project) {
    setProjects((current) => {
      const exists = current.some((item) => item.id === project.id);
      return exists ? current.map((item) => (item.id === project.id ? project : item)) : [project, ...current];
    });
    setEditing(project);
    setNotice('Project saved. The public portfolio will use it on its next refresh.');
  }

  function settingsSaved(next, message) {
    setSettings(normalizeSettings(next));
    setNotice(message || 'Site content saved.');
  }

  return (
    <main className="admin-shell admin-dashboard-shell">
      <header className="admin-topbar"><a className="admin-brand" href="/"><span className="admin-brand-mark">aa<span>.</span></span><span><strong>Portfolio admin</strong><small>Content control room</small></span></a><div className="admin-topbar-actions"><span className="admin-user"><span className="admin-online-dot" />{session.username}</span><a className="admin-topbar-link" href="/">View site <ArrowLeft size={14} /></a><button className="admin-logout-button" type="button" onClick={onLogout}><LogOut size={14} /> Log out</button></div></header>
      <section className="admin-dashboard-heading"><div><span className="admin-eyebrow">MANAGE WITHOUT CODE</span><h1>{activePanel === 'projects' ? 'Your project library.' : activePanel === 'site' ? 'Your site, your voice.' : activePanel === 'problem-solving' ? 'Your problem solving.' : 'Your credentials.'}</h1><p>Everything is editable here and changes are stored by the backend.</p></div><div className="admin-dashboard-mark"><Check size={18} /><span>LIVE CONTENT<br /><strong>SYNC READY</strong></span></div></section>
      {notice && <div className="admin-notice"><Check size={15} /> {notice}<button type="button" onClick={() => setNotice('')}><X size={14} /></button></div>}
      {error && <div className="admin-error-banner">{error}</div>}
      <nav className="admin-panel-tabs" aria-label="Admin content sections"><button className={activePanel === 'projects' ? 'active' : ''} type="button" onClick={() => setActivePanel('projects')}><Plus size={15} /> Projects <span>{projects.length}</span></button><button className={activePanel === 'site' ? 'active' : ''} type="button" onClick={() => { setActivePanel('site'); setEditing(null); }}><Settings2 size={15} /> Site & media</button><button className={activePanel === 'certificates' ? 'active' : ''} type="button" onClick={() => { setActivePanel('certificates'); setEditing(null); }}><Award size={15} /> Certificates <span>{settings?.certificates?.length || 0}</span></button><button className={activePanel === 'problem-solving' ? 'active' : ''} type="button" onClick={() => { setActivePanel('problem-solving'); setEditing(null); }}><CodeXml size={15} /> Problem solving</button></nav>
      {activePanel === 'problem-solving' && settings && !loading && <div className="admin-editor-wrap"><ProblemSolvingEditor settings={settings} onSaved={settingsSaved} /></div>}
      {loading || !settings ? <div className="admin-editor-wrap"><div className="admin-empty-state">Loading your content…</div></div> : activePanel === 'problem-solving' ? null : activePanel === 'site' ? <div className="admin-editor-wrap"><SiteEditor settings={settings} onSaved={settingsSaved} /></div> : activePanel === 'certificates' ? <div className="admin-editor-wrap"><CertificatesEditor settings={settings} onSaved={settingsSaved} /></div> : <div className="admin-dashboard-grid"><ProjectList projects={projects} selectedId={editing?.id} onSelect={setEditing} onNew={() => setEditing({ ...emptyProject, technology: { ...emptyProject.technology }, preview: { ...emptyProject.preview } })} onDelete={removeProject} /><section className="admin-editor-wrap">{editing ? <ProjectEditor project={editing.id ? editing : null} onSaved={saved} onCancel={() => setEditing(null)} /> : <div className="admin-empty-state"><div className="admin-empty-icon"><Plus size={22} /></div><h2>Select a project to edit</h2><p>Or add a new project and it will be available on the site without a code change.</p><button className="admin-primary-button" type="button" onClick={() => setEditing({ ...emptyProject, technology: { ...emptyProject.technology }, preview: { ...emptyProject.preview } })}><Plus size={15} /> Add first project</button></div>}</section></div>}
    </main>
  );
}

export default function AdminPage() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    request('/api/auth/me').then((result) => setSession(result.authenticated ? result : null)).catch(() => setSession(null)).finally(() => setLoading(false));
  }, []);

  async function logout() {
    await request('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setSession(null);
  }

  if (loading) return <main className="admin-shell admin-loading">Checking workspace…</main>;
  if (!session) return <Login onLoggedIn={setSession} />;
  return <Dashboard session={session} onLogout={logout} />;
}

