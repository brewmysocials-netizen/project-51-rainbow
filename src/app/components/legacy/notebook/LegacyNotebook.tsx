"use client";

/* eslint-disable @next/next/no-img-element -- the engine decides when each picture loads */

import { useEffect, useRef, type CSSProperties } from "react";
import { NOTEBOOK_MILESTONES } from "@/data/legacy-notebook-data";
import { NotebookEngine, SCREENS_PER_TURN } from "./notebook-engine";
import "../styles/notebook.css";

const COUNT = NOTEBOOK_MILESTONES.length;
const HOLES = Array.from({ length: 15 }, (_, index) => index);

// Without JavaScript nothing can move, so the milestones become a plain list. The first three rules
// replace the loading screen with the streamed page, which JavaScript would normally do.
const NO_SCRIPT_STYLES = `
[data-legacy-loading]{display:none!important}
body>div[hidden]:has(.legacy-notebook){display:block!important}
body>footer{order:1}
.legacy-notebook{height:auto;margin-top:0}
.legacy-notebook__stage{position:static;height:auto;overflow:visible}
.legacy-notebook__stage>:not(.legacy-notebook__title,.legacy-notebook__items),.legacy-notebook__progress,.legacy-notebook__dot{display:none}
.legacy-notebook__items{padding:40px 32px 64px;max-width:40em}
.legacy-notebook__item,.legacy-notebook__text{position:static;width:auto;transform:none}
.legacy-notebook__item{margin-bottom:32px}`;

export default function LegacyNotebook() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!sectionRef.current) return;
    const engine = new NotebookEngine(
      sectionRef.current,
      NOTEBOOK_MILESTONES.map((milestone) => milestone.year),
    );
    engine.start();
    return () => engine.stop();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="legacy-notebook"
      aria-labelledby="legacy-notebook-title"
      style={{ "--legacy-notebook-screens": (COUNT - 1) * SCREENS_PER_TURN + 1 } as CSSProperties}
    >
      <noscript>
        <style dangerouslySetInnerHTML={{ __html: NO_SCRIPT_STYLES }} />
      </noscript>

      {/* Outside the stage, so that it can sit above the site header. */}
      <div className="legacy-notebook__progress" aria-hidden="true">
        <div className="legacy-notebook__track">
          <div className="legacy-notebook__bar" data-notebook="bar" />
        </div>
      </div>

      <div className="legacy-notebook__stage" data-notebook="stage">
        <h1 id="legacy-notebook-title" className="legacy-notebook__title">Our Heritage Journey</h1>

        <div className="legacy-notebook__year" data-notebook="year" aria-hidden="true">
          <span className="legacy-notebook__year-text" data-notebook="year-text" />
        </div>

        <div className="legacy-notebook__line" aria-hidden="true" />
        <ol className="legacy-notebook__items">
          {NOTEBOOK_MILESTONES.map((milestone) => (
            <li key={milestone.id} className="legacy-notebook__item" data-item>
              <span className="legacy-notebook__dot" aria-hidden="true">
                <span className="legacy-notebook__dot-fill" data-fill />
              </span>
              <div className="legacy-notebook__text" data-text>
                <p className="legacy-notebook__small-year">{milestone.year}</p>
                <h2 className="legacy-notebook__heading">{milestone.heading}</h2>
                <p className="legacy-notebook__description">{milestone.description}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="legacy-notebook__book" data-notebook="book">
          <div className="legacy-notebook__cover" />
          <div className="legacy-notebook__sheet" />
          {NOTEBOOK_MILESTONES.map((milestone, index) => (
            <div key={milestone.id} className="legacy-notebook__page" data-page>
              <div className="legacy-notebook__face legacy-notebook__face--front" data-front>
                <img
                  {...(index < 2
                    ? { src: milestone.image, fetchPriority: "high" as const }
                    : { "data-src": milestone.image })}
                  alt={milestone.alt}
                  decoding="async"
                  className="legacy-notebook__picture"
                />
                <div className="legacy-notebook__shade" data-shade />
              </div>
              <div className="legacy-notebook__face legacy-notebook__face--back">
                <div className="legacy-notebook__shade" data-shade />
              </div>
            </div>
          ))}
          <div className="legacy-notebook__rings" aria-hidden="true">
            {HOLES.map((hole) => (
              <span key={hole} className="legacy-notebook__ring" />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
