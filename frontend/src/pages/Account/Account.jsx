import React, { useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ArrowUpRight, ImagePlus, ShieldCheck, Users, UserRound, Globe2, Trash2, LockKeyhole, Pencil, X, KeyRound, ClipboardCheck } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { companyDetails } from '../../config/company';
import './Account.css';
import { ServiceEditor, PortfolioEditor, DivisionEditor, BlogEditor } from './ContentEditors';

const blankTalent = { name: '', email: '', password: '', categories: [], location: '', profile: { age: '', bio: '', workLocations: [], skinTone: '', height: '', experience: '', languages: '' }, image: '', gallery: [] };
const managerPermissionOptions = [
  ['talent', 'Talent'], ['applications', 'Applications'], ['site', 'Website content'], ['services', 'Services'],
  ['portfolio', 'Portfolio'], ['divisions', 'Divisions'], ['blog', 'Blogs'], ['requests', 'Inquiries'],
];
const legacyManagerPermissions = managerPermissionOptions.map(([key]) => key);
const getManagerPermissions = (manager) => Array.isArray(manager.managerPermissions) ? manager.managerPermissions : legacyManagerPermissions;

function ApplicationDetails({ person }) {
  const entries = Object.entries(person.profile || {}).filter(([key, value]) => key !== 'whatsappNotifications' && value !== '' && value != null);
  const formatValue = (value) => Array.isArray(value) ? value.join(', ') : typeof value === 'object' ? JSON.stringify(value) : String(value);
  const labelFor = (key) => key.replace(/([A-Z])/g, ' $1').replace(/^./, (character) => character.toUpperCase());
  return <details className="account-application-details">
    <summary>Review full application</summary>
    <p><strong>Category:</strong> {(person.categories || []).join(', ') || 'Not provided'}</p>
    <dl>{entries.map(([key, value]) => <div key={key}><dt>{labelFor(key)}</dt><dd>{formatValue(value)}</dd></div>)}</dl>
    {(person.image || person.gallery?.length > 0) && <div className="account-application-photos"><strong>Submitted profile photos</strong><div>{[person.image, ...(person.gallery || [])].filter(Boolean).slice(0, 4).map((image, index) => <a href={image} target="_blank" rel="noopener noreferrer" key={`${index}-${image}`}><img src={image} alt={index === 0 ? 'Submitted headshot' : `Submitted profile photo ${index + 1}`} /><span>{['Headshot', 'Side profile', 'Mid-length', 'Full body'][index]}</span></a>)}</div></div>}
  </details>;
}

function TalentProfileEditor({ user, updateMyProfile, uploadFile }) {
  const [form, setForm] = useState(() => ({ ...user, profile: { ...user.profile, workLocations: user.profile?.workLocations || [] }, categories: user.categories || [], gallery: user.gallery || [] }));
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const setProfile = (key, value) => setForm((prev) => ({ ...prev, profile: { ...prev.profile, [key]: value } }));
  const toggleCategory = (category) => set('categories', form.categories.includes(category) ? form.categories.filter((item) => item !== category) : [...form.categories, category]);
  const uploadMain = async (event) => { const file = event.target.files?.[0]; if (!file) return; try { set('image', await uploadFile(file)); setError(''); } catch (err) { setError(err.message); } };
  const uploadGallery = async (event) => {
    const files = [...(event.target.files || [])];
    try { const images = await Promise.all(files.map(uploadFile)); set('gallery', [...form.gallery, ...images]); setError(''); }
    catch (err) { setError(err.message); }
    event.target.value = '';
  };
  const uploadGallerySlot = async (event, index) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const image = await uploadFile(file);
      const next = [...form.gallery.slice(0, index), image, ...form.gallery.slice(index + 1)];
      set('gallery', next.slice(0, 3));
      setError('');
    } catch (err) { setError(err.message); }
    event.target.value = '';
  };
  const usesFourPhotoSet = form.categories.some((category) => /model|actor|creator/i.test(category));
  const save = async (event) => { event.preventDefault(); try { await updateMyProfile({ name: form.name, profile: form.profile, categories: form.categories, location: form.location, image: form.image, gallery: usesFourPhotoSet ? form.gallery.slice(0, 3) : form.gallery }); setNotice('Profile saved. Your account categories and personal contact details remain team-managed.'); setError(''); } catch (err) { setError(err.message); } };

  return <form className="account-form" onSubmit={save}>
    <div className="account-section-heading"><div><span className="eyebrow">YOUR PUBLIC PROFILE</span><h2>Profile details</h2></div><span className="account-lock"><LockKeyhole size={15} /> Team managed fields are read only</span></div>
    <div className="account-form-grid">
      <label className="account-field">Full name<input value={form.name} onChange={(e) => set('name', e.target.value)} required /></label>
      <label className="account-field">Email address<input value={user.email} readOnly /><small>Private · only visible to Aurvee team</small></label>
      <label className="account-field">Phone number<input value={form.profile.phone || ''} onChange={(e) => setProfile('phone', e.target.value)} placeholder="Private contact number" /><small>Private · only visible to Aurvee team</small></label>
      <label className="account-field">Age<input type="number" min="18" value={form.profile.age || ''} onChange={(e) => setProfile('age', e.target.value)} /></label>
      <label className="account-field">Based in<input value={form.location || ''} onChange={(e) => set('location', e.target.value)} placeholder="City" /></label>
      <label className="account-field">Willing to work in<input value={(form.profile.workLocations || []).join(', ')} onChange={(e) => setProfile('workLocations', e.target.value.split(',').map((x) => x.trim()).filter(Boolean))} placeholder="Mumbai, Bengaluru, Hyderabad" /></label>
      <label className="account-field">Skin tone<input value={form.profile.skinTone || ''} onChange={(e) => setProfile('skinTone', e.target.value)} placeholder="Optional, where relevant" /></label>
      <label className="account-field">Height / role details<input value={form.profile.height || ''} onChange={(e) => setProfile('height', e.target.value)} placeholder="Height, camera setup, or specialty" /></label>
      <label className="account-field">Languages<input value={form.profile.languages || ''} onChange={(e) => setProfile('languages', e.target.value)} placeholder="Languages spoken" /></label>
      <label className="account-field">Experience<input value={form.profile.experience || ''} onChange={(e) => setProfile('experience', e.target.value)} placeholder="Years or selected credits" /></label>
    </div>
    <div className="account-field account-categories"><span className="account-label">Approved categories <span className="account-lock"><LockKeyhole size={13} /> Contact the team to change</span></span><div className="account-chip-list">{(user.categories || []).map((category) => <span className="account-chip" key={category}>{category}</span>)}</div></div>
    <label className="account-field">Short bio<textarea rows="4" value={form.profile.bio || ''} onChange={(e) => setProfile('bio', e.target.value)} placeholder="A short professional introduction" /></label>
    {usesFourPhotoSet ? <div className="account-four-photo-grid">
      <div className="account-upload-block"><span className="account-label">Headshot · main profile photo</span><label className="account-upload-box">{form.image ? <img src={form.image} alt="Headshot preview" /> : <><ImagePlus size={24} /><span>Choose headshot</span></>}<input type="file" accept="image/*" onChange={uploadMain} /></label></div>
      {['Side profile', 'Mid-length photo', 'Full-body photo'].map((label, index) => <div className="account-upload-block" key={label}><span className="account-label">{label}</span><label className="account-upload-box">{form.gallery[index] ? <img src={form.gallery[index]} alt={`${label} preview`} /> : <><ImagePlus size={24} /><span>Choose photo</span></>}<input type="file" accept="image/*" disabled={index > form.gallery.length} onChange={(event) => uploadGallerySlot(event, index)} /></label><small>{form.gallery[index] ? 'Upload to replace this photo' : index > form.gallery.length ? 'Add the previous photo first' : 'Choose a photo'}</small></div>)}
    </div> : <div className="account-upload-grid">
      <div className="account-upload-block"><span className="account-label">Main profile photo</span><label className="account-upload-box">{form.image ? <img src={form.image} alt="Profile preview" /> : <><ImagePlus size={24} /><span>Choose main photo</span></>}<input type="file" accept="image/*" onChange={uploadMain} /></label><small>Any image dimensions · maximum 100 MB</small></div>
      <div className="account-upload-block"><span className="account-label">Work photos <small>({form.gallery.length})</small></span><label className="account-upload-box account-upload-add"><ImagePlus size={22} /><span>Add work photos</span><input type="file" accept="image/*" multiple onChange={uploadGallery} /></label><small>Images up to 100 MB each</small><div className="account-gallery-previews">{form.gallery.map((image, index) => <div key={`${index}-${image.slice(0, 20)}`}><img src={image} alt={`Work sample ${index + 1}`} /><button type="button" onClick={() => set('gallery', form.gallery.filter((_, i) => i !== index))} aria-label={`Remove work photo ${index + 1}`}><Trash2 size={14} /></button></div>)}</div></div>
    </div>}
    {error && <p className="account-error" role="alert">{error}</p>}{notice && <p className="account-success" role="status">{notice}</p>}
    <button className="account-primary-button" type="submit">Save profile <ArrowUpRight size={17} /></button>
  </form>;
}

function TeamWorkspace({ user, users, createUser, removeUser, updateUser, siteContent, updateSiteContent, services, updateServices, portfolio, updatePortfolio, divisions, updateDivisions, categories, updateCategories, blogPosts, updateBlogPosts, loadRequests, updateRequestStatus, uploadFile }) {
  const [tab, setTab] = useState(() => user.role === 'admin' ? 'applications' : (getManagerPermissions(user)[0] || 'talent'));
  const [draft, setDraft] = useState(blankTalent);
  const [editingTalent, setEditingTalent] = useState(null);
  const [editingManager, setEditingManager] = useState(null);
  const [message, setMessage] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [actionError, setActionError] = useState('');
  const [resetTarget, setResetTarget] = useState(null);
  const [temporaryPassword, setTemporaryPassword] = useState('');
  const [temporaryPasswordConfirm, setTemporaryPasswordConfirm] = useState('');
  const [resetConfirmation, setResetConfirmation] = useState(null);
  const [requests, setRequests] = useState([]);
  const [requestsLoading, setRequestsLoading] = useState(false);
  const isAdmin = user.role === 'admin';
  const visibleManagerPermissions = isAdmin ? legacyManagerPermissions : getManagerPermissions(user);
  const canAccessTab = (tabKey) => isAdmin || visibleManagerPermissions.includes(tabKey);
  const visibleDashboardTabs = managerPermissionOptions.filter(([key]) => canAccessTab(key));
  useEffect(() => {
    if (tab !== 'requests') return;
    setRequestsLoading(true);
    loadRequests().then(setRequests).catch((error) => setActionError(error.message)).finally(() => setRequestsLoading(false));
  }, [tab, loadRequests]);
  const changeRequestStatus = async (id, status) => {
    try { await updateRequestStatus(id, status); setRequests((items) => items.map((item) => item.id === id ? { ...item, status } : item)); }
    catch (error) { setActionError(error.message); }
  };
  const listedTalent = users.filter((item) => item.role === 'talent');
  const pendingTalent = listedTalent.filter((item) => !item.active);
  const approveTalent = async (person) => {
    try { const updated = await updateUser(person.id, { active: true }); setMessage(updated.notificationSent ? `${person.name}'s account is approved and the update was sent.` : `${person.name}'s account is approved, but no update was sent. Check SMTP, and check WhatsApp Business settings if they opted in.`); setActionError(''); }
    catch (error) { setActionError(error.message); }
  };
  const teamManagers = users.filter((item) => item.role === 'manager');
  const createTalent = async (event) => {
    event.preventDefault();
    try { await createUser({ ...draft, role: 'talent', profile: { ...draft.profile } }); setDraft(blankTalent); setMessage('Talent account created. Share the password you set with the account holder.'); }
    catch (error) { setMessage(error.message); }
  };
  const uploadTalentImage = async (event, onUploaded) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try { onUploaded(await uploadFile(file)); setActionError(''); }
    catch (error) { setActionError(error.message); }
    finally { event.target.value = ''; }
  };
  const deleteAccount = async (person) => {
    const action = person.role === 'talent' && !person.active ? 'Decline and remove' : 'Remove';
    if (!window.confirm(`${action} ${person.name}'s account?`)) return;
    try { await removeUser(person.id); setActionError(''); }
    catch (error) { setActionError(error.message); }
  };
  const saveTalentEdit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const person = editingTalent;
    try {
      await updateUser(person.id, { name: form.get('name'), email: form.get('email'), location: form.get('location'), categories: form.getAll('categories'), image: person.image, profile: { ...person.profile, bio: form.get('bio'), landingPageFeatured: form.get('landingPageFeatured') === 'on' } });
      setEditingTalent(null); setMessage('Talent profile updated.'); setActionError('');
    } catch (error) { setActionError(error.message); }
  };
  const resetPassword = async (event) => {
    event.preventDefault();
    if (temporaryPassword.length < 8) { setActionError('Temporary password must contain at least 8 characters.'); return; }
    if (temporaryPassword !== temporaryPasswordConfirm) { setActionError('Temporary passwords do not match.'); return; }
    try {
      await updateUser(resetTarget.id, { password: temporaryPassword });
      setMessage(`Temporary password set for ${resetTarget.name}. They must choose a new password at next sign-in.`);
      setResetConfirmation({ name: resetTarget.name, password: temporaryPassword });
      setResetTarget(null); setTemporaryPassword(''); setTemporaryPasswordConfirm(''); setActionError('');
    } catch (error) { setActionError(error.message); }
  };
  const startPasswordReset = (person) => { setResetTarget(person); setActionError(''); setTemporaryPassword(''); setTemporaryPasswordConfirm(''); setResetConfirmation(null); };
  const createManager = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const managerPermissions = data.getAll('managerPermissions');
    if (!managerPermissions.length) { setActionError('Select at least one dashboard section for the manager.'); return; }
    try { await createUser({ role: 'manager', name: data.get('managerName'), email: data.get('managerEmail'), password: data.get('managerPassword'), managerPermissions, categories: [], location: '', profile: {} }); form.reset(); setActionError(''); setMessage('Manager account created.'); }
    catch (error) { setMessage(error.message); }
  };
  const saveManagerPermissions = async (event) => {
    event.preventDefault();
    const permissions = new FormData(event.currentTarget).getAll('managerPermissions');
    try { await updateUser(editingManager.id, { managerPermissions: permissions }); setEditingManager(null); setActionError(''); setMessage(`Dashboard access updated for ${editingManager.name}.`); }
    catch (error) { setActionError(error.message); }
  };
  return <>
    <div className="account-tabs" role="tablist" aria-label="Management sections">
      {canAccessTab('talent') && <button className={tab === 'talent' ? 'active' : ''} onClick={() => setTab('talent')}><Users size={16} /> Talent</button>}
      {canAccessTab('applications') && <button className={tab === 'applications' ? 'active' : ''} onClick={() => setTab('applications')}><ClipboardCheck size={16} /> Applications <span className="account-tab-count">{pendingTalent.length}</span></button>}
      {isAdmin && <button className={tab === 'managers' ? 'active' : ''} onClick={() => setTab('managers')}><ShieldCheck size={16} /> Managers</button>}
      {canAccessTab('site') && <button className={tab === 'site' ? 'active' : ''} onClick={() => setTab('site')}><Globe2 size={16} /> Website content</button>}
      {canAccessTab('services') && <button className={tab === 'services' ? 'active' : ''} onClick={() => setTab('services')}>Services</button>}
      {canAccessTab('portfolio') && <button className={tab === 'portfolio' ? 'active' : ''} onClick={() => setTab('portfolio')}>Portfolio</button>}
      {canAccessTab('divisions') && <button className={tab === 'divisions' ? 'active' : ''} onClick={() => setTab('divisions')}>Divisions</button>}
      {canAccessTab('blog') && <button className={tab === 'blog' ? 'active' : ''} onClick={() => setTab('blog')}>Blogs</button>}
      {canAccessTab('requests') && <button className={tab === 'requests' ? 'active' : ''} onClick={() => setTab('requests')}>Inquiries</button>}
    </div>
    {!isAdmin && visibleDashboardTabs.length === 0 && <section className="account-panel"><h2>No dashboard sections assigned</h2><p>Ask an administrator to grant access to the sections you need.</p></section>}
    {canAccessTab('talent') && tab === 'talent' && <div className="account-management-grid">
      <div className="account-panel"><div className="account-section-heading"><div><span className="eyebrow">ROSTER</span><h2>Talent accounts</h2></div><span className="account-count">{listedTalent.length}</span></div>
        <div className="account-user-list">{listedTalent.filter((item) => item.active).map((person) => <article className="account-user-row" key={person.id}><div className="account-avatar">{person.image ? <img src={person.image} alt="" /> : <UserRound size={18} />}</div><div className="account-user-info"><strong>{person.name}</strong><span>{(person.categories || []).join(' · ') || 'No categories'} · {person.location || 'Location not set'} · {person.email} · {person.profile?.phone || 'No phone number'}</span></div><button type="button" onClick={() => startPasswordReset(person)} aria-label={`Reset ${person.name}'s password`}><KeyRound size={16} /></button><button type="button" onClick={() => setEditingTalent(person)} aria-label={`Edit ${person.name}`}><Pencil size={16} /></button><button type="button" onClick={() => deleteAccount(person)} aria-label={`Remove ${person.name}`}><Trash2 size={16} /></button></article>)}</div>
        {resetTarget?.role === 'talent' && <form className="account-staff-edit" onSubmit={resetPassword}><div className="account-section-heading"><strong>Reset password · {resetTarget.name}</strong><button type="button" onClick={() => setResetTarget(null)} aria-label="Close password reset"><X size={18} /></button></div><p>They must set a new password after their next sign-in.</p><label className="account-field">Temporary password<input type="password" autoComplete="new-password" value={temporaryPassword} onChange={(event) => setTemporaryPassword(event.target.value)} minLength="8" required /></label><label className="account-field">Confirm temporary password<input type="password" autoComplete="new-password" value={temporaryPasswordConfirm} onChange={(event) => setTemporaryPasswordConfirm(event.target.value)} minLength="8" required /></label><button className="account-primary-button" type="submit">Set temporary password <KeyRound size={16} /></button></form>}
        {editingTalent && <form className="account-staff-edit" onSubmit={saveTalentEdit}><div className="account-section-heading"><strong>Edit talent profile</strong><button type="button" onClick={() => setEditingTalent(null)} aria-label="Close edit form"><X size={18} /></button></div><label className="account-field">Full name<input name="name" defaultValue={editingTalent.name} required /></label><label className="account-field">Email<input name="email" type="email" defaultValue={editingTalent.email} required /></label><label className="account-field">Based in<input name="location" defaultValue={editingTalent.location} /></label><div className="account-upload-block"><span className="account-label">Main profile photo</span>{editingTalent.image && <img className="talent-admin-image-preview" src={editingTalent.image} alt="Talent main photo preview" />}<label className="account-field">Upload or replace photo<input type="file" accept="image/*" onChange={(event) => uploadTalentImage(event, (image) => setEditingTalent((current) => ({ ...current, image })))} /></label></div><fieldset className="account-category-picker"><legend>Approved categories</legend>{categories.map((category) => <label key={category}><input name="categories" type="checkbox" value={category} defaultChecked={(editingTalent.categories || []).includes(category)} />{category}</label>)}</fieldset><label className="account-field">Public bio<textarea name="bio" rows="3" defaultValue={editingTalent.profile?.bio || ''} /></label><label className="account-category-picker"><input type="checkbox" name="landingPageFeatured" defaultChecked={Boolean(editingTalent.profile?.landingPageFeatured)} /> Feature this talent on the landing page</label><button className="account-primary-button" type="submit">Save profile <ArrowUpRight size={17} /></button></form>}
      </div>
      <form className="account-panel account-form" onSubmit={createTalent}><span className="eyebrow">NEW ROSTER PROFILE</span><h2>Create talent account</h2>
        <label className="account-field">Full name<input required value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label>
        <label className="account-field">Email<input type="email" required value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} /></label>
        <label className="account-field">Temporary password<input type="password" autoComplete="new-password" minLength="8" required value={draft.password} onChange={(e) => setDraft({ ...draft, password: e.target.value })} /><small>They will be asked to choose a new password at first sign-in.</small></label>
        <label className="account-field">Based in<input value={draft.location} onChange={(e) => setDraft({ ...draft, location: e.target.value })} /></label>
        <label className="account-field">Main profile photo<input type="file" accept="image/*" onChange={(event) => uploadTalentImage(event, (image) => setDraft((current) => ({ ...current, image })))} /></label>{draft.image && <img className="talent-admin-image-preview" src={draft.image} alt="Talent photo preview" />}
        <fieldset className="account-category-picker"><legend>Assign categories</legend>{categories.map((category) => <label key={category}><input type="checkbox" checked={draft.categories.includes(category)} onChange={() => setDraft({ ...draft, categories: draft.categories.includes(category) ? draft.categories.filter((x) => x !== category) : [...draft.categories, category] })} />{category}</label>)}</fieldset>
        <button className="account-primary-button" type="submit">Create talent account <ArrowUpRight size={17} /></button>
      </form>
      <section className="account-panel account-category-admin"><h2>Talent categories</h2><p>Categories appear in profile assignment and public directory filters.</p><div className="account-category-picker">{categories.map((category) => <span className="account-chip" key={category}>{category}<button type="button" aria-label={`Remove ${category}`} onClick={() => updateCategories(categories.filter((item) => item !== category)).catch((error) => setActionError(error.message))}>×</button></span>)}</div><form onSubmit={(event) => { event.preventDefault(); const name = newCategory.trim(); if (name && !categories.some((item) => item.toLowerCase() === name.toLowerCase())) updateCategories([...categories, name]).then(() => setNewCategory('')).catch((error) => setActionError(error.message)); }}><label className="account-field">Add category<input value={newCategory} onChange={(event) => setNewCategory(event.target.value)} /></label><button className="account-primary-button" type="submit">Add category</button></form></section>
    </div>}
    {canAccessTab('applications') && tab === 'applications' && <section className="account-panel account-applications-panel"><div className="account-section-heading"><div><span className="eyebrow">TALENT ROSTER</span><h2>Applications awaiting review</h2><p>Review application details and submitted photos. Approve applicants to publish their profiles, or decline to remove an application.</p></div><span className="account-count">{pendingTalent.length}</span></div>
      {pendingTalent.length === 0 ? <div className="account-applications-empty"><ClipboardCheck size={22} /><div><strong>No applications awaiting review</strong><p>New talent registrations will appear here after they submit the form.</p></div></div> : <div className="account-pending-applications">{pendingTalent.map((person) => <article className="account-pending-application" key={`pending-${person.id}`}><div className="account-user-row"><div className="account-avatar">{person.image ? <img src={person.image} alt="" /> : <UserRound size={18} />}</div><div className="account-user-info"><strong>{person.name}</strong><span>{(person.categories || []).join(' · ')} · {person.email} · {person.profile?.phone || 'WhatsApp not provided'} · {person.location || 'Location not set'}</span></div><button className="account-approve-button" type="button" onClick={() => approveTalent(person)}>Approve</button><button className="account-decline-button" type="button" onClick={() => deleteAccount(person)}>Decline</button></div><ApplicationDetails person={person} /></article>)}</div>}
    </section>}
    {tab === 'managers' && isAdmin && <div className="account-management-grid"><div className="account-panel"><span className="eyebrow">TEAM</span><h2>Managers</h2><div className="account-user-list">{teamManagers.map((manager) => <article className="account-user-row" key={manager.id}><div className="account-avatar"><ShieldCheck size={18} /></div><div className="account-user-info"><strong>{manager.name}</strong><span>{manager.email}</span></div><button type="button" onClick={() => setEditingManager(manager)} aria-label={`Edit ${manager.name} dashboard access`}><Pencil size={16} /></button><button type="button" onClick={() => startPasswordReset(manager)} aria-label={`Reset ${manager.name}'s password`}><KeyRound size={16} /></button><button type="button" onClick={() => deleteAccount(manager)} aria-label={`Remove ${manager.name}`}><Trash2 size={16} /></button></article>)}</div>{resetTarget?.role === 'manager' && <form className="account-staff-edit" onSubmit={resetPassword}><div className="account-section-heading"><strong>Reset password · {resetTarget.name}</strong><button type="button" onClick={() => setResetTarget(null)} aria-label="Close password reset"><X size={18} /></button></div><p>They must set a new password after their next sign-in.</p><label className="account-field">Temporary password<input type="password" autoComplete="new-password" value={temporaryPassword} onChange={(event) => setTemporaryPassword(event.target.value)} minLength="8" required /></label><label className="account-field">Confirm temporary password<input type="password" autoComplete="new-password" value={temporaryPasswordConfirm} onChange={(event) => setTemporaryPasswordConfirm(event.target.value)} minLength="8" required /></label><button className="account-primary-button" type="submit">Set temporary password <KeyRound size={16} /></button></form>}{editingManager && <form className="account-staff-edit" onSubmit={saveManagerPermissions}><div className="account-section-heading"><strong>Dashboard access · {editingManager.name}</strong><button type="button" onClick={() => setEditingManager(null)} aria-label="Close access editor"><X size={18} /></button></div><fieldset className="account-category-picker"><legend>Allowed sections</legend>{managerPermissionOptions.map(([key, label]) => <label key={key}><input type="checkbox" name="managerPermissions" value={key} defaultChecked={getManagerPermissions(editingManager).includes(key)} />{label}</label>)}</fieldset><button className="account-primary-button" type="submit">Save access</button></form>}</div><form className="account-panel account-form" onSubmit={createManager}><span className="eyebrow">ADMIN ONLY</span><h2>Create manager</h2><label className="account-field">Full name<input name="managerName" required /></label><label className="account-field">Email<input name="managerEmail" type="email" required /></label><label className="account-field">Temporary password<input name="managerPassword" type="password" autoComplete="new-password" minLength="8" required /><small>They will be asked to choose a new password at first sign-in.</small></label><fieldset className="account-category-picker"><legend>Dashboard sections</legend>{managerPermissionOptions.map(([key, label]) => <label key={key}><input type="checkbox" name="managerPermissions" value={key} />{label}</label>)}</fieldset><button className="account-primary-button" type="submit">Create manager <ArrowUpRight size={17} /></button></form></div>}
    {canAccessTab('site') && tab === 'site' && <form className="account-panel account-form account-site-editor" onSubmit={async (event) => { event.preventDefault(); const data = new FormData(event.currentTarget); try { await updateSiteContent({ companyName: data.get('companyName'), headline: data.get('headline'), infoEmail: data.get('infoEmail'), contactEmail: data.get('contactEmail'), helloEmail: data.get('helloEmail'), contactPhone: data.get('contactPhone'), whatsappNumber: data.get('whatsappNumber'), studioAddress: data.get('studioAddress'), productionOfficeAddress: data.get('productionOfficeAddress'), businessHours: data.get('businessHours'), whatsappLink: data.get('whatsappLink'), bookTalentLink: data.get('bookTalentLink'), reachOutLink: data.get('reachOutLink'), shoveButtonLink: data.get('shoveButtonLink'), instagram: data.get('instagram'), linkedin: data.get('linkedin'), youtube: data.get('youtube'), behance: data.get('behance'), x: data.get('x'), threads: data.get('threads'), facebook: data.get('facebook') }); setMessage('Website details saved.'); } catch (error) { setMessage(error.message); } }}><span className="eyebrow">PUBLIC WEBSITE · ADMIN & MANAGER</span><div className="account-site-grid"><section><h2>Company and contact details</h2><label className="account-field">Company name<input name="companyName" defaultValue={siteContent.companyName || 'AURVEE GROUP'} /></label><label className="account-field">Info email<input name="infoEmail" type="email" defaultValue={siteContent.infoEmail || ''} /></label><label className="account-field">Support email<input name="contactEmail" type="email" defaultValue={siteContent.contactEmail || companyDetails.email} /></label><label className="account-field">Hello email<input name="helloEmail" type="email" defaultValue={siteContent.helloEmail || ''} /></label><label className="account-field">Company phone<input name="contactPhone" type="tel" defaultValue={siteContent.contactPhone || companyDetails.phone} /></label><label className="account-field">WhatsApp number<input name="whatsappNumber" type="tel" defaultValue={siteContent.whatsappNumber || companyDetails.whatsapp} /></label><label className="account-field">Studio address<input name="studioAddress" defaultValue={siteContent.studioAddress || 'Mumbai'} /></label><label className="account-field">Production office address<input name="productionOfficeAddress" defaultValue={siteContent.productionOfficeAddress || 'Hyderabad / Bengaluru'} /></label><label className="account-field">Business hours<input name="businessHours" defaultValue={siteContent.businessHours || companyDetails.hours} /></label><label className="account-field">Hero supporting line<input name="headline" defaultValue={siteContent.headline || ''} /></label><label className="account-field">WhatsApp button link<input name="whatsappLink" type="url" inputMode="url" placeholder="https://wa.me/919876543210" defaultValue={siteContent.whatsappLink || ''} /></label><label className="account-field">Book talent destination<input name="bookTalentLink" defaultValue={siteContent.bookTalentLink || '/talent'} /></label><label className="account-field">Reach out destination<input name="reachOutLink" defaultValue={siteContent.reachOutLink || '/contact'} /></label><label className="account-field">Shove logo button website URL<input name="shoveButtonLink" type="url" defaultValue={siteContent.shoveButtonLink || ''} /></label></section><section><h2>Social links</h2>{[['instagram','Instagram'],['linkedin','LinkedIn'],['youtube','YouTube'],['behance','Behance'],['x','X'],['threads','Threads'],['facebook','Facebook']].map(([key,label]) => <label className="account-field" key={key}>{label} URL<input type="url" name={key} defaultValue={siteContent[key] || companyDetails[key]} placeholder="https://" /></label>)}</section></div><button className="account-primary-button" type="submit">Save website details <ArrowUpRight size={17} /></button></form>}
    {canAccessTab('services') && tab === 'services' && <ServiceEditor services={services} updateServices={updateServices} onSaved={() => setMessage('Service directory saved.')} />}
    {canAccessTab('portfolio') && tab === 'portfolio' && <PortfolioEditor portfolio={portfolio} divisions={divisions} updatePortfolio={updatePortfolio} uploadFile={uploadFile} onSaved={() => setMessage('Portfolio saved.')} />}
    {canAccessTab('divisions') && tab === 'divisions' && <DivisionEditor divisions={divisions} updateDivisions={updateDivisions} uploadFile={uploadFile} onSaved={() => setMessage('Divisions saved.')} />}
    {canAccessTab('blog') && tab === 'blog' && <BlogEditor posts={blogPosts} updatePosts={updateBlogPosts} uploadFile={uploadFile} onSaved={() => setMessage('Blog updated.')} />}
    {canAccessTab('requests') && tab === 'requests' && <section className="account-panel account-cms-panel"><div className="account-section-heading"><div><span className="eyebrow">CLIENT CONTACT</span><h2>Inquiries and bookings</h2></div><span className="account-count">{requests.length}</span></div>
      {requestsLoading && <p>Loading requests…</p>}{!requestsLoading && requests.length === 0 && <p>No inquiries or bookings yet.</p>}
      <div className="account-request-list">{requests.map((request) => <article className="account-cms-section account-request-card" key={request.id}>
        <div className="account-section-heading"><div><span className="eyebrow">{request.type} · {new Date(`${request.createdAt}Z`).toLocaleString()}</span><h3>{request.name}{request.talent ? ` · ${request.talent}` : ''}</h3></div><select aria-label={`Update status for ${request.name}'s request`} value={request.status} onChange={(event) => changeRequestStatus(request.id, event.target.value)}><option value="new">New</option><option value="contacted">Contacted</option><option value="closed">Closed</option></select></div>
        <div className="account-request-contact"><a href={`mailto:${request.email}`}>{request.email}</a><a href={`https://wa.me/${request.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer">WhatsApp {request.whatsapp}</a></div><p>{request.message}</p>
      </article>)}</div>
    </section>}
    {message && <p className={message.includes('Could not') || message.includes('already') ? 'account-error' : 'account-success'} role="status">{message}</p>}
    {actionError && <p className="account-error" role="alert">{actionError}</p>}
    {resetConfirmation && <div className="account-success account-reset-confirmation" role="status"><strong>Share this temporary password with {resetConfirmation.name}:</strong><code>{resetConfirmation.password}</code><button type="button" onClick={() => setResetConfirmation(null)}>Dismiss</button></div>}
  </>;
}

export default function Account() {
  const { currentUser, users, logout, updateUser, updateMyProfile, uploadFile, createUser, removeUser, siteContent, updateSiteContent, services, updateServices, portfolio, updatePortfolio, divisions, updateDivisions, categories, updateCategories, blogPosts, updateBlogPosts, loadRequests, updateRequestStatus } = useAuth();
  if (!currentUser) return <Navigate to="/" replace />;
  const roleTitle = useMemo(() => ({ admin: 'Administrator', manager: 'Manager', talent: 'Talent' }[currentUser.role]), [currentUser.role]);
  return <main className="account-page"><div className="account-hero"><div><span className="eyebrow">AURVEE ACCOUNT / {roleTitle}</span><h1>Welcome, <span className="editorial-italic">{currentUser.name.split(' ')[0]}.</span></h1><p>{currentUser.role === 'talent' ? 'Review your profile and keep your work current.' : 'Manage the roster and your Aurvee workspace.'}</p></div><button className="account-logout" onClick={logout}>Sign out</button></div>
    <div className="account-dashboard">
      {currentUser.role === 'talent' ? <TalentProfileEditor user={currentUser} updateMyProfile={updateMyProfile} uploadFile={uploadFile} /> : <TeamWorkspace user={currentUser} users={users} createUser={createUser} removeUser={removeUser} updateUser={updateUser} siteContent={siteContent} updateSiteContent={updateSiteContent} services={services} updateServices={updateServices} portfolio={portfolio} updatePortfolio={updatePortfolio} divisions={divisions} updateDivisions={updateDivisions} categories={categories} updateCategories={updateCategories} blogPosts={blogPosts} updateBlogPosts={updateBlogPosts} loadRequests={loadRequests} updateRequestStatus={updateRequestStatus} uploadFile={uploadFile} />}
      <div className="account-footnote">Workspace changes are stored on the connected server. <Link to="/talent">View public talent directory <ArrowUpRight size={14} /></Link></div>
    </div>
  </main>;
}
