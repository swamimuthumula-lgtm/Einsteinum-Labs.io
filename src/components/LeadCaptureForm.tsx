import { useState, useRef } from 'react';
import type { LeadApplication } from '../types';
import {
  CheckCircleIcon,
  CheckIcon,
  ShieldCheckIcon,
  ArrowRightIcon,
} from './Icons';

interface Props {
  selectedCourseSlug?: string;
  onCourseChange?: (slug: string) => void;
}

function generateApplicationId(): string {
  const bytes = new Uint32Array(1);
  crypto.getRandomValues(bytes);
  const sixDigits = 100000 + (bytes[0] % 900000);
  return `APP-${sixDigits}`;
}

export const LeadCaptureForm = ({ selectedCourseSlug = 'data-analyst', onCourseChange }: Props) => {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    experienceLevel: '0-2 years (Early Career)',
    preferredBatch: 'Weekend Live Cohort (Sat-Sun)',
    message: '',
  });
  const [localCourse, setLocalCourse] = useState(selectedCourseSlug);
  const courseSelected = onCourseChange ? selectedCourseSlug : localCourse;

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [hasSubmittedInvalid, setHasSubmittedInvalid] = useState(false);
  const [submitError, setSubmitError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedLead, setSubmittedLead] = useState<LeadApplication | null>(null);
  const errorSummaryRef = useRef<HTMLDivElement>(null);

  const validateField = (field: 'fullName' | 'email' | 'phone', value: string): string => {
    if (field === 'fullName') {
      return value.trim() ? '' : 'Please enter your full name';
    }
    if (field === 'email') {
      if (!value.trim()) return 'Please provide your email address';
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
        ? ''
        : 'Please enter a valid email address';
    }
    if (field === 'phone') {
      if (!value.trim()) return 'Please provide your phone or WhatsApp number';
      return value.trim().replace(/\D/g, '').length >= 8
        ? ''
        : 'Please enter a valid phone number (at least 8 digits)';
    }
    return '';
  };

  const handleBlur = (field: 'fullName' | 'email' | 'phone') => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const err = validateField(field, formData[field]);
    setErrors((prev) => ({ ...prev, [field]: err }));
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    const fullNameErr = validateField('fullName', formData.fullName);
    const emailErr = validateField('email', formData.email);
    const phoneErr = validateField('phone', formData.phone);

    if (fullNameErr) errs.fullName = fullNameErr;
    if (emailErr) errs.email = emailErr;
    if (phoneErr) errs.phone = phoneErr;
    if (!courseSelected) errs.courseSelected = 'Please select a course.';

    setTouched({ fullName: true, email: true, phone: true });
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const GOOGLE_SCRIPT_URL = (
    import.meta.env.GOOGLE_SCRIPT_URL ||
    import.meta.env.VITE_GOOGLE_SCRIPT_URL ||
    ''
  ).trim();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      setHasSubmittedInvalid(true);
      requestAnimationFrame(() => errorSummaryRef.current?.focus());
      return;
    }

    setHasSubmittedInvalid(false);
    setSubmitError('');
    setIsSubmitting(true);

    const courseLabel = courseDisplayName(courseSelected);
    const trimmedName = formData.fullName.trim();
    const trimmedEmail = formData.email.trim();
    const trimmedPhone = formData.phone.trim();
    const trimmedMessage = formData.message.trim();

    try {
      if (GOOGLE_SCRIPT_URL) {
        // Keys match Sheet1 Row 1 headers exactly for Apps Script e.parameter mapping
        const payload = new FormData();
        payload.append('Full Name', trimmedName);
        payload.append('Email Address', trimmedEmail);
        payload.append('Phone / WhatsApp', trimmedPhone);
        payload.append('Course of Interest', courseLabel);
        payload.append('Experience Level', formData.experienceLevel);
        payload.append('Preferred Schedule', formData.preferredBatch);
        payload.append('Questions or Goals', trimmedMessage);

        await fetch(GOOGLE_SCRIPT_URL, {
          method: 'POST',
          mode: 'no-cors',
          body: payload,
        });
      }

      const newLead: LeadApplication = {
        id: generateApplicationId(),
        fullName: trimmedName,
        email: trimmedEmail,
        phone: trimmedPhone,
        courseSelected,
        experienceLevel: formData.experienceLevel,
        preferredBatch: formData.preferredBatch,
        message: trimmedMessage,
        submittedAt:
          new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) +
          ', ' +
          new Date().toLocaleDateString(),
      };

      setSubmittedLead(newLead);
    } catch {
      setSubmitError('Could not reach the Google Sheet endpoint. Please check your internet connection or Web App URL and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetForm = () => {
    setSubmittedLead(null);
    setHasSubmittedInvalid(false);
    setSubmitError('');
    setFormData({
      fullName: '',
      email: '',
      phone: '',
      experienceLevel: '0-2 years (Early Career)',
      preferredBatch: 'Weekend Live Cohort (Sat-Sun)',
      message: '',
    });
    setLocalCourse(selectedCourseSlug);
    setErrors({});
    setTouched({});
  };

  const courseDisplayName = (slug: string) => {
    switch (slug) {
      case 'data-analyst':
        return 'Data Analyst Career Track';
      case 'data-scientist':
        return 'Data Scientist & AI Immersive';
      case 'snowflake':
        return 'Snowflake Data & AI Engineering';
      case 'combo-all':
        return 'Data & Cloud Triple Track (All 3)';
      default:
        return slug;
    }
  };

  return (
    <section id="apply-section" className="lead-capture-section">
      <div className="section-container">
        <div className="lead-grid">
          <div className="lead-info-col">
            <h2 className="lead-col-title">Request batch details or speak with an advisor</h2>
            <p className="lead-col-desc">
              Share your background and preferred program. You will receive an immediate confirmation reference
              and personalized batch options.
            </p>

            <ul className="lead-commitments-list">
              <li className="lead-commitment-row">
                <CheckIcon size={16} className="commitment-check" aria-hidden="true" />
                <div>
                  <h3 className="perk-title">Track fit review</h3>
                  <p className="perk-text">Match your current experience to Data Analyst, Data Scientist, or Snowflake Data &amp; AI</p>
                </div>
              </li>

              <li className="lead-commitment-row">
                <CheckIcon size={16} className="commitment-check" aria-hidden="true" />
                <div>
                  <h3 className="perk-title">Transparent syllabus</h3>
                  <p className="perk-text">Every module, topic, and hands-on lab is open for review right on this page</p>
                </div>
              </li>

              <li className="lead-commitment-row">
                <CheckIcon size={16} className="commitment-check" aria-hidden="true" />
                <div>
                  <h3 className="perk-title">Flexible schedules</h3>
                  <p className="perk-text">Choose weekend live cohorts, weekday evenings, or self-paced mentoring</p>
                </div>
              </li>
            </ul>
          </div>

          <div className="lead-form-col">
            {submittedLead ? (
              <div className="submission-success-card" role="status" aria-live="polite">
                <div className="success-icon-badge" aria-hidden="true">
                  <CheckCircleIcon size={32} />
                </div>
                <h3 className="success-headline">Enquiry submitted</h3>
                <p className="success-sub">
                  Thank you, <strong>{submittedLead.fullName}</strong>.{' '}
                  {GOOGLE_SCRIPT_URL
                    ? 'Your enquiry has been dispatched for admissions review.'
                    : 'Reference generated in local preview mode. Email admissions@einsteinumlabs.io directly if you need immediate follow-up.'}
                </p>

                <div className="ticket-id-strip">
                  <span className="ticket-label">Reference ID</span>
                  <span className="ticket-number">{submittedLead.id}</span>
                </div>

                <div className="success-details-box">
                  <div className="detail-row">
                    <span className="detail-key">Course Selected</span>
                    <span className="detail-val">{courseDisplayName(submittedLead.courseSelected)}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-key">Email</span>
                    <span className="detail-val">{submittedLead.email}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-key">Phone</span>
                    <span className="detail-val">{submittedLead.phone}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-key">Batch Preference</span>
                    <span className="detail-val">{submittedLead.preferredBatch}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-key">Experience</span>
                    <span className="detail-val">{submittedLead.experienceLevel}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-key">Submitted At</span>
                    <span className="detail-val">{submittedLead.submittedAt}</span>
                  </div>
                </div>

                <div className="success-actions">
                  <button
                    type="button"
                    onClick={handleResetForm}
                    className="btn-submit-another"
                  >
                    Submit Another Enquiry
                  </button>
                </div>
              </div>
            ) : (
              <div className="lead-form-card">
                <div className="form-card-header">
                  <h3 className="form-title">Course enquiry form</h3>
                  <p className="form-subtitle">Enter your contact details and choose the program you want to learn</p>
                </div>

                <form onSubmit={handleSubmit} noValidate className="form-body">
                  {hasSubmittedInvalid && Object.values(errors).some(Boolean) && (
                    <div
                      ref={errorSummaryRef}
                      className="form-error-summary"
                      role="alert"
                      tabIndex={-1}
                      aria-labelledby="form-error-summary-title"
                    >
                      <h3 id="form-error-summary-title" className="error-summary-title">
                        Please fix the highlighted fields:
                      </h3>
                      <ul className="error-summary-list">
                        {errors.fullName && (
                          <li>
                            <a href="#fullName">{errors.fullName}</a>
                          </li>
                        )}
                        {errors.email && (
                          <li>
                            <a href="#email">{errors.email}</a>
                          </li>
                        )}
                        {errors.phone && (
                          <li>
                            <a href="#phone">{errors.phone}</a>
                          </li>
                        )}
                        {errors.courseSelected && (
                          <li>
                            <a href="#courseSelected">{errors.courseSelected}</a>
                          </li>
                        )}
                      </ul>
                    </div>
                  )}

                  <div className="form-field-group">
                    <label htmlFor="fullName" className="form-label">
                      Full Name <span className="req-star" aria-hidden="true">*</span>
                    </label>
                    <input
                      id="fullName"
                      type="text"
                      autoComplete="name"
                      required
                      placeholder="Alex Morgan"
                      value={formData.fullName}
                      onBlur={() => handleBlur('fullName')}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFormData({ ...formData, fullName: val });
                        if (touched.fullName) {
                          setErrors((prev) => ({ ...prev, fullName: validateField('fullName', val) }));
                        }
                      }}
                      aria-invalid={!!errors.fullName}
                      aria-describedby={errors.fullName ? 'fullName-error' : undefined}
                      className={`form-input ${errors.fullName ? 'input-error' : ''}`}
                    />
                    {errors.fullName && (
                      <span id="fullName-error" className="error-text" role="alert">
                        {errors.fullName}
                      </span>
                    )}
                  </div>

                  <div className="form-two-cols">
                    <div className="form-field-group">
                      <label htmlFor="email" className="form-label">
                        Email Address <span className="req-star" aria-hidden="true">*</span>
                      </label>
                      <input
                        id="email"
                        type="email"
                        autoComplete="email"
                        inputMode="email"
                        required
                        placeholder="alex.morgan@example.com"
                        value={formData.email}
                        onBlur={() => handleBlur('email')}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFormData({ ...formData, email: val });
                          if (touched.email) {
                            setErrors((prev) => ({ ...prev, email: validateField('email', val) }));
                          }
                        }}
                        aria-invalid={!!errors.email}
                        aria-describedby={errors.email ? 'email-error' : undefined}
                        className={`form-input ${errors.email ? 'input-error' : ''}`}
                      />
                      {errors.email && (
                        <span id="email-error" className="error-text" role="alert">
                          {errors.email}
                        </span>
                      )}
                    </div>

                    <div className="form-field-group">
                      <label htmlFor="phone" className="form-label">
                        Phone / WhatsApp <span className="req-star" aria-hidden="true">*</span>
                      </label>
                      <input
                        id="phone"
                        type="tel"
                        autoComplete="tel"
                        inputMode="tel"
                        required
                        placeholder="+1 (555) 234-5678"
                        value={formData.phone}
                        onBlur={() => handleBlur('phone')}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFormData({ ...formData, phone: val });
                          if (touched.phone) {
                            setErrors((prev) => ({ ...prev, phone: validateField('phone', val) }));
                          }
                        }}
                        aria-invalid={!!errors.phone}
                        aria-describedby={errors.phone ? 'phone-error' : undefined}
                        className={`form-input ${errors.phone ? 'input-error' : ''}`}
                      />
                      {errors.phone && (
                        <span id="phone-error" className="error-text" role="alert">
                          {errors.phone}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="form-field-group">
                    <label htmlFor="courseSelected" className="form-label">
                      Course of Interest <span className="req-star" aria-hidden="true">*</span>
                    </label>
                    <select
                      id="courseSelected"
                      value={courseSelected}
                      onChange={(e) => {
                        setLocalCourse(e.target.value);
                        onCourseChange?.(e.target.value);
                      }}
                      className="form-select"
                    >
                      <option value="data-analyst">Data Analyst Career Track (SQL, Power BI, Python, Tableau)</option>
                      <option value="data-scientist">Data Scientist &amp; AI Immersive (PyTorch, ML, GenAI, MLOps)</option>
                      <option value="snowflake">Snowflake Data &amp; AI Engineering (Snowpark, Cortex AI, Agents, MCP)</option>
                      <option value="combo-all">Data &amp; Cloud Triple Track (All 3 Specializations)</option>
                    </select>
                  </div>

                  <div className="form-two-cols">
                    <div className="form-field-group">
                      <label htmlFor="experienceLevel" className="form-label">
                        Experience Level
                      </label>
                      <select
                        id="experienceLevel"
                        value={formData.experienceLevel}
                        onChange={(e) => setFormData({ ...formData, experienceLevel: e.target.value })}
                        className="form-select"
                      >
                        <option value="College Student / Fresher">College Student / Fresher</option>
                        <option value="0-2 years (Early Career)">0-2 years (Early Career)</option>
                        <option value="3-5 years (Mid-Level)">3-5 years (Mid-Level)</option>
                        <option value="5+ years (Senior / Transitioning)">5+ years (Senior / Transitioning)</option>
                        <option value="Non-Tech Transitioning to Data">Non-Tech Transitioning to Data</option>
                      </select>
                    </div>

                    <div className="form-field-group">
                      <label htmlFor="preferredBatch" className="form-label">
                        Preferred Schedule
                      </label>
                      <select
                        id="preferredBatch"
                        value={formData.preferredBatch}
                        onChange={(e) => setFormData({ ...formData, preferredBatch: e.target.value })}
                        className="form-select"
                      >
                        <option value="Weekend Live Cohort (Sat-Sun)">Weekend Live Cohort (Sat-Sun)</option>
                        <option value="Weekday Evening Fast-Track">Weekday Evening Fast-Track</option>
                        <option value="Self-Paced + 1:1 Mentor Reviews">Self-Paced + 1:1 Mentor Reviews</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-field-group">
                    <label htmlFor="message" className="form-label">
                      Questions or Goals (Optional)
                    </label>
                    <textarea
                      id="message"
                      rows={3}
                      placeholder="Share your goals or preferred schedule"
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      className="form-textarea"
                    />
                  </div>

                  {submitError && (
                    <div className="submit-error-banner" role="alert">
                      {submitError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="btn-submit-lead"
                  >
                    {isSubmitting ? (
                      <span className="submit-loading-state">
                        <span className="spinner-circle" aria-hidden="true"></span>
                        <span>Submitting</span>
                      </span>
                    ) : (
                      <>
                        <span>Submit enquiry</span>
                        <ArrowRightIcon size={15} aria-hidden="true" />
                      </>
                    )}
                  </button>

                  <div className="form-privacy-guarantee">
                    <ShieldCheckIcon size={14} aria-hidden="true" />
                    <span>Your information is kept private and used only for course admissions.</span>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>

    </section>
  );
};
