'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { buildWhatsAppTextUrl } from '../contact/whatsapp';
import styles from './EventShops.module.css';

export type ShopEvent = {
  id: string;
  title: string;
  /** YYYY-MM-DD */
  date: string;
  time?: string;
  location?: string;
  description?: string;
  image?: string;
  buttonLink?: string;
  buttonText?: string;
};

type Props = {
  upcoming: ShopEvent[];
  past: ShopEvent[];
  /** Today in India, YYYY-MM-DD. Comes from the server. */
  today: string;
};

const PAST_FIRST = 6;
const DAY = 86_400_000;
const utc = (date: string) => Date.parse(`${date}T00:00:00Z`);
const format = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' }).format(utc(date));
const shortDate = (date: string) => format(date, { day: 'numeric', month: 'short' });
const fullDate = (date: string) =>
  format(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

function countdown(date: string, today: string) {
  const days = Math.round((utc(date) - utc(today)) / DAY);
  if (days <= 0) return 'Open today';
  return days === 1 ? 'Opens tomorrow' : `Opens in ${days} days`;
}

/** Only normal links from the admin are used. */
function safeLink(link?: string) {
  const url = link?.trim();
  return url && /^(https?:\/\/|mailto:|tel:|\/(?!\/))/i.test(url) ? url : undefined;
}

function action(event: ShopEvent) {
  const link = safeLink(event.buttonLink);
  if (link) return { href: link, text: event.buttonText?.trim() || 'Know more' };
  const message = `Hi 51 Rainbow! Please tell me more about ${event.title} on ${shortDate(event.date)}.`;
  return { href: buildWhatsAppTextUrl(message), text: 'Ask on WhatsApp' };
}

function calendarLink(event: ShopEvent) {
  const day = (time: number) => new Date(time).toISOString().slice(0, 10).replaceAll('-', '');
  const start = utc(event.date);
  const query = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${event.title} at 51 Rainbow`,
    dates: `${day(start)}/${day(start + DAY)}`,
    location: event.location ?? '',
    details: [event.time, event.description].filter(Boolean).join('\n').slice(0, 800),
  });
  return `https://calendar.google.com/calendar/render?${query}`;
}

const ICONS = {
  date: 'M4 6H20V20H4ZM4 10H20M8 3V7M16 3V7',
  time: 'M12 3A9 9 0 1 0 12 21 9 9 0 1 0 12 3M12 7V12L15 14',
  place: 'M12 21C7 15 5 12 5 9.5A7 7 0 0 1 19 9.5C19 12 17 15 12 21M12 7.5A2 2 0 1 0 12 11.5 2 2 0 1 0 12 7.5',
};

function Fact({ icon, children }: { icon: keyof typeof ICONS; children: string }) {
  return (
    <li>
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d={ICONS[icon]} />
      </svg>
      {children}
    </li>
  );
}

type FrontProps = {
  title: string;
  image?: string;
  /** Small text and big text on the sign of the closed shutter */
  sign: [string, string];
  closed?: boolean;
  open: boolean;
  hint?: boolean;
  shelf?: 'left' | 'right';
  onToggle?: () => void;
};

/** The shop itself: lamps, name board, awning, shutter and wooden ledge. */
function ShopFront({ title, image, sign, closed, open, hint, shelf = 'left', onToggle }: FrontProps) {
  const size = title.length > 44 ? 'small' : title.length > 18 ? 'medium' : 'large';
  const Title = closed ? 'h3' : 'h2';
  const door = (
    <>
      <span className={styles.slats} />
      <span className={closed ? styles.hangSign : styles.plate}>
        <small>{sign[0]}</small>
        <b>{sign[1]}</b>
      </span>
      <span className={styles.bar} />
    </>
  );

  return (
    <div className={styles.front} data-open={open} data-closed={closed} data-hint={hint}>
      <div className={styles.lamps} aria-hidden="true">
        <i />
        <i />
      </div>
      <div className={styles.board}>
        <Title data-size={size} title={title}>
          <span>{title}</span>
        </Title>
      </div>
      <div className={styles.window}>
        <div className={styles.inside}>
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="" loading="lazy" decoding="async" />
          ) : (
            <span className={styles.shelf} data-side={shelf} />
          )}
        </div>
        {onToggle ? (
          <button
            type="button"
            className={styles.shutter}
            aria-expanded={open}
            aria-label={`${open ? 'Close' : 'Open'} the shutter of ${title}`}
            onClick={onToggle}
          >
            <span className={styles.door}>{door}</span>
            <span className={styles.tag}>{open ? 'Tap to close' : 'Tap to peek'}</span>
          </button>
        ) : (
          <div className={styles.shutter}>
            <span className={styles.door}>{door}</span>
          </div>
        )}
        <i className={styles.rail} />
        <i className={styles.rail} />
      </div>
      <div className={styles.awning} aria-hidden="true" />
      <div className={styles.ledge} aria-hidden="true" />
    </div>
  );
}

function Shop({ event, today, past, hint, index }: {
  event: ShopEvent;
  today: string;
  past?: boolean;
  hint?: boolean;
  index: number;
}) {
  const isToday = !past && event.date === today;
  const [open, setOpen] = useState(isToday);
  const { href, text } = action(event);
  const status = countdown(event.date, today);

  return (
    <article className={styles.shop} data-past={past}>
      <ShopFront
        title={event.title}
        image={event.image}
        sign={past ? ['Closed', shortDate(event.date)] : [status, shortDate(event.date)]}
        closed={past}
        open={open}
        hint={hint && !open}
        shelf={index % 2 ? 'right' : 'left'}
        onToggle={() => setOpen((now) => !now)}
      />
      <div className={styles.counter}>
        <strong className={styles.status} data-today={isToday}>
          {past ? 'Finished' : status}
        </strong>
        {/* A very long title does not fit on the board, so it is shown in full here */}
        {event.title.length > 50 && <p className={styles.fullTitle}>{event.title}</p>}
        <ul className={styles.facts}>
          <Fact icon="date">{fullDate(event.date)}</Fact>
          {event.time && <Fact icon="time">{event.time}</Fact>}
          {event.location && <Fact icon="place">{event.location}</Fact>}
        </ul>
        {event.description && <p className={styles.text}>{event.description}</p>}
        {!past && (
          <div className={styles.actions}>
            <a
              className={styles.button}
              href={href}
              {...(href.startsWith('http') && { target: '_blank', rel: 'noopener noreferrer' })}
            >
              {text}
            </a>
            <a className={styles.calendar} href={calendarLink(event)} target="_blank" rel="noopener noreferrer">
              Add to calendar
            </a>
          </div>
        )}
      </div>
    </article>
  );
}

const BULBS = ['a', 'b', 'c', 'd', 'e'];

/** Bulbs on the wire, above the details card. Only seen when there is one shop. */
function Bulbs() {
  return (
    <div className={styles.bulbs} aria-hidden="true">
      {BULBS.map((key) => (
        <i key={key} />
      ))}
    </div>
  );
}

/** True once the first shop is on screen, so its shutter can lift a little. */
function useSeen() {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setSeen(true);
        watch.disconnect();
      },
      { threshold: 0.2 },
    );
    watch.observe(ref.current);
    return () => watch.disconnect();
  }, []);
  return { ref, seen };
}

export default function EventShops({ upcoming, past, today }: Props) {
  const { ref, seen } = useSeen();
  const [all, setAll] = useState(false);
  const pastShown = all ? past : past.slice(0, PAST_FIRST);
  const hintAt = upcoming.findIndex((event) => event.date !== today);

  return (
    <main className={styles.page}>
      <section className={styles.street} aria-labelledby="events-title">
        <div className={styles.wrap}>
          <header className={styles.head}>
            <h1 id="events-title">Events</h1>
            <p>
              {upcoming.length > 0
                ? 'The shutter opens on the event day. Can’t wait? Pull it up and peek.'
                : 'Every event has its own little shop. The next one opens soon.'}
            </p>
          </header>
          {upcoming.length > 0 ? (
            <div ref={ref} className={styles.shops} data-count={Math.min(upcoming.length, 3)}>
              {upcoming.map((event, index) => (
                <Shop key={event.id} event={event} today={today} index={index} hint={seen && index === hintAt} />
              ))}
              {upcoming.length === 1 && <Bulbs />}
            </div>
          ) : (
            <div className={styles.shops} data-count={1}>
              <article className={styles.shop}>
                <ShopFront title="51 Rainbow Events" sign={['Next event', 'Soon']} open={false} />
                <div className={styles.counter}>
                  <h2>The next one is being planned</h2>
                  <p className={styles.text}>Come back soon, or ask us what is next.</p>
                  <div className={styles.actions}>
                    <Link className={styles.button} href="/contact">
                      Contact us
                    </Link>
                  </div>
                </div>
              </article>
              <Bulbs />
            </div>
          )}
          <i className={styles.cone} aria-hidden="true" />
          <i className={styles.table} aria-hidden="true" />
        </div>
        <svg className={styles.wave} aria-hidden="true" viewBox="0 0 1440 40" preserveAspectRatio="none">
          <path d="M0 18C90 34 180 34 290 14 390 -2 460 26 570 30 700 34 760 6 900 10 1020 14 1080 34 1200 28 1310 22 1360 10 1440 16V40H0Z" />
        </svg>
      </section>

      {past.length > 0 && (
        <section className={styles.old} aria-labelledby="old-events">
          <div className={styles.wrap}>
            <h2 id="old-events">Closed now</h2>
            <div className={styles.shops} data-size="small">
              {pastShown.map((event, index) => (
                <Shop key={event.id} event={event} today={today} index={index} past />
              ))}
            </div>
            {past.length > PAST_FIRST && !all && (
              <button type="button" className={styles.more} onClick={() => setAll(true)}>
                Show more
              </button>
            )}
          </div>
        </section>
      )}
    </main>
  );
}
