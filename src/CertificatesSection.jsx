import React from 'react';
import { Award, ExternalLink } from 'lucide-react';

function issuerInitials(issuer = '') {
  const initials = issuer.split(/\s+|·|&/).map((word) => word.trim()).filter(Boolean).map((word) => word[0]).join('').slice(0, 3);
  return initials || 'CR';
}

function IssuerMark({ certificate }) {
  if (certificate.issuer?.toLowerCase().includes('mongodb')) {
    return <img src="/tech/mongodb.svg" alt="MongoDB" />;
  }
  return <span>{issuerInitials(certificate.issuer)}</span>;
}

export default function CertificatesSection({ certificates = [], content = {} }) {
  const visible = certificates.filter((certificate) => certificate.published !== false);
  const copy = {
    eyebrow: 'CREDENTIALS · 04',
    title: 'My',
    accent: 'Certifications',
    description: 'Verified credentials and certificates from the platforms and programs I have completed.',
    ...content,
  };
  return (
    <section className="section-wrap section-space certificates-section" id="certificates" aria-labelledby="certificates-title">
      <div className="certificates-heading">
        <div>
          <span className="eyebrow"><span className="eyebrow-dot" /> {copy.eyebrow}</span>
          <h2 className="section-title" id="certificates-title">{copy.title} <span>{copy.accent}</span></h2>
          <p className="section-description">{copy.description}</p>
        </div>
        <span className="certificates-count">{String(visible.length).padStart(2, '0')} CREDENTIALS</span>
      </div>
      {visible.length ? <div className="certificates-grid">{visible.map((certificate) => {
        const primaryUrl = certificate.url || certificate.fileUrl;
        const secondaryUrl = certificate.url && certificate.fileUrl ? certificate.fileUrl : '';
        return <article className="certificate-card" key={certificate.id || certificate.title}>
          <div className="certificate-card-top">
            <div className="certificate-issuer-mark"><IssuerMark certificate={certificate} /></div>
            <div className="certificate-issuer-copy"><strong>{certificate.issuer || 'Certificate'}</strong><span>Issued {certificate.date || 'Date not added'}</span></div>
            <span className="certificate-status">VERIFIED</span>
          </div>
          <h3>{certificate.title}</h3>
          {certificate.credentialId && <div className="certificate-id"><span>CREDENTIAL ID</span><strong>{certificate.credentialId}</strong></div>}
          {certificate.description && <p className="certificate-card-description">{certificate.description}</p>}
          <div className="certificate-card-actions">
            {primaryUrl && <a href={primaryUrl} target="_blank" rel="noreferrer"><ExternalLink size={15} /> {certificate.url ? 'Show credential' : 'View certificate'}</a>}
            {secondaryUrl && <a className="certificate-pdf-link" href={secondaryUrl} target="_blank" rel="noreferrer"><Award size={14} /> PDF</a>}
          </div>
        </article>;
      })}</div> : <div className="certificates-empty">Certificates will appear here when you add them from the admin panel.</div>}
    </section>
  );
}
