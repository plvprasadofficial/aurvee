import React from 'react';
import DivisionShowcase from '../../components/sections/DivisionShowcase/DivisionShowcase';
import { useAuth } from '../../auth/AuthContext';

export default function Media() {
  const { divisions: divisionsData } = useAuth();
  const division = divisionsData.find((item) => item.slug === 'media') || divisionsData[0];
  return <DivisionShowcase division={division} title="AURVEE MEDIA" ctaLabel="BOOK A SHOOT" />;
}
