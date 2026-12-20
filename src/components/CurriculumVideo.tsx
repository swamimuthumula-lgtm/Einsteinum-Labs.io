import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconClock,
  IconDownload,
  IconEdit,
  IconFileText,
  IconLayers,
  IconPlay,
  IconTerminal,
} from './PortalIcons';
import { resolveVideoSource } from '../lib/videoEmbed';

export type TopicResource = {
  title: string;
  url: string;
  type?: string;
  size?: string;
};

export type CurriculumVideoTopic = {
  id: string;
  title: string;
  duration: string | null;
  summary: string | null;
  key_takeaways: string[];
  hands_on_lab: string | null;
  video_url?: string | null;
  poster_url?: string | null;
  resources?: TopicResource[] | null;
  content?: { resources?: TopicResource[] } | null;
};

function getSafeResources(topic: CurriculumVideoTopic): TopicResource[] {
  const raw = Array.isArray(topic.resources)
    ? topic.resources
    : Array.isArray(topic.content?.resources)
      ? topic.content.resources
      : [];
  return raw.filter(
    (item): item is TopicResource =>
      Boolean(item && typeof item.title === 'string' && typeof item.url === 'string' && /^https?:\/\//i.test(item.url)),
  );
}

type NavTopic = {
  id: string;
  title: string;
};

type CurriculumVideoProps = {
  courseTitle: string;
  moduleTitle?: string;
  moduleNumber?: number;
  topic: CurriculumVideoTopic;
  prevTopic?: NavTopic | null;
  nextTopic?: NavTopic | null;
  completed?: boolean;
  saving?: boolean;
  progressMessage?: string;
  onSelectTopic?: (topicId: string) => void;
  onToggleComplete?: () => void;
  onEditTopic?: () => void;
  onBack: () => void;
};

export function CurriculumVideo({
  courseTitle,
  moduleTitle,
  moduleNumber,
  topic,
  prevTopic = null,
  nextTopic = null,
  completed = false,
  saving = false,
  progressMessage,
  onSelectTopic,
  onToggleComplete,
  onEditTopic,
  onBack,
}: CurriculumVideoProps) {
  const takeaways = Array.isArray(topic.key_takeaways) ? topic.key_takeaways : [];
  const resources = getSafeResources(topic);
  const video = resolveVideoSource(topic.video_url);
  const hasVideo = video.kind !== 'none';

  return (
    <div className="portal-content">
      <div className="portal-lesson-topbar">
        <button type="button" className="portal-back-link" onClick={onBack}>
          <IconArrowLeft size={15} />
          <span>Back to {courseTitle}</span>
        </button>

        <div className="portal-lesson-topbar-actions">
          {onEditTopic && (
            <button type="button" className="portal-secondary" onClick={onEditTopic}>
              <IconEdit size={14} /> Edit topic &amp; video
            </button>
          )}
          {onToggleComplete && (
            <button
              type="button"
              className={completed ? 'portal-secondary' : 'portal-primary'}
              onClick={onToggleComplete}
              disabled={saving}
            >
              {saving ? (
                'Saving…'
              ) : completed ? (
                <>
                  <IconCheck size={14} /> Completed
                </>
              ) : (
                'Mark complete'
              )}
            </button>
          )}
        </div>
      </div>

      {progressMessage && (
        <p className="portal-inline-note" role="status">
          {progressMessage}
        </p>
      )}

      <div className="portal-lesson-layout">
        <div className="portal-lesson-main">
          <header className="portal-lesson-header">
            <h1>{topic.title}</h1>
            <p>{topic.summary || 'Lesson summary will be added by your instructor.'}</p>
            <div className="portal-lesson-meta-row">
              {moduleNumber != null && (
                <span className="portal-meta-chip">
                  <IconLayers size={13} />
                  Module {String(moduleNumber).padStart(2, '0')}
                </span>
              )}
              {topic.duration && (
                <span className="portal-meta-chip">
                  <IconClock size={13} />
                  {topic.duration}
                </span>
              )}
              <span className={`portal-meta-chip ${hasVideo ? 'is-done' : 'is-pending'}`}>
                {hasVideo ? 'Video ready' : 'Video pending'}
              </span>
              {completed && (
                <span className="portal-meta-chip is-done">
                  <IconCheck size={12} /> Completed
                </span>
              )}
            </div>
          </header>

          <div className="portal-video-stage">
            {video.kind === 'embed' ? (
              <div className="portal-video-embed">
                <iframe
                  src={video.src}
                  title={topic.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              </div>
            ) : video.kind === 'file' ? (
              <video
                controls
                preload="metadata"
                poster={topic.poster_url ?? undefined}
                src={video.src}
              >
                Your browser does not support video playback.
              </video>
            ) : (
              <div className="portal-video-empty">
                <span className="portal-video-empty-icon">
                  <IconPlay size={22} />
                </span>
                <span className="portal-video-empty-badge">Recorded session</span>
                <strong>Video coming soon</strong>
                <p>
                  {onEditTopic
                    ? 'Click "Edit topic & video" above to add a YouTube, Vimeo, Loom, Google Drive, or direct MP4 video link.'
                    : 'The recording for this topic has not been uploaded yet. Review the hands-on lab and key takeaways below while you prepare.'}
                </p>
              </div>
            )}
          </div>

          <section className="portal-lesson-section">
            <div className="portal-lesson-section-head">
              <span className="portal-lesson-section-icon">
                <IconTerminal size={15} />
              </span>
              <h2>Hands-on lab</h2>
            </div>
            <p className="portal-lab-body">
              {topic.hands_on_lab || 'Lab instructions will be added by the instructor.'}
            </p>
          </section>

          {takeaways.length > 0 && (
            <section className="portal-lesson-section">
              <div className="portal-lesson-section-head">
                <span className="portal-lesson-section-icon">
                  <IconCheck size={15} />
                </span>
                <h2>Key takeaways</h2>
              </div>
              <ul className="portal-takeaways-list">
                {takeaways.map((item) => (
                  <li key={item}>
                    <span className="portal-takeaway-check">
                      <IconCheck size={12} />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="portal-lesson-rail" aria-label="Lesson details">
          <div className="portal-rail-card">
            <h3>Lesson details</h3>
            <dl className="portal-rail-dl">
              <div>
                <dt>Course</dt>
                <dd>{courseTitle}</dd>
              </div>
              {moduleTitle && (
                <div>
                  <dt>Module</dt>
                  <dd>
                    {moduleNumber != null ? `${String(moduleNumber).padStart(2, '0')} · ` : ''}
                    {moduleTitle}
                  </dd>
                </div>
              )}
              <div>
                <dt>Format</dt>
                <dd>{topic.duration || 'Core Topic'}</dd>
              </div>
              <div>
                <dt>Recording</dt>
                <dd>{hasVideo ? 'Available' : 'Coming soon'}</dd>
              </div>
              <div>
                <dt>Takeaways</dt>
                <dd>{takeaways.length}</dd>
              </div>
              <div>
                <dt>Class files</dt>
                <dd>{resources.length}</dd>
              </div>
            </dl>
          </div>

          <div className="portal-rail-card">
            <div className="portal-rail-card-head">
              <h3>Class files</h3>
              {resources.length > 0 && (
                <span className="portal-count-pill">{resources.length}</span>
              )}
            </div>

            {resources.length > 0 ? (
              <div className="portal-resource-list">
                {resources.map((file) => {
                  const meta = [file.type?.toUpperCase(), file.size].filter(Boolean).join(' · ');
                  return (
                    <a
                      key={`${file.title}-${file.url}`}
                      className="portal-resource-item"
                      href={file.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span className="portal-resource-icon">
                        <IconFileText size={15} />
                      </span>
                      <span className="portal-resource-copy">
                        <b>{file.title}</b>
                        <small>{meta || 'Resource link'}</small>
                      </span>
                      <span className="portal-resource-dl" aria-hidden="true">
                        <IconDownload size={14} />
                      </span>
                    </a>
                  );
                })}
              </div>
            ) : (
              <div className="portal-resource-empty">
                <span className="portal-resource-empty-icon">
                  <IconFileText size={16} />
                </span>
                <strong>No files attached yet</strong>
                <small>
                  Slides, SQL scripts, notebooks, and datasets for this class will appear here.
                </small>
              </div>
            )}
          </div>

          {(prevTopic || nextTopic) && onSelectTopic && (
            <div className="portal-rail-card">
              <h3>Lesson navigation</h3>
              <div className="portal-rail-nav">
                <button
                  type="button"
                  className="portal-secondary"
                  disabled={!prevTopic}
                  onClick={() => prevTopic && onSelectTopic(prevTopic.id)}
                >
                  <IconArrowLeft size={14} /> Previous
                </button>
                <button
                  type="button"
                  className="portal-primary"
                  disabled={!nextTopic}
                  onClick={() => nextTopic && onSelectTopic(nextTopic.id)}
                >
                  Next <IconArrowRight size={14} />
                </button>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
