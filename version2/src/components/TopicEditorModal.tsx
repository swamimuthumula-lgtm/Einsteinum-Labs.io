import { useEffect, useState } from 'react';
import {
  customAuth,
  CustomAuthError,
  getCustomToken,
} from '../lib/customAuth';
import { resolveVideoSource } from '../lib/videoEmbed';
import type { CurriculumVideoTopic, TopicResource } from './CurriculumVideo';
import { IconClose, IconPlus, IconTrash } from './PortalIcons';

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
};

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

  const detectedVideo = resolveVideoSource(videoUrl);

  const addResourceRow = () => {
    setResources((current) => [...current, { title: '', type: 'PDF', size: '', url: '' }]);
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
              {videoUrl.trim() && (
                <em className={`portal-detect-pill ${detectedVideo.kind !== 'none' ? 'is-ok' : 'is-bad'}`}>
                  {detectedVideo.label}
                </em>
              )}
            </span>
            <input
              type="url"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="YouTube, Vimeo, Loom, Google Drive, or direct .mp4 link"
            />
            <small>
              Supports YouTube, Vimeo, Loom, Google Drive preview links, and direct MP4/WebM URLs.
            </small>
          </label>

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

          <div className="portal-field">
            <div className="portal-field-label-row">
              <span>Class files &amp; resources</span>
              <button
                type="button"
                className="portal-secondary portal-btn-sm"
                onClick={addResourceRow}
              >
                <IconPlus size={13} /> Add file
              </button>
            </div>

            {resources.length === 0 ? (
              <small>No files added yet. Attach PDFs, SQL scripts, notebooks, or datasets.</small>
            ) : (
              <div className="portal-resource-editor-list">
                {resources.map((row, idx) => (
                  <div className="portal-resource-editor-row" key={idx}>
                    <input
                      type="text"
                      value={row.title}
                      onChange={(e) => updateResource(idx, 'title', e.target.value)}
                      placeholder="File title (e.g. Slides PDF)"
                    />
                    <input
                      type="text"
                      value={row.type}
                      onChange={(e) => updateResource(idx, 'type', e.target.value)}
                      placeholder="Type"
                    />
                    <input
                      type="text"
                      value={row.size}
                      onChange={(e) => updateResource(idx, 'size', e.target.value)}
                      placeholder="Size"
                    />
                    <input
                      type="url"
                      className="is-url"
                      value={row.url}
                      onChange={(e) => updateResource(idx, 'url', e.target.value)}
                      placeholder="https://... download or view link"
                    />
                    <button
                      type="button"
                      className="portal-modal-close"
                      onClick={() => removeResource(idx)}
                      aria-label="Remove file"
                    >
                      <IconTrash size={14} />
                    </button>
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
              <button type="submit" className="portal-primary" disabled={saving || deleting}>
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
  courseId: string;
  courseTitle: string;
  onClose: () => void;
  onSaved: (moduleId: string) => void;
  onAuthExpired: () => void;
};

export function ModuleEditorModal({
  courseId,
  courseTitle,
  onClose,
  onSaved,
  onAuthExpired,
}: ModuleEditorModalProps) {
  const [title, setTitle] = useState('');
  const [duration, setDuration] = useState('');
  const [description, setDescription] = useState('');
  const [projectHeadline, setProjectHeadline] = useState('');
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
      const res = await customAuth('admin.createModule', {
        token,
        courseId,
        title: title.trim(),
        duration: duration.trim(),
        description: description.trim(),
        projectHeadline: projectHeadline.trim(),
      });
      const savedId = String((res.module as { id?: string } | undefined)?.id ?? '');
      onSaved(savedId);
    } catch (err) {
      if (err instanceof CustomAuthError && err.status === 401) {
        onAuthExpired();
        return;
      }
      const message = err instanceof Error ? err.message : 'Unable to create module.';
      setError(
        message.includes('Unknown action')
          ? 'Please redeploy supabase/functions/custom-auth so module creation is enabled.'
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
      aria-labelledby="module-editor-title"
      onClick={onClose}
    >
      <div className="portal-modal is-compact" onClick={(e) => e.stopPropagation()}>
        <div className="portal-modal-head">
          <div>
            <h2 id="module-editor-title">Add new module</h2>
            <p>Adding a module to {courseTitle}.</p>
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
            <span />
            <div className="portal-modal-foot-right">
              <button type="button" className="portal-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="portal-primary" disabled={saving}>
                {saving ? 'Creating…' : 'Create module'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
