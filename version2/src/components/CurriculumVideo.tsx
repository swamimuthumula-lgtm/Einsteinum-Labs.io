import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { PracticeStudio, type PracticeDataFile, type PracticeMode } from './PracticeStudio';
import { YouTubeCleanPlayer } from './YouTubeCleanPlayer';
import { getResourceKind, isDataResource, parseIpynbCells } from '../lib/notebook';
import { resolveVideoSource } from '../lib/videoEmbed';

export type TopicResource = {
  title: string;
  url: string;
  type?: string;
  size?: string;
};

export type TopicRecording = {
  id: string;
  title: string;
  session_date?: string;
  duration?: string;
  video_url: string;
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
  content?: {
    resources?: TopicResource[];
    recordings?: TopicRecording[];
    transcript?: string | null;
  } | null;
};

type TranscriptCue = {
  time: string;
  text: string;
};

function parseTranscriptCues(raw?: string | null): TranscriptCue[] {
  const text = (raw ?? '').replace(/\r\n/g, '\n').trim();
  if (!text) return [];

  const lines = text.split('\n');
  const cues: TranscriptCue[] = [];
  let currentTime = '';
  let buffer: string[] = [];

  const flush = () => {
    const joined = buffer.join(' ').trim();
    if (joined) {
      cues.push({ time: currentTime, text: joined });
    }
    buffer = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line === 'WEBVTT' || /^\d+$/.test(line)) {
      if (!line && buffer.length > 0) flush();
      continue;
    }
    const vttMatch = line.match(
      /^(\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d{3})?)\s*-->\s*\d{1,2}:\d{2}/,
    );
    if (vttMatch) {
      if (buffer.length > 0) flush();
      currentTime = vttMatch[1].replace(/[.,]\d{3}$/, '');
      continue;
    }
    const inlineBracket = line.match(/^\[?(\d{1,2}:\d{2}(?::\d{2})?)\]?\s+(.+)$/);
    if (inlineBracket && !line.includes('-->')) {
      if (buffer.length > 0) flush();
      currentTime = inlineBracket[1];
      buffer.push(inlineBracket[2]);
      continue;
    }
    buffer.push(line.replace(/<[^>]+>/g, ''));
  }
  if (buffer.length > 0) flush();
  return cues;
}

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
  completedCount?: number;
  totalTopics?: number;
  saving?: boolean;
  progressMessage?: string;
  onSelectTopic?: (topicId: string) => void;
  onToggleComplete?: () => void;
  onEditTopic?: () => void;
  focusMode?: boolean;
  onToggleFocusMode?: () => void;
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
  completedCount = 0,
  totalTopics = 0,
  saving = false,
  progressMessage,
  onSelectTopic,
  onToggleComplete,
  onEditTopic,
  focusMode = false,
  onToggleFocusMode,
  onBack,
}: CurriculumVideoProps) {
  const takeaways = Array.isArray(topic.key_takeaways) ? topic.key_takeaways : [];
  const resources = useMemo(() => getSafeResources(topic), [topic]);
  const recordings = useMemo(() => {
    const raw = Array.isArray(topic.content?.recordings) ? topic.content.recordings : [];
    const list = raw.filter(
      (rec): rec is TopicRecording =>
        Boolean(rec && typeof rec.title === 'string' && typeof rec.video_url === 'string' && /^https?:\/\//i.test(rec.video_url)),
    );
    const primaryUrl = topic.video_url?.trim();
    if (primaryUrl && /^https?:\/\//i.test(primaryUrl) && !list.some((r) => r.video_url === primaryUrl)) {
      return [
        { id: 'primary', title: 'Main class recording', video_url: primaryUrl, duration: topic.duration ?? undefined },
        ...list,
      ];
    }
    return list;
  }, [topic]);

  const [activeRecordingId, setActiveRecordingId] = useState<string>(recordings[0]?.id ?? 'primary');
  useEffect(() => {
    setActiveRecordingId(recordings[0]?.id ?? 'primary');
  }, [topic.id, recordings]);

  const activeRecording = recordings.find((r) => r.id === activeRecordingId) ?? recordings[0] ?? null;
  const activeVideoUrl = activeRecording?.video_url ?? topic.video_url;

  const runnableResources = useMemo(
    () => resources.filter((file) => getResourceKind(file) !== 'other'),
    [resources],
  );
  const dataResources: PracticeDataFile[] = useMemo(
    () => resources.filter((file) => isDataResource(file)),
    [resources],
  );
  const video = resolveVideoSource(activeVideoUrl);
  const hasVideo = video.kind !== 'none';

  const defaultLabMode: PracticeMode = useMemo(() => {
    const hasPython = runnableResources.some((f) => {
      const kind = getResourceKind(f);
      return kind === 'ipynb' || kind === 'py';
    });
    const hasSql = runnableResources.some((f) => getResourceKind(f) === 'sql');
    return hasPython && !hasSql ? 'python' : 'sql';
  }, [runnableResources]);

  const [activeTab, setActiveTab] = useState<'takeaways' | 'lab' | 'transcript'>('takeaways');
  const [transcriptQuery, setTranscriptQuery] = useState('');
  const transcriptCues = useMemo(
    () => parseTranscriptCues(topic.content?.transcript),
    [topic.content?.transcript],
  );
  const filteredCues = useMemo(() => {
    const q = transcriptQuery.trim().toLowerCase();
    if (!q) return transcriptCues;
    return transcriptCues.filter(
      (c) => c.text.toLowerCase().includes(q) || c.time.toLowerCase().includes(q),
    );
  }, [transcriptCues, transcriptQuery]);
  const [labMode, setLabMode] = useState<PracticeMode>(defaultLabMode);
  const [labOpenedOnce, setLabOpenedOnce] = useState(false);
  const [pendingSql, setPendingSql] = useState<{ sql: string; fileName: string } | null>(null);
  const [pendingCode, setPendingCode] = useState<{
    code: string;
    fileName: string;
    isNotebook?: boolean;
  } | null>(null);
  const [openingFileUrl, setOpeningFileUrl] = useState<string | null>(null);
  const [fileError, setFileError] = useState('');
  const labSectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setLabMode(defaultLabMode);
    setFileError('');
  }, [topic.id, defaultLabMode]);

  const openLabTab = useCallback(() => {
    setActiveTab('lab');
    setLabOpenedOnce(true);
  }, []);

  const clearPendingSql = useCallback(() => setPendingSql(null), []);
  const clearPendingCode = useCallback(() => setPendingCode(null), []);

  const handleOpenFileInLab = useCallback(
    async (file: TopicResource) => {
      const kind = getResourceKind(file);
      if (kind === 'other') return;

      setFileError('');
      setOpeningFileUrl(file.url);

      try {
        const res = await fetch(file.url);
        if (!res.ok) {
          throw new Error(`Could not load "${file.title}" (HTTP ${res.status}).`);
        }
        const rawText = await res.text();

        if (kind === 'sql') {
          const fileName = /\.sql$/i.test(file.title) ? file.title : `${file.title}.sql`;
          setPendingSql({ sql: rawText, fileName });
          setLabMode('sql');
        } else {
          const isNotebook = kind === 'ipynb';
          if (isNotebook) {
            // Validate JSON & cells before opening
            parseIpynbCells(rawText);
          }
          const ext = isNotebook ? '.ipynb' : '.py';
          const fileName = /\.(ipynb|py)$/i.test(file.title)
            ? file.title
            : `${file.title}${ext}`;
          setPendingCode({ code: rawText, fileName, isNotebook });
          setLabMode('python');
        }

        setActiveTab('lab');
        setLabOpenedOnce(true);
        window.requestAnimationFrame(() => {
          labSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        });
      } catch (err) {
        setFileError(
          err instanceof Error ? err.message : `Unable to open "${file.title}" in the lab.`,
        );
      } finally {
        setOpeningFileUrl(null);
      }
    },
    [],
  );

  return (
    <div className="portal-content">
      <div className="portal-lesson-topbar">
        <button type="button" className="portal-back-link" onClick={onBack}>
          <IconArrowLeft size={15} />
          <span>Back to {courseTitle}</span>
        </button>

        <div className="portal-lesson-topbar-actions">
          {onToggleFocusMode && (
            <button
              type="button"
              className={`portal-secondary${focusMode ? ' is-active' : ''}`}
              onClick={onToggleFocusMode}
              title={focusMode ? 'Show sidebar' : 'Hide sidebar for wider video & lab'}
            >
              {focusMode ? 'Show sidebar' : 'Hide sidebar'}
            </button>
          )}
          {onEditTopic && (
            <button type="button" className="portal-secondary" onClick={onEditTopic}>
              <IconEdit size={14} /> Edit topic &amp; video
            </button>
          )}
          {onToggleComplete && (
            <button
              type="button"
              className={completed ? 'portal-secondary is-active' : 'portal-primary'}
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
                <>
                  <IconCheck size={14} /> Complete the class
                </>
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

      <div className={`portal-lesson-layout${focusMode ? ' is-focused' : ''}`}>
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

          {recordings.length > 1 && (
            <div className="portal-recordings-bar" role="tablist" aria-label="Daily class recordings">
              <span className="portal-recordings-label">Class recordings:</span>
              <div className="portal-recordings-list">
                {recordings.map((rec) => {
                  const isActive = rec.id === activeRecording?.id;
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      className={`portal-recording-pill ${isActive ? 'is-active' : ''}`}
                      onClick={() => setActiveRecordingId(rec.id)}
                    >
                      <IconPlay size={11} />
                      <span>{rec.title}</span>
                      {rec.session_date && <small>{rec.session_date}</small>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="portal-video-stage">
            {video.kind === 'embed' && video.provider === 'youtube' && video.youtubeId ? (
              <YouTubeCleanPlayer
                videoId={video.youtubeId}
                title={activeRecording?.title || topic.title}
              />
            ) : video.kind === 'embed' ? (
              <div className="portal-video-embed">
                <iframe
                  src={video.src}
                  title={activeRecording?.title || topic.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              </div>
            ) : video.kind === 'external' ? (
              <div className="portal-video-empty">
                <span className="portal-video-empty-icon">
                  <IconPlay size={22} />
                </span>
                <span className="portal-video-empty-badge">Microsoft Stream</span>
                <strong>{activeRecording?.title || topic.title}</strong>
                <p>
                  This recording is hosted on SharePoint / Microsoft Stream. Open it in Microsoft
                  Stream to watch, or paste Stream&apos;s <code>embed.aspx</code> code in Topic
                  Settings for inline playback.
                </p>
                <a
                  href={video.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="portal-primary"
                  style={{ marginTop: '14px', textDecoration: 'none' }}
                >
                  Watch on Microsoft Stream ↗
                </a>
              </div>
            ) : video.kind === 'file' ? (
              <video
                controls
                controlsList="nodownload"
                onContextMenu={(e) => e.preventDefault()}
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
                    ? 'Click "Edit topic & video" above to add a Microsoft Stream, YouTube, Vimeo, Loom, Google Drive, or direct MP4 video link.'
                    : 'The recording for this topic has not been uploaded yet. Review the hands-on lab and key takeaways below while you prepare.'}
                </p>
              </div>
            )}
          </div>

          <div className="portal-lesson-below-grid" aria-label="Lesson details and class files">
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
              </dl>
              {totalTopics > 0 && (
                <div className="portal-lesson-progress-box">
                  <div className="portal-lesson-progress-head">
                    <span>Course progress</span>
                    <strong>
                      {completedCount}/{totalTopics} classes (
                      {Math.round((completedCount / totalTopics) * 100)}%)
                    </strong>
                  </div>
                  <div className="portal-progress-track" aria-hidden="true">
                    <div
                      className="portal-progress-fill"
                      style={{
                        width: `${Math.min(100, Math.round((completedCount / totalTopics) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              )}
              {onToggleComplete && (
                <div style={{ marginTop: '12px' }}>
                  <button
                    type="button"
                    className={completed ? 'portal-secondary is-active' : 'portal-primary'}
                    style={{ width: '100%', justifyContent: 'center' }}
                    onClick={onToggleComplete}
                    disabled={saving}
                  >
                    {saving ? (
                      'Saving…'
                    ) : completed ? (
                      <>
                        <IconCheck size={14} /> Class completed
                      </>
                    ) : (
                      <>
                        <IconCheck size={14} /> Complete the class
                      </>
                    )}
                  </button>
                </div>
              )}
              {(prevTopic || nextTopic) && onSelectTopic && (
                <div className="portal-rail-nav" style={{ marginTop: '14px' }}>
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
              )}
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
                    const kind = getResourceKind(file);
                    const isRunnable = kind !== 'other';
                    const isOpening = openingFileUrl === file.url;
                    const meta = [file.type?.toUpperCase(), file.size].filter(Boolean).join(' · ');

                    if (isRunnable) {
                      return (
                        <div
                          key={`${file.title}-${file.url}`}
                          className="portal-resource-item is-runnable"
                        >
                          <button
                            type="button"
                            className="portal-resource-open"
                            disabled={isOpening}
                            onClick={() => void handleOpenFileInLab(file)}
                            title={`Open ${file.title} in Hands-on lab`}
                          >
                            <span className="portal-resource-icon">
                              <IconFileText size={15} />
                            </span>
                            <span className="portal-resource-copy">
                              <b>{file.title}</b>
                              <small>
                                {isOpening
                                  ? 'Opening in Hands-on lab…'
                                  : meta
                                    ? `${meta} · Open in lab`
                                    : 'Open in Hands-on lab'}
                              </small>
                            </span>
                            <span className="portal-resource-lab-pill">
                              <IconPlay size={10} />
                              <span>{isOpening ? 'Loading' : 'Lab'}</span>
                            </span>
                          </button>
                          <a
                            className="portal-resource-dl-btn"
                            href={file.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            download
                            title={`Download ${file.title}`}
                            aria-label={`Download ${file.title}`}
                          >
                            <IconDownload size={14} />
                          </a>
                        </div>
                      );
                    }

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
          </div>

          <section ref={labSectionRef} className="portal-lesson-section portal-lesson-tabs-card">
            <div className="portal-lesson-tabs-bar" role="tablist" aria-label="Lesson workspace">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'takeaways'}
                className={`portal-lesson-tab ${activeTab === 'takeaways' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('takeaways')}
              >
                <IconCheck size={14} />
                <span>Key takeaways</span>
                {takeaways.length > 0 && (
                  <span className="portal-lesson-tab-count">{takeaways.length}</span>
                )}
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'lab'}
                className={`portal-lesson-tab ${activeTab === 'lab' ? 'is-active' : ''}`}
                onClick={openLabTab}
              >
                <IconTerminal size={14} />
                <span>Hands-on lab</span>
                <span className="portal-lesson-tab-badge">Interactive</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'transcript'}
                className={`portal-lesson-tab ${activeTab === 'transcript' ? 'is-active' : ''}`}
                onClick={() => setActiveTab('transcript')}
              >
                <IconFileText size={14} />
                <span>Transcript</span>
                {transcriptCues.length > 0 && (
                  <span className="portal-lesson-tab-count">{transcriptCues.length}</span>
                )}
              </button>
            </div>

            {activeTab === 'takeaways' && (
              <div className="portal-lesson-tabpanel" role="tabpanel">
                {takeaways.length > 0 ? (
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
                ) : (
                  <p className="portal-lab-body">
                    Key takeaways for this lesson will be added by your instructor.
                  </p>
                )}
              </div>
            )}

            <div
              className="portal-lesson-tabpanel"
              role="tabpanel"
              style={{ display: activeTab === 'lab' ? 'block' : 'none' }}
            >
              {topic.hands_on_lab && (
                <div className="portal-lab-brief">
                  <div className="portal-lab-brief-head">
                    <span className="portal-lesson-section-icon">
                      <IconTerminal size={14} />
                    </span>
                    <strong>Lab brief</strong>
                  </div>
                  <p className="portal-lab-body">{topic.hands_on_lab}</p>
                </div>
              )}

              {runnableResources.length > 0 && (
                <div className="portal-lab-quickfiles">
                  <span className="portal-lab-quickfiles-label">Open class file:</span>
                  <div className="portal-lab-quickfiles-list">
                    {runnableResources.map((file) => {
                      const isOpening = openingFileUrl === file.url;
                      const kind = getResourceKind(file).toUpperCase();
                      return (
                        <button
                          key={`quick-${file.title}-${file.url}`}
                          type="button"
                          className="portal-lab-quickfile-btn"
                          disabled={isOpening}
                          onClick={() => void handleOpenFileInLab(file)}
                        >
                          <IconPlay size={11} />
                          <span>{isOpening ? 'Opening…' : file.title}</span>
                          <small>{kind}</small>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {fileError && (
                <p className="portal-inline-note is-error" role="alert">
                  {fileError}
                </p>
              )}

              {labOpenedOnce && (
                <div className="portal-embedded-lab">
                  <PracticeStudio
                    embedded
                    mode={labMode}
                    onModeChange={setLabMode}
                    initialSql={pendingSql}
                    onConsumeInitialSql={clearPendingSql}
                    initialCode={pendingCode}
                    onConsumeInitialCode={clearPendingCode}
                    dataFiles={dataResources}
                  />
                </div>
              )}
            </div>

            {activeTab === 'transcript' && (
              <div className="portal-lesson-tabpanel" role="tabpanel">
                {transcriptCues.length > 0 ? (
                  <div className="portal-transcript-wrap">
                    <div className="portal-transcript-toolbar">
                      <input
                        type="search"
                        className="portal-transcript-search"
                        value={transcriptQuery}
                        onChange={(e) => setTranscriptQuery(e.target.value)}
                        placeholder="Search transcript…"
                        aria-label="Search transcript"
                      />
                      <span className="portal-transcript-count">
                        {filteredCues.length} of {transcriptCues.length} lines
                      </span>
                    </div>
                    <div className="portal-transcript-list">
                      {filteredCues.map((cue, idx) => (
                        <div key={`${cue.time}-${idx}`} className="portal-transcript-cue">
                          {cue.time && <span className="portal-transcript-time">{cue.time}</span>}
                          <span className="portal-transcript-text">{cue.text}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="portal-lab-body">
                    No transcript has been added for this lesson yet. Instructors can upload a
                    <code>.vtt</code>, <code>.srt</code>, or text transcript in Topic Settings.
                  </p>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
