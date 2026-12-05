import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ArrowRight, ArrowLeft, RotateCcw, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { discoveryObjectives } from '../../../utils/serviceRecommendations';
import Button from '../../common/Button/Button';
import SectionHeading from '../../common/SectionHeading/SectionHeading';
import './ServiceDiscovery.css';
import { useAuth } from '../../../auth/AuthContext';

export default function ServiceDiscovery() {
  const navigate = useNavigate();
  const { services, divisions } = useAuth();
  const serviceNames = services.flatMap((category) => (category.services || []).map((service) => service.name)).filter(Boolean);
  const objectives = discoveryObjectives.map((objective) => ({
    ...objective,
    recommendedServices: serviceNames.length ? objective.recommendedServices.filter((name) => serviceNames.some((available) => available.toLowerCase() === name.toLowerCase())).concat(serviceNames.filter((name) => !objective.recommendedServices.some((preferred) => preferred.toLowerCase() === name.toLowerCase())).slice(0, 3)).slice(0, 6) : objective.recommendedServices,
    recommendedDivisions: objective.recommendedDivisions.map((name) => divisions.find((division) => division.name.toLowerCase() === name.toLowerCase())?.name).filter(Boolean).concat(divisions.filter((division) => !objective.recommendedDivisions.some((name) => name.toLowerCase() === division.name.toLowerCase())).slice(0, 2).map((division) => division.name)),
  }));
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedObjective, setSelectedObjective] = useState(null);
  const [selectedServices, setSelectedServices] = useState([]);

  // Step 1: Select Objective
  const handleSelectObjective = (obj) => {
    setSelectedObjective(obj);
    setSelectedServices(obj.recommendedServices || []);
    setCurrentStep(2);
  };

  // Step 2: Toggle Services
  const handleToggleService = (service) => {
    if (selectedServices.includes(service)) {
      setSelectedServices(selectedServices.filter((s) => s !== service));
    } else {
      setSelectedServices([...selectedServices, service]);
    }
  };

  // Reset
  const handleReset = () => {
    setCurrentStep(1);
    setSelectedObjective(null);
    setSelectedServices([]);
  };

  // Complete and navigate to Contact
  const handleProceedToContact = () => {
    const params = new URLSearchParams();
    if (selectedObjective) {
      params.set('objective', selectedObjective.label);
    }
    if (selectedServices.length > 0) {
      params.set('services', selectedServices.join(', '));
    }
    if (selectedObjective?.recommendedDivisions?.[0]) {
      params.set('division', selectedObjective.recommendedDivisions[0]);
    }
    navigate(`/contact?${params.toString()}`);
  };

  return (
    <section className="section service-discovery-section section-border-bottom" id="discovery">
      <div className="container">
        <SectionHeading
          eyebrow="Interactive Discovery"
          title="WHAT ARE YOU LOOKING"
          italicWord="to create?"
          description="Tell us your objective and we'll immediately match the ideal creative capabilities, divisions, and production framework for your brand."
          align="center"
        />

        {/* Step Progress Header */}
        <div className="discovery-stepper">
          <div className="stepper-track">
            <div
              className="stepper-progress-fill"
              style={{ width: currentStep === 1 ? '33%' : currentStep === 2 ? '66%' : '100%' }}
            />
          </div>
          <div className="stepper-meta">
            <span className="step-count">
              STEP 0{currentStep} / 03
            </span>
            <div className="stepper-controls">
              {currentStep > 1 && (
                <button
                  type="button"
                  className="stepper-nav-btn"
                  onClick={() => setCurrentStep((prev) => prev - 1)}
                >
                  <ArrowLeft size={14} /> Back
                </button>
              )}
              {selectedObjective && (
                <button
                  type="button"
                  className="stepper-reset-btn"
                  onClick={handleReset}
                >
                  <RotateCcw size={14} /> Reset
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Interactive Step Content */}
        <div className="discovery-workspace">
          <AnimatePresence mode="wait">
            {/* STEP 1: Select Objective */}
            {currentStep === 1 && (
              <motion.div
                key="step-1"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={{ duration: 0.3 }}
                className="discovery-step"
              >
                <div className="step-intro">
                  <span className="step-badge">QUESTION 01</span>
                  <h3 className="step-question">What are you looking to achieve?</h3>
                  <p className="step-sub">Select the primary outcome for your brand or campaign.</p>
                </div>

                <div className="objectives-grid">
          {objectives.map((obj) => (
                    <button
                      key={obj.id}
                      type="button"
                      className={`objective-card ${selectedObjective?.id === obj.id ? 'objective-card-active' : ''}`}
                      onClick={() => handleSelectObjective(obj)}
                    >
                      <div className="objective-card-top">
                        <span className="objective-label">{obj.label}</span>
                        <ArrowRight size={16} className="objective-arrow" />
                      </div>
                      <p className="objective-desc">{obj.description}</p>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {/* STEP 2: Tailor Capabilities */}
            {currentStep === 2 && selectedObjective && (
              <motion.div
                key="step-2"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={{ duration: 0.3 }}
                className="discovery-step"
              >
                <div className="step-intro">
                  <span className="step-badge">QUESTION 02</span>
                  <h3 className="step-question">Select your required capabilities</h3>
                  <p className="step-sub">
                    Based on <strong>{selectedObjective.label}</strong>, here are recommended services. Tap to include or exclude.
                  </p>
                </div>

                <div className="services-toggle-grid">
                  {selectedObjective.recommendedServices.map((serviceName) => {
                    const isSelected = selectedServices.includes(serviceName);
                    return (
                      <button
                        key={serviceName}
                        type="button"
                        className={`service-toggle-pill ${isSelected ? 'pill-selected' : ''}`}
                        onClick={() => handleToggleService(serviceName)}
                      >
                        <div className={`checkbox-indicator ${isSelected ? 'indicator-checked' : ''}`}>
                          {isSelected && <Check size={13} />}
                        </div>
                        <span className="pill-service-text">{serviceName}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="step-actions">
                  <Button
                    onClick={() => setCurrentStep(3)}
                    variant="primary"
                    size="md"
                    disabled={selectedServices.length === 0}
                  >
                    View Recommended Divisions ({selectedServices.length} Selected)
                  </Button>
                </div>
              </motion.div>
            )}

            {/* STEP 3: Division Blueprint & Launch CTA */}
            {currentStep === 3 && selectedObjective && (
              <motion.div
                key="step-3"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={{ duration: 0.3 }}
                className="discovery-step"
              >
                <div className="step-intro">
                  <span className="step-badge">RECOMMENDED BLUEPRINT</span>
                  <h3 className="step-question">Your Tailored Creative Package</h3>
                  <p className="step-sub">
                    Here is the strategic alignment configured for your objective.
                  </p>
                </div>

                <div className="recommendation-summary-card">
                  <div className="summary-section">
                    <span className="summary-label">Primary Goal</span>
                    <h4 className="summary-goal-title">{selectedObjective.label}</h4>
                  </div>

                  <div className="summary-section">
                    <span className="summary-label">Recommended Divisions to Mobilize</span>
                    <div className="recommended-divisions-pills">
                      {selectedObjective.recommendedDivisions.map((div) => (
                        <span key={div} className="division-pill">
                          <Sparkles size={13} className="sparkle-icon" />
                          {div}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="summary-section">
                    <span className="summary-label">Configured Services ({selectedServices.length})</span>
                    <div className="summary-services-list">
                      {selectedServices.map((s) => (
                        <span key={s} className="summary-service-tag">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="step-actions discovery-final-cta">
                  <Button
                    onClick={handleProceedToContact}
                    variant="primary"
                    size="lg"
                  >
                    LET'S BUILD THIS TOGETHER
                  </Button>
                  <p className="final-note">
                    Your selections will be pre-filled automatically on the enquiry form.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
