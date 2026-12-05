import React from 'react';
import { Link } from 'react-router-dom';
import Button from '../../components/common/Button/Button';
import './NotFound.css';

export default function NotFound() {
  return (
    <div className="not-found-root">
      <div className="not-found-container container">
        <span className="not-found-code">404</span>
        <div className="not-found-sep" />
        <div className="not-found-body">
          <span className="eyebrow">Page Not Found</span>
          <h1 className="not-found-title">
            THIS FRAME<br />
            <span className="editorial-italic text-gold">DOESN'T EXIST.</span>
          </h1>
          <p className="not-found-desc">
            The page you are looking for has either moved, been renamed, or was never shot.
            Let's navigate you back to something real.
          </p>
          <div className="not-found-actions">
            <Button to="/" variant="primary" size="md">
              Go to Homepage
            </Button>
            <Button to="/portfolio" variant="secondary" size="md">
              View Selected Work
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
