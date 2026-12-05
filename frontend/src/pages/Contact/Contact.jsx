import React from 'react';
import { Mail } from 'lucide-react';
import SectionHeading from '../../components/common/SectionHeading/SectionHeading';
import { companyDetails } from '../../config/company';
import { useAuth } from '../../auth/AuthContext';
import './Contact.css';

export default function Contact() {
  const { siteContent } = useAuth();
  const contactEmail = siteContent.contactEmail || companyDetails.email;
  const subject = encodeURIComponent('Project enquiry');
  return <main className="contact-page-root">
    <section className="section contact-page-hero">
      <div className="container text-center">
        <SectionHeading eyebrow="Get in touch" title="LET'S TALK" italicWord="about your project." align="center" description="For projects, collaborations, or anything else, send us an email." />
        <a className="contact-email-cta" href={`mailto:${contactEmail}?subject=${subject}`}><Mail size={19} />{contactEmail}</a>
      </div>
    </section>
  </main>;
}
