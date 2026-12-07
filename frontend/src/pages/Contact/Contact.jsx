import React, { useState } from 'react';
import { ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import SectionHeading from '../../components/common/SectionHeading/SectionHeading';
import { useApi } from '../../auth/AuthContext';
import './Contact.css';

export default function Contact() {
  const [searchParams] = useSearchParams();
  const typeFromUrl = searchParams.get('type');
  const [type, setType] = useState(['booking', 'inquiry', 'project'].includes(typeFromUrl) ? typeFromUrl : 'project');
  const talent = searchParams.get('talent') || '';
  const api = useApi();
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      await api('/api/public/requests', { method: 'POST', body: JSON.stringify({ type, name: form.get('name'), email: form.get('email'), whatsapp: form.get('whatsapp'), talent, message: form.get('message') }) });
      setSubmitted(true); setError('');
    } catch (submitError) { setError(submitError.message); }
    finally { setBusy(false); }
  };
  const title = type === 'booking' ? 'Book talent' : type === 'inquiry' ? 'Talent inquiry' : 'Let’s talk';
  const description = type === 'booking'
    ? `Tell us about your booking${talent ? ` for ${talent}` : ''}. Our team will be in touch.`
    : type === 'inquiry' ? 'Tell us who you are looking for and our team will get back to you.' : 'For projects, collaborations, or anything else, send our team a note.';

  return <main className="contact-page-root">
    <section className="section contact-page-hero">
      <div className="container contact-form-container">
        <SectionHeading eyebrow="Get in touch" title={title} italicWord="with our team." align="left" description={description} />
        {submitted ? <div className="contact-submission-success" role="status"><CheckCircle2 size={24} /><div><h2>Thanks, we’ve received your request.</h2><p>The Aurvee team will reach out using the email or WhatsApp details you provided.</p></div></div> : <form className="contact-request-form" onSubmit={submit}>
          <label className="contact-field">What can we help with?<select value={type} onChange={(event) => setType(event.target.value)}><option value="project">Project inquiry</option><option value="inquiry">Talent inquiry</option><option value="booking">Book talent</option></select></label>
          <div className="contact-form-grid">
            <label className="contact-field">Your name<input name="name" autoComplete="name" required maxLength="160" /></label>
            <label className="contact-field">Email address<input name="email" type="email" autoComplete="email" required maxLength="254" /></label>
            <label className="contact-field">WhatsApp number<input name="whatsapp" type="tel" autoComplete="tel" required maxLength="40" placeholder="Include your country code" /></label>
            {talent && <label className="contact-field">Talent you’re enquiring about<input value={talent} readOnly /></label>}
          </div>
          <label className="contact-field">{type === 'booking' ? 'Booking details' : type === 'inquiry' ? 'Who are you looking for?' : 'How can we help?'}<textarea name="message" rows="6" required maxLength="4000" placeholder="Share a few details with us." /></label>
          {error && <p className="account-error" role="alert">{error}</p>}
          <button className="contact-request-submit" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send request'} <ArrowUpRight size={17} /></button>
          <p className="contact-request-note">Your contact details are shared with the Aurvee team so they can respond to your request.</p>
        </form>}
      </div>
    </section>
  </main>;
}
