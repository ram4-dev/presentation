---
version: alpha
name: RAM4
description: One blue banner, one handwritten stroke, and grain everywhere. Personal landing of Ramiro Carnicer Souble (ram4.dev).
colors:
  # Brand. These four do not change.
  primary: "#2413F0"
  lavender: "#A9A4FF"
  ink-night: "#08070F"
  paper: "#FDFDFF"
  # Light theme
  background: "#FDFDFF"
  on-background: "#0B0A14"
  muted: "#5E5D6E"
  accent: "#2413F0"
  scale-0: "#E6E4FF"
  scale-1: "#CFCBFF"
  scale-2: "#A9A4FF"
  scale-3: "#5A4DFB"
  scale-4: "#2413F0"
  # Dark theme
  background-dark: "#08070F"
  on-background-dark: "#F3F2FF"
  muted-dark: "#A3A1B8"
  accent-dark: "#A9A4FF"
  scale-0-dark: "#1D1A3B"
  scale-1-dark: "#2A2566"
  scale-2-dark: "#3F33C9"
  scale-3-dark: "#7468FF"
  scale-4-dark: "#C9C5FF"
  # Interaction
  primary-hover: "#4A3CFA"
  on-primary: "#FFFFFF"
typography:
  display:
    fontFamily: Rubik
    fontSize: 32px
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: -0.015em
  heading:
    fontFamily: Rubik
    fontSize: 21px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: -0.01em
  body:
    fontFamily: Rubik
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.6
  social:
    fontFamily: Rubik
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: JetBrains Mono
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.45
  chart:
    fontFamily: JetBrains Mono
    fontSize: 11px
    fontWeight: 400
    lineHeight: 1
rounded:
  none: 0px
  sm: 2px
spacing:
  row: 8px
  column-gap: 24px
  gutter: 24px
  intro-gap: 40px
  section-mobile: 56px
  section: 72px
  content-width: 620px
  name-column: 172px
components:
  banner:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.none}"
    padding: 84px
  banner-button:
    textColor: "{colors.on-primary}"
    size: 44px
  row-name:
    textColor: "{colors.on-background}"
    typography: "{typography.body}"
    padding: 8px
  row-name-hover:
    textColor: "{colors.accent}"
  row-description:
    textColor: "{colors.muted}"
    typography: "{typography.body}"
  player:
    backgroundColor: "{colors.background}"
    textColor: "{colors.on-background}"
    rounded: "{rounded.sm}"
    height: 50px
  play-button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    size: 44px
  play-button-hover:
    backgroundColor: "{colors.primary-hover}"
---

# RAM4

## Overview

The page has one loud moment and then gets out of the way. The loud moment is the banner: the RAM4 logo writing itself over a blue field. Everything below is a narrow column of plain text.

Three ideas hold it together:

1. **Grain, not gradients.** Every tone change is a pattern of square pixels. The banner, its edge, the page background, the waveform and the dog's shading are all dithered with the same blue-noise texture.
2. **The hand and the machine.** The logo is a handwritten stroke over the pixelated word "Ram". The page repeats that pair: a drawn underline on hover, square cells everywhere else.
3. **Small things that are alive.** A dog that yawns, a miniature that walks along the year, grain that moves. They stay in their place and never ask for attention.

It should feel made by a person who builds things, not by a template.

## Colors

- **Blue `#2413F0`** is the banner, in both themes, and the accent on light. Use it for large fields and for what can be clicked.
- **Lavender `#A9A4FF`** is the word "Ram", the text selection, and the accent on dark, where the blue is too dark to read.
- **Night `#08070F`** and **paper `#FDFDFF`** are the two backgrounds. Neither is pure black or white: both lean toward the blue.
- **Muted** is for descriptions, labels and social links. It is the lowest contrast allowed: 6.3:1 on light and 8:1 on dark, over the plain background.
- **Scale 0 to 4** goes from least to most, for the calendar and the waveform. In dark mode it runs from dark to light.

The background grain uses its own three tones, close enough to the page to be felt more than seen: `#F5F4FF` `#EBE9FF` `#E0DDFF` on light and `#0F0E1A` `#171528` `#231F45` on dark. Dark mode should look black, not purple.

The pink in the dog's ears and mouth is the only other hue on the page.

The theme follows the system until someone picks one. That choice is remembered.

## Typography

**Rubik** carries the voice and **JetBrains Mono** carries the data. Both are self-hosted.

- Headings are **semibold italic**. The slant matches the logo, and it is the only decoration a title gets.
- There are three sizes of Rubik for reading: 32, 21 and 17 px. On mobile, 32 becomes 28. Social links use 15 and the player's title 13.
- Mono is for what a machine would say: dates, times, types, the calendar and the sound notice. Never for sentences.
- Balance titles and use `text-wrap: pretty` on paragraphs.

## Layout

- One column, 620 px wide at most, with 24 px of margin on each side.
- 72 px between sections, 56 on mobile. Space separates them: no lines, cards or boxes. The lists sit together as one section, with their headings 45 px apart.
- Lists are two-column rows. Projects, contributions and papers use a 172 px name column and a one-line description. Work uses the same two columns, with the dates under the company and the role above its description. News puts a mono month in a 64 px column. Notes use a title and a mono type at the right edge.
- Below 640 px, the name and description stack and the dog moves next to the name at 90 px wide.
- Nothing scrolls sideways from 320 px up.

Order: banner, who I am and the dog, Work, News, Projects, Open source contributions, Papers, Notes & talks, Library, the GitHub year, contact.

## Elevation & Depth

There are no shadows, blurs or glass. Depth comes from two places:

- **The banner's edge** dissolves into the page as grain, so it has no hard bottom line.
- **The player** is the only thing that floats. It separates from the page with a solid background and a 1 px border in scale 1.

## Shapes

Corners are square. The 2 px radius exists only for the player and focus outlines. The play button is a block slanted 8.2 degrees: it is the cursor that types the logo.

**Grain** is always made of whole square cells with `image-rendering: pixelated`. The background uses 3 px cells, the waveform and the book spines 2 px, and the logo about 1.65 px. Do not smooth, blur or scale them to fractions while they move.

## Components

### Logo

The animation is traced from the original video: a cursor types "Ram" in lavender, then the white stroke cuts across and finishes in the 4. It lasts 3.2 seconds, stays in sync with its own soundtrack and replays on click.

- Do not recolor, stretch, tilt, duplicate or redraw it.
- It has no box. Light and grain pass behind the letters.
- The pointer lights the grain and pushes the letters' particles, which spring back to their place. Nothing flies off.

### Work and news

Both are always open, so someone who scrolls fast sees what I do without a click. Their headings match the library's.

In the news only the highlighted name is a link, in the main text color inside a muted sentence. The page shows six; "Show more" is a plain `details` that opens the older ones above the button and works without JavaScript.

### Sections

Projects, contributions, papers and notes are accordions, all closed at first so the page stays short. Opening one closes the others, with no animation, and the heading you pressed stays where it was. On hover the heading takes the accent color. There are no signs or arrows.

The library is never folded. It sits below the accordions as one shelf that scrolls sideways.

### Rows

The whole row is the link. On hover, the name takes the accent color and an underline is drawn from left to right in 260 ms, slightly curved like the logo's stroke. No arrows or external-link icons.

### Dog

A low-poly border collie in the brand's blues, rendered on a 3D canvas and dithered to square pixels.

- It idles **in place**: wags, looks around, sits, yawns, tilts its head, lifts a paw, shakes. It never spins on its own.
- Drag to turn it. It looks at the pointer and wags to the music.
- Without WebGL it is a still sprite.

### GitHub year

Looks like GitHub's calendar, with months, weekdays and a legend, in the blue scale. A miniature of the dog walks above the months, stops when you greet it, and sleeps from 1 to 7 in the morning, Buenos Aires time.

### Library

Books are spines on a shelf, never covers. `/library` has one shelf per state; the home page has a single one with every book, scrolled sideways, and a small label under the plank that says which state is in view. The grain says where each one stands:

- **Reading:** lavender, leaning with the logo's slant.
- **Read:** solid blue in three tones, grouped by year.
- **Want to read:** an outline with a few specks inside.

A thicker spine means more pages. Pointing at a book, or reaching it with the arrow keys, lifts it 10 px and shows its title, author and data above the shelf. Long shelves show three rows until someone opens them.

### Player

Floats at the bottom right. The waveform is the seek bar. On mobile it drops the title and time.

### Buttons

Icons are Phosphor: regular in the banner, fill in the player. Every button is at least 40 px. Pressing scales it to 0.94.

## Motion

- The logo is the only animation that asks to be watched. Everything else answers the visitor or idles.
- Interface transitions take 140 to 260 ms. Movement uses `cubic-bezier(0.23, 1, 0.32, 1)`; color changes use `ease`.
- Hover effects exist only for devices that hover.
- The pointer's glow on the background stays small and leaves a short trail. It is a detail, not a spotlight.
- Canvases slow down when nothing happens and stop when the tab is hidden.
- With `prefers-reduced-motion`, the logo appears finished, the dog and the grain stay still, and transitions are off.

## Sound

Sound is part of the brand and is **on by default**.

- Browsers block audio until the first gesture. Until then the banner says "Click anywhere for sound" or "Tap anywhere for sound". Never show the muted icon for a block the visitor did not choose.
- The first click, tap or key replays the logo with its sound. Links are the exception: they just open. With reduced motion there is no animation, so no notice either.
- The first track is "Beginning 2" by C418, in Spotify's own player. Its card opens above the bar when someone presses play, exactly as Spotify draws it, and nothing loads from Spotify before that. Its volume cannot be set from the page, so it never starts on its own. Without a Spotify session it is a short preview.
- Our own tracks play low, at 35% volume, and drop further while the logo sounds. If one of them were first in the list, it would start with the first gesture.
- One button mutes everything. Muting lasts for that visit.

## Voice

Page copy is in English, short and in the first person. Say what a thing does, not how good it is.

- A description is one sentence of up to about 50 characters: "A wallet you text the way you talk."
- State what is unfinished: "Open PR:", "In progress:", "My fork of".
- No adjectives that sell, no emoji, no exclamation marks except in a talk's own title.

## Accessibility

- Text contrast is at least 4.5:1. The lowest measured is 4.9:1, for muted text over the strongest background grain on light.
- Focus is a 2 px outline in the accent color, white on the banner.
- Canvases are hidden from screen readers. Anything they convey is also written: the calendar has a text summary and each control has a label.
- Without JavaScript the logo, the dog, all the text and the links are still there.

## Do's and Don'ts

- Do make every tone change with grain. Don't use CSS gradients, shadows or blur.
- Do keep blue for the banner and for what can be clicked. Don't tint paragraphs or backgrounds with it.
- Do let dark mode be black. Don't let the background grain turn it purple.
- Do add content as a new row. Don't add cards, badges, thumbnails or arrows.
- Do keep new motion small and in place. Don't add particles that travel across the page.
- Do use the four brand colors as they are. Don't introduce a new hue for a new section.
- Do write what exists today. Don't list something unfinished as finished.

## Where it lives

| What | File |
|---|---|
| Colors, type, layout | `src/styles/global.css` |
| Copy and links | `src/data/sitio.ts`, `src/data/novedades.ts` |
| Logo animation and its grain | `src/scripts/banner.ts`, `src/scripts/polvo.ts` |
| Background grain | `src/scripts/fondo.ts` |
| Dog and its routine | `src/scripts/collie.ts` |
| Calendar and miniature | `src/scripts/calendario.ts`, `src/scripts/paseo.ts` |
| Library | `src/components/Libreria.astro`, `src/scripts/libros.ts`, `src/scripts/estantes.ts`, `src/scripts/biblioteca.ts` |
| Sound rules and player | `src/scripts/sonido.ts`, `src/scripts/musica.ts`, `src/scripts/spotify.ts` |

If this document and the code disagree, the code is what visitors see. Fix whichever is wrong in the same change.
