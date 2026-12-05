import React from 'react';
import { useAuth } from '../../../auth/AuthContext';
import shoveLogo from '../../../assets/logos/shove.jpg';
import './ShoveStudioFloatingButton.css';

export default function ShoveStudioFloatingButton() {
  const { siteContent } = useAuth();
  const configuredLink = String(siteContent.shoveButtonLink || '').trim();
  const destination = configuredLink
    ? (/^https?:\/\//i.test(configuredLink) ? configuredLink : `https://${configuredLink.replace(/^\/+/, '')}`)
    : '';
  const contents = <img src={shoveLogo} alt="" aria-hidden="true" />;
  return destination
    ? <a className="shove-studio-float-button" href={destination} target="_blank" rel="noopener noreferrer" aria-label="Visit Shove website" title="Visit Shove website">{contents}</a>
    : <button className="shove-studio-float-button shove-studio-float-button-unconfigured" type="button" disabled aria-label="Shove website link not configured" title="Add the Shove button link in Website Content">{contents}</button>;
}
