// Stable core divisions remain available when the database has no saved copy.
export const divisionsData = [
  { id: 'aurvee-media', slug: 'media', name: 'AURVEE MEDIA', tagline: 'Visual storytelling for brands.', lead: '', description: '', heroImage: '', thumbnail: '', link: '', services: [], features: [] },
  { id: 'aurvee-talent', slug: 'talent', name: 'AURVEE TALENT', tagline: 'People with presence and point of view.', lead: '', description: '', heroImage: '', thumbnail: '', link: '', services: [], features: [] },
  { id: 'aurvee-production', slug: 'production', name: 'AURVEE PRODUCTION', tagline: 'Ideas brought to life on screen.', lead: '', description: '', heroImage: '', thumbnail: '', link: '', services: [], features: [] },
  { id: 'shove-studio', slug: 'shove', name: 'SHOVE', tagline: 'A space to make good work.', lead: '', description: '', heroImage: '', thumbnail: '', link: '', services: [], features: [] },
];

export const CORE_DIVISION_SLUGS = divisionsData.map((division) => division.slug);

export function withCoreDivisions(saved = []) {
  const bySlug = new Map((Array.isArray(saved) ? saved : []).map((division) => [division.slug, division]));
  const normalize = (division) => ({ ...division, external: Boolean(division.external || /^(https?:|mailto:|tel:)/i.test(String(division.link || ''))) });
  const core = divisionsData.map((base) => normalize({ ...base, ...bySlug.get(base.slug), id: base.id, slug: base.slug, name: base.name }));
  const extras = (Array.isArray(saved) ? saved : []).filter((division) => !CORE_DIVISION_SLUGS.includes(division.slug)).map(normalize);
  return [...core, ...extras];
}
