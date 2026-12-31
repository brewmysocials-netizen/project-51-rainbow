"use client";

/* eslint-disable @next/next/no-img-element -- the engine decides when each picture loads and how it moves */

import { useEffect, useRef, type CSSProperties } from "react";
import Link from "next/link";
import { LEGACY_MAP_ASSETS, LEGACY_MAP_STOPS } from "@/data/legacy-map-data";
import { MapJourney, tripLengths } from "./map-journey-engine";
import "../styles/map-journey.css";

const TOTAL = tripLengths(LEGACY_MAP_STOPS.length).reduce((a, b) => a + b, 0);
const asset = (file: string) => `${LEGACY_MAP_ASSETS}/${file}`;

/** Fits a picture inside its circle: the corners sit on a ring at 90% of the diameter. */
function fitInCircle(aspect: number): CSSProperties {
  const height = 90 / Math.sqrt(1 + aspect * aspect);
  const width = height * aspect;
  return {
    left: `${(50 - width / 2).toFixed(2)}%`,
    top: `${(50 - height / 2).toFixed(2)}%`,
    width: `${width.toFixed(2)}%`,
    height: `${height.toFixed(2)}%`,
  };
}

// Without JavaScript the map cannot move, so the milestones are shown as a plain list instead.
// The first three rules replace the loading screen with the streamed page, which JavaScript would normally do.
const NO_SCRIPT_STYLES = `
[data-legacy-loading]{display:none!important}
body>div[hidden]:has(.legacy-map){display:block!important}
body>footer{order:1}
.legacy-map{height:auto;margin-top:0}
.legacy-map__stage{position:static;height:auto;min-height:0}
.legacy-map__stage>:not(.legacy-map__header){display:none}
.legacy-map__header{position:static}
.legacy-map__milestones{position:static;width:auto;height:auto;clip-path:none;padding:16px 32px 64px;max-width:40em}
.legacy-map__milestones li{margin-bottom:28px}`;

export default function LegacyMapJourney() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!sectionRef.current) return;
    const journey = new MapJourney(
      sectionRef.current,
      LEGACY_MAP_STOPS.map((stop) => stop.position),
      asset("land.json"),
    );
    journey.start();
    return () => journey.stop();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="legacy-map"
      aria-labelledby="legacy-map-title"
      style={{ "--legacy-map-screens": TOTAL + 1 } as CSSProperties}
    >
      <noscript>
        <style dangerouslySetInnerHTML={{ __html: NO_SCRIPT_STYLES }} />
      </noscript>

      <div className="legacy-map__stage" data-stage>
        <svg className="legacy-map__layer" aria-hidden="true">
          <path className="legacy-map__land" data-land d="M0 0" />
          <path className="legacy-map__grid legacy-map__grid--5" data-grid="5" d="M0 0" />
          <path className="legacy-map__grid legacy-map__grid--1" data-grid="1" d="M0 0" />
        </svg>
        <div className="legacy-map__layer legacy-map__paper" aria-hidden="true" />
        <svg className="legacy-map__layer" aria-hidden="true">
          <path className="legacy-map__route" data-route="next" d="M0 0" />
          <path className="legacy-map__route" data-route="ahead" d="M0 0" />
          <path className="legacy-map__route legacy-map__route--gone" data-route="gone" d="M0 0" />
        </svg>

        {LEGACY_MAP_STOPS.map((stop, index) => (
          <div key={stop.year} className="legacy-map__stop" data-stop={index}>
            <svg className="legacy-map__pin" aria-hidden="true" width="66" height="92" viewBox="0 0 66 92">
              <ellipse cx="33" cy="84" rx="16" ry="7" fill="#F9B98F" />
              <path d="M33 84C27 66 3 52 3 32A30 30 0 0 1 63 32C63 52 39 66 33 84Z" fill="#F1592B" />
              <circle cx="33" cy="31" r="15" fill="#FFFCEE" />
            </svg>
            <p className="legacy-map__label" aria-hidden="true">
              {stop.label}
              {stop.subLabel && <span className="legacy-map__sub-label">{stop.subLabel}</span>}
            </p>
            <div className="legacy-map__card" data-part="card">
              <div className="legacy-map__face" data-part="face">
                <img
                  {...(index < 2
                    ? { src: asset(stop.image), fetchPriority: "high" as const }
                    : { "data-src": asset(stop.image) })}
                  alt={stop.alt}
                  decoding="async"
                  className="legacy-map__picture"
                  style={fitInCircle(stop.aspect)}
                />
              </div>
            </div>
          </div>
        ))}

        <img className="legacy-map__ride" data-ride="right" src={asset("cart-right.webp")} alt="" fetchPriority="high" />
        <img className="legacy-map__ride" data-ride="left" src={asset("cart-left.webp")} alt="" />
        <img className="legacy-map__ride legacy-map__ride--plane" data-ride="plane" src={asset("plane.webp")} alt="" />

        {LEGACY_MAP_STOPS.map((stop, index) => (
          <div key={stop.year} className="legacy-map__story" data-story={index} aria-hidden="true">
            <p className="legacy-map__title">{stop.title}</p>
            <p className="legacy-map__text">{stop.text}</p>
          </div>
        ))}

        <header className="legacy-map__header">
          <h1 id="legacy-map-title" className="legacy-map__heading">Our Heritage Journey</h1>
          <Link href="/products" className="legacy-map__link">Explore Artisan Products</Link>
        </header>

        <p className="legacy-map__cue" data-cue aria-hidden="true">
          Scroll to travel
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 4v15M5 13l7 7 7-7" />
          </svg>
        </p>
        <div className="legacy-map__track" aria-hidden="true">
          <div className="legacy-map__bar" data-bar />
        </div>
      </div>

      {/* The whole story as real text, for screen readers, search engines and visitors without JavaScript. */}
      <ol className="legacy-map__milestones">
        {LEGACY_MAP_STOPS.map((stop) => (
          <li key={stop.year}>
            <h2>
              {stop.year}
              {stop.subLabel && ` (${stop.label})`}: {stop.title}
            </h2>
            <p>{stop.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
