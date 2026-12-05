import React from 'react';
import './Loader.css';

export default function Loader({ text = 'AURVEE GROUP' }) {
  return (
    <div className="luxury-loader-wrap">
      <div className="loader-inner">
        <span className="loader-symbol">▲</span>
        <span className="loader-text">{text}</span>
        <div className="loader-line"></div>
      </div>
    </div>
  );
}
