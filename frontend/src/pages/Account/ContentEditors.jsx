import React, { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { CORE_DIVISION_SLUGS } from '../../data/divisions';
import { portfolioCategories as defaultPortfolioCategories } from '../../data/taxonomy';

const newId = () => `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export function ServiceEditor({ services, updateServices, onSaved }) {
  const [draft, setDraft] = useState(services);
  const [error, setError] = useState('');
  useEffect(() => setDraft(services), [services]);
  const categoryChange = (ci, patch) => setDraft((prev) => prev.map((cat, i) => i === ci ? { ...cat, ...patch } : cat));
  const serviceChange = (ci, si, patch) => setDraft((prev) => prev.map((cat, i) => i === ci ? { ...cat, services: cat.services.map((service, j) => j === si ? { ...service, ...patch } : service) } : cat));
  const addCategory = () => setDraft((prev) => [...prev, { id: newId(), category: 'NEW CATEGORY', subtitle: '', division: '', services: [] }]);
  return <div className="account-panel account-form account-cms-panel"><span className="eyebrow">PUBLIC WEBSITE · ADMIN & MANAGER</span><h2>Service directory</h2><p>Edit category titles, subservice names, and hover descriptions. Add or remove either level.</p>
    {draft.map((cat, ci) => <section className="account-cms-section" key={cat.id}>
      <div className="account-section-heading"><strong>{cat.category || 'Service category'}</strong><button type="button" className="account-cms-delete" onClick={() => setDraft((prev) => prev.filter((_, index) => index !== ci))}>Delete category</button></div><div className="account-form-grid"><label className="account-field">Category title<input value={cat.category} onChange={(e) => categoryChange(ci, { category: e.target.value })} /></label><label className="account-field">Category subtitle<input value={cat.subtitle} onChange={(e) => categoryChange(ci, { subtitle: e.target.value })} /></label><label className="account-field">Division<input value={cat.division} onChange={(e) => categoryChange(ci, { division: e.target.value })} /></label></div>
      {cat.services.map((service, si) => <div className="account-cms-service" key={service.id}><label className="account-field">Service name<input value={service.name} onChange={(e) => serviceChange(ci, si, { name: e.target.value })} /></label><label className="account-field">Hover description<textarea rows="2" value={service.shortDesc} onChange={(e) => serviceChange(ci, si, { shortDesc: e.target.value })} /></label><button type="button" className="account-cms-delete" onClick={() => categoryChange(ci, { services: cat.services.filter((_, index) => index !== si) })}>Delete service</button></div>)}
      <div className="account-cms-actions"><button type="button" onClick={() => categoryChange(ci, { services: [...cat.services, { id: newId(), name: 'New service', shortDesc: '', division: cat.division, tag: cat.category, deliverables: [] }] })}>+ Add sub-service</button></div>
    </section>)}
    {error && <p className="account-error" role="alert">{error}</p>}<div className="account-cms-actions"><button type="button" onClick={addCategory}>+ Add category</button><button type="button" className="account-primary-button" onClick={async () => { try { await updateServices(draft); onSaved(); setError(''); } catch (err) { setError(err.message); } }}>Save service directory <ArrowUpRight size={16} /></button></div>
  </div>;
}

export function PortfolioEditor({ portfolio, divisions, updatePortfolio, uploadFile, onSaved }) {
  const [draft, setDraft] = useState(portfolio);
  const [uploadError, setUploadError] = useState('');
  const [saveError, setSaveError] = useState('');
  useEffect(() => setDraft(portfolio), [portfolio]);
  const update = (id, patch) => setDraft((prev) => prev.map((item) => item.id === id ? { ...item, ...patch } : item));
  const categories = [...new Set([...defaultPortfolioCategories, ...draft.map((item) => item.category).filter(Boolean)])];
  const upload = async (event, id) => { const file = event.target.files?.[0]; if (!file) return; try { const url = await uploadFile(file); update(id, file.type.startsWith('video/') ? { videoUrl: url } : { image: url }); setUploadError(''); } catch (error) { setUploadError(error.message); } event.target.value = ''; };
  const uploadGallery = async (event, id) => { const files = [...(event.target.files || [])]; if (!files.length) return; try { const images = await Promise.all(files.map(uploadFile)); const current = draft.find((item) => item.id === id)?.secondaryImages || []; update(id, { secondaryImages: [...current, ...images] }); setUploadError(''); } catch (error) { setUploadError(error.message); } event.target.value = ''; };
  const addWork = () => { const id = newId(); const division = divisions[0]; setDraft((prev) => [{ id, slug: id, title: 'New portfolio work', brand: 'BRAND', category: 'Advertising', year: String(new Date().getFullYear()), division: division?.name || '', divisionId: division?.id || '', featured: false, featuredPinned: false, image: '', videoUrl: '', shortDesc: '', secondaryImages: [], servicesProvided: [], credits: {} }, ...prev]); };
  return <div className="account-panel account-form account-cms-panel"><span className="eyebrow">PUBLIC WEBSITE · ADMIN & MANAGER</span><h2>Portfolio works</h2><p>Upload a cover image or video, edit project details, and pin selected work to the top of the public portfolio.</p>
    {draft.map((work) => <section className="account-cms-section" key={work.id}><div className="account-section-heading"><strong>{work.title}</strong><div className="account-cms-actions"><button type="button" onClick={() => update(work.id, { featuredPinned: !work.featuredPinned })}>{work.featuredPinned ? 'Unpin' : 'Pin to top'}</button><button type="button" className="account-cms-delete" onClick={() => setDraft((prev) => prev.filter((item) => item.id !== work.id))}>Delete</button></div></div>
      <div className="account-form-grid"><label className="account-field">Project title<input value={work.title || ''} onChange={(e) => update(work.id, { title: e.target.value })} /></label><label className="account-field">Brand<input value={work.brand || ''} onChange={(e) => update(work.id, { brand: e.target.value })} /></label><label className="account-field">Category<select value={work.category || ''} onChange={(e) => update(work.id, { category: e.target.value })}><option value="">Choose a category</option>{categories.map((category) => <option key={category} value={category}>{category}</option>)}</select></label><label className="account-field">Year<input value={work.year || ''} onChange={(e) => update(work.id, { year: e.target.value })} /></label><label className="account-field">Division<select value={work.divisionId || divisions.find((division) => division.name === work.division)?.id || ''} onChange={(e) => { const division = divisions.find((item) => item.id === e.target.value); update(work.id, { divisionId: division?.id || '', division: division?.name || '' }); }}><option value="">Choose a division</option>{divisions.map((division) => <option key={division.id} value={division.id}>{division.name}</option>)}</select></label></div>
      <label className="account-field">Project description<textarea rows="2" value={work.shortDesc || ''} onChange={(e) => update(work.id, { shortDesc: e.target.value })} /></label>
      <div className="account-form-grid"><label className="account-field">Cover image upload<input type="file" accept="image/*" onChange={(e) => upload(e, work.id)} /></label><label className="account-field">Additional photos<input type="file" accept="image/*" multiple onChange={(e) => uploadGallery(e, work.id)} /></label><label className="account-field">Video upload<input type="file" accept="video/*" onChange={(e) => upload(e, work.id)} /></label></div>
      <div className="account-upload-preview">{work.image && <img src={work.image} alt="Work cover preview" />}{(work.secondaryImages || []).map((image, index) => <img src={typeof image === 'string' ? image : image.src} alt={`Additional work photo ${index + 1}`} key={index} />)}{work.videoUrl && <span>Video attached</span>}{work.featuredPinned && <span>Pinned to top on public portfolio</span>}</div>
    </section>)}
    {uploadError && <p className="account-error" role="alert">{uploadError}</p>}
    {saveError && <p className="account-error" role="alert">{saveError}</p>}<div className="account-cms-actions"><button type="button" onClick={addWork}>+ Add portfolio work</button><button type="button" className="account-primary-button" onClick={async () => { try { await updatePortfolio(draft); onSaved(); setSaveError(''); } catch (error) { setSaveError(error.message); } }}>Save portfolio <ArrowUpRight size={16} /></button></div>
  </div>;
}

export function DivisionEditor({ divisions, updateDivisions, uploadFile, onSaved }) {
  const [draft, setDraft] = useState(divisions);
  const [error, setError] = useState('');
  const [uploadError, setUploadError] = useState('');
  useEffect(() => setDraft(divisions), [divisions]);
  const update = (id, patch) => setDraft((prev) => prev.map((division) => division.id === id ? { ...division, ...patch } : division));
  const add = () => { const id = newId(); setDraft((prev) => [...prev, { id, slug: id, name: '', tagline: '', lead: '', description: '', heroImage: '', thumbnail: '', link: '', services: [], features: [] }]); };
  const upload = async (event, id) => { const file = event.target.files?.[0]; if (!file) return; try { update(id, { heroImage: await uploadFile(file) }); setUploadError(''); } catch (err) { setUploadError(err.message); } finally { event.target.value = ''; } };
  return <div className="account-panel account-form account-cms-panel"><span className="eyebrow">PUBLIC WEBSITE · ADMIN & MANAGER</span><h2>Divisions</h2><p>The four core divisions are protected. Add extra divisions below when needed.</p>
    {draft.map((division) => { const core = CORE_DIVISION_SLUGS.includes(division.slug); return <section className="account-cms-section" key={division.id}><div className="account-section-heading"><strong>{division.name || 'New division'}{core ? ' · Core' : ''}</strong>{!core && <button type="button" className="account-cms-delete" onClick={() => setDraft((prev) => prev.filter((item) => item.id !== division.id))}>Delete</button>}</div>
      <div className="account-form-grid">{[['name','Division name'],['slug','Route slug'],['tagline','Tagline'],['link','Page link']].map(([key,label]) => <label className="account-field" key={key}>{label}<input readOnly={core && ['name','slug'].includes(key)} value={division[key] || ''} onChange={(e) => update(division.id, { [key]: e.target.value })} /></label>)}<label className="account-field">External page<input type="checkbox" checked={Boolean(division.external)} onChange={(e) => update(division.id, { external: e.target.checked })} /></label></div>
      <label className="account-field">Lead description<input value={division.lead || ''} onChange={(e) => update(division.id, { lead: e.target.value })} /></label><label className="account-field">Full description<textarea rows="3" value={division.description || ''} onChange={(e) => update(division.id, { description: e.target.value })} /></label>
      <label className="account-field">Hero image<input type="file" accept="image/*" onChange={(e) => upload(e, division.id)} /></label>{division.heroImage && <img className="division-editor-preview" src={division.heroImage} alt="Division hero preview" />}
    </section>; })}
    {uploadError && <p className="account-error" role="alert">{uploadError}</p>}{error && <p className="account-error" role="alert">{error}</p>}<div className="account-cms-actions"><button type="button" onClick={add}>+ Add division</button><button type="button" className="account-primary-button" onClick={async () => { try { await updateDivisions(draft); onSaved(); setError(''); } catch (err) { setError(err.message); } }}>Save divisions <ArrowUpRight size={16} /></button></div>
  </div>;
}

export function ManifestoEditor({ manifesto, updateManifesto, onSaved }) {
  const [draft, setDraft] = useState(manifesto);
  const [error, setError] = useState('');
  useEffect(() => setDraft(manifesto), [manifesto]);
  const update = (id, patch) => setDraft((prev) => prev.map((entry) => entry.id === id ? { ...entry, ...patch } : entry));
  const add = () => setDraft((prev) => [...prev, { id: newId(), quote: '', author: '', role: '' }]);
  return <div className="account-panel account-form account-cms-panel"><span className="eyebrow">PUBLIC WEBSITE · ADMIN & MANAGER</span><h2>About page statements</h2>
    {draft.map((entry) => <section className="account-cms-section" key={entry.id}><label className="account-field">Statement<textarea rows="3" value={entry.quote || ''} onChange={(e) => update(entry.id, { quote: e.target.value })} /></label><div className="account-form-grid"><label className="account-field">Author<input value={entry.author || ''} onChange={(e) => update(entry.id, { author: e.target.value })} /></label><label className="account-field">Attribution<input value={entry.role || ''} onChange={(e) => update(entry.id, { role: e.target.value })} /></label></div><button type="button" className="account-cms-delete" onClick={() => setDraft((prev) => prev.filter((item) => item.id !== entry.id))}>Delete statement</button></section>)}
    {error && <p className="account-error" role="alert">{error}</p>}<div className="account-cms-actions"><button type="button" onClick={add}>+ Add statement</button><button type="button" className="account-primary-button" onClick={async () => { try { await updateManifesto(draft); onSaved(); setError(''); } catch (err) { setError(err.message); } }}>Save statements <ArrowUpRight size={16} /></button></div>
  </div>;
}

export function BlogEditor({ posts, updatePosts, uploadFile, onSaved }) {
  const empty = { id: '', title: '', description: '', image: '', link: '', date: '', sections: [] };
  const [draft, setDraft] = useState(empty);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const change = (key, value) => setDraft((current) => ({ ...current, [key]: value }));
  const upload = async (event, sectionId = '') => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const image = await uploadFile(file);
      if (sectionId) setDraft((current) => ({ ...current, sections: current.sections.map((section) => section.id === sectionId ? { ...section, image } : section) }));
      else change('image', image);
      setError('');
    }
    catch (uploadError) { setError(uploadError.message); }
    event.target.value = '';
  };
  const updateSection = (sectionId, patch) => setDraft((current) => ({ ...current, sections: current.sections.map((section) => section.id === sectionId ? { ...section, ...patch } : section) }));
  const moveSection = (index, direction) => setDraft((current) => {
    const next = [...current.sections];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= next.length) return current;
    [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
    return { ...current, sections: next };
  });
  const addSection = () => change('sections', [...draft.sections, { id: newId(), image: '', description: '' }]);
  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    try {
      const post = { ...draft, id: draft.id || newId() };
      const next = draft.id ? posts.map((item) => item.id === draft.id ? post : item) : [post, ...posts];
      await updatePosts(next);
      setDraft(empty); setError(''); onSaved();
    } catch (saveError) { setError(saveError.message); }
    finally { setBusy(false); }
  };
  const remove = async (id) => {
    try { await updatePosts(posts.filter((post) => post.id !== id)); if (draft.id === id) setDraft(empty); setError(''); onSaved(); }
    catch (saveError) { setError(saveError.message); }
  };
  return <section className="account-panel account-form account-cms-panel">
    <span className="eyebrow">PUBLIC WEBSITE · ADMIN & MANAGER</span><h2>Blog posts</h2><p>Create a story with a hero image, introduction, and any number of image and text sections.</p>
    <form className="account-cms-section" onSubmit={save}>
      <div className="account-section-heading"><strong>{draft.id ? 'Edit post' : 'New post'}</strong>{draft.id && <button type="button" className="account-cms-delete" onClick={() => setDraft(empty)}>Cancel edit</button>}</div>
      <label className="account-field">Title<input required maxLength="180" value={draft.title} onChange={(event) => change('title', event.target.value)} /></label>
      <div className="account-form-grid"><label className="account-field">Hero image<input type="file" accept="image/*" onChange={upload} /></label><label className="account-field">External read-more link (optional)<input type="url" value={draft.link} onChange={(event) => change('link', event.target.value)} placeholder="https://" /></label></div>
      {draft.image && <img className="division-editor-preview" src={draft.image} alt="Blog hero preview" />}
      <label className="account-field">Main description<textarea rows="5" value={draft.description} onChange={(event) => change('description', event.target.value)} placeholder="Introduce the story before its sections." /></label>
      <div className="account-cms-section-heading"><strong>Story sections ({draft.sections.length})</strong><span>Sections alternate image and text alignment on the blog page.</span></div>
      {draft.sections.map((section, index) => <section className="account-cms-section blog-section-editor" key={section.id}>
        <div className="account-section-heading"><strong>Section {index + 1}</strong><div className="account-cms-actions"><button type="button" disabled={index === 0} onClick={() => moveSection(index, -1)}>Move up</button><button type="button" disabled={index === draft.sections.length - 1} onClick={() => moveSection(index, 1)}>Move down</button><button type="button" className="account-cms-delete" onClick={() => change('sections', draft.sections.filter((item) => item.id !== section.id))}>Remove</button></div></div>
        <label className="account-field">Section image (optional)<input type="file" accept="image/*" onChange={(event) => upload(event, section.id)} /></label>
        {section.image && <img className="division-editor-preview" src={section.image} alt={`Section ${index + 1} preview`} />}
        <label className="account-field">Section description (optional)<textarea rows="4" value={section.description || ''} onChange={(event) => updateSection(section.id, { description: event.target.value })} placeholder="Add text for this section, or leave blank for an image-only section." /></label>
      </section>)}
      <div className="account-form-grid"><label className="account-field">Display date (optional)<input value={draft.date} onChange={(event) => change('date', event.target.value)} placeholder="Month 2026" /></label></div>
      <div className="account-cms-actions"><button type="button" onClick={addSection}>+ Add story section</button></div>
      {error && <p className="account-error" role="alert">{error}</p>}
      <button className="account-primary-button" type="submit" disabled={busy}>{busy ? 'Saving…' : draft.id ? 'Update post' : 'Publish post'} <ArrowUpRight size={16} /></button>
    </form>
    <div className="account-user-list">{posts.map((post) => <article className="account-user-row blog-editor-row" key={post.id}>
      <div className="account-avatar">{post.image ? <img src={post.image} alt="" /> : <span>✦</span>}</div><div className="account-user-info"><strong>{post.title}</strong><span>{(post.description || '').slice(0, 90)}{(post.description || '').length > 90 ? '…' : ''} · {(post.sections || []).length} sections</span></div>
      <div className="blog-editor-actions"><button type="button" className="blog-editor-edit" onClick={() => setDraft({ ...empty, ...post, sections: Array.isArray(post.sections) ? post.sections : [] })}>Edit</button><button type="button" className="blog-editor-delete" onClick={() => remove(post.id)}>Delete</button></div>
    </article>)}</div>
  </section>;
}
