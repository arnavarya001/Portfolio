import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Github, Linkedin, MapPin } from 'lucide-react';

const EASE = [0.22, 1, 0.36, 1];

const ROLES = ['Full Stack Developer', 'Software Engineer', 'AI / ML Engineer'];

export default function AboutProfile({ projectCount = 0, profile = {} }) {
  const reduce = useReducedMotion();
  const roles = profile.roles?.length ? profile.roles : ROLES;
  const nameParts = (profile.name || 'Arnav Arya').split(' ');
  const rise = (delay = 0) => ({
    initial: reduce ? false : { opacity: 0, y: 36 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.25 },
    transition: { duration: 0.9, ease: EASE, delay },
  });

  return (
    <section className="ab" id="about" aria-labelledby="about-t">
      <div className="rf-mono ab-top">
        <span>[ ABOUT ]</span>
        <span>{(profile.name || 'ARNAV ARYA').toUpperCase()} · {(profile.location || 'Delhi, India').toUpperCase()}</span>
      </div>

      <div className="ab-grid">
        <motion.figure
          className="ab-photo"
          initial={reduce ? false : { opacity: 0, y: 60 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 1.1, ease: EASE }}
        >
          <motion.img
            src={profile.profileImage || '/arnav.jpg'}
            alt={`Portrait of ${profile.name || 'Arnav Arya'}`}
            width="1000"
            height="1333"
            decoding="async"
            initial={reduce ? false : { scale: 1.18 }}
            whileInView={{ scale: 1 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 1.6, ease: EASE }}
          />
          <span className="ab-live rf-mono"><i aria-hidden="true" /> OPEN TO ROLES</span>
          <figcaption className="ab-cap rf-mono">
            <b>{(profile.name || 'Arnav Arya').toUpperCase()}</b>
            <span><MapPin size={12} aria-hidden="true" /> {(profile.location || 'Delhi, India').toUpperCase()}</span>
          </figcaption>
        </motion.figure>

        <div className="ab-body">
          <motion.p className="rf-mono ab-kicker" {...rise(0)}>{profile.roleKicker || 'FULL STACK DEVELOPER & AI ENTHUSIAST'}</motion.p>
          <motion.h2 id="about-t" className="ab-name" {...rise(0.08)}>{nameParts[0]}<br />{nameParts.slice(1).join(' ')}</motion.h2>
          <motion.p className="ab-lead" {...rise(0.16)}>
            {profile.aboutLead || "I'm a computer science student who learns by building. I like taking an idea from a first sketch all the way to working code, with solid backends, clear interfaces and a little AI where it genuinely helps."}
          </motion.p>

          <motion.dl className="ab-facts" {...rise(0.22)}>
            <div className="ab-row">
              <dt className="rf-mono">Based in</dt>
              <dd><MapPin size={16} aria-hidden="true" /> {profile.location || 'Delhi, India'}</dd>
            </div>
            <div className="ab-row">
              <dt className="rf-mono">Status</dt>
              <dd>
                <span className="ab-status"><i aria-hidden="true" /> {profile.status || 'Open to roles'}</span>
                <span className="ab-chips">
                  {roles.map((r) => <span key={r}>{r}</span>)}
                </span>
              </dd>
            </div>
            <div className="ab-row">
              <dt className="rf-mono">Education</dt>
              <dd>{profile.education || 'B.Tech, Computer Science Engineering (Artificial Intelligence & Machine Learning)'} <em>{profile.educationMeta || 'Mirai School of Technology · 2025 — 2029'}</em></dd>
            </div>
            <div className="ab-row">
              <dt className="rf-mono">Focus</dt>
              <dd>{profile.focus || 'Full stack web · AI & RAG workflows · Data structures & algorithms'}</dd>
            </div>
            {projectCount > 0 && (
              <div className="ab-row">
                <dt className="rf-mono">Built so far</dt>
                <dd>{projectCount} {profile.builtSoFar || 'projects, from MERN apps to Android'}</dd>
              </div>
            )}
          </motion.dl>

          <motion.div className="ab-cta" {...rise(0.3)}>
            <a className="ab-btn ab-btn-solid" href="#contact">Let&apos;s talk <ArrowUpRight size={16} aria-hidden="true" /></a>
            <a className="ab-btn" href={profile.resumeUrl || '/resume.pdf'} target="_blank" rel="noreferrer">Résumé <ArrowUpRight size={16} aria-hidden="true" /></a>
            <a className="ab-btn ab-btn-ico" href={profile.githubUrl || 'https://github.com/arnavarya001'} target="_blank" rel="noreferrer" aria-label="GitHub"><Github size={17} /></a>
            <a className="ab-btn ab-btn-ico" href={profile.linkedinUrl || 'https://www.linkedin.com/in/arnav-arya-9516b5306/'} target="_blank" rel="noreferrer" aria-label="LinkedIn"><Linkedin size={17} /></a>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
