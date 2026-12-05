import React from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import DivisionShowcase from '../components/sections/DivisionShowcase/DivisionShowcase';
import NotFound from './NotFound/NotFound';

export default function DivisionRoute() {
  const { divisionSlug } = useParams();
  const { divisions } = useAuth();
  const division = divisions.find((item) => {
    const configuredPath = String(item.link || '').split(/[?#]/, 1)[0].replace(/^\/+|\/+$/g, '');
    return item.slug === divisionSlug || configuredPath === divisionSlug;
  });

  if (!division) return <NotFound />;
  return <DivisionShowcase division={division} title={division.tagline} ctaLabel={division.cta} />;
}
