"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { STORY_CART, STORY_CHAPTERS } from "@/data/legacy-story-data";
import styles from "./LegacyStory.module.css";

const STOPS = STORY_CHAPTERS.flatMap((chapter) => chapter.scenes.map(({ id, year }) => ({ id, year })));

/** The road along the bottom: a small cart that travels from year to year, plus the scene motion. */
export default function StoryRoad() {
  const roadRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  // The cart sits exactly on a year when that year's scene is centred on screen.
  useEffect(() => {
    const scenes = STOPS.map(({ id }) => document.getElementById(id));
    let frame = 0;
    const update = () => {
      frame = 0;
      const middle = window.innerHeight / 2;
      const centres = scenes.map((scene) => {
        const box = scene?.getBoundingClientRect();
        return box ? box.top + box.height / 2 - middle : 0;
      });
      const next = centres.findIndex((centre) => centre > 0);
      let position = next;
      if (next === -1) position = STOPS.length - 1;
      else if (next > 0) position = next - centres[next] / (centres[next] - centres[next - 1]);
      roadRef.current?.style.setProperty("--progress", String(position / (STOPS.length - 1)));
      setActive(Math.round(position));
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.utils.toArray<HTMLElement>("[data-scene]").forEach((scene, index) => {
        const art = scene.querySelector("[data-art]");
        const left = scene.querySelector("[data-half='left']");
        const right = scene.querySelector("[data-half='right']");

        if (index === 0) {
          // The cart rolls in when the page opens.
          gsap.from(art, { x: () => -window.innerWidth, duration: 1.8, ease: "power3.out" });
          return;
        }

        const timeline = gsap.timeline({
          defaults: { ease: "power2.out" },
          scrollTrigger: { trigger: scene, start: "top 90%", end: "center 60%", scrub: 0.6 },
        });
        switch (scene.dataset.scene) {
          case "apart":
            timeline.from(left, { xPercent: -70 }, 0).from(right, { xPercent: 70 }, 0).from(art, { scale: 0.6 }, 0);
            break;
          case "between":
            timeline.from(left, { xPercent: 45 }, 0).from(right, { xPercent: -45 }, 0).from(art, { yPercent: 45 }, 0);
            break;
          case "behind":
            timeline.from(art, { yPercent: 40 }, 0);
            break;
          case "side":
            timeline.from(art, { xPercent: -35, rotation: -5 }, 0);
            break;
          case "sideFlip":
            timeline.from(art, { xPercent: 35, rotation: 5 }, 0);
            break;
          case "wide":
            timeline.from(art, { scale: 0.75 }, 0);
            break;
          default:
            timeline.from(art, { yPercent: -35 }, 0);
        }
      });
    });
    return () => media.revert();
  }, []);

  return (
    <nav ref={roadRef} className={styles.road} aria-label="Years in our story">
      <div className={styles.track}>
        <div className={styles.cart} aria-hidden="true">
          <Image src={STORY_CART} alt="" width={1600} height={1486} sizes="96px" />
          <span className={styles.cartYear}>{STOPS[active].year}</span>
        </div>
        <ol className={styles.stops}>
          {STOPS.map((stop, index) => (
            <li key={stop.id} style={{ left: `${(index / (STOPS.length - 1)) * 100}%` }}>
              <a href={`#${stop.id}`} aria-current={index === active ? "step" : undefined}>
                {stop.year}
              </a>
            </li>
          ))}
        </ol>
      </div>
    </nav>
  );
}
