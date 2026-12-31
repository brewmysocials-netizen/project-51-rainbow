'use client';

import { useId, useState } from 'react';
import type { CSSProperties } from 'react';
import { WHATSAPP_NUMBER } from '../contact/contact.config';
import styles from './FranchiseSpot.module.css';

const message = (city: string) =>
  city
    ? `Hi 51 Rainbow! I want to open a parlour in ${city}. Please send me the franchise guide.`
    : 'Hi 51 Rainbow! Please send me the franchise guide.';

const ORANGE = 'var(--brand-orange)';
const PURPLE = 'var(--brand-purple)';
const CREAM = 'var(--brand-cream)';
const SAND = 'var(--brand-sand)';

/** Scalloped awning: `count` strips from x to x + width */
function Awning({ x, y, width, drop, count, colours, shaded = true }: { x: number; y: number; width: number; drop: number; count: number; colours: [string, string]; shaded?: boolean }) {
  const w = width / count;
  const r = w / 2;
  return Array.from({ length: count }, (_, i) => {
    const sx = x + i * w;
    const d = `M${sx.toFixed(2)} ${y}h${w.toFixed(2)}v${drop}a${r.toFixed(2)} ${r.toFixed(2)} 0 0 1-${w.toFixed(2)} 0Z`;
    return (
      <g key={i}>
        <path d={d} fill={colours[i % 2]} />
        {shaded && (
          <>
            <path d={`M${sx.toFixed(2)} ${y}h${w.toFixed(2)}v${(drop * 0.28).toFixed(2)}h-${w.toFixed(2)}Z`} fill="#fffcee" fillOpacity={i % 2 === 0 ? 0.2 : 0.45} stroke="none" />
            <path d={`M${sx.toFixed(2)} ${(y + drop * 0.92).toFixed(2)}a${r.toFixed(2)} ${r.toFixed(2)} 0 0 0 ${w.toFixed(2)} 0v${(drop * 0.08).toFixed(2)}a${r.toFixed(2)} ${r.toFixed(2)} 0 0 1-${w.toFixed(2)} 0Z`} fill="#111111" fillOpacity="0.12" stroke="none" />
            <rect x={sx.toFixed(2)} y={y} width={(w * 0.14).toFixed(2)} height={drop} fill="#fffcee" fillOpacity={i % 2 === 0 ? 0.16 : 0.35} stroke="none" />
            <rect x={(sx + w * 0.86).toFixed(2)} y={y} width={(w * 0.14).toFixed(2)} height={drop} fill="#111111" fillOpacity="0.1" stroke="none" />
          </>
        )}
      </g>
    );
  });
}

function Shop({ name, main, awning }: { name: string; main: string; awning: string }) {
  const uid = useId();
  return (
    <svg className={styles.shop} viewBox="0 0 240 270" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-wall`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#111111" stopOpacity="0.05" />
          <stop offset="10%" stopColor="#111111" stopOpacity="0" />
          <stop offset="90%" stopColor="#111111" stopOpacity="0" />
          <stop offset="100%" stopColor="#111111" stopOpacity="0.06" />
        </linearGradient>
        <linearGradient id={`${uid}-drop`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#111111" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#111111" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${uid}-sign`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fffcee" stopOpacity="0.26" />
          <stop offset="45%" stopColor="#fffcee" stopOpacity="0" />
          <stop offset="100%" stopColor="#111111" stopOpacity="0.14" />
        </linearGradient>
        <linearGradient id={`${uid}-recess`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#111111" stopOpacity="0.1" />
          <stop offset="28%" stopColor="#111111" stopOpacity="0" />
          <stop offset="100%" stopColor="#fffcee" stopOpacity="0.24" />
        </linearGradient>
        <linearGradient id={`${uid}-door`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#111111" stopOpacity="0.13" />
          <stop offset="18%" stopColor="#fffcee" stopOpacity="0.12" />
          <stop offset="86%" stopColor="#111111" stopOpacity="0" />
          <stop offset="100%" stopColor="#111111" stopOpacity="0.12" />
        </linearGradient>
      </defs>
      <rect x="20" y="90" width="200" height="180" fill={CREAM} />
      <rect x="20" y="90" width="200" height="180" fill={`url(#${uid}-wall)`} />
      <rect x="20" y="108" width="200" height="32" fill={`url(#${uid}-drop)`} />
      <rect x="30" y="18" width="180" height="54" rx="12" fill="#111111" fillOpacity="0.13" />
      <rect x="30" y="16" width="180" height="52" rx="12" fill={main} />
      <rect x="30" y="16" width="180" height="52" rx="12" fill={`url(#${uid}-sign)`} />
      <text x="120" y="52" textAnchor="middle" fontSize="26" fill="#111111" fillOpacity="0.16">{name}</text>
      <text x="120" y="51" textAnchor="middle" fontSize="26" fill={CREAM}>{name}</text>
      <Awning x={10} y={78} width={220} drop={34} count={9} colours={[awning, CREAM]} />
      <rect x="38" y="146" width="88" height="72" rx="8" fill={SAND} />
      <rect x="38" y="146" width="88" height="72" rx="8" fill={`url(#${uid}-recess)`} />
      <path d="M70 185H94L82 211Z" fill="#111111" fillOpacity="0.09" />
      <circle cx="82" cy="173" r="13" fill="#111111" fillOpacity="0.09" />
      <path d="M70 184H94L82 210Z" fill={main} stroke={main} strokeWidth="3" strokeLinejoin="round" />
      <circle cx="82" cy="172" r="13" fill={main} />
      <circle cx="77" cy="167" r="4" fill="#fffcee" fillOpacity="0.28" />
      <path d="M144 270V158Q144 146 156 146H190Q202 146 202 158V270Z" fill={main} />
      <path d="M144 270V158Q144 146 156 146H190Q202 146 202 158V270Z" fill={`url(#${uid}-door)`} />
      <circle cx="156" cy="213" r="5.5" fill="#111111" fillOpacity="0.15" />
      <circle cx="156" cy="212" r="5" fill={CREAM} />
      <rect x="20" y="256" width="200" height="14" fill="#111111" fillOpacity="0.07" />
    </svg>
  );
}

/** The visitor's shop before a city is typed */
function EmptyShop() {
  return (
    <svg viewBox="0 0 300 330" aria-hidden="true">
      <g fill="none" stroke={ORANGE} strokeWidth="5" strokeDasharray="13 10" strokeLinecap="round" strokeLinejoin="round">
        <path d="M24 152V327M276 152V327" />
        <path d="M178 327V196Q178 182 192 182H234Q248 182 248 196V327" />
        <rect x="46" y="182" width="108" height="86" rx="10" />
      </g>
      <g stroke={ORANGE} strokeWidth="5" strokeLinejoin="round">
        <Awning x={10} y={92} width={280} drop={38} count={9} colours={[SAND, SAND]} shaded={false} />
      </g>
    </svg>
  );
}

/** The visitor's shop once a city is typed */
function OpenShop() {
  const uid = useId();
  return (
    <svg className={styles.built} viewBox="0 0 300 330" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-wall`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#111111" stopOpacity="0.05" />
          <stop offset="10%" stopColor="#111111" stopOpacity="0" />
          <stop offset="90%" stopColor="#111111" stopOpacity="0" />
          <stop offset="100%" stopColor="#111111" stopOpacity="0.06" />
        </linearGradient>
        <linearGradient id={`${uid}-drop`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#111111" stopOpacity="0.13" />
          <stop offset="100%" stopColor="#111111" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${uid}-recess`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#111111" stopOpacity="0.1" />
          <stop offset="28%" stopColor="#111111" stopOpacity="0" />
          <stop offset="100%" stopColor="#fffcee" stopOpacity="0.24" />
        </linearGradient>
        <linearGradient id={`${uid}-door`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#111111" stopOpacity="0.13" />
          <stop offset="18%" stopColor="#fffcee" stopOpacity="0.12" />
          <stop offset="86%" stopColor="#111111" stopOpacity="0" />
          <stop offset="100%" stopColor="#111111" stopOpacity="0.12" />
        </linearGradient>
      </defs>
      <path d="M24 104H276V330H24Z" fill={CREAM} />
      <path d="M24 104H276V330H24Z" fill={`url(#${uid}-wall)`} />
      <rect x="24" y="128" width="252" height="36" fill={`url(#${uid}-drop)`} />
      <rect x="46" y="174" width="108" height="92" rx="10" fill={SAND} />
      <rect x="46" y="174" width="108" height="92" rx="10" fill={`url(#${uid}-recess)`} />
      <path d="M82 222H118L100 256Z" fill="#111111" fillOpacity="0.09" />
      <circle cx="100" cy="206" r="18" fill="#111111" fillOpacity="0.09" />
      <path d="M82 220H118L100 254Z" fill={ORANGE} stroke={ORANGE} strokeWidth="4" strokeLinejoin="round" />
      <circle cx="100" cy="204" r="18" fill={PURPLE} />
      <circle cx="94" cy="197" r="5.5" fill="#fffcee" fillOpacity="0.24" />
      <circle cx="100" cy="183" r="5" fill={ORANGE} />
      <rect x="40" y="264" width="120" height="12" rx="6" fill="#111111" fillOpacity="0.11" />
      <rect x="40" y="262" width="120" height="12" rx="6" fill={PURPLE} />
      <rect x="42" y="263" width="116" height="3" rx="1.5" fill="#fffcee" fillOpacity="0.28" />
      <path d="M178 330V194Q178 180 192 180H234Q248 180 248 194V330Z" fill={PURPLE} />
      <path d="M178 330V194Q178 180 192 180H234Q248 180 248 194V330Z" fill={`url(#${uid}-door)`} />
      <rect x="192" y="194" width="42" height="56" rx="7" fill={SAND} />
      <rect x="192" y="194" width="42" height="56" rx="7" fill={`url(#${uid}-recess)`} />
      <circle cx="190" cy="269" r="6.5" fill="#111111" fillOpacity="0.15" />
      <circle cx="190" cy="268" r="6" fill={CREAM} />
      <Awning x={10} y={90} width={280} drop={40} count={9} colours={[ORANGE, CREAM]} />
      <rect x="24" y="314" width="252" height="16" fill="#111111" fillOpacity="0.07" />
    </svg>
  );
}

function Cart() {
  const uid = useId();
  return (
    <svg className={styles.cart} viewBox="0 0 170 130" aria-hidden="true">
      <defs>
        <linearGradient id={`${uid}-body`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fffcee" stopOpacity="0.24" />
          <stop offset="35%" stopColor="#fffcee" stopOpacity="0" />
          <stop offset="100%" stopColor="#111111" stopOpacity="0.15" />
        </linearGradient>
      </defs>
      <Awning x={22} y={8} width={105} drop={18} count={7} colours={[ORANGE, CREAM]} />
      <path d="M34 30V66M114 30V66" stroke={CREAM} strokeWidth="5" />
      <rect x="22" y="62" width="106" height="44" rx="8" fill={ORANGE} />
      <rect x="22" y="62" width="106" height="44" rx="8" fill={`url(#${uid}-body)`} />
      <path d="M75 91L66 75H84Z" fill="#111111" fillOpacity="0.12" />
      <circle cx="75" cy="72" r="9" fill="#111111" fillOpacity="0.12" />
      <path d="M75 90L66 74H84Z" fill={CREAM} />
      <circle cx="75" cy="71" r="9" fill={CREAM} />
      <path d="M128 84H148L158 50M150 50H166" stroke={CREAM} strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {[46, 142].map((x) => (
        <g key={x}>
          <circle cx={x} cy="110" r="17" fill={CREAM} />
          <circle cx={x} cy="110" r="17" fill="none" stroke="#111111" strokeOpacity="0.11" strokeWidth="3" />
          <circle cx={x} cy="110" r="6" fill={ORANGE} />
          <circle cx={x - 1.5} cy="108.5" r="2" fill="#fffcee" fillOpacity="0.4" />
        </g>
      ))}
    </svg>
  );
}

export default function FranchiseSpot() {
  const id = useId();
  const [value, setValue] = useState('');
  const city = value.trim().replace(/\s+/g, ' ');
  // Long city names get smaller letters so they always fit on the sign
  const signSize = { '--sign': `${Math.min(12, 118 / Math.max(8, city.length)).toFixed(1)}cqw` } as CSSProperties;

  return (
    <section className={styles.page} aria-labelledby={`${id}-title`}>
      <div className={styles.intro}>
        <h1 id={`${id}-title`} className={styles.title}>We saved you a spot</h1>
        <p className={styles.text}>Write your city and watch your shop open. We&apos;ll send the franchise guide as a PDF on WhatsApp.</p>
        <div className={styles.bar}>
          <label htmlFor={`${id}-city`} className={styles.srOnly}>Your city</label>
          <input
            id={`${id}-city`}
            className={styles.input}
            type="text"
            maxLength={16}
            autoComplete="address-level2"
            placeholder="Your city"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <a className={styles.button} href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message(city))}`} target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 26 26" aria-hidden="true">
              <path d="M13 3a10 10 0 0 0-8.6 15.1L3 23l5-1.3A10 10 0 1 0 13 3Z" />
              <path d="M8.6 13h.01M13 13h.01M17.4 13h.01" strokeWidth="3" />
            </svg>
            Get the guide on WhatsApp
          </a>
        </div>
      </div>

      <div className={styles.street}>
        <div className={styles.shops} role="img" aria-label={`A row of 51 Rainbow shops. The middle one is for ${city || 'your city'}.`}>
          <Shop name="Vesu" main={ORANGE} awning={PURPLE} />
          <Shop name="Bardoli" main={PURPLE} awning={ORANGE} />
          <div className={styles.yours} style={signSize}>
            {city ? <OpenShop /> : <EmptyShop />}
            <span className={styles.sign}>{city || 'Your city'}</span>
          </div>
          <Shop name="Dumas" main={ORANGE} awning={PURPLE} />
          <Shop name="Varachha" main={PURPLE} awning={ORANGE} />
        </div>
        <Cart />
      </div>
    </section>
  );
}
