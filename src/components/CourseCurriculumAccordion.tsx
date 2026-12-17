import { useState, useMemo, useDeferredValue } from 'react';
import type { Course, CourseModule } from '../types';
import {
  ChevronDownIcon,
  ChevronUpIcon,
  ClockIcon,
  BookOpenIcon,
  TerminalIcon,
  CheckCircleIcon,
  SearchIcon,
  LayersIcon,
  XIcon,
  ArrowRightIcon,
} from './Icons';

interface Props {
  course: Course;
  onApplyForCourse?: (courseSlug: string) => void;
}

export const CourseCurriculumAccordion = ({ course, onApplyForCourse }: Props) => {
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>(() => {
    const firstId = course.modules[0]?.id;
    return firstId ? { [firstId]: true } : {};
  });
  const [expandedTopics, setExpandedTopics] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [partFilter, setPartFilter] = useState<'all' | 'part-a' | 'part-b'>('all');
  const deferredQuery = useDeferredValue(searchQuery);

  const hasPartSplits = course.modules.some((m) => Boolean(m.partLabel));

  const toggleModule = (moduleId: string) => {
    setExpandedModules((prev) => ({
      ...prev,
      [moduleId]: !prev[moduleId],
    }));
  };

  const toggleTopic = (topicId: string) => {
    setExpandedTopics((prev) => ({
      ...prev,
      [topicId]: !prev[topicId],
    }));
  };

  const handleExpandModulesOnly = () => {
    const allModules: Record<string, boolean> = {};
    course.modules.forEach((mod) => {
      allModules[mod.id] = true;
    });
    setExpandedModules(allModules);
    setExpandedTopics({});
  };

  const handleExpandAllDetails = () => {
    const allExpanded: Record<string, boolean> = {};
    const allTopicsExpanded: Record<string, boolean> = {};
    course.modules.forEach((mod) => {
      allExpanded[mod.id] = true;
      mod.topics.forEach((t) => {
        allTopicsExpanded[t.id] = true;
      });
    });
    setExpandedModules(allExpanded);
    setExpandedTopics(allTopicsExpanded);
  };

  const handleCollapseAll = () => {
    setExpandedModules({});
    setExpandedTopics({});
  };

  const filteredModules = useMemo(() => {
    let baseModules = course.modules;
    if (hasPartSplits && partFilter !== 'all') {
      baseModules = baseModules.filter((m) => {
        const label = (m.partLabel || '').toLowerCase();
        return partFilter === 'part-a' ? label.includes('part a') : label.includes('part b');
      });
    }

    if (!deferredQuery.trim()) return baseModules;
    const query = deferredQuery.toLowerCase().trim();

    return baseModules
      .map((mod) => {
        const matchesModule =
          mod.title.toLowerCase().includes(query) ||
          mod.description.toLowerCase().includes(query) ||
          (mod.partLabel && mod.partLabel.toLowerCase().includes(query)) ||
          (mod.sectionGroup && mod.sectionGroup.toLowerCase().includes(query)) ||
          (mod.projectHeadline && mod.projectHeadline.toLowerCase().includes(query));

        const matchingTopics = mod.topics.filter(
          (t) =>
            t.title.toLowerCase().includes(query) ||
            t.summary.toLowerCase().includes(query) ||
            t.keyTakeaways.some((k) => k.toLowerCase().includes(query)) ||
            (t.handsOnLab && t.handsOnLab.toLowerCase().includes(query))
        );

        if (matchesModule || matchingTopics.length > 0) {
          return {
            ...mod,
            topics: matchingTopics.length > 0 ? matchingTopics : mod.topics,
          };
        }
        return null;
      })
      .filter(Boolean) as CourseModule[];
  }, [course.modules, deferredQuery, hasPartSplits, partFilter]);

  const totalTopics = course.modules.reduce((acc, m) => acc + m.topics.length, 0);
  const matchingTopicsCount = filteredModules.reduce((acc, m) => acc + m.topics.length, 0);
  const expandedModuleCount = course.modules.filter((m) => !!expandedModules[m.id]).length;
  const expandedTopicCount = Object.values(expandedTopics).filter(Boolean).length;
  const isFiltering = searchQuery.trim().length > 0 || partFilter !== 'all';

  const isAllShrunk = expandedModuleCount === 0 && expandedTopicCount === 0;
  const isAllModulesOnly =
    expandedModuleCount === course.modules.length &&
    course.modules.length > 0 &&
    expandedTopicCount === 0;
  const isAllDetailsExpanded =
    expandedModuleCount === course.modules.length &&
    expandedTopicCount === totalTopics &&
    totalTopics > 0;

  const stateSummaryBadge = isAllShrunk
    ? 'All collapsed'
    : isAllDetailsExpanded
      ? 'All modules & labs open'
      : isAllModulesOnly
        ? 'All modules open'
        : `${expandedModuleCount} of ${course.modules.length} open`;

  return (
    <div id="curriculum-breakdown" className="curriculum-container">
      <div className="curriculum-header">
        <div className="curriculum-title-wrap">
          <h3 className="curriculum-heading">Module-by-module syllabus</h3>
          <p className="curriculum-sub">
            Module 01 starts open. Select any module or topic to inspect its takeaways and hands-on lab.
          </p>
        </div>

        <div className="curriculum-toolbar">
          <div className="curriculum-search-box">
            <SearchIcon size={15} className="search-icon" aria-hidden="true" />
            <input
              type="text"
              aria-label={`Search topics in ${course.title}`}
              placeholder="Search topics, tools, or labs"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (e.target.value.trim()) {
                  const autoExp: Record<string, boolean> = {};
                  course.modules.forEach((m) => (autoExp[m.id] = true));
                  setExpandedModules(autoExp);
                }
              }}
              className="curriculum-search-input"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="clear-search-btn"
                aria-label="Clear topic search"
                title="Clear search"
              >
                <XIcon size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="curriculum-actions" role="group" aria-label="Expand or collapse syllabus">
            <button
              type="button"
              onClick={handleExpandModulesOnly}
              aria-pressed={isAllModulesOnly}
              className={`seg-btn ${isAllModulesOnly ? 'is-active-control' : ''}`}
              title="Open all modules to see every topic"
            >
              <ChevronDownIcon size={14} aria-hidden="true" />
              <span>Expand all</span>
            </button>
            <button
              type="button"
              onClick={handleExpandAllDetails}
              aria-pressed={isAllDetailsExpanded}
              className={`seg-btn ${isAllDetailsExpanded ? 'is-active-control' : ''}`}
              title="Open all modules and every topic's skills & lab exercise"
            >
              <LayersIcon size={14} aria-hidden="true" />
              <span>Show all labs</span>
            </button>
            <button
              type="button"
              onClick={handleCollapseAll}
              aria-pressed={isAllShrunk}
              className={`seg-btn ${isAllShrunk ? 'is-active-control' : ''}`}
              title="Collapse all modules back to a compact list"
            >
              <ChevronUpIcon size={14} aria-hidden="true" />
              <span>Collapse</span>
            </button>
          </div>
        </div>
      </div>

      {hasPartSplits && (
        <div className="part-filter-bar" role="group" aria-label="Filter Snowflake modules by part">
          <button
            type="button"
            aria-pressed={partFilter === 'all'}
            className={`part-filter-btn ${partFilter === 'all' ? 'is-active' : ''}`}
            onClick={() => setPartFilter('all')}
          >
            All 12 modules
          </button>
          <button
            type="button"
            aria-pressed={partFilter === 'part-a'}
            className={`part-filter-btn ${partFilter === 'part-a' ? 'is-active' : ''}`}
            onClick={() => setPartFilter('part-a')}
          >
            Part A: Data Engineering (40%)
          </button>
          <button
            type="button"
            aria-pressed={partFilter === 'part-b'}
            className={`part-filter-btn ${partFilter === 'part-b' ? 'is-active' : ''}`}
            onClick={() => setPartFilter('part-b')}
          >
            Part B: AI &amp; Agents (60%)
          </button>
        </div>
      )}

      <div className="curriculum-status-bar" aria-live="polite">
        {isFiltering ? (
          <span className="status-item">
            Showing <strong>{filteredModules.length}</strong> modules ({matchingTopicsCount} topics)
            {searchQuery.trim() ? ` matching “${searchQuery.trim()}”` : ''}
          </span>
        ) : (
          <div className="status-metrics">
            <span className="status-item"><strong>{course.modules.length}</strong> modules</span>
            <span className="status-separator" aria-hidden="true">&middot;</span>
            <span className="status-item"><strong>{totalTopics}</strong> topics</span>
            <span className="status-separator" aria-hidden="true">&middot;</span>
            <span className="status-item"><strong>{course.duration}</strong></span>
          </div>
        )}
        <span className={`status-state-pill ${isAllShrunk ? 'state-shrunk' : 'state-expanded'}`}>
          {stateSummaryBadge}
          {expandedTopicCount > 0 && !isAllDetailsExpanded ? ` · ${expandedTopicCount} labs open` : ''}
        </span>
      </div>

      <div className="modules-ledger-list">
        {filteredModules.length === 0 ? (
          <div className="no-topics-found">
            <p>No topics matched your current filter in {course.title}.</p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setPartFilter('all');
              }}
              className="reset-filter-btn"
            >
              Reset filters
            </button>
          </div>
        ) : (
          filteredModules.map((module, idx) => {
            const isExpanded = !!expandedModules[module.id];
            const prevMod = idx > 0 ? filteredModules[idx - 1] : null;
            const showPartHeader =
              !!module.partLabel &&
              (!prevMod ||
                prevMod.partLabel !== module.partLabel ||
                prevMod.sectionGroup !== module.sectionGroup);

            return (
              <div key={module.id} id={`module-${module.id}`} className="module-group-entry">
                {showPartHeader && (
                  <div className="curriculum-part-divider">
                    <span className="part-divider-kicker">{module.partLabel}</span>
                    {module.sectionGroup && (
                      <h4 className="part-divider-heading">{module.sectionGroup}</h4>
                    )}
                  </div>
                )}

                <div className={`ledger-module-row ${isExpanded ? 'is-expanded' : ''}`}>
                  <button
                    type="button"
                    className="module-header-btn"
                    onClick={() => toggleModule(module.id)}
                    aria-expanded={isExpanded}
                    aria-controls={`module-content-${module.id}`}
                  >
                    <div className="module-header-left">
                      <span
                        className="module-number-pill"
                        style={{
                          backgroundColor: isExpanded ? course.colorScheme.primary : course.colorScheme.chipBg,
                          color: isExpanded ? 'var(--on-accent)' : course.colorScheme.chipText,
                        }}
                      >
                        {String(module.moduleNumber).padStart(2, '0')}
                      </span>
                      <div className="module-title-box">
                        <h4 className="module-title-text">{module.title}</h4>
                        <p className="module-desc-preview">{module.description}</p>
                      </div>
                    </div>

                    <div className="module-header-right">
                      <div className="module-meta-badges">
                        <span className="meta-badge">
                          <ClockIcon size={13} aria-hidden="true" />
                          {module.duration}
                        </span>
                        <span className="meta-badge">
                          <BookOpenIcon size={13} aria-hidden="true" />
                          {module.topics.length} topics
                        </span>
                      </div>

                      <div className={`toggle-icon-wrap ${isExpanded ? 'rotated' : ''}`} aria-hidden="true">
                        <ChevronDownIcon size={16} />
                      </div>
                    </div>
                  </button>

                  {isExpanded && (
                    <div id={`module-content-${module.id}`} className="module-body-expanded">
                      {module.projectHeadline && (
                        <div className="module-project-banner">
                          <div className="project-banner-icon" aria-hidden="true">
                            <TerminalIcon size={15} />
                          </div>
                          <div className="project-banner-content">
                            <span className="project-banner-label">Module project:</span>
                            <span className="project-banner-title">{module.projectHeadline}</span>
                          </div>
                        </div>
                      )}

                      <div className="topics-sublist">
                        {module.topics.map((topic, tIdx) => {
                          const isTopicExpanded = !!expandedTopics[topic.id];
                          const topicPanelId = `topic-details-${topic.id}`;

                          return (
                            <div
                              key={topic.id}
                              className={`topic-ledger-row ${isTopicExpanded ? 'is-topic-expanded' : ''}`}
                            >
                              <button
                                type="button"
                                className="topic-item-header"
                                onClick={() => toggleTopic(topic.id)}
                                aria-expanded={isTopicExpanded}
                                aria-controls={topicPanelId}
                              >
                                <span className="topic-title-row">
                                  <span className="topic-index-badge">
                                    {String(module.moduleNumber).padStart(2, '0')}.{tIdx + 1}
                                  </span>
                                  <span className="topic-title">{topic.title}</span>
                                </span>

                                <span className="topic-meta-row">
                                  <span className="topic-duration-tag">
                                    <ClockIcon size={12} aria-hidden="true" /> {topic.duration}
                                  </span>
                                  <span className={`topic-expand-indicator ${isTopicExpanded ? 'is-open' : ''}`}>
                                    {isTopicExpanded ? (
                                      <>
                                        <span>Hide lab</span>
                                        <ChevronUpIcon size={14} aria-hidden="true" />
                                      </>
                                    ) : (
                                      <>
                                        <span>Skills &amp; lab</span>
                                        <ChevronDownIcon size={14} aria-hidden="true" />
                                      </>
                                    )}
                                  </span>
                                </span>
                              </button>

                              <div className="topic-summary-wrap">
                                <span className="topic-summary-label">In this topic</span>
                                <p className="topic-summary">{topic.summary}</p>
                              </div>

                              {isTopicExpanded && (
                                <div id={topicPanelId} className="topic-deep-details">
                                  <div className="takeaways-block">
                                    <span className="takeaways-heading">Skills you will practice</span>
                                    <ul className="takeaways-list">
                                      {topic.keyTakeaways.map((takeaway, kIdx) => (
                                        <li key={kIdx} className="takeaway-item">
                                          <CheckCircleIcon size={14} className="takeaway-check" aria-hidden="true" />
                                          <span>{takeaway}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>

                                  {topic.handsOnLab && (
                                    <div className="topic-lab-callout">
                                      <div className="lab-label">
                                        <TerminalIcon size={13} aria-hidden="true" />
                                        <span>Hands-on lab</span>
                                      </div>
                                      <div className="lab-desc">{topic.handsOnLab}</div>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      <div className="module-footer-action">
                        <span className="footer-action-note">
                          Included in {course.title}
                        </span>
                        {onApplyForCourse && (
                          <button
                            type="button"
                            className="btn-enroll-module"
                            onClick={() => onApplyForCourse(course.slug)}
                          >
                            <span>Enquire about this course</span>
                            <ArrowRightIcon size={14} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
