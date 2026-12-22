"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export type TiltStackTopicItem = {
  id: string;
  title: string;
  duration?: string;
  summary?: string;
  keyTakeaways?: string[];
  handsOnLab?: string;
};

export type TiltStackModuleItem = {
  number: string;
  title: string;
  duration?: string;
  description?: string;
  topics: TiltStackTopicItem[];
  project?: string;
};

export type TiltStackCard = {
  title: string;
  /** Small line above the title, e.g. "Part A · Modules 01–04". */
  kicker?: string;
  description: string;
  image?: string;
  alt?: string;
  /** Short chips under the copy. */
  tags?: string[];
  /** Combined modules & expandable topic details rendered inside the card. */
  modules?: TiltStackModuleItem[];
  /** Big figure on the footer, e.g. "17 Topics". */
  price?: string;
  priceNote?: string;
  cta?: string;
  href?: string;
  onCtaClick?: () => void;
  /** Accent color for badges, dots, and CTA button. */
  accent?: string;
};

export type TiltStackScrollProps = {
  cards: TiltStackCard[];
  eyebrow?: string;
  heading?: string;
  /** Height of the sticky stage; the section scrolls one stage per card. */
  height?: string;
  /** Settle on the nearest card when scrolling stops. */
  snap?: boolean;
  /** Optional target element ID for a quick jump-to-next-section button. */
  nextSectionId?: string;
  nextSectionLabel?: string;
  className?: string;
  id?: string;
};

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

type Pose = {
  y: number;
  scale: number;
  rx: number;
  rz: number;
  shade: number;
  opacity: number;
};

function pose(p: number, i: number, reduced: boolean): Pose {
  const enter = i === 0 ? 1 : clamp(p - (i - 1), 0, 1);
  const depth = clamp(p - i, 0, 3);
  if (reduced) {
    return {
      y: 0,
      scale: 1,
      rx: 0,
      rz: 0,
      shade: Math.min(depth, 1) * 0.22,
      opacity: enter >= 1 ? 1 : enter,
    };
  }
  const e = easeOut(enter);
  return {
    y: (1 - e) * 124 - depth * 3.4,
    scale: (1 - depth * 0.055) * (0.92 + 0.08 * e),
    rx: (1 - e) * 18 - depth * 7,
    rz: (1 - e) * (i % 2 ? 3.5 : -3.5),
    shade: Math.min(depth, 2) * 0.14,
    opacity: depth > 2.6 ? clamp((3 - depth) / 0.4, 0, 1) : 1,
  };
}

const toTransform = (q: Pose) =>
  `translate3d(0,${q.y.toFixed(3)}%,0) perspective(1400px) rotateX(${q.rx.toFixed(3)}deg) rotateZ(${q.rz.toFixed(3)}deg) scale(${q.scale.toFixed(4)})`;

const pad2 = (n: number) => (n < 10 ? "0" : "") + n;

const HEADING_FONT = '"Space Grotesk", "DM Sans", system-ui, sans-serif';
const MONO = '"DM Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace';

const CSS = `
.tss-track{position:relative;width:100%;background:#eaf1f4}
.tss-stage{position:sticky;top:0;display:flex;flex-direction:column;overflow:hidden;background:linear-gradient(180deg,#f3f8f7 0%,#eaf1f4 100%);color:#171717;box-sizing:border-box;padding:clamp(16px,2.8vh,28px) 24px clamp(16px,2.8vh,26px);border-top:1px solid #dfe8ea}
.tss-head{position:relative;z-index:5;width:100%;max-width:1160px;margin:0 auto 12px;display:flex;align-items:flex-end;justify-content:space-between;gap:20px}
.tss-head-right{display:flex;align-items:center;gap:16px;flex-wrap:wrap;justify-content:flex-end}
.tss-skip{font:600 12px/1 "DM Sans",system-ui,sans-serif;color:#087f88;background:#ffffff;border:1px solid #cfe0e3;border-radius:999px;padding:8px 13px;cursor:pointer;transition:border-color .15s ease,background-color .15s ease}
.tss-skip:hover{border-color:#0f9f9a;background:#eaf8f7}
.tss-eyebrow{font:500 11px/1 ${MONO};letter-spacing:.12em;text-transform:uppercase;color:#087f88;margin:0 0 8px}
.tss-h{font:600 clamp(24px,3.4vw,42px)/1.04 ${HEADING_FONT};letter-spacing:-.04em;margin:0;max-width:24ch;color:#171717}
.tss-h span{display:inline-block}
.tss-count{flex:none;font:500 12px/1 ${MONO};letter-spacing:.12em;color:#5c6a70;display:flex;align-items:center;gap:12px}
.tss-count b{font-weight:600;color:#171717;font-size:21px;letter-spacing:0}
.tss-rail{width:96px;height:4px;border-radius:999px;background:#dce6e8;overflow:hidden}
.tss-rail i{display:block;height:100%;width:100%;background:#0f9f9a;transform-origin:0 50%;transform:scaleX(0)}
.tss-deck{position:relative;flex:1;width:100%;max-width:1160px;margin:clamp(10px,2vh,20px) auto 0;min-height:0}
.tss-card{position:absolute;inset:0;border-radius:24px;overflow:hidden;transform-origin:50% 0;will-change:transform;backface-visibility:hidden;background:#ffffff;color:#171717;border:1px solid #d7e3e6;box-shadow:0 24px 56px -24px rgba(15,23,42,.15),0 6px 18px -8px rgba(8,127,136,.08)}
.tss-card::before{content:'';position:absolute;inset:0;z-index:1;pointer-events:none;background:radial-gradient(68% 72% at 92% 8%,rgba(15,159,154,.10) 0%,transparent 62%),linear-gradient(155deg,#ffffff 0%,#f5faf9 100%)}
.tss-shade{position:absolute;inset:0;z-index:4;background:#d9e5e7;opacity:0;pointer-events:none}
.tss-body{position:relative;height:100%;z-index:2;display:flex;flex-direction:column;justify-content:space-between;gap:12px;padding:clamp(18px,2.4vw,30px);box-sizing:border-box}
.tss-top{display:flex;justify-content:space-between;align-items:center;gap:14px}
.tss-num{font:600 clamp(28px,3.8vw,48px)/.85 ${HEADING_FONT};letter-spacing:-.04em;color:#0f9f9a;font-feature-settings:'lnum'}
.tss-kick{font:500 11px/1 ${MONO};letter-spacing:.1em;text-transform:uppercase;padding:8px 13px;border-radius:999px;background:#eaf8f7;border:1px solid rgba(15,159,154,.28);color:#087f88;white-space:nowrap}
.tss-main{display:grid;grid-template-columns:minmax(0,.88fr) minmax(0,1.32fr);gap:24px;align-items:center;min-height:0;flex:1;overflow:hidden}
.tss-copy{display:flex;flex-direction:column;justify-content:center}
.tss-title{font:600 clamp(22px,2.8vw,34px)/1.06 ${HEADING_FONT};letter-spacing:-.03em;margin:0 0 10px;color:#171717}
.tss-desc{font:400 clamp(13.5px,1.1vw,14.5px)/1.55 "DM Sans",ui-sans-serif,system-ui,sans-serif;color:#4f5d63;margin:0 0 14px}
.tss-tags{display:flex;flex-wrap:wrap;gap:7px;margin:0;padding:0;list-style:none}
.tss-tags li{display:flex;align-items:center;gap:7px;font:500 11.5px/1.2 "DM Sans",ui-sans-serif,system-ui,sans-serif;padding:7px 11px;border-radius:999px;background:#f4f8f9;border:1px solid #dce6e8;color:#27343a}
.tss-tags li::before{content:'';width:6px;height:6px;border-radius:50%;background:var(--tss-accent,#0f9f9a);flex-shrink:0}
.tss-modules-panel{display:flex;flex-direction:column;gap:8px;min-height:0;max-height:100%;justify-content:center}
.tss-mod-item{border-radius:14px;background:#ffffff;border:1px solid #dce6e8;overflow:hidden;transition:border-color .16s ease,box-shadow .16s ease;flex-shrink:0}
.tss-mod-item.is-open{border-color:rgba(15,159,154,.45);box-shadow:0 8px 22px -12px rgba(8,127,136,.18);flex-shrink:1;display:flex;flex-direction:column;min-height:0}
.tss-mod-trigger{width:100%;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 14px;border:0;background:transparent;text-align:left;cursor:pointer;color:#171717;flex-shrink:0}
.tss-mod-trigger:hover{background:#f7fbfb}
.tss-mod-left{display:flex;align-items:center;gap:10px;min-width:0}
.tss-mod-num{font:600 11px/1 ${MONO};padding:5px 8px;border-radius:7px;background:#eaf8f7;color:#087f88;flex-shrink:0}
.tss-mod-name{font:600 13.5px/1.3 ${HEADING_FONT};color:#171717;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tss-mod-right{display:flex;align-items:center;gap:8px;flex-shrink:0}
.tss-mod-count{font:500 11px/1 ${MONO};color:#5c6a70}
.tss-mod-chev{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:6px;background:#f2f6f7;color:#087f88;transition:transform .2s ease}
.tss-mod-item.is-open .tss-mod-chev{transform:rotate(180deg);background:#eaf8f7}
.tss-mod-body{padding:0 14px 12px;border-top:1px solid #eef3f5;background:#fbfdfe;max-height:220px;overflow-y:auto;overscroll-behavior:contain}
.tss-mod-project{margin-top:10px;margin-bottom:8px;padding:7px 10px;border-radius:8px;background:#eaf8f7;border:1px solid rgba(15,159,154,.2);font:500 11.5px/1.35 "DM Sans",sans-serif;color:#087f88}
.tss-mod-project strong{color:#132226;font-weight:600}
.tss-topic-list{display:flex;flex-direction:column;gap:5px;margin-top:8px}
.tss-topic-btn{width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 9px;border-radius:8px;border:1px solid #e6eef0;background:#ffffff;text-align:left;cursor:pointer;font:500 12px/1.3 "DM Sans",sans-serif;color:#1f2933;transition:border-color .15s ease,background-color .15s ease}
.tss-topic-btn:hover,.tss-topic-btn.is-active{border-color:rgba(15,159,154,.4);background:#f3faf9}
.tss-topic-title{display:flex;align-items:center;gap:8px;min-width:0}
.tss-topic-idx{font:600 10.5px/1 ${MONO};color:#087f88;flex-shrink:0}
.tss-topic-dur{font:500 10.5px/1 ${MONO};color:#6b7a80;white-space:nowrap;flex-shrink:0}
.tss-topic-detail{margin-top:4px;padding:9px 11px;border-radius:8px;background:#f4f9f9;border:1px solid #dce8ea;font:400 11.5px/1.5 "DM Sans",sans-serif;color:#415056}
.tss-topic-detail p{margin:0 0 6px}
.tss-topic-lab{margin-top:4px;padding-top:6px;border-top:1px dashed #d3e1e3;color:#087f88;font-weight:500}
.tss-foot{display:flex;align-items:center;justify-content:space-between;gap:16px;padding-top:12px;border-top:1px solid #e5edef;flex-shrink:0}
.tss-foot-hint{font:500 11.5px/1 ${MONO};color:#6b7a80}
.tss-buy{display:flex;align-items:center;gap:18px;margin-left:auto}
.tss-price-wrap{text-align:right}
.tss-price{font:600 clamp(20px,2.1vw,26px)/1 ${HEADING_FONT};letter-spacing:-.02em;color:#171717}
.tss-note{display:block;font:500 10px/1 ${MONO};letter-spacing:.12em;text-transform:uppercase;color:#5c6a70;margin-top:4px}
.tss-cta{display:inline-flex;align-items:center;gap:9px;font:600 13px/1 "DM Sans",ui-sans-serif,system-ui,sans-serif;color:#ffffff;background:#0f9f9a;padding:12px 18px;border-radius:999px;text-decoration:none;border:0;cursor:pointer;box-shadow:0 10px 22px -10px rgba(15,159,154,.55);transition:transform .25s cubic-bezier(.34,1.56,.64,1),background-color .2s}
.tss-cta:hover{transform:translateY(-2px);background:#087f88}
.tss-cta:active{transform:scale(.97)}
.tss-cta:focus-visible{outline:2px solid #087f88;outline-offset:3px}
@media (max-width:900px){.tss-track{height:auto!important}.tss-stage{position:relative;height:auto!important;padding:48px 16px}.tss-deck{display:grid;grid-template-columns:minmax(0,1fr);gap:16px;margin-top:18px}.tss-card{position:relative;width:100%;max-width:100%;transform:none!important;opacity:1!important;pointer-events:auto!important}.tss-shade,.tss-count{display:none}.tss-main{grid-template-columns:minmax(0,1fr);gap:14px;overflow:visible}.tss-copy,.tss-modules-panel{min-width:0;width:100%;justify-content:flex-start}.tss-mod-body{max-height:none}}
@media (max-width:640px){.tss-head{flex-direction:column;align-items:flex-start;gap:10px}.tss-top{flex-wrap:wrap;gap:8px}.tss-kick{white-space:normal;line-height:1.25}.tss-card{border-radius:18px}.tss-body{padding:18px 16px}.tss-tags li{max-width:100%;line-height:1.35}.tss-mod-trigger{padding:10px 12px;gap:8px}.tss-mod-left{min-width:0;flex:1 1 auto}.tss-mod-name{white-space:normal;line-height:1.3}.tss-mod-count{display:none}.tss-topic-btn{align-items:flex-start;padding:8px 9px}.tss-topic-title{align-items:flex-start;line-height:1.35}.tss-desc{display:block;-webkit-line-clamp:unset;overflow:visible}.tss-foot{flex-wrap:wrap}.tss-foot-hint{display:none}.tss-buy{width:100%;justify-content:space-between;gap:12px}.tss-price-wrap{text-align:left}.tss-cta{padding:11px 15px;font-size:12.5px}}
@media (prefers-reduced-motion:reduce){.tss-cta,.tss-mod-chev,.tss-mod-item{transition:none}}
`;

export default function TiltStackScroll({
  cards,
  eyebrow = "03 / Course details",
  heading = "Curriculum breakdown",
  height = "100svh",
  snap = false,
  nextSectionId,
  nextSectionLabel = "04 / Build the work",
  className = "",
  id,
}: TiltStackScrollProps) {
  const track = useRef<HTMLDivElement | null>(null);
  const els = useRef<(HTMLElement | null)[]>([]);
  const shades = useRef<(HTMLDivElement | null)[]>([]);
  const count = useRef<HTMLElement | null>(null);
  const rail = useRef<HTMLElement | null>(null);
  const headWords = useRef<HTMLHeadingElement | null>(null);
  const n = cards.length;

  const [openModuleByCard, setOpenModuleByCard] = useState<Record<number, number | null>>({});
  const [openTopicId, setOpenTopicId] = useState<string | null>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = mq.matches;
    let last = -1;
    let p = 0;

    const paint = () => {
      for (let i = 0; i < n; i++) {
        const el = els.current[i];
        if (!el) continue;
        const q = pose(p, i, reduced);
        el.style.transform = toTransform(q);
        el.style.opacity = String(q.opacity);
        const depth = clamp(p - i, 0, 3);
        const enter = i === 0 ? 1 : clamp(p - (i - 1), 0, 1);
        el.style.pointerEvents = enter > 0.55 && depth < 0.65 ? "auto" : "none";
        const sh = shades.current[i];
        if (sh) sh.style.opacity = String(q.shade);
      }
      const idx = clamp(Math.round(p), 0, Math.max(0, n - 1));
      if (idx !== last && count.current) {
        last = idx;
        count.current.textContent = pad2(idx + 1);
      }
      if (rail.current) {
        rail.current.style.transform = `scaleX(${(n > 1 ? p / (n - 1) : 1).toFixed(4)})`;
      }
    };

    const trigger = ScrollTrigger.create({
      trigger: track.current,
      start: "top top",
      end: "bottom bottom",
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        const activeProgress = n > 1 ? clamp(self.progress / 0.85, 0, 1) : 0;
        p = activeProgress * Math.max(n - 1, 0);
        paint();
      },
      snap:
        snap && !reduced && n > 1
          ? {
              snapTo: (value) => {
                const scaled = clamp(value / 0.85, 0, 1);
                const nearest = Math.round(scaled * (n - 1)) / (n - 1);
                return nearest * 0.85;
              },
              duration: { min: 0.25, max: 0.65 },
              delay: 0.08,
              ease: "power2.inOut",
            }
          : undefined,
    });
    paint();
    ScrollTrigger.refresh();

    const ctx = gsap.context(() => {
      if (reduced) return;
      const intro = gsap.timeline({ defaults: { ease: "expo.out" } });
      const words = headWords.current
        ? headWords.current.querySelectorAll(".tss-w")
        : [];
      if (words.length > 0) {
        intro.from(
          words,
          { yPercent: 110, opacity: 0, rotate: 3, duration: 0.9, stagger: 0.05 },
          0.08,
        );
      }
      intro.eventCallback("onComplete", paint);
    });

    const on = () => {
      reduced = mq.matches;
      paint();
    };
    mq.addEventListener("change", on);
    return () => {
      mq.removeEventListener("change", on);
      trigger.kill();
      ctx.revert();
    };
  }, [n, snap, cards]);

  const trackHeight =
    n > 1 ? `calc(${height} * ${(n + 0.35).toFixed(2)})` : height;

  return (
    <div
      id={id}
      ref={track}
      className={`tss-track ${className}`}
      style={{ height: trackHeight }}
    >
      <style>{CSS}</style>
      <section
        className="tss-stage"
        style={{ height }}
        aria-roledescription="carousel"
        aria-label={heading}
      >
        <header className="tss-head">
          <div>
            <p className="tss-eyebrow">{eyebrow}</p>
            <h2 className="tss-h" ref={headWords}>
              {heading.split(" ").map((w, i) => (
                <span key={`${w}-${i}`} style={{ overflow: "hidden", paddingBottom: 4 }}>
                  <span className="tss-w">{w}</span>
                  {"\u00a0"}
                </span>
              ))}
            </h2>
          </div>
          <div className="tss-head-right">
            {nextSectionId && (
              <button
                type="button"
                className="tss-skip"
                onClick={() =>
                  document
                    .getElementById(nextSectionId)
                    ?.scrollIntoView({ behavior: "smooth", block: "start" })
                }
              >
                {nextSectionLabel} ↓
              </button>
            )}
            <div className="tss-count" aria-hidden="true">
              <b ref={count}>01</b> / {pad2(n)}
              <span className="tss-rail">
                <i ref={rail} />
              </span>
            </div>
          </div>
        </header>

        <div className="tss-deck">
          {cards.map((c, i) => {
            const openModIdx = openModuleByCard[i] ?? null;
            return (
              <article
                key={`${c.title}-${i}`}
                className="tss-card"
                ref={(el) => {
                  els.current[i] = el;
                }}
                style={{
                  zIndex: i + 1,
                  ["--tss-accent" as string]: c.accent ?? "#0f9f9a",
                }}
                aria-roledescription="slide"
                aria-label={`${pad2(i + 1)} of ${pad2(n)}: ${c.title}`}
              >
                <div className="tss-body">
                  <div className="tss-top">
                    <span className="tss-num">{pad2(i + 1)}</span>
                    {c.kicker && <span className="tss-kick">{c.kicker}</span>}
                  </div>

                  <div className="tss-main">
                    <div className="tss-copy">
                      <h3 className="tss-title">{c.title}</h3>
                      <p className="tss-desc">{c.description}</p>
                      {c.tags && c.tags.length > 0 && (
                        <ul className="tss-tags">
                          {c.tags.map((t) => (
                            <li key={t}>{t}</li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {c.modules && c.modules.length > 0 && (
                      <div className="tss-modules-panel">
                        {c.modules.map((mod, mIdx) => {
                          const isOpen = openModIdx === mIdx;
                          return (
                            <div
                              className={`tss-mod-item ${isOpen ? "is-open" : ""}`}
                              key={`${mod.number}-${mod.title}`}
                            >
                              <button
                                type="button"
                                className="tss-mod-trigger"
                                aria-expanded={isOpen}
                                onClick={() => {
                                  setOpenModuleByCard((curr) => ({
                                    ...curr,
                                    [i]: isOpen ? null : mIdx,
                                  }));
                                  setOpenTopicId(null);
                                }}
                              >
                                <span className="tss-mod-left">
                                  <span className="tss-mod-num">{mod.number}</span>
                                  <span className="tss-mod-name">{mod.title}</span>
                                </span>
                                <span className="tss-mod-right">
                                  <span className="tss-mod-count">
                                    {mod.topics.length} topic{mod.topics.length === 1 ? "" : "s"}
                                  </span>
                                  <span className="tss-mod-chev" aria-hidden="true">
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                      <path d="m6 9 6 6 6-6" />
                                    </svg>
                                  </span>
                                </span>
                              </button>

                              {isOpen && (
                                <div className="tss-mod-body">
                                  {mod.project && (
                                    <div className="tss-mod-project">
                                      Milestone: <strong>{mod.project}</strong>
                                    </div>
                                  )}
                                  <div className="tss-topic-list">
                                    {mod.topics.map((topic, tIdx) => {
                                      const topicOpen = openTopicId === topic.id;
                                      return (
                                        <div key={topic.id}>
                                          <button
                                            type="button"
                                            className={`tss-topic-btn ${topicOpen ? "is-active" : ""}`}
                                            aria-expanded={topicOpen}
                                            onClick={() =>
                                              setOpenTopicId(topicOpen ? null : topic.id)
                                            }
                                          >
                                            <span className="tss-topic-title">
                                              <span className="tss-topic-idx">
                                                {String(tIdx + 1).padStart(2, "0")}
                                              </span>
                                              <span>{topic.title}</span>
                                            </span>
                                            {topic.duration && (
                                              <span className="tss-topic-dur">{topic.duration}</span>
                                            )}
                                          </button>
                                          {topicOpen && (topic.summary || topic.handsOnLab) && (
                                            <div className="tss-topic-detail">
                                              {topic.summary && <p>{topic.summary}</p>}
                                              {topic.handsOnLab && (
                                                <div className="tss-topic-lab">
                                                  Lab: {topic.handsOnLab}
                                                </div>
                                              )}
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {(c.price || c.cta) && (
                    <div className="tss-foot">
                      <span className="tss-foot-hint">
                        Select a module above to inspect topic details
                      </span>
                      <div className="tss-buy">
                        {c.price && (
                          <div className="tss-price-wrap">
                            <div className="tss-price">{c.price}</div>
                            {c.priceNote && <span className="tss-note">{c.priceNote}</span>}
                          </div>
                        )}
                        <a
                          className="tss-cta"
                          href={c.href ?? "#apply"}
                          onClick={
                            c.onCtaClick
                              ? (e) => {
                                  e.preventDefault();
                                  c.onCtaClick?.();
                                }
                              : c.href
                                ? undefined
                                : (e) => e.preventDefault()
                          }
                        >
                          {c.cta ?? "Explore track"}
                          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                            <path
                              d="M2 7h10M8 3l4 4-4 4"
                              stroke="currentColor"
                              strokeWidth="1.7"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </a>
                      </div>
                    </div>
                  )}
                </div>
                <div
                  className="tss-shade"
                  ref={(el) => {
                    shades.current[i] = el;
                  }}
                />
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
