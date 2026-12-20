import { useState } from 'react';
import { COURSES_DATA } from '../data/coursesData';

type FormState = {
  fullName: string;
  email: string;
  phone: string;
  experience: string;
  schedule: string;
  message: string;
};

const initialState: FormState = {
  fullName: '',
  email: '',
  phone: '',
  experience: '0-2 years (Early Career)',
  schedule: 'Weekend Live Cohort (Sat-Sun)',
  message: '',
};

const getCourseTitle = (slug: string) =>
  COURSES_DATA.find((course) => course.slug === slug)?.title ?? slug;

export function LeadCaptureForm({
  selectedSlug,
  sectionNumber = '05',
}: {
  selectedSlug: string;
  sectionNumber?: string;
}) {
  const [form, setForm] = useState<FormState>(initialState);
  const [courseOverride, setCourseOverride] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [reference, setReference] = useState('');

  const selectedCourseSlug = courseOverride ?? selectedSlug;

  const endpoint = (
    import.meta.env.VITE_GOOGLE_SCRIPT_URL ||
    import.meta.env.GOOGLE_SCRIPT_URL ||
    ''
  ).trim();

  const update = (key: keyof FormState, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    if (errors[key]) {
      setErrors((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
    }
    if (status === 'error') {
      setStatus('idle');
      setErrorMessage('');
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!form.fullName.trim()) next.fullName = 'Please enter your full name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Please enter a valid email address';
    }
    if (form.phone.replace(/\D/g, '').length < 8) {
      next.phone = 'Please enter a valid phone or WhatsApp number';
    }
    setErrors(next);
    if (Object.keys(next).length) return;

    if (!endpoint) {
      setErrorMessage(
        'Enquiries cannot be submitted right now because the admissions endpoint is not configured (missing VITE_GOOGLE_SCRIPT_URL / GOOGLE_SCRIPT_URL).',
      );
      setStatus('error');
      return;
    }

    setStatus('loading');
    setErrorMessage('');
    try {
      const payload = new FormData();
      payload.append('Full Name', form.fullName.trim());
      payload.append('Email Address', form.email.trim());
      payload.append('Phone / WhatsApp', form.phone.trim());
      payload.append('Course of Interest', getCourseTitle(selectedCourseSlug));
      payload.append('Experience Level', form.experience);
      payload.append('Preferred Schedule', form.schedule);
      payload.append('Questions or Goals', form.message.trim());

      await fetch(endpoint, { method: 'POST', mode: 'no-cors', body: payload });
      setReference(`APP-${Math.floor(100000 + Math.random() * 900000)}`);
      setStatus('success');
    } catch {
      setErrorMessage('We could not reach the admissions endpoint. Please try again shortly.');
      setStatus('error');
    }
  };

  if (status === 'success') {
    return (
      <section id="apply" className="v2-section v2-apply">
        <div className="v2-success-card">
          <span className="v2-success-mark">✓</span>
          <div className="v2-section-kicker">Enquiry received</div>
          <h2>Thanks, {form.fullName.trim().split(' ')[0]}.</h2>
          <p>We’ll review your goals and send the best-fit batch details shortly.</p>
          <div className="v2-reference">
            <span>Reference</span>
            <strong>{reference}</strong>
          </div>
          <button
            type="button"
            className="v2-secondary v2-light-button"
            onClick={() => {
              setForm(initialState);
              setCourseOverride(null);
              setStatus('idle');
            }}
          >
            Submit another enquiry
          </button>
        </div>
      </section>
    );
  }

  return (
    <section id="apply" className="v2-section v2-apply">
      <div className="v2-section-kicker">{sectionNumber} / Start a conversation</div>
      <div className="v2-apply-grid">
        <div>
          <h2>
            Make your next move
            <br />
            <em>with a clear path.</em>
          </h2>
          <p className="v2-apply-intro">
            Tell us where you are today. An advisor will help you choose the right track, schedule,
            and starting point.
          </p>
          <div className="v2-apply-points">
            <span>
              <b>01</b> Track-fit guidance
            </span>
            <span>
              <b>02</b> Transparent batch options
            </span>
            <span>
              <b>03</b> No pressure, just clarity
            </span>
          </div>
        </div>

        <form className="v2-form-card" onSubmit={submit} noValidate>
          <div className="v2-form-heading">
            <span>Course enquiry</span>
            <small>Required fields are marked *</small>
          </div>
          <label>
            Full name *
            <input
              value={form.fullName}
              onChange={(e) => update('fullName', e.target.value)}
              placeholder="Alex Morgan"
              aria-invalid={Boolean(errors.fullName)}
            />
            {errors.fullName && <i>{errors.fullName}</i>}
          </label>
          <div className="v2-form-row">
            <label>
              Email address *
              <input
                type="email"
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                placeholder="alex@example.com"
                aria-invalid={Boolean(errors.email)}
              />
              {errors.email && <i>{errors.email}</i>}
            </label>
            <label>
              Phone / WhatsApp *
              <input
                value={form.phone}
                onChange={(e) => update('phone', e.target.value)}
                placeholder="+91 98765 43210"
                aria-invalid={Boolean(errors.phone)}
              />
              {errors.phone && <i>{errors.phone}</i>}
            </label>
          </div>
          <label>
            Course of interest
            <select
              value={selectedCourseSlug}
              onChange={(e) => setCourseOverride(e.target.value)}
            >
              {COURSES_DATA.map((course) => (
                <option key={course.slug} value={course.slug}>
                  {course.title}
                </option>
              ))}
            </select>
          </label>
          <div className="v2-form-row">
            <label>
              Experience level
              <select
                value={form.experience}
                onChange={(e) => update('experience', e.target.value)}
              >
                <option>College Student / Fresher</option>
                <option>0-2 years (Early Career)</option>
                <option>3-5 years (Mid-Level)</option>
                <option>5+ years (Senior / Transitioning)</option>
                <option>Non-Tech Transitioning to Data</option>
              </select>
            </label>
            <label>
              Preferred schedule
              <select
                value={form.schedule}
                onChange={(e) => update('schedule', e.target.value)}
              >
                <option>Weekend Live Cohort (Sat-Sun)</option>
                <option>Weekday Evening Fast-Track</option>
                <option>Self-Paced + 1:1 Mentor Reviews</option>
              </select>
            </label>
          </div>
          <label>
            Questions or goals
            <textarea
              rows={3}
              value={form.message}
              onChange={(e) => update('message', e.target.value)}
              placeholder="What would you like to build or transition into?"
            />
          </label>
          {status === 'error' && (
            <div className="v2-form-error" role="alert">
              {errorMessage}
            </div>
          )}
          <button type="submit" className="v2-primary v2-submit" disabled={status === 'loading'}>
            {status === 'loading' ? 'Sending…' : 'Request batch details ↗'}
          </button>
          <small className="v2-form-note">
            Your details stay private and are used only for admissions follow-up.
          </small>
        </form>
      </div>
    </section>
  );
}
