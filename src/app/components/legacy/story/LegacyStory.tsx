import Image from "next/image";
import Link from "next/link";
import { STORY_CHAPTERS, type StoryScene } from "@/data/legacy-story-data";
import StoryRoad from "./StoryRoad";
import styles from "./LegacyStory.module.css";

const TONES = { cream: styles.cream, lavender: styles.lavender, peach: styles.peach };

/** The previous chapter's colour melting over the top edge of the next one. */
function Drip() {
  return (
    <svg className={styles.drip} viewBox="0 0 1440 130" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 0H1440V34C1412 34 1408 62 1380 62S1350 40 1322 40 1296 104 1264 104 1236 46 1204 46 1172 70 1140 70 1108 38 1070 38 1036 122 1000 122 968 44 930 44 900 80 868 80 838 36 800 36 768 58 736 58 706 38 668 38 636 112 602 112 572 42 536 42 506 72 474 72 444 36 404 36 372 94 338 94 308 44 272 44 242 126 206 126 176 40 140 40 112 66 82 66 52 34 0 34Z" />
    </svg>
  );
}

function Scene({ scene, first }: { scene: StoryScene; first: boolean }) {
  const Heading = first ? "h1" : "h2";
  return (
    <section
      id={scene.id}
      className={`${styles.scene} ${styles[scene.layout]} ${first ? styles.opening : ""}`}
      aria-labelledby={`${scene.id}-title`}
      data-scene={scene.layout}
    >
      <div className={styles.stage}>
        <span className={styles.half} data-half="left" aria-hidden="true">{scene.halves[0]}</span>
        <div className={styles.art} data-art>
          <Image
            src={scene.image}
            alt={scene.alt}
            width={scene.width}
            height={scene.height}
            sizes="(max-width: 760px) 92vw, 70vw"
            preload={first}
          />
        </div>
        <span className={styles.half} data-half="right" aria-hidden="true">{scene.halves[1]}</span>
      </div>
      <div className={styles.caption}>
        <Heading id={`${scene.id}-title`} className={styles.heading}>
          <span className={styles.srOnly}>{scene.year}: </span>
          {scene.heading}
        </Heading>
        <p className={styles.text}>{scene.text}</p>
      </div>
    </section>
  );
}

export default function LegacyStory() {
  return (
    <div className={styles.story} data-story>
      {STORY_CHAPTERS.map((chapter, index) => (
        <div key={chapter.id} className={`${styles.chapter} ${TONES[chapter.tone]}`}>
          {chapter.line && (
            <div className={`${styles.chapterOpen} ${TONES[STORY_CHAPTERS[index - 1].tone]}`}>
              <Drip />
              <p className={styles.chapterLine}>{chapter.line}</p>
            </div>
          )}
          {chapter.scenes.map((scene, i) => (
            <Scene key={scene.id} scene={scene} first={index === 0 && i === 0} />
          ))}
        </div>
      ))}

      <section className={styles.ending} aria-labelledby="legacy-ending">
        <h2 id="legacy-ending" className={styles.endingTitle}>The cart is still rolling.</h2>
        <p className={styles.endingText}>Come and be part of what happens next.</p>
        <div className={styles.actions}>
          <Link href="/storelocator" className={styles.primary}>Find a store</Link>
          <Link href="/products" className={styles.secondary}>See the menu</Link>
        </div>
      </section>

      <StoryRoad />
    </div>
  );
}
