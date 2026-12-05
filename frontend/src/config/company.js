// Update company contact details and external links here.
export const COMPANY_NAME = 'AURVEE GROUP';
export const COMPANY_EMAIL = 'hello@aurveegroup.com';
export const COMPANY_PHONE = '+91 98765 43210';
export const COMPANY_WHATSAPP = '+919876543210';
export const COMPANY_ADDRESS = 'Studio & Production Offices — Mumbai / Hyderabad / Bengaluru';
export const COMPANY_BUSINESS_HOURS = 'Monday – Saturday: 10:00 AM – 7:30 PM IST';

export const INSTAGRAM_LINK = 'https://instagram.com/aurveegroup';
export const LINKEDIN_LINK = 'https://linkedin.com/company/aurvee-group';
export const YOUTUBE_LINK = 'https://youtube.com/@aurveegroup';
export const X_LINK = 'https://x.com/aurveegroup';
export const THREADS_LINK = 'https://www.threads.net/@aurveegroup';
export const FACEBOOK_LINK = 'https://www.facebook.com/aurveegroup';
export const BEHANCE_LINK = 'https://www.behance.net/aurveegroup';
export const SHOVE_STUDIO_LINK = '/shove';
export const PLV_PORTFOLIO_LINK = '';
export const PLV_INSTAGRAM_LINK = '';

// Shared object for components that render a group of contact details.
export const companyDetails = {
  email: COMPANY_EMAIL,
  phone: COMPANY_PHONE,
  whatsapp: COMPANY_WHATSAPP,
  address: COMPANY_ADDRESS,
  hours: COMPANY_BUSINESS_HOURS,
  instagram: INSTAGRAM_LINK,
  linkedin: LINKEDIN_LINK,
  youtube: YOUTUBE_LINK,
  x: X_LINK,
  threads: THREADS_LINK,
  threads: THREADS_LINK,
  facebook: FACEBOOK_LINK,
  behance: BEHANCE_LINK,
};

export const whatsappUrl = (number = COMPANY_WHATSAPP) => `https://wa.me/${String(number).replace(/\D/g, '')}`;
