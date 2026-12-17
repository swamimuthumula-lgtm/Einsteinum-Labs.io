import { useState } from 'react';
import type { Course } from '../types';

interface Props { course: Course }

export const CurriculumRoadmap = ({ course }: Props) => {
  const [activeStage, setActiveStage] = useState(0);
  const chunkSize = Math.max(1, Math.ceil(course.modules.length / 4));
  const stages = Array.from({ length: Math.ceil(course.modules.length / chunkSize) }, (_, index) =>
    course.modules.slice(index * chunkSize, (index + 1) * chunkSize)
  );

  return (
    <div className="curriculum-roadmap" aria-label={`${course.title} learning roadmap`}>
      <div className="curriculum-roadmap-header">
        <div>
          <span className="curriculum-roadmap-kicker">Learning roadmap</span>
          <h3>How the {course.title} path unfolds</h3>
        </div>
        <span className="curriculum-roadmap-meta">
          {course.modules.length} modules · {course.duration.replace(/^\d+\s+Modules?\s*·?\s*/i, '')}
          {course.projects?.length ? ` · ${course.projects.length} applied projects` : ''}
        </span>
      </div>
      <ol className="curriculum-roadmap-grid">
        {stages.map((stage, index) => {
          const first = stage[0];
          const last = stage[stage.length - 1];
          const topics = stage.reduce((sum, module) => sum + module.topics.length, 0);
          const selectStage = () => {
            setActiveStage(index);
            const target = document.getElementById(`module-${first.id}`);
            const button = target?.querySelector<HTMLButtonElement>('.module-header-btn');
            button?.click();
            target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          };
          return (
            <li key={first.id} className={`curriculum-roadmap-stage ${activeStage === index ? 'is-active' : ''}`}>
              <button type="button" className="curriculum-roadmap-stage-button" onClick={selectStage} aria-label={`Open ${first.title}`}>
              <span className="curriculum-roadmap-number">0{index + 1}</span>
              <div className="curriculum-roadmap-stage-content">
                <span className="curriculum-roadmap-range">
                  Module {first.moduleNumber}{stage.length > 1 ? `–${last.moduleNumber}` : ''}
                </span>
                <strong>{first.title}{stage.length > 1 ? ` + ${stage.length - 1} more` : ''}</strong>
                <span className="curriculum-roadmap-topics">{topics} topics{first.sectionGroup ? ` · ${first.sectionGroup}` : ''}</span>
              </div>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
};
