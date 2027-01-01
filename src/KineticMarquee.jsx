import React from 'react';

const MANIFESTO_ITEMS = [
  '“LEARNING BY BUILDING”',
  '“CURIOSITY IS THE FIRST COMMIT”',
  '“HIGH CRAFT · HIGH VELOCITY”',
  '“IDEAS BECOME SYSTEMS THROUGH REPETITION”',
  '“INTENTIONAL INTERFACES, SOLID BACKENDS”',
  '“BUILD WHAT MATTERS, SHIP WHAT WORKS”',
];

export default function KineticMarquee({
  type = 'tech',
  skills = [],
  direction = 'left',
  speed = 'normal',
  className = '',
}) {
  const items = type === 'manifesto' ? MANIFESTO_ITEMS : skills;
  if (!items.length) return null;

  return (
    <div
      className={`kinetic-marquee-wrapper marquee-dir-${direction} marquee-speed-${speed} ${
        type === 'manifesto' ? 'marquee-manifesto' : 'marquee-tech'
      } ${className}`}
      aria-hidden={type === 'manifesto' || undefined}
    >
      <div className="kinetic-marquee-track">
        {[false, true].map((duplicate) => (
          <div className="kinetic-marquee-group" key={String(duplicate)} aria-hidden={duplicate || undefined}>
            {items.map((text) => (
              <span className="kinetic-marquee-item" key={text}>
                <span className="marquee-text">{text}</span>
                <span className="marquee-sep" aria-hidden="true">✦</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

