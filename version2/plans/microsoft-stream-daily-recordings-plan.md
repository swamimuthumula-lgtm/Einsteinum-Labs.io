# Microsoft Stream Daily Live Class Recordings — Implementation Plan

## Context & Goal
Daily live classes are recorded and stored in **Microsoft Stream (on SharePoint / OneDrive for Business)**. Learners need to watch each day's recorded session inside the **EinsteiniumLabs.io Learning Portal** (`CurriculumVideo`) while using the **Key takeaways** and **Hands-on lab** tabs alongside the video.

---

## Key Technical Considerations for Microsoft Stream
1. **Microsoft Stream (on SharePoint) URL Formats**
   Instructors may paste any of the following into the Topic Editor:
   - **Stream Embed URL / `<iframe>` snippet** (`https://<tenant>.sharepoint.com/sites/<site>/_layouts/15/embed.aspx?UniqueId=...` or `stream.aspx?...`)
   - **SharePoint / OneDrive Video Sharing Link** (`https://<tenant>.sharepoint.com/:v:/s/...` or `https://<tenant>-my.sharepoint.com/:v:/g/...`)
   - **Stream Web URL** (`https://stream.office.com/...`)
2. **M365 Authentication & Third-Party Cookie Constraints**
   - If a recording is restricted to organization/tenant users, browsers that block third-party cookies (or unauthenticated sessions) may show a blank frame or sign-in error inside an `<iframe>`.
   - **Mitigation**:
     - Prefer Stream's `embed.aspx` / `stream.aspx` URLs (with `?embed=true` / `nav=` params preserved).
     - Provide a clean **"Open in Microsoft Stream ↗"** fallback action bar below the player so learners can authenticate or watch in a new tab if their browser blocks embedded M365 SSO.
     - For frictionless in-portal playback, recommend sharing recordings with **"Anyone with the link can view"** (or tenant-approved embed policy) when possible.

---

## Phased Implementation Plan

### Phase 1 — Microsoft Stream Embed & Player Support (Immediate)
1. **Extend `resolveVideoSource` in `version2/src/lib/videoEmbed.ts`**
   - Detect `*.sharepoint.com`, `*-my.sharepoint.com`, and `stream.office.com` URLs.
   - Normalize `stream.aspx` / `embed.aspx` URLs into `kind: 'embed'` with `provider: 'microsoft-stream'` and preserve `externalUrl` for the fallback link.
   - For `:v:` sharing links (`/:v:/s/...`, `/:v:/g/...`), append `&action=embedview` (or resolve to embeddable view) and expose `externalUrl` so the fallback button always works.
2. **Smart Paste in `TopicEditorModal.tsx`**
   - Allow instructors to paste either a **Stream URL** OR the full **`<iframe src="...">` embed code** copied directly from Microsoft Stream's *Share → Embed* dialog—automatically extracting the `src` URL on paste/save.
   - Add helper hint text listing Microsoft Stream / SharePoint alongside YouTube, Vimeo, Loom, and Google Drive.
3. **Player Fallback Bar in `CurriculumVideo.tsx`**
   - When `video.provider === 'microsoft-stream'`, show a subtle bar under the video stage:
     - Status note: *"Hosted on Microsoft Stream · Sign in with your Microsoft account if prompted"*
     - Action button: **Open in Microsoft Stream ↗** (`target="_blank" rel="noopener noreferrer"`).

### Phase 2 — Daily Live Class Sessions & Multi-Recording Support
Since classes run **live every day** and generate a new recording daily:
1. **Database Schema (`supabase/migrations/008_topic_recordings.sql` or `content` JSONB)**
   - Support an ordered list of daily session recordings per topic (or module), each with:
     - `id`, `title` (e.g., `Day 01 · NumPy Foundations`), `session_date` (`YYYY-MM-DD`), `duration`, `video_url`, `live_join_url` (optional Teams link), `status` (`live` | `recorded` | `upcoming`).
2. **Topic Editor & Lesson Player UX**
   - In `TopicEditorModal.tsx`: allow adding/reordering daily session recordings under a topic (or quick-duplicating a topic for the next day's class).
   - In `CurriculumVideo.tsx`: render a compact **Session Recordings** switcher bar above/below the player when a topic has multiple daily recordings, so students can switch between `Day 01`, `Day 02`, `Day 03` without leaving the Hands-on lab.

### Phase 3 — Optional Microsoft Teams / Graph API Auto-Sync
1. **Automated Daily Recording Ingestion**
   - Configure a **Power Automate** flow (or **Microsoft Graph API** webhook) triggered when a Teams meeting recording finishes saving to the class SharePoint folder.
   - Post the recording metadata (`title`, `sessionDate`, `streamWebUrl`, `embedUrl`, `courseSlug`/`topicId`) to a new Supabase Edge Function endpoint (`admin.syncStreamRecording` secured by a webhook secret).
   - Automatically update the matching topic's `video_url` (or append to `recordings[]`) and mark `Recording: Available` in the portal without manual copy-pasting.

---

## Verification Checklist
- [ ] Paste a Microsoft Stream `embed.aspx`, `stream.aspx`, `:v:` share link, and full `<iframe>` snippet into `TopicEditorModal` and verify clean URL extraction.
- [ ] Verify in-portal playback in `CurriculumVideo` alongside the **Key takeaways** and **Hands-on lab** tabs.
- [ ] Verify **"Open in Microsoft Stream ↗"** fallback opens the recording cleanly in a new tab when M365 SSO cookies are blocked.
- [ ] Run `npm run build` (`tsc -b && vite build`) with zero errors.
