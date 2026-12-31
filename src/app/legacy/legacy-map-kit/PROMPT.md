# Prompt: build the scroll-driven map journey for `/legacy`

Copy everything below the line into your coding assistant, with this kit's files available in the project.

---

Build a scroll-driven map journey for the `/legacy` page of this Next.js (App Router, TypeScript) site for 51 Rainbow Ice Cream. It replaces the current vertical timeline. A Baraf Gola cart travels along dashed arcs between milestones on a real map. When the story goes abroad, a plane takes over.

`reference.html` in the kit is a finished, working version. Open it in a browser first and scroll the whole way through. **Match its behaviour and look exactly.** Port its logic; do not redesign it or re-derive the maths. Where this text and `reference.html` disagree, `reference.html` wins.

## 1. Files

Copy the kit's `assets/map/*` (except `land.js`) to `public/assets/legacy/map/`.

Create:

- `src/data/legacy-map-data.ts`: the 16 stops, typed.
- `src/app/components/legacy/map/LegacyMapJourney.tsx`: a client component with the markup and one effect that starts and stops the engine.
- `src/app/components/legacy/map/map-journey-engine.ts`: the `MapJourney` class from `reference.html`, typed, framework-free.
- `src/app/components/legacy/styles/map-journey.css`: styles, all class names prefixed `legacy-map__`.

Change `src/app/legacy/page.tsx` to render `<LegacyMapJourney />`. Keep its metadata and Open Graph tags. Have only one `<main>` on the page. Do not delete the old vertical components and do not touch `/legacy/2`.

Add no animation library. Use plain `requestAnimationFrame` and SVG.

## 2. Structure

- An outer `<section>` whose height is `(total + 1) * 100vh`, where `total` is the sum of all trip lengths. The normal page scroll drives everything. Never hijack the wheel or touch.
- Inside it, one stage: `position: sticky; top: 0; height: 100vh; overflow: hidden`. On phones use `100svh` for the stage so the address bar does not make it jump.
- No parent of the stage may have `overflow: hidden`, `auto` or `scroll`, or sticky stops working. Use `overflow-x: clip` where needed.
- If the site has a fixed header, keep the map's own title and link clear of it.

Layers in the stage, back to front:

1. SVG: land shape, then a faint 5 degree grid and a 1 degree grid.
2. Paper texture, repeating at 640px.
3. SVG: the dashed route lines.
4. The 16 stops, each with a pin, a label and a round picture.
5. The cart (one image facing right, one facing left) and the plane.
6. The 16 stories (title and one line), low on the stage.
7. Heading "Our Heritage Journey" on the left, and a link "Explore Artisan Products" to `/products` on the right.
8. "Scroll to travel" with a down arrow, which fades out as soon as scrolling starts.
9. An 8px orange progress bar along the bottom.

Load the land outline from `land.json` (`{ "d": "..." }`, an SVG path already in Mercator degrees). Convert each stop with the same formula:
`x = lon`, `y = -ln(tan(PI/4 + lat * PI/360)) * 180/PI`.

## 3. The stops

| # | Label | Small label | Title | Text | Picture | Lon, Lat |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 1980 | | Baraf Gola | It all began with a small cart, a big dream, and a love for ice. | baraf-gola.webp | 72.9, 21.2 |
| 1 | 1985 | | Sharbat | Sharbat became the next chapter, filling every moment with freshness. | sharbat.webp | 78, 22.2 |
| 2 | 1990 | | Ice cream manufacturing begins | Our journey into ice cream manufacturing began. | manufacturing.webp | 83.2, 21.5 |
| 3 | 1995 | | Thick shake | The Thick Shake joined the journey and won more hearts. | thick-shake.webp | 87.5, 22.2 |
| 4 | 2000 | | Sharbat brand: Sabras | Our very own Sabras brand came to life. | sabras.webp | 82.8, 20.8 |
| 5 | 2005 | | 51 Rainbow ice cream brand | The Rainbow Ice Cream brand journey began. | ice-cream-brand.webp | 78, 20.1 |
| 6 | 2010 | | Stores in Surat | Our stores started spreading across the Surat area. | surat-store.webp | 72.9, 21.2 |
| 7 | 2015 | | Franchise model | The Franchise Model opened a new chapter. | franchise.webp | 78, 22.3 |
| 8 | INDIA | 2016 | Live ice cream | Live ice cream brought a whole new experience to life. | live-ice-cream.webp | 83, 21.6 |
| 9 | USA | 2017 | Hello, USA | Our flavours crossed the ocean and reached the USA. | usa.webp | -74, 40.7 |
| 10 | KSA | 2018 | Next stop, KSA | Our flavours reached KSA. | ksa.webp | 46.7, 24.7 |
| 11 | UAE | 2019 | Landing in the UAE | Our flavours reached the UAE. | uae.webp | 55.3, 25.2 |
| 12 | INDIA | 2020 | 70+ franchises across India | Our family grew to 70+ franchises across India. | india-franchises.webp | 74.6, 22.4 |
| 13 | 2021 | | Fresh ice cream | Fresh ice cream joined our growing family. | fresh-ice-cream.webp | 78.9, 21.4 |
| 14 | 2024 | | Ice cream cake | Ice Cream Cake added more happiness to our journey. | ice-cream-cake.webp | 83.2, 22.4 |
| 15 | 2026 | | 90+ franchises across India | And beyond... More flavours. More smiles. More stories. | 2026-store.webp | 87.6, 22.5 |

The places inside India only give the cart a route. They are not shop addresses, so never show them as such.

## 4. Movement rules

**The whole trip is one continuous movement. Nothing may cut, jump, pause or pop.** Everything on screen is worked out from one number, `U` (3.5 means halfway from stop 3 to stop 4), so scrolling back plays it exactly in reverse.

- **Scroll length:** 1.3 screens for each trip in India, 2.1 for each flight (trips 8 to 11).
- **Smoothing:** the shown position eases towards the real scroll position, with a time constant of about 130ms, and only animates while the two differ.
- **Speed:** slower near a stop, faster in between, never zero.
- **Two stops at most** are visible at any moment. The one behind shrinks away completely before the next but one grows in.
- **Map camera:** still for the first 30% of a trip, then it glides and zooms while the cart is still moving. On arrival, the next trip is already framed. Interpolate zoom logarithmically.
- **Route line:** one large rounded dashed arc between the two pins (7px, dash 20, gap 11). Bright behind the cart, 42% opacity ahead. The travelled part erases from its start while the next arc draws itself in.
- **Cart:** rides on the arc, leans gently with the slope, and passes over the top of each pin without touching the tip. At a stop it is level and faces the way it came. It turns round just after setting off (stops 3 and 6). Use the separate left and right images so "BARAF GOLA" is never mirrored.
- **Plane:** points along the path and turns gradually at the USA. The artwork's nose points up and to the right, so add 38 degrees to the path angle.
- **Cart to plane:** just after stop 8 the cart shrinks as the plane grows out of it. The reverse happens just after stop 12. Something must always be visible.
- **Pictures:** 84% size until reached, then they grow to full size.
- **Stories:** the old one drifts up and fades, then the new one rises in just before arrival.

## 5. Sizes for desktop, tablet and mobile

Choose the layout from the stage's own width (W) and height (H), and recalculate on resize. Keep all three in one `layout()` function.

| Setting | Desktop and landscape tablet | Upright tablet | Mobile |
| --- | --- | --- | --- |
| Used when | neither of the other two applies | W is 700px or more and H is over 1.05 x W | W under 700px |
| Check at | 1440x900, 1280x800, 1180x820 | 820x1180, 768x1024 | 390x844, 360x740, 430x932 |
| Height of the pin line | 40.5% of H | 36% of H | 37% of H |
| Gap between pins, India | 46% of W | 48% of W | 48% of W |
| Gap between pins, abroad | **73% of W** | **66% of W** | **63% of W** |
| Arc height, India / abroad | 0.30 / 0.23 of the gap | 0.40 / 0.32 of the gap | 0.62 / 0.62 of the gap |
| Picture width, India / abroad | 19% / 19% of W | 32% / 26% of W | 42% / 35% of W |
| Picture never wider than | 29% of H | 29% of H | 21% of H |
| Picture starts below the pin tip by | 34px | 34px | 52px |
| Pin scale (base 66x92px) | 1 | 1.1 | 0.72 |
| Label | left of the pin, `clamp(28px, 3.1vw, 44px)` | left of the pin, 40px | centred **under** the pin, 25px |
| Cart and plane width | smaller of 132px and 16.5% of H | 138px | 84px |
| Lift over a pin | 88px | 96px | 62px |
| Story distance from the bottom | 58px | 12% of H | 11.5% of H, at least 58px |
| Story title / text | `clamp(31px, 3vw, 40px)` / 18px | 46px / 22px | 31px / 18px |

The gap between countries must always be clearly wider than the gap between stops in India.

## 6. Look

- Sea and page background `#3D2C5C`, land `#7A62A0`, paper texture on top.
- Cream `#FFFCEE` for text, labels, route line and picture circles.
- Orange `#F1592B` for pins, the 7px picture borders and the progress bar. Pin base `#F9B98F`. Progress track `#2B1B45`.
- Headings: the site's Recoleta (`--font-recoleta-full`), weight 800. The page heading is italic. `reference.html` uses Fraunces only as a stand-in.
- Labels and body text: use the site's body font. Labels are weight 800.
- No drop shadows, gradients, borders or cards beyond what the reference has.

## 7. Quality

- **Speed:** change only `transform`, `opacity` and SVG path attributes while scrolling. Do not put per-frame values in React state. Aim for 60fps on a mid-range Android phone.
- **Loading:** load the first two pictures and the cart with priority, and the rest lazily but before they are needed. Show the pins and first story even before `land.json` arrives.
- **Clean-up:** remove the scroll listener, `ResizeObserver` and animation frame on unmount. It must survive React Strict Mode and going back and forward between pages.
- **Resize and rotate:** stay at the same stop, with no jump.
- **Reduced motion:** with `prefers-reduced-motion: reduce`, drop the smoothing so movement follows the scroll exactly.
- **Accessibility:** all 16 milestones exist as real text in the HTML, in order, for screen readers and search engines. Pictures have alt text. Decorative images and SVGs are hidden from screen readers. The link has a visible focus style and is at least 44px tall.
- **No JavaScript:** show the milestones as a simple readable list.

## 8. Before you say it is done

Run the build and lint, then check each of these at every size in section 5:

1. Scroll slowly from 1980 to 2026 and back. Nothing jumps, blinks or disappears.
2. Never more than two stops are visible.
3. The gap abroad is wider than the gap in India.
4. At rest on each stop, the pictures, labels and story do not overlap or get cut off.
5. The cart's lettering always reads the right way round.
6. There is no sideways page scroll.
7. The section releases normally into the footer at the end.

Report which sizes you tested and anything that differs from `reference.html`.
