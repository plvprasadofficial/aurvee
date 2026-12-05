import React from 'react';
import DivisionShowcase from '../../components/sections/DivisionShowcase/DivisionShowcase';
import { useAuth } from '../../auth/AuthContext';

export default function Production() {
  const { divisions: divisionsData } = useAuth();
  const division = divisionsData.find((item) => item.slug === 'production') || divisionsData[2];
  return <DivisionShowcase division={division} title="PRODUCTION IN MOTION" ctaLabel="START A FILM" />;
}
