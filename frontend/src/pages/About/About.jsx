import React from 'react';
import SectionHeading from '../../components/common/SectionHeading/SectionHeading';
import Button from '../../components/common/Button/Button';
import RevealAnimation from '../../components/common/RevealAnimation/RevealAnimation';
import { useAuth } from '../../auth/AuthContext';
import './About.css';

export default function About() {
  const { manifesto: brandManifestoQuotes } = useAuth();
  const processSteps = [
    {
      num: '01',
      title: 'Intentional Discovery',
      desc: 'We unearth the genuine core of your business—what makes you irreplaceable, what promise you can consistently keep, and why anyone should choose you.'
    },
    {
      num: '02',
      title: 'Cinematic Treatment',
      desc: 'We craft comprehensive creative treatments, scripts, mood boards, and aesthetic parameters before a single frame is recorded.'
    },
    {
      num: '03',
      title: 'Precision Production',
      desc: 'Whether a footwear macro shoot, a commercial TVC, or an editorial lookbook, our crew executes with cinema cameras and art-directed lighting.'
    },
    {
      num: '04',
      title: 'Lasting Resonance',
      desc: 'Assets are graded, formatted, and packaged to build long-term brand equity across digital screens, e-commerce, and high-impact campaigns.'
    }
  ];

  return (
    <div className="about-page-root">
      {/* Editorial Hero */}
      <section className="about-hero-section section">
        <div className="container">
          <RevealAnimation delay={0.1}>
            <span className="eyebrow">About Aurvee Creative Group</span>
          </RevealAnimation>

          <RevealAnimation delay={0.25} yOffset={24}>
            <h1 className="about-hero-title">
              WE BELIEVE BRANDS<br />
              DESERVE MORE<br />
              <span className="editorial-italic text-gold">THAN ATTENTION.</span>
            </h1>
          </RevealAnimation>

          <RevealAnimation delay={0.4} yOffset={20}>
            <p className="about-hero-lead">
              For the past six years, we have worked with businesses and people passionate
              about building something meaningful. We believe launching a business, opening a
              store, or publishing content does not automatically create a brand.
            </p>
          </RevealAnimation>
        </div>
      </section>

      {/* Core Philosophy Section */}
      <section className="section about-philosophy-section section-border-bottom">
        <div className="container">
          <div className="about-split-layout">
            <div className="split-sticky-col">
              <span className="eyebrow">Our Philosophy</span>
              <h2 className="split-title">
                Character Over <span className="editorial-italic">Hype.</span>
              </h2>
            </div>

            <div className="split-content-col">
              <p className="body-paragraph-lg">
                Brand building is the intentional process of creating identity, earning trust,
                delivering consistent experiences, and building emotional connections with people.
              </p>
              <p className="body-paragraph">
                Nowadays, there are countless agencies that do digital marketing—posting reels,
                graphics, and copy-paste content daily. But posting is merely surviving. It is not
                alive. Real branding means your consumers are attached emotionally with your tone,
                your ethics, and your consistency.
              </p>
              <p className="body-paragraph">
                A modest local studio or neighborhood shop that serves its community with
                uncompromising quality and personal care often possesses a far stronger, more
                resilient brand than a massive corporation with a huge marketing budget, because
                its value isn't driven by hype, but by deep-rooted trust and genuine loyalty.
              </p>
              <div className="philosophy-highlight-box">
                <p className="highlight-text">
                  "WE DON'T BELIEVE IN COPY-PASTE BRANDING. WE BELIEVE IN BUILDING BRANDS WITH CHARACTER."
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* What Makes Us Different */}
      <section className="section about-difference-section section-darker section-border-bottom">
        <div className="container">
          <SectionHeading
            eyebrow="What Sets Us Apart"
            title="NOT A TEMPLATE."
            italicWord="A creative house."
            description="How AURVEE differs fundamentally from generic social media management agencies."
          />

          <div className="difference-grid">
            <div className="difference-card">
              <span className="card-badge">THE USUAL WAY</span>
              <h3 className="diff-card-title">Generic Content Creation</h3>
              <p className="diff-card-text">
                Rushing to post daily static carousels, recycled viral audio reels, and superficial
                boosted ads that generate vanity metrics with zero emotional attachment.
              </p>
            </div>

            <div className="difference-card difference-card-aurvee">
              <span className="card-badge gold-badge">THE AURVEE WAY</span>
              <h3 className="diff-card-title">Intentional Brand Craft</h3>
              <p className="diff-card-text">
                Bespoke art direction, tactile footwear & product cinematography, curated talent
                casting, and cinema campaigns that build unforgettable brand equity and lasting loyalty.
              </p>
            </div>
          </div>
        </div>
      </section>

      {brandManifestoQuotes.length > 0 && <section className="section about-statements-section section-border-bottom"><div className="container"><SectionHeading eyebrow="Our perspective" title="WHAT WE BELIEVE" /><div className="about-statements-grid">{brandManifestoQuotes.map((entry) => <blockquote className="about-statement" key={entry.id}><p>“{entry.quote}”</p><footer>{entry.author}{entry.role ? ` · ${entry.role}` : ''}</footer></blockquote>)}</div></div></section>}

      {/* Creative Process */}
      <section className="section about-process-section section-border-bottom">
        <div className="container">
          <SectionHeading
            eyebrow="Our Process"
            title="FROM INTENT"
            italicWord="to execution."
            description="Our four-stage pipeline ensuring art direction is never compromised by velocity."
          />

          <div className="process-grid">
            {processSteps.map((step) => (
              <div key={step.num} className="process-step-card">
                <span className="process-step-num">{step.num}</span>
                <h4 className="process-step-title">{step.title}</h4>
                <p className="process-step-desc">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final Call to Action */}
      <section className="section about-cta-section">
        <div className="container text-center">
          <SectionHeading
            eyebrow="Take the next step"
            title="READY TO BUILD A BRAND"
            italicWord="that feels alive?"
            align="center"
          />
          <div className="about-cta-buttons">
            <Button to="/contact" variant="primary" size="lg">
              Start a Project
            </Button>
            <Button to="/portfolio" variant="secondary" size="lg">
              Explore Our Portfolio
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
