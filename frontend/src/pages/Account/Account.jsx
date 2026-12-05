import React, { useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ArrowUpRight, ImagePlus, ShieldCheck, Users, UserRound, Globe2, Trash2, LockKeyhole, Pencil, X, KeyRound } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { companyDetails } from '../../config/company';
import './Account.css';
import { ServiceEditor, PortfolioEditor, DivisionEditor } from './ContentEditors';

const blankTalent = { name: '', email: '', password: '', categories: [], location: '', profile: { age: '', bio: '', workLocations: [], skinTone: '', height: '', experience: '', languages: '' }, image: '', gallery: [] };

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
  const save = async (event) => { event.preventDefault(); try { await updateMyProfile({ name: form.name, profile: form.profile, categories: form.categories, location: form.location, image: form.image, gallery: form.gallery }); setNotice('Profile saved. Your account categories and personal contact details remain team-managed.'); setError(''); } catch (err) { setError(err.message); } };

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
    <div className="account-upload-grid">
      <div className="account-upload-block"><span className="account-label">Main profile photo</span><label className="account-upload-box">{form.image ? <img src={form.image} alt="Profile preview" /> : <><ImagePlus size={24} /><span>Choose main photo</span></>}<input type="file" accept="image/*" onChange={uploadMain} /></label><small>Any image dimensions · maximum 100 MB</small></div>
      <div className="account-upload-block"><span className="account-label">Work photos <small>({form.gallery.length})</small></span><label className="account-upload-box account-upload-add"><ImagePlus size={22} /><span>Add work photos</span><input type="file" accept="image/*" multiple onChange={uploadGallery} /></label><small>Images up to 100 MB each</small><div className="account-gallery-previews">{form.gallery.map((image, index) => <div key={`${index}-${image.slice(0, 20)}`}><img src={image} alt={`Work sample ${index + 1}`} /><button type="button" onClick={() => set('gallery', form.gallery.filter((_, i) => i !== index))} aria-label={`Remove work photo ${index + 1}`}><Trash2 size={14} /></button></div>)}</div></div>
    </div>
    {error && <p className="account-error" role="alert">{error}</p>}{notice && <p className="account-success" role="status">{notice}</p>}
    <button className="account-primary-button" type="submit">Save profile <ArrowUpRight size={17} /></button>
  </form>;
}

function TeamWorkspace({ user, users, createUser, removeUser, updateUser, siteContent, updateSiteContent, services, updateServices, portfolio, updatePortfolio, divisions, updateDivisions, categories, updateCategories, uploadFile }) {
  const [tab, setTab] = useState('talent');
  const [draft, setDraft] = useState(blankTalent);
  const [editingTalent, setEditingTalent] = useState(null);
  const [message, setMessage] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [actionError, setActionError] = useState('');
  const [resetTarget, setResetTarget] = useState(null);
  const [temporaryPassword, setTemporaryPassword] = useState('');
  const [temporaryPasswordConfirm, setTemporaryPasswordConfirm] = useState('');
  const [resetConfirmation, setResetConfirmation] = useState(null);
  const isAdmin = user.role === 'admin';
  const listedTalent = users.filter((item) => item.role === 'talent');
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
    if (!window.confirm(`Remove ${person.name}'s account?`)) return;
    try { await removeUser(person.id); setActionError(''); }
    catch (error) { setActionError(error.message); }
  };
  const saveTalentEdit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const person = editingTalent;
    try {
      await updateUser(person.id, { name: form.get('name'), email: form.get('email'), location: form.get('location'), categories: form.getAll('categories'), image: person.image, profile: { ...person.profile, bio: form.get('bio') } });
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
    try { await createUser({ role: 'manager', name: data.get('managerName'), email: data.get('managerEmail'), password: data.get('managerPassword'), categories: [], location: '', profile: {} }); form.reset(); setMessage('Manager account created.'); }
    catch (error) { setMessage(error.message); }
  };
  return <>
    <div className="account-tabs" role="tablist" aria-label="Management sections">
      <button className={tab === 'talent' ? 'active' : ''} onClick={() => setTab('talent')}><Users size={16} /> Talent</button>
      {isAdmin && <button className={tab === 'managers' ? 'active' : ''} onClick={() => setTab('managers')}><ShieldCheck size={16} /> Managers</button>}
      <button className={tab === 'site' ? 'active' : ''} onClick={() => setTab('site')}><Globe2 size={16} /> Website content</button>
      <button className={tab === 'services' ? 'active' : ''} onClick={() => setTab('services')}>Services</button>
      <button className={tab === 'portfolio' ? 'active' : ''} onClick={() => setTab('portfolio')}>Portfolio</button>
      <button className={tab === 'divisions' ? 'active' : ''} onClick={() => setTab('divisions')}>Divisions</button>
    </div>
    {tab === 'talent' && <div className="account-management-grid">
      <div className="account-panel"><div className="account-section-heading"><div><span className="eyebrow">ROSTER</span><h2>Talent accounts</h2></div><span className="account-count">{listedTalent.length}</span></div>
        <div className="account-user-list">{listedTalent.map((person) => <article className="account-user-row" key={person.id}><div className="account-avatar">{person.image ? <img src={person.image} alt="" /> : <UserRound size={18} />}</div><div className="account-user-info"><strong>{person.name}</strong><span>{(person.categories || []).join(' · ') || 'No categories'} · {person.location || 'Location not set'}</span></div><button type="button" onClick={() => startPasswordReset(person)} aria-label={`Reset ${person.name}'s password`}><KeyRound size={16} /></button><button type="button" onClick={() => setEditingTalent(person)} aria-label={`Edit ${person.name}`}><Pencil size={16} /></button><button type="button" onClick={() => deleteAccount(person)} aria-label={`Remove ${person.name}`}><Trash2 size={16} /></button></article>)}</div>
        {resetTarget?.role === 'talent' && <form className="account-staff-edit" onSubmit={resetPassword}><div className="account-section-heading"><strong>Reset password · {resetTarget.name}</strong><button type="button" onClick={() => setResetTarget(null)} aria-label="Close password reset"><X size={18} /></button></div><p>They must set a new password after their next sign-in.</p><label className="account-field">Temporary password<input type="password" autoComplete="new-password" value={temporaryPassword} onChange={(event) => setTemporaryPassword(event.target.value)} minLength="8" required /></label><label className="account-field">Confirm temporary password<input type="password" autoComplete="new-password" value={temporaryPasswordConfirm} onChange={(event) => setTemporaryPasswordConfirm(event.target.value)} minLength="8" required /></label><button className="account-primary-button" type="submit">Set temporary password <KeyRound size={16} /></button></form>}
        {editingTalent && <form className="account-staff-edit" onSubmit={saveTalentEdit}><div className="account-section-heading"><strong>Edit talent profile</strong><button type="button" onClick={() => setEditingTalent(null)} aria-label="Close edit form"><X size={18} /></button></div><label className="account-field">Full name<input name="name" defaultValue={editingTalent.name} required /></label><label className="account-field">Email<input name="email" type="email" defaultValue={editingTalent.email} required /></label><label className="account-field">Based in<input name="location" defaultValue={editingTalent.location} /></label><div className="account-upload-block"><span className="account-label">Main profile photo</span>{editingTalent.image && <img className="talent-admin-image-preview" src={editingTalent.image} alt="Talent main photo preview" />}<label className="account-field">Upload or replace photo<input type="file" accept="image/*" onChange={(event) => uploadTalentImage(event, (image) => setEditingTalent((current) => ({ ...current, image })))} /></label></div><fieldset className="account-category-picker"><legend>Approved categories</legend>{categories.map((category) => <label key={category}><input name="categories" type="checkbox" value={category} defaultChecked={(editingTalent.categories || []).includes(category)} />{category}</label>)}</fieldset><label className="account-field">Public bio<textarea name="bio" rows="3" defaultValue={editingTalent.profile?.bio || ''} /></label><button className="account-primary-button" type="submit">Save profile <ArrowUpRight size={17} /></button></form>}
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
    {tab === 'managers' && isAdmin && <div className="account-management-grid"><div className="account-panel"><span className="eyebrow">TEAM</span><h2>Managers</h2><div className="account-user-list">{teamManagers.map((manager) => <article className="account-user-row" key={manager.id}><div className="account-avatar"><ShieldCheck size={18} /></div><div className="account-user-info"><strong>{manager.name}</strong><span>{manager.email}</span></div><button type="button" onClick={() => startPasswordReset(manager)} aria-label={`Reset ${manager.name}'s password`}><KeyRound size={16} /></button><button type="button" onClick={() => deleteAccount(manager)} aria-label={`Remove ${manager.name}`}><Trash2 size={16} /></button></article>)}</div>{resetTarget?.role === 'manager' && <form className="account-staff-edit" onSubmit={resetPassword}><div className="account-section-heading"><strong>Reset password · {resetTarget.name}</strong><button type="button" onClick={() => setResetTarget(null)} aria-label="Close password reset"><X size={18} /></button></div><p>They must set a new password after their next sign-in.</p><label className="account-field">Temporary password<input type="password" autoComplete="new-password" value={temporaryPassword} onChange={(event) => setTemporaryPassword(event.target.value)} minLength="8" required /></label><label className="account-field">Confirm temporary password<input type="password" autoComplete="new-password" value={temporaryPasswordConfirm} onChange={(event) => setTemporaryPasswordConfirm(event.target.value)} minLength="8" required /></label><button className="account-primary-button" type="submit">Set temporary password <KeyRound size={16} /></button></form>}</div><form className="account-panel account-form" onSubmit={createManager}><span className="eyebrow">ADMIN ONLY</span><h2>Create manager</h2><label className="account-field">Full name<input name="managerName" required /></label><label className="account-field">Email<input name="managerEmail" type="email" required /></label><label className="account-field">Temporary password<input name="managerPassword" type="password" autoComplete="new-password" minLength="8" required /><small>They will be asked to choose a new password at first sign-in.</small></label><button className="account-primary-button" type="submit">Create manager <ArrowUpRight size={17} /></button></form></div>}
    {tab === 'site' && <form className="account-panel account-form account-site-editor" onSubmit={async (event) => { event.preventDefault(); const data = new FormData(event.currentTarget); try { await updateSiteContent({ headline: data.get('headline'), contactEmail: data.get('contactEmail'), bookTalentLink: data.get('bookTalentLink'), reachOutLink: data.get('reachOutLink'), shoveButtonLink: data.get('shoveButtonLink'), instagram: data.get('instagram'), linkedin: data.get('linkedin'), youtube: data.get('youtube'), behance: data.get('behance'), x: data.get('x'), threads: data.get('threads'), facebook: data.get('facebook') }); setMessage('Website details saved.'); } catch (error) { setMessage(error.message); } }}><span className="eyebrow">PUBLIC WEBSITE · ADMIN & MANAGER</span><div className="account-site-grid"><section><h2>Edit key details</h2><label className="account-field">Hero supporting line<input name="headline" defaultValue={siteContent.headline || ''} /></label><label className="account-field">Official contact email<input name="contactEmail" type="email" defaultValue={siteContent.contactEmail || companyDetails.email} /></label><label className="account-field">Book talent destination<input name="bookTalentLink" defaultValue={siteContent.bookTalentLink || '/talent'} /></label><label className="account-field">Reach out destination<input name="reachOutLink" defaultValue={siteContent.reachOutLink || '/contact'} /></label><label className="account-field">Shove logo button website URL<input name="shoveButtonLink" type="text" inputMode="url" autoComplete="url" placeholder="https://www.example.com" defaultValue={siteContent.shoveButtonLink || ''} /><small>Leave blank until the Shove website is ready. This controls the circular logo button on the landing page.</small></label></section><section><h2>Social links</h2>{[['instagram','Instagram'],['linkedin','LinkedIn'],['youtube','YouTube'],['behance','Behance'],['x','X'],['threads','Threads'],['facebook','Facebook']].map(([key,label]) => <label className="account-field" key={key}>{label} URL<input type="url" name={key} defaultValue={siteContent[key] || companyDetails[key]} placeholder="https://" /></label>)}</section></div><button className="account-primary-button" type="submit">Save website details <ArrowUpRight size={17} /></button></form>}
    {tab === 'services' && <ServiceEditor services={services} updateServices={updateServices} onSaved={() => setMessage('Service directory saved.')} />}
    {tab === 'portfolio' && <PortfolioEditor portfolio={portfolio} divisions={divisions} updatePortfolio={updatePortfolio} uploadFile={uploadFile} onSaved={() => setMessage('Portfolio saved.')} />}
    {tab === 'divisions' && <DivisionEditor divisions={divisions} updateDivisions={updateDivisions} uploadFile={uploadFile} onSaved={() => setMessage('Divisions saved.')} />}
    {message && <p className={message.includes('Could not') || message.includes('already') ? 'account-error' : 'account-success'} role="status">{message}</p>}
    {actionError && <p className="account-error" role="alert">{actionError}</p>}
    {resetConfirmation && <div className="account-success account-reset-confirmation" role="status"><strong>Share this temporary password with {resetConfirmation.name}:</strong><code>{resetConfirmation.password}</code><button type="button" onClick={() => setResetConfirmation(null)}>Dismiss</button></div>}
  </>;
}

export default function Account() {
  const { currentUser, users, logout, updateUser, updateMyProfile, uploadFile, createUser, removeUser, siteContent, updateSiteContent, services, updateServices, portfolio, updatePortfolio, divisions, updateDivisions, categories, updateCategories } = useAuth();
  if (!currentUser) return <Navigate to="/" replace />;
  const roleTitle = useMemo(() => ({ admin: 'Administrator', manager: 'Manager', talent: 'Talent' }[currentUser.role]), [currentUser.role]);
  return <main className="account-page"><div className="account-hero"><div><span className="eyebrow">AURVEE ACCOUNT / {roleTitle}</span><h1>Welcome, <span className="editorial-italic">{currentUser.name.split(' ')[0]}.</span></h1><p>{currentUser.role === 'talent' ? 'Review your profile and keep your work current.' : 'Manage the roster and your Aurvee workspace.'}</p></div><button className="account-logout" onClick={logout}>Sign out</button></div>
    <div className="account-dashboard">
      {currentUser.role === 'talent' ? <TalentProfileEditor user={currentUser} updateMyProfile={updateMyProfile} uploadFile={uploadFile} /> : <TeamWorkspace user={currentUser} users={users} createUser={createUser} removeUser={removeUser} updateUser={updateUser} siteContent={siteContent} updateSiteContent={updateSiteContent} services={services} updateServices={updateServices} portfolio={portfolio} updatePortfolio={updatePortfolio} divisions={divisions} updateDivisions={updateDivisions} categories={categories} updateCategories={updateCategories} uploadFile={uploadFile} />}
      <div className="account-footnote">Workspace changes are stored on the connected server. <Link to="/talent">View public talent directory <ArrowUpRight size={14} /></Link></div>
    </div>
  </main>;
}
