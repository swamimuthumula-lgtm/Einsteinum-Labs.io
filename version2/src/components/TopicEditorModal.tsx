import { useEffect, useRef, useState } from 'react';
import {
  customAuth,
  CustomAuthError,
  getCustomToken,
} from '../lib/customAuth';
import { extractVideoUrlFromInput, resolveVideoSource } from '../lib/videoEmbed';
import type { CurriculumVideoTopic, TopicRecording, TopicResource } from './CurriculumVideo';
import { IconClose, IconPlus, IconTrash, IconUpload } from './PortalIcons';

type ModuleOption = {
  id: string;
  module_number: number;
  title: string;
};

type TopicEditorModalProps = {
  mode: 'create' | 'edit';
  modules: ModuleOption[];
  defaultModuleId: string;
  initialTopic?: (CurriculumVideoTopic & { module_id: string }) | null;
  onClose: () => void;
  onSaved: (topicId: string) => void;
  onDeleted?: () => void;
  onAuthExpired: () => void;
};

type ResourceDraft = {
  title: string;
  type: string;
  size: string;
  url: string;
  isLink?: boolean;
};

const MAX_RESOURCE_SIZE = 200 * 1024 * 1024;
const DIRECT_UPLOAD_THRESHOLD = 4 * 1024 * 1024;
const RESOURCE_ACCEPT =
  '.pdf,.sql,.py,.ipynb,.csv,.xlsx,.xls,.doc,.docx,.ppt,.pptx,.txt,.md,.json,.zip,.png,.jpg,.jpeg,.webp';

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });
}

function cleanTitleFromFilename(name: string): string {
  const withoutExt = name.replace(/\.[^.]+$/, '');
  return withoutExt.replace(/[_-]+/g, ' ').trim() || name;
}

function extractInitialResources(topic?: CurriculumVideoTopic | null): ResourceDraft[] {
  const raw = Array.isArray(topic?.resources)
    ? topic.resources
    : Array.isArray(topic?.content?.resources)
      ? topic.content.resources
      : [];
  return raw.map((item) => ({
    title: item.title ?? '',
    type: item.type ?? 'PDF',
    size: item.size ?? '',
    url: item.url ?? '',
  }));
}

type RecordingDraft = {
  id: string;
  title: string;
  session_date: string;
  duration: string;
  video_url: string;
};

function extractInitialRecordings(topic?: CurriculumVideoTopic | null): RecordingDraft[] {
  const raw = Array.isArray(topic?.content?.recordings) ? topic.content.recordings : [];
  return raw.map((item, idx) => ({
    id: item.id || `rec-${idx + 1}`,
    title: item.title ?? '',
    session_date: item.session_date ?? '',
    duration: item.duration ?? '',
    video_url: item.video_url ?? '',
  }));
}

export function TopicEditorModal({
  mode,
  modules,
  defaultModuleId,
  initialTopic,
  onClose,
  onSaved,
  onDeleted,
  onAuthExpired,
}: TopicEditorModalProps) {
  const [moduleId, setModuleId] = useState(initialTopic?.module_id ?? defaultModuleId);
  const [title, setTitle] = useState(initialTopic?.title ?? '');
  const [duration, setDuration] = useState(initialTopic?.duration ?? 'Core Topic');
  const [summary, setSummary] = useState(initialTopic?.summary ?? '');
  const [videoUrl, setVideoUrl] = useState(initialTopic?.video_url ?? '');
  const [posterUrl, setPosterUrl] = useState(initialTopic?.poster_url ?? '');
  const [handsOnLab, setHandsOnLab] = useState(initialTopic?.hands_on_lab ?? '');
  const [takeawaysText, setTakeawaysText] = useState(
    Array.isArray(initialTopic?.key_takeaways) ? initialTopic.key_takeaways.join('\n') : '',
  );
  const [resources, setResources] = useState<ResourceDraft[]>(() =>
    extractInitialResources(initialTopic),
  );
  const [recordings, setRecordings] = useState<RecordingDraft[]>(() =>
    extractInitialRecordings(initialTopic),
  );
  const [transcript, setTranscript] = useState<string>(initialTopic?.content?.transcript ?? '');
  const transcriptFileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [uploadNotice, setUploadNotice] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const detectedVideo = resolveVideoSource(videoUrl);

  const addResourceLinkRow = () => {
    setResources((current) => [
      ...current,
      { title: '', type: 'LINK', size: '', url: '', isLink: true },
    ]);
  };

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const token = getCustomToken();
    if (!token) {
      onAuthExpired();
      return;
    }

    setError('');
    setUploadError('');
    setUploadNotice('');
    setUploadingFiles(true);
    const files = Array.from(fileList);
    let uploadedCount = 0;

    try {
      for (const file of files) {
        if (file.size === 0) {
          throw new Error(`"${file.name}" is empty.`);
        }
        if (file.size > MAX_RESOURCE_SIZE) {
          throw new Error(`"${file.name}" exceeds the 200 MB upload limit.`);
        }

        setUploadStatus(`Uploading ${file.name}…`);
        let uploadedUrl = '';
        let uploadedName = file.name;
        let uploadedType = 'FILE';
        let uploadedSizeLabel = '';

        if (file.size > DIRECT_UPLOAD_THRESHOLD) {
          const signed = await customAuth('admin.createResourceUploadUrl', {
            token,
            moduleId,
            topicId: initialTopic?.id,
            fileName: file.name,
            fileSize: file.size,
          });
          if (!signed.signedUrl || !signed.publicUrl) {
            throw new Error(`Could not initialize direct upload for "${file.name}".`);
          }
          const putRes = await fetch(signed.signedUrl, {
            method: 'PUT',
            headers: {
              'Content-Type': file.type || 'application/octet-stream',
            },
            body: file,
          });
          if (!putRes.ok) {
            throw new Error(`Direct upload failed for "${file.name}" (HTTP ${putRes.status}).`);
          }
          uploadedUrl = signed.publicUrl;
          uploadedName = signed.fileName ?? file.name;
          uploadedType = signed.fileType ?? 'FILE';
          uploadedSizeLabel = signed.fileSizeLabel ?? '';
        } else {
          const fileBase64 = await readFileAsBase64(file);
          const res = await customAuth('admin.uploadResource', {
            token,
            moduleId,
            topicId: initialTopic?.id,
            fileName: file.name,
            fileType: file.type,
            fileBase64,
          });

          if (!res.url) {
            throw new Error(`Upload did not return a file URL for "${file.name}".`);
          }
          uploadedUrl = res.url;
          uploadedName = res.fileName ?? file.name;
          uploadedType = res.fileType ?? 'FILE';
          uploadedSizeLabel = res.fileSizeLabel ?? '';
        }

        uploadedCount += 1;
        setResources((current) => [
          ...current,
          {
            title: cleanTitleFromFilename(uploadedName),
            type: uploadedType,
            size: uploadedSizeLabel,
            url: uploadedUrl,
          },
        ]);
      }
      if (uploadedCount > 0) {
        setUploadNotice(
          `${uploadedCount} file${uploadedCount === 1 ? '' : 's'} uploaded. Click "Save changes" below to attach to this topic.`,
        );
      }
    } catch (err) {
      if (err instanceof CustomAuthError && err.status === 401) {
        onAuthExpired();
        return;
      }
      const message = err instanceof Error ? err.message : 'Unable to upload file.';
      setUploadError(
        message.includes('Unknown action')
          ? 'Please redeploy supabase/functions/custom-auth in Supabase to enable class file uploads.'
          : message,
      );
    } finally {
      setUploadingFiles(false);
      setUploadStatus('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleVideoFileUpload = async (file: File | undefined) => {
    if (!file) return;
    setError('');

    if (file.size === 0) {
      setError(`"${file.name}" is empty.`);
      return;
    }
    if (file.size > MAX_RESOURCE_SIZE) {
      setError(`"${file.name}" exceeds the 200 MB upload limit.`);
      return;
    }

    const token = getCustomToken();
    if (!token) {
      onAuthExpired();
      return;
    }

    setUploadingVideo(true);
    try {
      let uploadedUrl = '';
      if (file.size > DIRECT_UPLOAD_THRESHOLD) {
        const signed = await customAuth('admin.createResourceUploadUrl', {
          token,
          moduleId,
          topicId: initialTopic?.id,
          fileName: file.name,
          fileSize: file.size,
        });
        if (!signed.signedUrl || !signed.publicUrl) {
          throw new Error(`Could not initialize upload for "${file.name}".`);
        }
        const putRes = await fetch(signed.signedUrl, {
          method: 'PUT',
          headers: { 'Content-Type': file.type || 'video/mp4' },
          body: file,
        });
        if (!putRes.ok) {
          throw new Error(`Video upload failed (HTTP ${putRes.status}).`);
        }
        uploadedUrl = signed.publicUrl;
      } else {
        const fileBase64 = await readFileAsBase64(file);
        const res = await customAuth('admin.uploadResource', {
          token,
          moduleId,
          topicId: initialTopic?.id,
          fileName: file.name,
          fileType: file.type || 'video/mp4',
          fileBase64,
        });
        if (!res.url) {
          throw new Error(`Upload did not return a URL for "${file.name}".`);
        }
        uploadedUrl = res.url;
      }
      setVideoUrl(uploadedUrl);
    } catch (err) {
      if (err instanceof CustomAuthError && err.status === 401) {
        onAuthExpired();
        return;
      }
      setError(err instanceof Error ? err.message : 'Unable to upload video file.');
    } finally {
      setUploadingVideo(false);
      if (videoFileInputRef.current) videoFileInputRef.current.value = '';
    }
  };

  const updateResource = (index: number, key: keyof ResourceDraft, value: string) => {
    setResources((current) =>
      current.map((item, idx) => (idx === index ? { ...item, [key]: value } : item)),
    );
  };

  const removeResource = (index: number) => {
    setResources((current) => current.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');

    const trimmedTitle = title.trim();
    const trimmedVideo = videoUrl.trim();
    const trimmedPoster = posterUrl.trim();

    if (!moduleId) {
      setError('Please select a module for this topic.');
      return;
    }
    if (trimmedTitle.length < 2) {
      setError('Topic title must be at least 2 characters.');
      return;
    }
    if (trimmedVideo && !/^https?:\/\//i.test(trimmedVideo)) {
      setError('Video link must start with https:// or http://.');
      return;
    }
    if (trimmedPoster && !/^https?:\/\//i.test(trimmedPoster)) {
      setError('Poster URL must start with https:// or http://.');
      return;
    }

    const cleanResources: TopicResource[] = [];
    for (const row of resources) {
      const rTitle = row.title.trim();
      const rUrl = row.url.trim();
      if (!rTitle && !rUrl) continue;
      if (!rTitle || !/^https?:\/\//i.test(rUrl)) {
        setError('Each class file needs a title and a valid https:// or http:// URL.');
        return;
      }
      cleanResources.push({
        title: rTitle,
        url: rUrl,
        ...(row.type.trim() ? { type: row.type.trim() } : {}),
        ...(row.size.trim() ? { size: row.size.trim() } : {}),
      });
    }

    const cleanRecordings: TopicRecording[] = [];
    for (const rec of recordings) {
      const recTitle = rec.title.trim();
      const recUrl = extractVideoUrlFromInput(rec.video_url);
      if (!recTitle && !recUrl) continue;
      if (!recTitle || !/^https?:\/\//i.test(recUrl)) {
        setError('Each daily recording needs a title and a valid https:// or http:// URL.');
        return;
      }
      cleanRecordings.push({
        id: rec.id || `rec-${cleanRecordings.length + 1}`,
        title: recTitle,
        ...(rec.session_date.trim() ? { session_date: rec.session_date.trim() } : {}),
        ...(rec.duration.trim() ? { duration: rec.duration.trim() } : {}),
        video_url: recUrl,
      });
    }

    const token = getCustomToken();
    if (!token) {
      onAuthExpired();
      return;
    }

    const keyTakeaways = takeawaysText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    setSaving(true);
    try {
      const action = mode === 'create' ? 'admin.createTopic' : 'admin.updateTopic';
      const res = await customAuth(action, {
        token,
        ...(mode === 'edit' ? { topicId: initialTopic?.id } : {}),
        moduleId,
        title: trimmedTitle,
        duration: duration.trim() || 'Core Topic',
        summary: summary.trim(),
        videoUrl: trimmedVideo || null,
        posterUrl: trimmedPoster || null,
        handsOnLab: handsOnLab.trim(),
        keyTakeaways,
        resources: cleanResources,
        recordings: cleanRecordings,
        transcript: transcript.trim() || null,
      });

      const savedId = String((res.topic as { id?: string } | undefined)?.id ?? initialTopic?.id ?? '');
      onSaved(savedId);
    } catch (err) {
      if (err instanceof CustomAuthError && err.status === 401) {
        onAuthExpired();
        return;
      }
      const message = err instanceof Error ? err.message : 'Unable to save topic.';
      setError(
        message.includes('Unknown action')
          ? 'Please redeploy supabase/functions/custom-auth so topic creation and video editing are enabled.'
          : message,
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (mode !== 'edit' || !initialTopic?.id) return;
    if (!window.confirm(`Delete "${initialTopic.title}"? This cannot be undone.`)) return;

    const token = getCustomToken();
    if (!token) {
      onAuthExpired();
      return;
    }

    setDeleting(true);
    setError('');
    try {
      await customAuth('admin.deleteTopic', { token, topicId: initialTopic.id });
      onDeleted?.();
    } catch (err) {
      if (err instanceof CustomAuthError && err.status === 401) {
        onAuthExpired();
        return;
      }
      setError(err instanceof Error ? err.message : 'Unable to delete topic.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="portal-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="topic-editor-title"
      onClick={onClose}
    >
      <div className="portal-modal" onClick={(e) => e.stopPropagation()}>
        <div className="portal-modal-head">
          <div>
            <h2 id="topic-editor-title">
              {mode === 'create' ? 'Add new topic' : 'Edit topic & video'}
            </h2>
            <p>Add lesson content, a video link, hands-on lab notes, and class files.</p>
          </div>
          <button
            type="button"
            className="portal-modal-close"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <IconClose size={16} />
          </button>
        </div>

        <form className="portal-modal-body" onSubmit={handleSubmit}>
          {error && (
            <div className="v2-form-error" role="alert">
              {error}
            </div>
          )}

          <div className="portal-form-grid-2">
            <label className="portal-field">
              <span>Module *</span>
              <select
                value={moduleId}
                onChange={(e) => setModuleId(e.target.value)}
                required
              >
                {modules.map((mod) => (
                  <option key={mod.id} value={mod.id}>
                    {String(mod.module_number).padStart(2, '0')} · {mod.title}
                  </option>
                ))}
              </select>
            </label>

            <label className="portal-field">
              <span>Duration / label</span>
              <input
                type="text"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="e.g. 42 min video or Core Topic"
              />
            </label>
          </div>

          <label className="portal-field">
            <span>Topic title *</span>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Window Functions & Rolling Aggregations"
            />
          </label>

          <label className="portal-field">
            <span className="portal-field-label-row">
              <span>Video link</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                {videoUrl.trim() && (
                  <em className={`portal-detect-pill ${detectedVideo.kind !== 'none' ? 'is-ok' : 'is-bad'}`}>
                    {detectedVideo.label}
                  </em>
                )}
                <input
                  ref={videoFileInputRef}
                  type="file"
                  accept=".mp4,.webm,.mov,.m4v,video/*"
                  hidden
                  onChange={(e) => void handleVideoFileUpload(e.target.files?.[0])}
                />
                <button
                  type="button"
                  className="portal-mini-btn"
                  disabled={uploadingVideo}
                  onClick={() => videoFileInputRef.current?.click()}
                >
                  <IconUpload size={13} /> {uploadingVideo ? 'Uploading video…' : 'Upload .mp4'}
                </button>
              </span>
            </span>
            <input
              type="text"
              value={videoUrl}
              onChange={(e) => setVideoUrl(extractVideoUrlFromInput(e.target.value))}
              placeholder="Microsoft Stream embed.aspx / <iframe>, YouTube, Vimeo, or upload .mp4"
            />
            <small>
              For inline Microsoft Stream playback, use <strong>Share → Embed code</strong> in
              Stream (<code>embed.aspx</code>) and paste the <code>&lt;iframe&gt;</code> or URL
              here, or upload an <code>.mp4</code>/<code>.webm</code> file directly.
            </small>
          </label>

          <div className="portal-field">
            <div className="portal-field-row">
              <span>Daily class recordings (optional multi-session list)</span>
              <button
                type="button"
                className="portal-mini-btn"
                onClick={() =>
                  setRecordings((current) => [
                    ...current,
                    {
                      id: `rec-${Date.now()}`,
                      title: `Day ${String(current.length + 1).padStart(2, '0')} · Live Session`,
                      session_date: new Date().toISOString().slice(0, 10),
                      duration: '',
                      video_url: '',
                    },
                  ])
                }
              >
                <IconPlus size={13} /> Add daily recording
              </button>
            </div>
            {recordings.length > 0 && (
              <div className="portal-recordings-editor">
                {recordings.map((rec, idx) => (
                  <div key={rec.id} className="portal-recording-editor-row">
                    <input
                      type="text"
                      value={rec.title}
                      onChange={(e) =>
                        setRecordings((curr) =>
                          curr.map((r, i) => (i === idx ? { ...r, title: e.target.value } : r)),
                        )
                      }
                      placeholder="Session title (e.g. Day 01 · Live Class)"
                    />
                    <input
                      type="date"
                      value={rec.session_date}
                      onChange={(e) =>
                        setRecordings((curr) =>
                          curr.map((r, i) =>
                            i === idx ? { ...r, session_date: e.target.value } : r,
                          ),
                        )
                      }
                    />
                    <input
                      type="text"
                      value={rec.video_url}
                      onChange={(e) =>
                        setRecordings((curr) =>
                          curr.map((r, i) =>
                            i === idx
                              ? { ...r, video_url: extractVideoUrlFromInput(e.target.value) }
                              : r,
                          ),
                        )
                      }
                      placeholder="Microsoft Stream URL or <iframe> embed"
                    />
                    <button
                      type="button"
                      className="portal-icon-btn"
                      onClick={() =>
                        setRecordings((curr) => curr.filter((_, i) => i !== idx))
                      }
                      aria-label="Remove recording"
                    >
                      <IconClose size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <label className="portal-field">
            <span>Poster thumbnail URL (optional, for direct MP4 videos)</span>
            <input
              type="url"
              value={posterUrl}
              onChange={(e) => setPosterUrl(e.target.value)}
              placeholder="https://..."
            />
          </label>

          <label className="portal-field">
            <span>Summary</span>
            <textarea
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Short overview shown under the lesson title."
            />
          </label>

          <label className="portal-field">
            <span>Hands-on lab instructions</span>
            <textarea
              rows={3}
              value={handsOnLab}
              onChange={(e) => setHandsOnLab(e.target.value)}
              placeholder="Describe the practical exercise learners should complete."
            />
          </label>

          <label className="portal-field">
            <span>Key takeaways (one per line)</span>
            <textarea
              rows={3}
              value={takeawaysText}
              onChange={(e) => setTakeawaysText(e.target.value)}
              placeholder={'Write clean CTE pipelines\nUse DENSE_RANK and LAG/LEAD'}
            />
          </label>

          <label className="portal-field">
            <span className="portal-field-label-row">
              <span>Transcript (.vtt, .srt, or plain text — shown below video)</span>
              <input
                ref={transcriptFileInputRef}
                type="file"
                accept=".vtt,.srt,.txt"
                hidden
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  setTranscript(await file.text());
                }}
              />
              <button
                type="button"
                className="portal-mini-btn"
                onClick={() => transcriptFileInputRef.current?.click()}
              >
                <IconUpload size={13} /> Upload .vtt / .txt
              </button>
            </span>
            <textarea
              rows={4}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="Paste or upload the Teams/Stream .vtt transcript here..."
            />
          </label>

          <div className="portal-field">
            <div className="portal-field-label-row">
              <span>Class files &amp; resources</span>
              <div className="portal-resource-actions">
                <button
                  type="button"
                  className="portal-secondary portal-btn-sm"
                  onClick={addResourceLinkRow}
                  disabled={uploadingFiles}
                >
                  <IconPlus size={13} /> Add link
                </button>
                <button
                  type="button"
                  className="portal-secondary portal-btn-sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingFiles}
                >
                  <IconUpload size={13} /> {uploadingFiles ? 'Uploading…' : 'Upload file'}
                </button>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={RESOURCE_ACCEPT}
              className="portal-sr-only"
              onChange={(e) => void handleUploadFiles(e.target.files)}
            />

            <div
              className={`portal-resource-dropzone ${dragActive ? 'is-drag' : ''} ${uploadingFiles ? 'is-busy' : ''}`}
              role="button"
              tabIndex={0}
              onClick={() => {
                if (!uploadingFiles) fileInputRef.current?.click();
              }}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !uploadingFiles) {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                if (!uploadingFiles) {
                  void handleUploadFiles(e.dataTransfer.files);
                }
              }}
            >
              <span className="portal-resource-dropzone-icon">
                <IconUpload size={18} />
              </span>
              <div className="portal-resource-dropzone-copy">
                <strong>
                  {uploadingFiles ? uploadStatus || 'Uploading file…' : 'Click to upload class files or drag & drop'}
                </strong>
                <small>
                  PDF, SQL, Python, Notebook, CSV, Excel, Word, PowerPoint, or ZIP · Max 200 MB
                </small>
              </div>
            </div>

            {uploadError && (
              <div className="v2-form-error" role="alert">
                {uploadError}
              </div>
            )}

            {uploadNotice && !uploadError && (
              <p className="portal-inline-note" role="status">
                {uploadNotice}
              </p>
            )}

            {resources.length > 0 && (
              <div className="portal-resource-editor-list">
                {resources.map((row, idx) => (
                  <div className="portal-resource-uploaded-row" key={`${row.url}-${idx}`}>
                    <div className="portal-resource-uploaded-top">
                      <span className="portal-resource-badge">
                        {(row.type || 'FILE').toUpperCase()}
                      </span>
                      <input
                        type="text"
                        value={row.title}
                        onChange={(e) => updateResource(idx, 'title', e.target.value)}
                        placeholder="File title (e.g. Week 1 Slides)"
                      />
                      {row.size && <span className="portal-resource-size">{row.size}</span>}
                      {row.url && !row.isLink && (
                        <a
                          href={row.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="portal-resource-open-link"
                        >
                          Open
                        </a>
                      )}
                      <button
                        type="button"
                        className="portal-modal-close"
                        onClick={() => removeResource(idx)}
                        aria-label="Remove file"
                      >
                        <IconTrash size={14} />
                      </button>
                    </div>
                    {row.isLink && (
                      <div className="portal-resource-link-inputs">
                        <input
                          type="url"
                          value={row.url}
                          onChange={(e) => updateResource(idx, 'url', e.target.value)}
                          placeholder="https://... external file or repo link"
                        />
                        <input
                          type="text"
                          value={row.type}
                          onChange={(e) => updateResource(idx, 'type', e.target.value)}
                          placeholder="Type (e.g. PDF)"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="portal-modal-foot">
            <div>
              {mode === 'edit' && (
                <button
                  type="button"
                  className="portal-danger-btn"
                  disabled={saving || deleting}
                  onClick={() => void handleDelete()}
                >
                  <IconTrash size={14} /> {deleting ? 'Deleting…' : 'Delete topic'}
                </button>
              )}
            </div>
            <div className="portal-modal-foot-right">
              <button type="button" className="portal-secondary" onClick={onClose}>
                Cancel
              </button>
              <button
                type="submit"
                className="portal-primary"
                disabled={saving || deleting || uploadingFiles}
              >
                {saving
                  ? 'Saving…'
                  : mode === 'create'
                    ? 'Create topic'
                    : 'Save changes'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

type ModuleEditorModalProps = {
  mode?: 'create' | 'edit';
  courseId: string;
  courseTitle: string;
  initialModule?: {
    id: string;
    title: string;
    duration: string | null;
    description: string | null;
    project_headline: string | null;
  } | null;
  onClose: () => void;
  onSaved: (moduleId: string) => void;
  onDeleted?: () => void;
  onAuthExpired: () => void;
};

export function ModuleEditorModal({
  mode = 'create',
  courseId,
  courseTitle,
  initialModule = null,
  onClose,
  onSaved,
  onDeleted,
  onAuthExpired,
}: ModuleEditorModalProps) {
  const [title, setTitle] = useState(initialModule?.title ?? '');
  const [duration, setDuration] = useState(initialModule?.duration ?? '');
  const [description, setDescription] = useState(initialModule?.description ?? '');
  const [projectHeadline, setProjectHeadline] = useState(initialModule?.project_headline ?? '');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (title.trim().length < 2) {
      setError('Module title must be at least 2 characters.');
      return;
    }

    const token = getCustomToken();
    if (!token) {
      onAuthExpired();
      return;
    }

    setSaving(true);
    try {
      const action = mode === 'edit' ? 'admin.updateModule' : 'admin.createModule';
      const res = await customAuth(action, {
        token,
        ...(mode === 'edit' ? { moduleId: initialModule?.id } : { courseId }),
        title: title.trim(),
        duration: duration.trim(),
        description: description.trim(),
        projectHeadline: projectHeadline.trim(),
      });
      const savedId = String(
        (res.module as { id?: string } | undefined)?.id ?? initialModule?.id ?? '',
      );
      onSaved(savedId);
    } catch (err) {
      if (err instanceof CustomAuthError && err.status === 401) {
        onAuthExpired();
        return;
      }
      const message = err instanceof Error ? err.message : 'Unable to save module.';
      setError(
        message.includes('Unknown action')
          ? 'Please redeploy supabase/functions/custom-auth to enable module editing.'
          : message,
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (mode !== 'edit' || !initialModule?.id) return;
    if (
      !window.confirm(
        `Delete module "${initialModule.title}" and all topics inside it? This cannot be undone.`,
      )
    ) {
      return;
    }
    const token = getCustomToken();
    if (!token) {
      onAuthExpired();
      return;
    }

    setDeleting(true);
    setError('');
    try {
      await customAuth('admin.deleteModule', { token, moduleId: initialModule.id });
      onDeleted?.();
    } catch (err) {
      if (err instanceof CustomAuthError && err.status === 401) {
        onAuthExpired();
        return;
      }
      setError(err instanceof Error ? err.message : 'Unable to delete module.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="portal-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="module-editor-title"
      onClick={onClose}
    >
      <div className="portal-modal is-compact" onClick={(e) => e.stopPropagation()}>
        <div className="portal-modal-head">
          <div>
            <h2 id="module-editor-title">
              {mode === 'edit' ? 'Edit module' : 'Add new module'}
            </h2>
            <p>
              {mode === 'edit' ? `Updating module in ${courseTitle}.` : `Adding a module to ${courseTitle}.`}
            </p>
          </div>
          <button
            type="button"
            className="portal-modal-close"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <IconClose size={16} />
          </button>
        </div>

        <form className="portal-modal-body" onSubmit={handleSubmit}>
          {error && (
            <div className="v2-form-error" role="alert">
              {error}
            </div>
          )}

          <label className="portal-field">
            <span>Module title *</span>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Snowflake Architecture & Virtual Warehouses"
            />
          </label>

          <label className="portal-field">
            <span>Duration / label</span>
            <input
              type="text"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="e.g. 2 Weeks · 4 Topics"
            />
          </label>

          <label className="portal-field">
            <span>Description</span>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What learners will build and master in this module."
            />
          </label>

          <label className="portal-field">
            <span>Project milestone (optional)</span>
            <input
              type="text"
              value={projectHeadline}
              onChange={(e) => setProjectHeadline(e.target.value)}
              placeholder="e.g. Build an incremental ELT ingestion pipeline"
            />
          </label>

          <div className="portal-modal-foot">
            <div>
              {mode === 'edit' && (
                <button
                  type="button"
                  className="portal-danger-btn"
                  disabled={saving || deleting}
                  onClick={() => void handleDelete()}
                >
                  <IconTrash size={14} /> {deleting ? 'Deleting…' : 'Delete module'}
                </button>
              )}
            </div>
            <div className="portal-modal-foot-right">
              <button type="button" className="portal-secondary" onClick={onClose}>
                Cancel
              </button>
              <button
                type="submit"
                className="portal-primary"
                disabled={saving || deleting}
              >
                {saving
                  ? 'Saving…'
                  : mode === 'edit'
                    ? 'Save changes'
                    : 'Create module'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

type CourseEditorModalProps = {
  course: {
    id: string;
    title: string;
    level: string | null;
    duration: string | null;
    tagline?: string | null;
    overview: string | null;
    prerequisites?: string | null;
  };
  onClose: () => void;
  onSaved: () => void;
  onAuthExpired: () => void;
};

export function CourseEditorModal({
  course,
  onClose,
  onSaved,
  onAuthExpired,
}: CourseEditorModalProps) {
  const [title, setTitle] = useState(course.title);
  const [level, setLevel] = useState(course.level ?? '');
  const [duration, setDuration] = useState(course.duration ?? '');
  const [tagline, setTagline] = useState(course.tagline ?? '');
  const [overview, setOverview] = useState(course.overview ?? '');
  const [prerequisites, setPrerequisites] = useState(course.prerequisites ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    if (title.trim().length < 2) {
      setError('Course title must be at least 2 characters.');
      return;
    }

    const token = getCustomToken();
    if (!token) {
      onAuthExpired();
      return;
    }

    setSaving(true);
    try {
      await customAuth('admin.updateCourse', {
        token,
        courseId: course.id,
        title: title.trim(),
        level: level.trim(),
        duration: duration.trim(),
        tagline: tagline.trim(),
        overview: overview.trim(),
        prerequisites: prerequisites.trim(),
      });
      onSaved();
    } catch (err) {
      if (err instanceof CustomAuthError && err.status === 401) {
        onAuthExpired();
        return;
      }
      const message = err instanceof Error ? err.message : 'Unable to update course.';
      setError(
        message.includes('Unknown action')
          ? 'Please redeploy supabase/functions/custom-auth to enable course editing.'
          : message,
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="portal-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="course-editor-title"
      onClick={onClose}
    >
      <div className="portal-modal" onClick={(e) => e.stopPropagation()}>
        <div className="portal-modal-head">
          <div>
            <h2 id="course-editor-title">Edit course details</h2>
            <p>Update title, level, duration, overview, and prerequisites.</p>
          </div>
          <button
            type="button"
            className="portal-modal-close"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <IconClose size={16} />
          </button>
        </div>

        <form className="portal-modal-body" onSubmit={handleSubmit}>
          {error && (
            <div className="v2-form-error" role="alert">
              {error}
            </div>
          )}

          <label className="portal-field">
            <span>Course title *</span>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>

          <div className="portal-form-grid-2">
            <label className="portal-field">
              <span>Level</span>
              <input
                type="text"
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                placeholder="e.g. Beginner to Intermediate"
              />
            </label>
            <label className="portal-field">
              <span>Duration</span>
              <input
                type="text"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="e.g. 12 Weeks · Applied Projects"
              />
            </label>
          </div>

          <label className="portal-field">
            <span>Tagline</span>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="Short one-line summary."
            />
          </label>

          <label className="portal-field">
            <span>Overview</span>
            <textarea
              rows={3}
              value={overview}
              onChange={(e) => setOverview(e.target.value)}
              placeholder="Full description shown on the course header card."
            />
          </label>

          <label className="portal-field">
            <span>Prerequisites</span>
            <textarea
              rows={2}
              value={prerequisites}
              onChange={(e) => setPrerequisites(e.target.value)}
              placeholder="Recommended background before starting this track."
            />
          </label>

          <div className="portal-modal-foot">
            <span />
            <div className="portal-modal-foot-right">
              <button type="button" className="portal-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="portal-primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save course'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
