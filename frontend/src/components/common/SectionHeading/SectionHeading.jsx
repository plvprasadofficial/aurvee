import React from 'react';
import './SectionHeading.css';

export default function SectionHeading({
  eyebrow,
  title,
  italicWord,
  description,
  align = 'left', // 'left' | 'center'
  className = '',
}) {
  return (
    <div className={`section-heading section-heading-${align} ${className}`}>
      {eyebrow && <span className="eyebrow heading-eyebrow">{eyebrow}</span>}
      <h2 className="heading-title">
        {title}
        {italicWord && (
          <>
            {' '}
            <span className="editorial-italic">{italicWord}</span>
          </>
        )}
      </h2>
      {description && <p className="heading-description">{description}</p>}
    </div>
  );
}
