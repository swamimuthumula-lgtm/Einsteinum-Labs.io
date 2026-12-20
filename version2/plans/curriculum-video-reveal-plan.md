# Curriculum video reveal implementation plan

## Goal

Make the landing-page course pills feel physically connected to their destination cards, then reveal each card title only after the pill lands. Replace the portal’s static course-content browser with a Supabase-backed topic experience using a reusable 21st.dev curriculum video component.

## Interaction design

1. Keep the existing three floating pills in the hero animation.
2. During the landing phase, keep card titles and supporting copy in a skeleton state:
   - `aria-hidden="true"` on placeholder text only.
   - Shimmer blocks match the eventual title and metadata widths.
   - Card actions remain disabled until reveal completes.
3. When each pill reaches its card, run a per-card reveal:
   - settle pill with a short spring/ease-out;
   - remove skeleton shimmer;
   - unblur and fade in title, metadata, and CTA;
   - set `data-revealed="true"` and enable the card.
4. Respect `prefers-reduced-motion`: skip travel animation and show all card content immediately.
5. Keep the reveal state derived from scroll progress so resize, refresh, and reverse scrolling remain deterministic.

## Component plan

Run the requested component install from `version2`:

```bash
npx @21st-dev/cli add video/21st/mg-edu-curriculum
```

If the CLI component requires a different local dependency or import path, record the generated path in the implementation PR and keep the component isolated at `src/components/CurriculumVideo.tsx`.

The component should accept:

```ts
type CurriculumVideoProps = {
  topicId: string;
  title: string;
  videoUrl?: string | null;
  posterUrl?: string | null;
  summary: string;
  keyTakeaways: string[];
  handsOnLab?: string | null;
  onBack: () => void;
};
```

Use the component on the topic detail screen with a visible `Back to topics` button. Until a real video URL exists, show a poster/placeholder state—not a fake playable video.

## Supabase data flow

1. Query `courses` for the selected course.
2. Query `course_modules` by `course_id`, ordered by `module_number`.
3. Query `course_topics` by `module_id`, ordered by `topic_number`.
4. Render a flat topic list for the first course page, removing the existing “Modules & topics” course-content panel.
5. On topic click, store the selected topic in local state and render the curriculum video/detail view.
6. Add optional `video_url`, `poster_url`, and `content` JSONB fields to `course_topics` before production video content is entered.
7. Keep RLS enabled. Public course content remains readable; progress writes remain restricted to the signed-in user.

## Files to change

- `src/App.tsx`: expose reveal state/data attributes for the hero cards.
- `src/v2-fixes.css`: skeleton, blur, shimmer, and reduced-motion styles.
- `src/PortalPreview.tsx`: replace static course-content rendering with topic list/detail state.
- `src/components/CurriculumVideo.tsx`: add the 21st.dev video component wrapper.
- `src/lib/supabase.ts`: add typed topic/course queries if useful.
- Supabase schema: add topic media/content fields and seed the first topic.

## Verification checklist

- Build passes with `npm run build`.
- Anonymous visitors can see course cards but cannot access the protected portal.
- Signed-in users see database topics, can open a topic, play the configured video, and return to the list.
- Skeletons disappear only after the corresponding pill reaches its card.
- Reduced-motion users receive the fully revealed state immediately.
- Missing video URLs render a clear “Video coming soon” state.
- RLS policies remain enabled and no service-role key enters client code.
