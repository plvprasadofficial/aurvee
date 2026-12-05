export const discoveryObjectives = [
  {
    id: 'build-brand',
    label: 'Build a brand',
    description: 'Establish a distinctive identity, tone of voice, and long-term positioning from the ground up.',
    recommendedServices: [
      'Brand positioning',
      'Brand storytelling',
      'Campaign concepts',
      'Brand shoots',
      'Creative campaign planning'
    ],
    recommendedDivisions: ['AURVEE GROUP', 'AURVEE MEDIA', 'AURVEE PRODUCTION']
  },
  {
    id: 'launch-product',
    label: 'Launch a product',
    description: 'Debut a new product, collection, or footwear line with maximum visual impact.',
    recommendedServices: [
      'Product photography',
      'Product shoots',
      'Advertising films',
      'E-commerce shoots',
      'Influencer marketing strategy',
      'Creative campaign planning'
    ],
    recommendedDivisions: ['AURVEE MEDIA', 'AURVEE PRODUCTION', 'AURVEE TALENT']
  },
  {
    id: 'advertising-campaign',
    label: 'Create an advertising campaign',
    description: 'Develop a high-concept commercial campaign across digital, outdoor, and social screens.',
    recommendedServices: [
      'Advertising films',
      'Concept development',
      'Scriptwriting',
      'Campaign talent coordination',
      'Commercial production'
    ],
    recommendedDivisions: ['AURVEE PRODUCTION', 'AURVEE TALENT']
  },
  {
    id: 'social-presence',
    label: 'Grow my social media presence',
    description: 'Establish consistent, authentic visual content that captures attention and builds trust.',
    recommendedServices: [
      'Monthly content production',
      'UGC content',
      'Creator shoots',
      'Influencer marketing strategy',
      'Brand shoots'
    ],
    recommendedDivisions: ['AURVEE MEDIA', 'SHOVE', 'AURVEE TALENT']
  },
  {
    id: 'find-talent',
    label: 'Find models or creators',
    description: 'Source professional editorial models, actors, and creators for upcoming campaigns.',
    recommendedServices: [
      'Model management',
      'Actor management',
      'Creator management',
      'Talent casting',
      'Campaign talent coordination'
    ],
    recommendedDivisions: ['AURVEE TALENT']
  },
  {
    id: 'produce-film',
    label: 'Produce a film',
    description: 'Create a cinematic brand film, documentary, or commercial with cinema-grade craft.',
    recommendedServices: [
      'Advertising films',
      'Brand films',
      'Scriptwriting',
      'Commercial production',
      'Concept development'
    ],
    recommendedDivisions: ['AURVEE PRODUCTION']
  },
  {
    id: 'shoot-products',
    label: 'Shoot product photographs',
    description: 'High-precision photography for footwear, luxury goods, packaging, and accessories.',
    recommendedServices: [
      'Product photography',
      'Brand shoots',
      'E-commerce photography',
      'Catalogue shoots'
    ],
    recommendedDivisions: ['AURVEE MEDIA', 'SHOVE']
  },
  {
    id: 'create-catalogue',
    label: 'Create a catalogue',
    description: 'Cohesive seasonal lookbooks, e-commerce cataloging, and collection documentation.',
    recommendedServices: [
      'Catalogue shoots',
      'E-commerce photography',
      'Model management',
      'Talent casting'
    ],
    recommendedDivisions: ['AURVEE MEDIA', 'AURVEE TALENT']
  },
  {
    id: 'cover-event',
    label: 'Cover an event',
    description: 'Live multicam coverage for concerts, corporate conferences, and brand launches.',
    recommendedServices: [
      'Corporate event production',
      'Concert coverage',
      'Brand launch events',
      'Commercial production'
    ],
    recommendedDivisions: ['AURVEE PRODUCTION']
  },
  {
    id: 'book-studio',
    label: 'Book a creative studio',
    description: 'Rent an equipped production environment with lighting and backdrops for photo or video.',
    recommendedServices: [
      'Creator shoots',
      'Brand content shoots',
      'Studio photography',
      'Creative studio sessions'
    ],
    recommendedDivisions: ['SHOVE']
  },
  {
    id: 'something-else',
    label: 'Something else',
    description: 'A bespoke creative brief, ongoing consultancy, or custom multi-division production.',
    recommendedServices: [
      'Brand positioning',
      'Creative campaign planning',
      'Brand storytelling',
      'Monthly content production'
    ],
    recommendedDivisions: ['AURVEE GROUP', 'AURVEE MEDIA', 'AURVEE TALENT', 'AURVEE PRODUCTION']
  }
];

export function getRecommendationsForObjective(objectiveLabel) {
  const match = discoveryObjectives.find(
    obj => obj.label.toLowerCase() === (objectiveLabel || '').toLowerCase()
  );
  if (match) {
    return match;
  }
  return discoveryObjectives[0];
}
