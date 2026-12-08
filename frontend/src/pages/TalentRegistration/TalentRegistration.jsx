import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, CheckCircle2, ImagePlus, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { API_BASE, useApi, useAuth } from '../../auth/AuthContext';
import './TalentRegistration.css';

const countryCodes = [
  ['+91', 'India'], ['+1', 'United States / Canada'], ['+44', 'United Kingdom'], ['+61', 'Australia'], ['+64', 'New Zealand'],
  ['+971', 'United Arab Emirates'], ['+966', 'Saudi Arabia'], ['+974', 'Qatar'], ['+965', 'Kuwait'], ['+968', 'Oman'], ['+973', 'Bahrain'],
  ['+65', 'Singapore'], ['+60', 'Malaysia'], ['+65', 'Singapore'], ['+62', 'Indonesia'], ['+63', 'Philippines'], ['+66', 'Thailand'], ['+84', 'Vietnam'],
  ['+81', 'Japan'], ['+82', 'South Korea'], ['+86', 'China'], ['+852', 'Hong Kong'], ['+880', 'Bangladesh'], ['+92', 'Pakistan'], ['+94', 'Sri Lanka'], ['+977', 'Nepal'],
  ['+49', 'Germany'], ['+33', 'France'], ['+39', 'Italy'], ['+34', 'Spain'], ['+31', 'Netherlands'], ['+41', 'Switzerland'], ['+353', 'Ireland'],
  ['+32', 'Belgium'], ['+43', 'Austria'], ['+46', 'Sweden'], ['+47', 'Norway'], ['+45', 'Denmark'], ['+358', 'Finland'], ['+48', 'Poland'], ['+351', 'Portugal'], ['+30', 'Greece'], ['+90', 'Türkiye'], ['+972', 'Israel'], ['+380', 'Ukraine'], ['+420', 'Czechia'], ['+36', 'Hungary'], ['+40', 'Romania'], ['+359', 'Bulgaria'], ['+385', 'Croatia'], ['+381', 'Serbia'], ['+421', 'Slovakia'], ['+386', 'Slovenia'], ['+372', 'Estonia'], ['+371', 'Latvia'], ['+370', 'Lithuania'], ['+352', 'Luxembourg'], ['+354', 'Iceland'],
  ['+7', 'Russia'], ['+55', 'Brazil'], ['+52', 'Mexico'], ['+54', 'Argentina'], ['+56', 'Chile'], ['+57', 'Colombia'], ['+51', 'Peru'], ['+58', 'Venezuela'], ['+598', 'Uruguay'], ['+27', 'South Africa'], ['+234', 'Nigeria'], ['+254', 'Kenya'], ['+20', 'Egypt'], ['+233', 'Ghana'], ['+251', 'Ethiopia'], ['+255', 'Tanzania'], ['+256', 'Uganda'], ['+212', 'Morocco'],
].filter((entry, index, all) => all.findIndex(([code]) => code === entry[0]) === index);
const cities = ['Ahmedabad', 'Amritsar', 'Bengaluru', 'Bhopal', 'Bhubaneswar', 'Chandigarh', 'Chennai', 'Coimbatore', 'Dehradun', 'Delhi', 'Goa', 'Gurugram', 'Guwahati', 'Hyderabad', 'Indore', 'Jaipur', 'Kanpur', 'Kochi', 'Kolkata', 'Lucknow', 'Ludhiana', 'Mangaluru', 'Mumbai', 'Mysuru', 'Nagpur', 'Nashik', 'Noida', 'Patna', 'Pune', 'Raipur', 'Rajkot', 'Ranchi', 'Surat', 'Thiruvananthapuram', 'Vadodara', 'Visakhapatnam'];
const languageSuggestions = ['Arabic', 'Assamese', 'Bengali', 'English', 'French', 'German', 'Gujarati', 'Hindi', 'Kannada', 'Kashmiri', 'Konkani', 'Malayalam', 'Marathi', 'Mandarin', 'Nepali', 'Odia', 'Punjabi', 'Russian', 'Sanskrit', 'Sindhi', 'Spanish', 'Tamil', 'Telugu', 'Urdu'];
const photoSlots = [
  ['headshot', 'Headshot'], ['sideProfile', 'Side profile'], ['midLength', 'Mid-length photo'], ['fullBody', 'Full-body photo'],
];

const roleFields = {
  model: [
    { key: 'playingAge', label: 'Playing age range', required: true, placeholder: 'For example, 20–26' },
    { key: 'heightFeet', label: 'Height · feet', widget: 'select', required: true, options: Array.from({ length: 5 }, (_, i) => String(i + 4)) },
    { key: 'heightInches', label: 'Height · inches', widget: 'select', required: true, options: Array.from({ length: 12 }, (_, i) => String(i)) },
    { key: 'heightCm', label: 'Height · centimeters', widget: 'select', required: true, options: Array.from({ length: 91 }, (_, i) => String(120 + i)) },
    { key: 'weightKg', label: 'Weight · kg', widget: 'select', options: Array.from({ length: 101 }, (_, i) => String(30 + i)) },
    ...['bust', 'waist', 'hips', 'chest', 'inseam', 'neck'].map((key) => ({ key, label: `${key[0].toUpperCase()}${key.slice(1)} measurement · inches`, widget: 'select', options: Array.from({ length: 61 }, (_, i) => String(20 + i)) })),
    { key: 'clothingSize', label: 'Dress / clothing size', widget: 'select', options: ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', 'Other'] },
    { key: 'shirtSize', label: 'Shirt size', widget: 'select', options: ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', 'Other'] },
    { key: 'pantSize', label: 'Pant size · waist inches', widget: 'select', options: Array.from({ length: 41 }, (_, i) => String(24 + i)) },
    { key: 'shoeSize', label: 'Shoe size · UK', widget: 'select', options: Array.from({ length: 21 }, (_, i) => String(2 + i)) },
    { key: 'skinTone', label: 'Skin tone / complexion' },
    { key: 'eyeColor', label: 'Eye color' },
    { key: 'hair', label: 'Hair color, length, and texture' },
    { key: 'distinguishingFeatures', label: 'Distinguishing features', type: 'textarea', placeholder: 'Tattoos, piercings, freckles, scars, birthmarks, or facial hair' },
    { key: 'interestedShootCategories', label: 'Interested shoot categories', widget: 'checks', required: true, options: ['Editorial', 'Commercial', 'E-commerce', 'Runway', 'Bridal', 'Beauty', 'Fitness', 'TVC', 'Parts modeling', 'Other'] },
    { key: 'comfortBoundaries', label: 'Wardrobe preferences', widget: 'checks', options: ['Casual', 'Formal', 'Ethnic', 'Swimwear', 'Lingerie', 'Sheer', 'Other'] },
    { key: 'compensationPreferences', label: 'Work and compensation preferences', widget: 'checks', options: ['Paid projects', 'Brand collaborations', 'Barter', 'TFP'] },
    { key: 'competitions', label: 'Competition preferences', widget: 'checks', options: ['Open to competitions', 'Pageants', 'Runway competitions', 'Not interested', 'Other'] },
    { key: 'travelDocumentation', label: 'Travel availability', widget: 'checks', options: ['Local', 'Domestic', 'International', 'Passport available', 'Other'] },
    { key: 'portfolioLinks', label: 'Portfolio and social links', widget: 'links' },
  ],
  photographer: [
    { key: 'yearsExperience', label: 'Years of experience' },
    { key: 'primaryRole', label: 'Primary role / designation', required: true, placeholder: 'Lead photographer, second shooter, fashion, product…' },
    { key: 'expertise', label: 'Core expertise and interested categories', type: 'textarea', required: true, placeholder: 'Fashion, commercial, e-commerce, jewelry, bridal, food, interiors, events…' },
    { key: 'pastClients', label: 'Notable work and past clients', type: 'textarea' },
    { key: 'portfolioLinks', label: 'Portfolio and social links', widget: 'links', required: true },
    { key: 'cameraGear', label: 'Camera bodies and lenses', type: 'textarea', placeholder: 'Camera bodies, prime / zoom lenses' },
    { key: 'lightingEquipment', label: 'Lighting, studio, and tethering setup', type: 'textarea' },
    { key: 'postProduction', label: 'Post-production and retouching', type: 'textarea' },
    { key: 'turnaroundTime', label: 'Turnaround time', placeholder: 'Selects / proofs and final edited images' },
    { key: 'rateStructure', label: 'Rate structure', widget: 'select', options: ['Half-day', 'Full-day', 'Hourly', 'Project based', 'Custom quote'] },
    { key: 'travelDocumentation', label: 'Travel and documentation', placeholder: 'Passport, driver’s license, and travel availability' },
  ],
  cinematographer: [
    { key: 'yearsExperience', label: 'Years of experience' },
    { key: 'primaryRole', label: 'Primary role', required: true, placeholder: 'DOP, camera operator, gimbal / Steadicam, drone pilot…' },
    { key: 'expertise', label: 'Core expertise and interested categories', type: 'textarea', required: true, placeholder: 'Brand films, fashion films, music videos, narrative, documentary, automotive…' },
    { key: 'credits', label: 'Notable work and credits', type: 'textarea' },
    { key: 'showreelLinks', label: 'Showreel and portfolio links', type: 'textarea', required: true, placeholder: 'Vimeo / YouTube showreel, Instagram, and project links' },
    { key: 'cameraSystems', label: 'Camera systems and optics', type: 'textarea', placeholder: 'RED, ARRI, Sony FX, cinema primes, anamorphic lenses…' },
    { key: 'movementAudioGear', label: 'Movement, grip, and audio gear', type: 'textarea' },
    { key: 'lightingCrew', label: 'Lighting and gaffer experience', type: 'textarea' },
    { key: 'shootingFormats', label: 'Shooting formats and specifications', type: 'textarea', placeholder: 'Log / RAW, vertical 9:16, high-speed slow motion…' },
    { key: 'postProduction', label: 'Editing and color grading', type: 'textarea' },
    { key: 'kitCrewFlexibility', label: 'Crew and kit flexibility', type: 'textarea', placeholder: 'Solo, own camera package, or with AC / gaffer team' },
    { key: 'rateStructure', label: 'Rate structure', widget: 'select', options: ['Half-day', 'Full-day', 'Hourly', 'Project based', 'Custom quote'] },
    { key: 'travelAvailability', label: 'Travel availability', widget: 'checks', options: ['Local', 'Domestic', 'International', 'Other'] },
  ],
  beautician: [
    { key: 'yearsExperience', label: 'Years of experience' },
    { key: 'expertise', label: 'Core expertise and interested categories', type: 'textarea', required: true, placeholder: 'Editorial, clean commercial, bridal, beauty, SFX, grooming, runway, hair…' },
    { key: 'skinHairVersatility', label: 'Skin tone and hair texture versatility', type: 'textarea', placeholder: 'Experience across skin tones and straight, wavy, curly, or coily hair' },
    { key: 'credits', label: 'Notable work and credits', type: 'textarea' },
    { key: 'portfolioLinks', label: 'Portfolio and social links', type: 'textarea', required: true, placeholder: 'Instagram, close-up lookbook, and before / after reels' },
    { key: 'kitHygiene', label: 'Kit brands and hygiene standards', type: 'textarea' },
    { key: 'touchUpSpeed', label: 'On-set touch-ups and look-change timing', type: 'textarea' },
    { key: 'assistantTeam', label: 'Assistant and team availability', type: 'textarea' },
    { key: 'rates', label: 'Rates', type: 'textarea', placeholder: 'Per-look, half-day / full-day, or bridal package pricing' },
    { key: 'travelCallTime', label: 'Travel and early call-time readiness', type: 'textarea', placeholder: 'Outstation travel and 4:00 / 5:00 AM call times' },
  ],
};

const generalRoleFields = [
  { key: 'yearsExperience', label: 'Years of experience' },
  { key: 'primaryRole', label: 'Primary role / designation', required: true },
  { key: 'expertise', label: 'Expertise and interested work categories', type: 'textarea', required: true },
  { key: 'credits', label: 'Notable work and clients', type: 'textarea' },
    { key: 'portfolioLinks', label: 'Portfolio and social links', widget: 'links', required: true },
    { key: 'rateStructure', label: 'Rate structure', widget: 'select', options: ['Half-day', 'Full-day', 'Hourly', 'Project based', 'Custom quote'] },
  { key: 'travelAvailability', label: 'Travel availability' },
];

const commonProfileKeys = ['stageName', 'age', 'genderPronouns', 'languages', 'representation', 'travelAvailability', 'bio'];

function RegistrationField({ field }) {
  const [linkRows, setLinkRows] = useState([{ type: '', url: '' }]);
  const [otherSelected, setOtherSelected] = useState(false);
  const Control = field.type === 'textarea' ? 'textarea' : 'input';
  if (field.widget === 'checks') return <fieldset className="talent-registration-field talent-registration-checks"><legend className="talent-registration-label">{field.label}{field.required && <span className="talent-registration-required"> *</span>}</legend><div className="talent-registration-check-grid">{field.options.map((option) => <label key={option}><input type="checkbox" name={`${field.key}Selection`} value={option} onChange={(event) => option === 'Other' && setOtherSelected(event.target.checked)} />{option}</label>)}</div>{otherSelected && <input className="talent-registration-other-input" name={`${field.key}Other`} placeholder="Please specify" />}</fieldset>;
  if (field.widget === 'links') return <fieldset className="talent-registration-field talent-registration-links"><legend className="talent-registration-label">{field.label}{field.required && <span className="talent-registration-required"> *</span>}</legend>{linkRows.map((row, index) => <div className="talent-registration-link-row" key={index}><select aria-label={`Portfolio link type ${index + 1}`} value={row.type} onChange={(event) => setLinkRows((rows) => rows.map((item, i) => i === index ? { ...item, type: event.target.value } : item))} required={field.required && index === 0}><option value="">Choose platform</option>{['Instagram', 'LinkedIn', 'Website', 'Behance', 'YouTube', 'Vimeo', 'Other'].map((option) => <option key={option}>{option}</option>)}</select><input type="url" aria-label={`${row.type || 'Portfolio'} URL ${index + 1}`} placeholder="Paste link" value={row.url} onChange={(event) => setLinkRows((rows) => rows.map((item, i) => i === index ? { ...item, url: event.target.value } : item))} required={field.required && index === 0} /></div>)}<input type="hidden" name={field.key} value={JSON.stringify(linkRows.filter((row) => row.type && row.url))} /><button className="talent-registration-add-link" type="button" onClick={() => setLinkRows((rows) => [...rows, { type: '', url: '' }])}>Add one more link</button></fieldset>;
  if (field.widget === 'select') return <label className="talent-registration-field"><span className="talent-registration-label">{field.label}{field.required && <span className="talent-registration-required"> *</span>}</span><select name={field.key} required={field.required}><option value="">Choose</option>{field.options.map((option) => <option key={option} value={option}>{option}</option>)}</select></label>;
  return <label className={`talent-registration-field ${field.wide ? 'talent-registration-wide' : ''}`}>
    <span className="talent-registration-label">{field.label}{field.required && <span className="talent-registration-required" aria-hidden="true"> *</span>}</span>
    <Control name={field.key} type={Control === 'input' ? (field.type || 'text') : undefined} required={field.required} min={field.min} max={field.max} maxLength={Control === 'input' && field.type === 'number' ? undefined : field.type === 'url' ? 2048 : 3000} rows={field.type === 'textarea' ? 3 : undefined} placeholder={field.placeholder} />
    {field.help && <small>{field.help}</small>}
  </label>;
}

function LanguageSelector({ values, onChange }) {
  const [query, setQuery] = useState('');
  const addLanguage = (candidate) => {
    const language = candidate.trim();
    if (language && !values.some((value) => value.toLowerCase() === language.toLowerCase())) onChange([...values, language]);
    setQuery('');
  };
  const suggestions = query.trim() ? languageSuggestions.filter((language) => language.toLowerCase().includes(query.trim().toLowerCase()) && !values.some((value) => value.toLowerCase() === language.toLowerCase())) : [];
  return <div className="talent-registration-language-control">
    <label className="talent-registration-field"><span className="talent-registration-label">Languages spoken <span className="talent-registration-required">*</span></span>
      <input value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addLanguage(suggestions[0] || query); } }} placeholder="Type a language and select a suggestion" aria-autocomplete="list" aria-describedby="registration-language-help" />
    </label>
    {suggestions.length > 0 && <div className="talent-registration-language-suggestions" role="listbox">{suggestions.slice(0, 6).map((language) => <button type="button" role="option" key={language} onClick={() => addLanguage(language)}>{language}</button>)}</div>}
    <small id="registration-language-help">Choose a suggestion or press Enter to add a language. Duplicate entries are ignored.</small>
    {values.length > 0 && <ul className="talent-registration-language-chips">{values.map((language) => <li key={language}>{language}<button type="button" onClick={() => onChange(values.filter((value) => value !== language))} aria-label={`Remove ${language}`}><X size={14} /></button></li>)}</ul>}
    <input type="hidden" name="languages" value={values.join(', ')} required={values.length === 0} />
  </div>;
}

function PhotoUploadField({ fieldKey, label, file, onChange }) {
  const [preview, setPreview] = useState('');
  useEffect(() => {
    if (!file) { setPreview(''); return undefined; }
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);
  return <label className="talent-registration-photo-field">
    <span>{label} <span className="talent-registration-required">*</span></span>
    <span className="talent-registration-photo-preview">{preview ? <img src={preview} alt={`${label} preview`} /> : <ImagePlus size={24} />}</span>
    <span className="talent-registration-photo-prompt">{file ? file.name : 'Choose a photo'}</span>
    <input type="file" accept="image/jpeg,image/png,image/webp" required={!file} onChange={(event) => { onChange(fieldKey, event.target.files?.[0] || null); event.target.value = ''; }} />
  </label>;
}

function roleKey(category) {
  const normalized = category.toLowerCase();
  if (normalized.includes('model')) return 'model';
  if (normalized.includes('photograph')) return 'photographer';
  if (normalized.includes('cinema') || normalized.includes('videograph')) return 'cinematographer';
  if (normalized.includes('beaut') || normalized.includes('makeup') || normalized.includes('make-up') || normalized.includes('hmu')) return 'beautician';
  return 'general';
}

export default function TalentRegistration() {
  const { categories } = useAuth();
  const api = useApi();
  const [serverCategories, setServerCategories] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [selectedCity, setSelectedCity] = useState('');
  const [genderChoice, setGenderChoice] = useState('');
  const [representationChoice, setRepresentationChoice] = useState('');
  const [travelChoice, setTravelChoice] = useState('');
  const [languages, setLanguages] = useState([]);
  const [photos, setPhotos] = useState({ headshot: null, sideProfile: null, midLength: null, fullBody: null });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { let active = true; api('/api/public/content/talent-categories').then((items) => { if (active && Array.isArray(items) && items.length) setServerCategories(items.filter((item) => item !== 'Student')); }).catch(() => {}); return () => { active = false; }; }, [api]);
  const availableCategories = serverCategories || categories;
  const selectedRoleKey = selectedCategory ? roleKey(selectedCategory) : '';
  const selectedRoleFields = useMemo(() => roleFields[selectedRoleKey] || generalRoleFields, [selectedRoleKey]);
  const needsDigitals = /model|actor|creator/i.test(selectedCategory);
  const setPhoto = (key, file) => setPhotos((current) => ({ ...current, [key]: file }));

  const uploadRegistrationPhoto = async (file) => {
    const body = new FormData();
    body.append('file', file);
    const response = await api('/api/public/talent-registration/photo', { method: 'POST', body });
    return `${API_BASE.replace(/\/+$/, '')}${response.url}`;
  };

  const submit = async (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (languages.length === 0) { setError('Add at least one language.'); return; }
    if (needsDigitals && photoSlots.some(([key]) => !photos[key])) { setError('Upload all four profile photos to continue.'); return; }
    setBusy(true);
    try {
      const uploadedPhotos = needsDigitals ? await Promise.all(photoSlots.map(async ([key]) => [key, await uploadRegistrationPhoto(photos[key])])) : [];
      const photoUrls = Object.fromEntries(uploadedPhotos);
      const profile = Object.fromEntries([...commonProfileKeys.filter((key) => key !== 'languages'), ...selectedRoleFields.map((field) => field.key)].map((key) => [key, String(data.get(key) || '').trim()]));
      selectedRoleFields.filter((field) => field.widget === 'checks').forEach((field) => { profile[field.key] = data.getAll(`${field.key}Selection`); const other = String(data.get(`${field.key}Other`) || '').trim(); if (other) profile[field.key].push(`Other: ${other}`); });
      profile.languages = languages.join(', ');
      profile.genderPronouns = genderChoice === 'self-describe' ? String(data.get('genderSelfDescription') || '').trim() : genderChoice;
      profile.representation = representationChoice === 'other' ? String(data.get('representationOther') || '').trim() : representationChoice;
      profile.travelAvailability = travelChoice === 'other' ? String(data.get('travelAvailabilityOther') || '').trim() : travelChoice;
      const phoneDigits = String(data.get('phoneNumber') || '').replace(/\D/g, '');
      const normalizedPhone = phoneDigits.replace(/^0+/, '');
      const location = selectedCity === 'Other' ? String(data.get('otherCity') || '').trim() : selectedCity;
      const response = await api('/api/public/talent-registration', { method: 'POST', body: JSON.stringify({
        name: data.get('name'), email: data.get('email'), password: data.get('password'), whatsapp: `${countryCode}${normalizedPhone}`, whatsappUpdates: data.get('whatsappUpdates') === 'on', location, categories: [selectedCategory], profile,
        image: photoUrls.headshot || '', gallery: [photoUrls.sideProfile, photoUrls.midLength, photoUrls.fullBody].filter(Boolean),
      }) });
      setResult(response); setError('');
    } catch (submitError) { setError(submitError.message); }
    finally { setBusy(false); }
  };

  return <main className="talent-registration-page">
    <section className="section"><div className="container talent-registration-container">
      <Link className="talent-registration-back" to="/talent">← Back to talent</Link>
      <h1>Start your <span className="editorial-italic">application.</span></h1>
      {!result && <p className="talent-registration-login">Already registered? <button type="button" onClick={() => window.dispatchEvent(new Event('aurvee:open-login'))}>Log in</button></p>}
      {result ? <div className="talent-registration-success" role="status"><CheckCircle2 size={24} /><div><h2>Registration received successfully.</h2><p>Your account is under review for up to one week. {result.emailSent && result.whatsappSent ? 'We sent confirmation by email and WhatsApp and will contact you when your account is approved.' : result.emailSent ? 'We sent a confirmation to your email and will write again when your account is approved.' : result.whatsappSent ? 'We sent a WhatsApp confirmation and will contact you when your account is approved.' : 'The team has your application, but we could not send a confirmation just now. Please contact us if you need help.'}</p></div></div> : <form className="talent-registration-form" onSubmit={submit}>
        <section className="talent-registration-form-section">
          <h2>Account and contact details</h2>
          <div className="talent-registration-grid">
            <label className="talent-registration-field">Full legal name<input name="name" autoComplete="name" required maxLength="160" /></label>
            <RegistrationField field={{ key: 'stageName', label: 'Professional / stage name' }} />
            <label className="talent-registration-field">Email address<input type="email" name="email" autoComplete="email" required maxLength="254" /></label>
            <div className="talent-registration-phone-row">
              <label className="talent-registration-field">Country code<select value={countryCode} onChange={(event) => setCountryCode(event.target.value)} required>{countryCodes.map(([code, country]) => <option value={code} key={`${code}-${country}`}>{country} ({code})</option>)}</select></label>
              <label className="talent-registration-field">WhatsApp number<input type="tel" name="phoneNumber" autoComplete="tel-national" required maxLength="20" inputMode="tel" pattern="[0-9 ()-]{5,20}" placeholder="Phone number" /></label>
            </div>
            <label className="talent-registration-field">Create password<input type="password" name="password" minLength="12" autoComplete="new-password" required /><small>Use at least 12 characters. Your account stays private until approved.</small></label>
            <label className="talent-registration-field">Current city / base<select name="city" value={selectedCity} onChange={(event) => setSelectedCity(event.target.value)} required><option value="">Choose a city</option>{cities.map((city) => <option value={city} key={city}>{city}</option>)}<option value="Other">Other</option></select></label>
            {selectedCity === 'Other' && <label className="talent-registration-field">Enter your city<input name="otherCity" autoComplete="address-level2" required maxLength="160" /></label>}
            <LanguageSelector values={languages} onChange={setLanguages} />
            <label className="talent-registration-field">Gender<select name="genderPronouns" value={genderChoice} onChange={(event) => setGenderChoice(event.target.value)}><option value="">Choose an option</option><option>Woman</option><option>Man</option><option>Non-binary</option><option>Prefer not to say</option><option value="self-describe">Prefer to self-describe</option></select></label>
            {genderChoice === 'self-describe' && <label className="talent-registration-field">Gender description<input name="genderSelfDescription" required maxLength="80" /></label>}
            <RegistrationField field={{ key: 'age', label: 'Age', type: 'number', min: 18, max: 99, required: selectedRoleKey === 'model', placeholder: '18 or above' }} />
            <label className="talent-registration-field">Representation<select name="representation" value={representationChoice} onChange={(event) => setRepresentationChoice(event.target.value)}><option value="">Choose an option</option><option value="Agency represented">Agency represented</option><option value="Freelance / independent">Freelance / independent</option><option value="Not currently represented">Not currently represented</option><option value="Prefer not to say">Prefer not to say</option><option value="other">Other</option></select></label>
            {representationChoice === 'other' && <label className="talent-registration-field">Representation details<input name="representationOther" required maxLength="160" /></label>}
            <label className="talent-registration-field">Travel availability<select name="travelAvailability" value={travelChoice} onChange={(event) => setTravelChoice(event.target.value)}><option value="">Choose an option</option><option value="Local only">Local only</option><option value="Domestic travel">Domestic travel</option><option value="International travel">International travel</option><option value="Domestic and international travel">Domestic and international travel</option><option value="Not currently available">Not currently available</option><option value="other">Other</option></select></label>
            {travelChoice === 'other' && <label className="talent-registration-field">Travel availability details<input name="travelAvailabilityOther" required maxLength="160" /></label>}
          </div>
          <label className="talent-registration-whatsapp-optin"><input type="checkbox" name="whatsappUpdates" /> Send me registration and account approval updates on WhatsApp.</label>
        </section>

        <section className="talent-registration-form-section">
          <h2>Choose your primary talent category</h2>
          <p className="talent-registration-section-copy">We’ll show the relevant profile questions for your selected category.</p>
          <label className="talent-registration-field"><span className="talent-registration-label">Talent category <span className="talent-registration-required" aria-hidden="true">*</span></span>
            <select name="talentCategory" value={selectedCategory} onChange={(event) => setSelectedCategory(event.target.value)} required>
              <option value="">Choose a category</option>
              {availableCategories.map((category) => <option value={category} key={category}>{/beautician|make.?up artist|^hmu$/i.test(category) ? 'HMU (Hair & Makeup Artist)' : category}</option>)}
              {!availableCategories.some((category) => /stylist/i.test(category)) && <option value="Stylist">Stylist</option>}
            </select>
          </label>
        </section>

        {selectedCategory && <section className="talent-registration-form-section">
          <h2>{/beautician|make.?up artist|^hmu$/i.test(selectedCategory) ? 'HMU (Hair & Makeup Artist) profile' : `${selectedCategory} profile`}</h2>
          <div className="talent-registration-grid">
            {selectedRoleFields.map((field) => <RegistrationField field={field} key={field.key} />)}
            <RegistrationField field={{ key: 'bio', label: 'Professional introduction', type: 'textarea', wide: true, placeholder: 'Tell us about your experience and the work you’re looking for.' }} />
          </div>
        </section>}

        {needsDigitals && <section className="talent-registration-form-section">
          <h2>Profile photos</h2>
          <p className="talent-registration-section-copy">Upload four photos. Your headshot will be the main photo on your public talent profile. You can update your photos after your account is approved.</p>
          <div className="talent-registration-photo-grid">{photoSlots.map(([key, label]) => <PhotoUploadField key={key} fieldKey={key} label={label} file={photos[key]} onChange={setPhoto} />)}</div>
          <small>JPG, PNG, or WebP · up to 10 MB per image</small>
        </section>}

        {error && <p className="talent-registration-error" role="alert">{error}</p>}
        <button className="talent-registration-submit" type="submit" disabled={busy}>{busy ? 'Sending application…' : 'Submit application'} <ArrowUpRight size={17} /></button>
      </form>}
    </div></section>
  </main>;
}
