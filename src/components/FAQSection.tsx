import { useState } from 'react';
import { FAQS } from '../data/coursesData';
import { ChevronDownIcon, ChevronUpIcon } from './Icons';

export const FAQSection = () => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const toggle = (idx: number) => {
    setOpenIdx(openIdx === idx ? null : idx);
  };

  return (
    <section id="faq" className="faq-section">
      <div className="section-container faq-container">
        <div className="section-header">
          <span className="section-kicker">FAQ</span>
          <h2 className="section-title">Common questions</h2>
          <p className="section-subtitle">
            Quick answers about browsing modules, class formats, projects, and submitting your enquiry.
          </p>
        </div>

        <div className="faq-accordion-list">
          {FAQS.map((faq, idx) => {
            const isOpen = openIdx === idx;
            const answerId = `faq-answer-${idx}`;

            return (
              <div key={idx} className={`faq-card ${isOpen ? 'is-open' : ''}`}>
                <button
                  type="button"
                  className="faq-question-row"
                  onClick={() => toggle(idx)}
                  aria-expanded={isOpen}
                  aria-controls={answerId}
                >
                  <span className="faq-question-lead">
                    <span className="faq-index-pill" aria-hidden="true">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="faq-question-text">{faq.question}</span>
                  </span>
                  <span className="faq-icon-wrap" aria-hidden="true">
                    {isOpen ? <ChevronUpIcon size={18} /> : <ChevronDownIcon size={18} />}
                  </span>
                </button>

                {isOpen && (
                  <div id={answerId} className="faq-answer-body">
                    <p>{faq.answer}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
