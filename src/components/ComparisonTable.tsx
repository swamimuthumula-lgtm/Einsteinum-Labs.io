import { useState } from 'react';
import { ArrowRightIcon } from './Icons';

interface Props {
  activeCourseSlug: string;
  onSelectTrack: (trackSlug: string) => void;
}

type TrackSlug = 'data-analyst' | 'data-scientist' | 'snowflake';

interface TrackMeta {
  slug: TrackSlug;
  name: string;
  shortName: string;
  badge: string;
  headerClass: string;
  actionLabel: string;
}

interface ComparisonRow {
  id: string;
  label: string;
  values: Record<TrackSlug, string | string[]>;
}

const TRACKS: TrackMeta[] = [
  {
    slug: 'data-analyst',
    name: 'Data Analyst',
    shortName: 'Analyst',
    badge: 'Reports, SQL & Dashboards',
    headerClass: 'da-header',
    actionLabel: 'Enquire: Analyst',
  },
  {
    slug: 'data-scientist',
    name: 'Data Scientist',
    shortName: 'Scientist',
    badge: 'Machine Learning & AI',
    headerClass: 'ds-header',
    actionLabel: 'Enquire: Scientist',
  },
  {
    slug: 'snowflake',
    name: 'Snowflake Data & AI',
    shortName: 'Snowflake AI',
    badge: '40% Data Eng • 60% AI & Agents',
    headerClass: 'sf-header',
    actionLabel: 'Enquire: Snowflake AI',
  },
];

const COMPARISON_ROWS: ComparisonRow[] = [
  {
    id: 'focus',
    label: 'What You Will Do',
    values: {
      'data-analyst': 'Analyze business data, write SQL queries, and build executive dashboards',
      'data-scientist': 'Build predictive machine learning models, neural networks, and AI systems',
      snowflake: 'Build Snowflake data pipelines, ML workflows, RAG search, and AI agents',
    },
  },
  {
    id: 'tools',
    label: 'Main Tools Covered',
    values: {
      'data-analyst': ['SQL', 'Power BI', 'Tableau', 'Python', 'DAX'],
      'data-scientist': ['PyTorch', 'Scikit-learn', 'Transformers', 'Docker', 'MLflow'],
      snowflake: ['Snowpark', 'dbt', 'Snowflake ML', 'Cortex AI', 'MCP', 'TruLens'],
    },
  },
  {
    id: 'background',
    label: 'Starting Background',
    values: {
      'data-analyst': 'Beginners & career switchers (no coding experience needed)',
      'data-scientist': 'Learners with basic Python & math fundamentals',
      snowflake: 'Engineers with SQL & Python basics (4–5 yrs role alignment)',
    },
  },
  {
    id: 'structure',
    label: 'Course Structure',
    values: {
      'data-analyst': '6 Modules • 22 Topics (12 Weeks)',
      'data-scientist': '6 Modules • 22 Topics (16 Weeks)',
      snowflake: '12 Modules • 61 Topics (Part A: Data Eng, Part B: AI & Agents)',
    },
  },
  {
    id: 'projects',
    label: 'Main Projects',
    values: {
      'data-analyst': 'SaaS Subscription Churn & Executive KPI Dashboard',
      'data-scientist': 'Multimodal RAG AI Knowledge Assistant & Cloud Serving',
      snowflake: '3 Projects: Enterprise Data Eng, Predictive Analytics & AI Agent',
    },
  },
  {
    id: 'roles',
    label: 'Target Job Roles',
    values: {
      'data-analyst': 'Data Analyst, BI Developer, Product Analyst',
      'data-scientist': 'Data Scientist, ML Engineer, Applied AI Scientist',
      snowflake: 'Snowflake Data & AI Engineer, Agentic AI Architect',
    },
  },
];

const renderCellValue = (val: string | string[]) => {
  if (Array.isArray(val)) {
    return (
      <div className="compare-tools-wrap">
        {val.map((tool) => (
          <span key={tool} className="pill-small">
            {tool}
          </span>
        ))}
      </div>
    );
  }
  return val;
};

export const ComparisonTable = ({ activeCourseSlug, onSelectTrack }: Props) => {
  const [mobileFilter, setMobileFilter] = useState<'all' | TrackSlug>('all');

  const visibleMobileTracks =
    mobileFilter === 'all' ? TRACKS : TRACKS.filter((t) => t.slug === mobileFilter);

  return (
    <section id="comparison" className="comparison-section">
      <div className="section-container">
        <div className="section-header">
          <h2 className="section-title">Compare all three tracks</h2>
          <p className="section-subtitle">
            Review the focus, tools covered, starting background, and target roles across each program.
          </p>
        </div>

        {/* Desktop & Tablet Side-by-Side Table */}
        <div className="table-responsive-wrapper desktop-comparison-table">
          <table className="comparison-table">
            <thead>
              <tr>
                <th className="feature-col">Program Criteria</th>
                {TRACKS.map((track) => {
                  const isActive = activeCourseSlug === track.slug;
                  return (
                    <th
                      key={track.slug}
                      className={`track-col ${track.headerClass} ${isActive ? 'is-col-active' : ''}`}
                    >
                      <div className="header-track-top">
                        <div className="header-track-name">{track.name}</div>
                        {isActive && <span className="table-active-tag">Viewing</span>}
                      </div>
                      <div className="header-track-badge">{track.badge}</div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {COMPARISON_ROWS.map((row) => (
                <tr key={row.id}>
                  <td className="feature-title">{row.label}</td>
                  {TRACKS.map((track) => (
                    <td
                      key={track.slug}
                      className={activeCourseSlug === track.slug ? 'is-col-active' : ''}
                    >
                      {renderCellValue(row.values[track.slug])}
                    </td>
                  ))}
                </tr>
              ))}
              <tr className="action-row">
                <td className="feature-title">Select Track</td>
                {TRACKS.map((track) => {
                  const isActive = activeCourseSlug === track.slug;
                  return (
                    <td key={track.slug} className={isActive ? 'is-col-active' : ''}>
                      <button
                        type="button"
                        className={`btn-table-action ${isActive ? 'is-selected-btn' : ''}`}
                        onClick={() => onSelectTrack(track.slug)}
                      >
                        <span>{track.actionLabel}</span>
                        <ArrowRightIcon size={14} aria-hidden="true" />
                      </button>
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>

        {/* Mobile Card Stack View */}
        <div className="mobile-comparison-view">
          <div className="mobile-compare-filter" role="tablist" aria-label="Filter mobile comparison tracks">
            <button
              type="button"
              role="tab"
              aria-selected={mobileFilter === 'all'}
              className={`mobile-filter-chip ${mobileFilter === 'all' ? 'is-active' : ''}`}
              onClick={() => setMobileFilter('all')}
            >
              All Tracks
            </button>
            {TRACKS.map((track) => (
              <button
                key={track.slug}
                type="button"
                role="tab"
                aria-selected={mobileFilter === track.slug}
                className={`mobile-filter-chip ${mobileFilter === track.slug ? 'is-active' : ''}`}
                onClick={() => setMobileFilter(track.slug)}
              >
                {track.shortName}
              </button>
            ))}
          </div>

          <div className="mobile-compare-cards">
            {visibleMobileTracks.map((track) => {
              const isActive = activeCourseSlug === track.slug;
              return (
                <article
                  key={track.slug}
                  className={`mobile-compare-card ${track.headerClass} ${isActive ? 'is-active-track' : ''}`}
                >
                  <div className="mobile-compare-card-header">
                    <div className="header-track-top">
                      <h3 className="header-track-name">{track.name}</h3>
                      {isActive && <span className="table-active-tag">Viewing</span>}
                    </div>
                    <p className="header-track-badge">{track.badge}</p>
                  </div>

                  <dl className="mobile-compare-list">
                    {COMPARISON_ROWS.map((row) => (
                      <div key={row.id} className="mobile-compare-row">
                        <dt className="mobile-compare-label">{row.label}</dt>
                        <dd className="mobile-compare-value">{renderCellValue(row.values[track.slug])}</dd>
                      </div>
                    ))}
                  </dl>

                  <div className="mobile-compare-footer">
                    <button
                      type="button"
                      className={`btn-table-action btn-mobile-full ${isActive ? 'is-selected-btn' : ''}`}
                      onClick={() => onSelectTrack(track.slug)}
                    >
                      <span>{track.actionLabel}</span>
                      <ArrowRightIcon size={14} aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
