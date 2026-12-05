import React from 'react';
import DivisionShowcase from '../../components/sections/DivisionShowcase/DivisionShowcase';
import { useAuth } from '../../auth/AuthContext';

export default function Shove() {
  const { divisions: divisionsData } = useAuth();
  const division = divisionsData.find((item) => item.slug === 'shove') || divisionsData[3];
  return <DivisionShowcase division={division} title="SHOVE STUDIO" ctaLabel="BOOK A SESSION" />;
}
