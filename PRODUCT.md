# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Aspiring data analysts, transitioning software/analytics professionals, and mid-career data engineers (4–5 years aligned for the Snowflake track) evaluating structured technical training programs before speaking with admissions.

## Product Purpose

EinsteinumLabs.io presents the complete, inspectable curriculum for three specialized tracks—Data Analyst, Data Scientist & AI, and Snowflake Data & AI Engineering—allowing prospective learners to search topics, inspect hands-on labs, compare tracks side by side, and submit a cohort enquiry.

## Positioning

Full syllabus transparency upfront: every module, topic summary, skill takeaway, and hands-on lab across all 24 modules and 105 topics is open and searchable directly on the landing page before any enquiry is submitted.

## Operating Context

Prospective learners evaluate programs on desktop or mobile browsers, compare tooling and prerequisites against their background, deep-link specific tracks via `?track=`, and submit contact details to receive batch options.

## Capabilities and Constraints

- Client-side React + TypeScript + Vite single-page application (`src/data/coursesData.ts` as the single curriculum source of truth).
- Interactive track selector (`data-analyst`, `data-scientist`, `snowflake`) synced with `?track=` URL query parameters.
- Real-time deferred topic/lab search, Expand All / Show All Labs / Collapse All syllabus controls, and responsive desktop comparison matrix + mobile track filter cards.
- Optional Google Apps Script endpoint (`GOOGLE_SCRIPT_URL` / `VITE_GOOGLE_SCRIPT_URL`) for enquiry submission; falls back transparently to local reference ID generation when unconfigured.
- Three persisted color themes (`1` Cobalt, `2` Obsidian dark, `3` Pine warm) stored in `localStorage`.

## Brand Commitments

- Brand name: `EinsteinumLabs.io`
- Admissions email: `admissions@einsteinumlabs.io`
- Preserve all factual curriculum titles, durations, tools, and project specifications in `src/data/coursesData.ts`.

## Evidence on Hand

- `src/data/coursesData.ts`: 3 tracks (`data-analyst`: 6 modules / 22 topics; `data-scientist`: 6 modules / 22 topics; `snowflake`: 12 modules / 61 topics), 3 Snowflake capstone projects, and 5 FAQs.
- Claims and counts are derived directly from `COURSES_DATA`; no fabricated testimonials, placement percentages, or pricing figures.

## Product Principles

1. Show the actual curriculum and hands-on lab work immediately in the first viewport rather than marketing slogans.
2. Keep every module, topic, and prerequisite scannable and searchable without gating behind PDFs or modals.
3. Surface honest confirmation state on enquiry submission whether or not a backend script URL is configured.
