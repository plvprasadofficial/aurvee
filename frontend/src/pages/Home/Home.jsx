import React from 'react';
import HeroSection from '../../components/sections/HeroSection/HeroSection';
import FeaturedTalent from '../../components/sections/FeaturedTalent/FeaturedTalent';
import './Home.css';

export default function Home() {
  return (
    <div className="home-page-root">
      <HeroSection />
      <FeaturedTalent />
    </div>
  );
}
