<p align="center">
  <picture><source type="image/svg+xml" media="(prefers-reduced-motion: no-preference)" srcset="static/images/logo-animated.svg"><img src="static/images/logo.svg" alt="GeoGrain" width="460"></picture>
</p>

This repository contains the source code of the project&nbsp;page for **GeoGrain: Granularity&#8209;Aware Layout&#8209;to&#8209;Image Generation for Small Objects in Remote Sensing&nbsp;Imagery**.

Taehwan&nbsp;Kim, Jeonghyeok&nbsp;Do<sup>†</sup>, Munchurl&nbsp;Kim<sup>†</sup> (KAIST)<br>
<sup>†</sup>Co&#8209;corresponding authors (equal&nbsp;advising).

- Project Page: https://kaist-viclab.github.io/GeoGrain_site
- Code Repository: https://github.com/KAIST-VICLab/GeoGrain

<!--
Maintainer notes: hidden on GitHub, kept here for editing the page.

The page is plain HTML, CSS and JavaScript with no build step and no dependencies other than Google Fonts.
GitHub Pages serves it from the repository root (`.nojekyll` turns off Jekyll processing).

## Preview locally

Serve the folder over HTTP rather than opening `index.html` from disk, so that every path resolves as it does on GitHub Pages:

```bash
cd GeoGrain_site
python3 -m http.server 8000
# then open localhost:8000 in a browser
```

## Layout

```
index.html                the page: headline figure, interactive gallery, method, paper figures, quantitative results,
                          BibTeX (the top nav lists them in this order)
static/css/family.css     styles shared with the other KAIST-VICLab family pages (the same file on each)
static/js/family.js       scripts shared with those pages: navigation, abstract toggle, pending links, BibTeX copy,
                          image lightbox, tabs, table scroll cues
static/css/style.css      GeoGrain brand colours (top of the file), the gallery, comparison slider and table extras,
                          the lightbox in the page's light colours (family.css draws it dark: a white paper figure on
                          black looked like a hole in the screen), the alignment of all text (section 8) and the
                          phone layout. A caption keeps 22 px from the figure above it (18 px on a phone) and
                          16 px from the table below it (14 px); consecutive tables (in the disclosures) stand 56 px
                          apart (46 px on a phone), so each caption reads with the table below it, and a row of tabs
                          keeps 30 px (24 px) above what it shows. A table too wide for its frame is fitted
                          first (main.js, fitTable): a long first-column label puts its second part (.lbl-2, e.g.
                          "(SiamLayout-style)") on a line of its own, then the cells close up (less padding, then a
                          slightly smaller type); one that still does not fit scrolls under its sticky first column,
                          which the split labels keep about as wide as "GeoGrain (Ours)"
static/js/main.js         interactive gallery: tile strips in carousels with large previous / next buttons either side
                          and the arrow keys working whenever the gallery is on screen; each dataset's current example
                          and the ones either side of it load ahead, the rest as they are reached; the comparison
                          slider with a choice of both sides; the caption layouts of a wide screen
static/images/            paper figures: *_900 ... *_2800 are inline, *_full open in the lightbox, each as .avif with its
                          .jpg as the fallback; og.jpg (social preview) and the logo files
static/gallery/           gallery images as they appear in the paper's comparison figures (input OBBs drawn on them),
                          one folder per dataset (soda, aitod, dior), each as .avif with its .jpg as the fallback
```

## Image formats

Every photo-like image of the page exists twice: as AVIF (quality 70, full-resolution 4:4:4 chroma) and as the JPEG it was
made from. The AVIF files are about a third of the JPEGs (gallery 79.5 MB -> 26.5 MB) at 40-45 dB PSNR against them, and
look the same at 3x zoom, including the thin box outlines and the small text of the diagrams. Browsers that read AVIF get
it (figures through `<picture>`, gallery and lightbox images through `family.js`, which tests support once with a 2 x 2
AVIF); the others, and any AVIF request that fails, get the JPEG. og.jpg, the favicons and the SVG logo files are left as
they are. The AVIF copies are encoded from the JPEGs with sharp (libvips + libaom): figures at each width from the
`_full` master (Lanczos), gallery images at 1024 px, sheets from the 1024 px images reduced to 512 px.

## Gallery

Six examples per dataset (SODA-A, AI-TOD-R, DIOR-R), each with the input layout, the seven baselines, GeoGrain and the
real image. They are the examples of the paper's appendix figures, two per figure: SODA-A Figs. 8-10, AI-TOD-R Figs. 11-13,
DIOR-R Figs. 14-16.

The gallery reads top to bottom in groups, each well clear of the next: the dataset chips (centred in their card; on a
phone they share its row) with the tile legend under them; the dataset's intro, which opens with the dataset's name in the text colour;
the example (its status bar, the tiles, and its box colours: the label, a hairline, then the classes, the label on a line
of its own on a phone); and the hint, 30 px under the example (28 px on a phone). The note under the comparison slider is
centred on balanced lines, clear of the image and of the menus under it.

Files per example (`static/gallery/<set>/<set><k>_...`): one 1024 px image per tile (`_input`, `_aerogen`, ..., `_geograin`,
`_real`), opened in the comparison slider, and one tile sheet, `_tiles`: the ten tiles at 512 px side by side, in the
order of the page (input, AeroGen, CC-Diff, CC-Diff++, FICGen, SiamLayout, LayTrol, TerraDiT, GeoGrain, real); each file
as .avif and .jpg. Every tile of an example shows its cell of the sheet, so an example costs one request instead of ten.
GitHub Pages answers "429 Rate limit exceeded" for a few minutes when one address sends many requests in a short time;
fewer requests keep the page clear of it, and an image that is refused anyway stays hidden and is fetched again after a
few seconds instead of showing as broken.

The comparison slider opens on the 1024 px images themselves: those of GeoGrain and the real image of the example on
screen are fetched a moment after its tiles, a tile's own as the pointer rests on it (or it takes focus), and the rest of
an example once its slider is open, so that a click shows both sides sharp at once and switching either side is instant.
Only when an image has not arrived after 0.3 s (a slow connection, a refused request) does its tile from the sheet stand
in until it does. The JPEG sheets: Lanczos to 512 px, quality 84, 4:2:0, progressive.

## Logo

The GeoGrain logo is included: `static/images/logo.svg` is the hero title (its text is outlined, so no font is needed),
and `logo-animated.svg` is the same logo animated in a 6.4 s loop (the layout boxes, then the finer tokens under them,
then the cars, ending on `logo.svg` itself); the hero shows the animated one unless the visitor asks for reduced motion.
`icon.svg` is the navigation and footer mark, and `icon_square.svg` (the SVG favicon), `favicon-32.png`, `favicon-64.png` and
`apple-touch-icon.png` are the browser and home-screen icons. The page title and headings use the typeface of the family
pages, Outfit (loaded from Google Fonts), and the series ink, `#1C2738`. The accent colour is the logo's purple, `#4F3F95`
("Grain"), the hue of the paper's table rows for GeoGrain; `#F5F1F9`, the tint of those rows in the paper, fills highlighted
rows and tiles. The logo's blue, `#2F6FB1` ("Geo"), marks "Remote Sensing" in the title. All colours of the page are set at
the top of `static/css/style.css`.

## Figures and tables

Every section is on one white page, with a hairline between sections. The paper figures are white and cropped to their
content, so no frame sits on their edge: each figure (headline, method, paper figures) stands on the page with no frame
(section 6 of `static/css/style.css`). Table 1 is narrower than the results tables, and each dataset's size classes form
one aligned block (class, lower bound, dash, upper bound) in its column. The header rules follow the paper's booktabs: a
purple cmidrule (inset 10 px at both ends) under each group label that has a header row below it, none under a group
label in the last header row ("AP by object size" of Tables 2-3, the datasets of Table 1), which stands right on the
rule under the header; there "AP by object size" takes the type of AP, AP50 and AP75 beside it, and the size labels it
spans (eS, rS, ...) head each dataset's band with only the band's hairline under them.

## Text alignment

Section 8 of `static/css/style.css` sets the alignment of every block of text. A block that runs over more than one line
(section leads, gallery intros, the abstract, the key points, table notes, figure and table captions) is justified to both
edges of its box; a block that fits on one line is centred. A caption is exactly as wide as its figure or table, so a long
caption's edges are the figure's edges, as in the paper. Words are not hyphenated automatically, since browsers differ in
whether they can (the Claude desktop app's browser cannot), which would break the lines differently from one reader to the
next; three words of the abstract carry soft hyphens (`&shy;`) instead. The measures are chosen line by line for these
breaks, each in the middle of a range of widths that give the same lines: the section leads at 920 px, the gallery intros
at 786 px, the abstract panel at 862 px and Fig. 2 at 668 px. Every caption is marked in two parts, its title
(`<span class="cap-head">`: "Table 2." and the bold title) and the rest (`<span class="cap-body">`). `static/js/main.js`
tidies the captions whose width follows the window: a caption just too long for one line takes a slightly tighter word space
when that brings it onto one; a caption that needs two lines, and whose title and rest each fit on one, puts the title on
the first line and the rest on the second, both centred, so it never breaks mid-phrase ("... KID and" / "SceneKID ...");
otherwise a caption whose last line would be a stub of a word or two takes the tighter word space when that is enough to
lose it, a two-line caption that still has one is set on two balanced, centred lines, and a single line nearly as wide as
its figure runs to both edges. Below 1100 px, and in the lightbox, the title and the rest are always on lines of their own;
below 1100 px a short caption (its text on three lines at most: the tables' notes, Figs. 4-7) is centred
(`.cap-short`, `static/js/main.js`), and a longer one (Figs. 2-3, Fig. 1 on a phone) is flush left, its labelled
parts ((a), (b), "Left:", "Right:"; `.seg-p`) each a paragraph of its own, so a label never ends a line. The lines of a
centred caption are set as a whole (`setCaptions`, `static/js/main.js`): the title and each sentence (`.seg`) on a phone,
the title and the text (or each paragraph) on a tablet, each on the fewest lines it can take (a title may take one more),
breaking only between words and phrases; of all the ways to do that the one whose lines run most evenly down the caption
is taken: no line much shorter than both of its neighbours (the title's last line included), no block ending on a stub,
no line ending on "for", "on", "and", "the" and the like, no line running edge to edge, and, other things equal, a break
between sentences or at a marked place (`.brk-t`). The breaks are set with `<br class="cbr">`, so Chrome and Safari
give the same lines (their own balancing differs, and Chrome does not balance after a forced break). Within a title, a
phrase that starts with a weak word or holds a name (`.ph`: "for Generation quality", "on the SODA-A dataset.") never
splits, and the label ("Table 2.") stays with the next word; on a tablet "The best and second-best results" stays
whole (`.ph-t`). `index.html` marks the captions that come out centred at every width below 1100 px (`.cap-short`;
Fig. 1 on a tablet, `.cap-short-wide`), so they do not first show flush left while the fonts load. On a wide screen
all of it runs on as one text; the hyphenated words of the titles (Granularity-aware, class-wise, Mixed-resolution,
...) are `.nowrap` spans, so a title never breaks at their hyphen. The enumerations of the abstract ("(i)", "(ii)") are
joined to the next word by an ordinary space, not a no-break one, so a short line never has to stretch around a long
unbreakable run. From 1101 to 1303 px the key points, whose columns follow the window there, are flush
left. The hero and the section titles are centred display lines. Hyphenated names (AI-TOD-R, Layout-to-Image, TerraDiT-Ω,
...) and number ranges such as 1–4 are wrapped in `<span class="nowrap">` in `index.html`, so a line never breaks inside
them; keep these spans when the text is edited or the page is regenerated.

Below 1100 px (tablets, phones) every measure follows the window, so the lines cannot be chosen one by one, and a
justified line would open wide gaps between its words wherever a long word, name or number does not fit (a phone's line
holds only some 40 characters), even with hyphenation. So the same blocks are flush left there, with the font's own word
spaces and no hyphenation (`hyphens: none`, which also ignores the soft hyphens of the abstract), and each line is
filled as far as the next word allows (`text-wrap: wrap`): Safari's `text-wrap: pretty` evens the right edge by
ending every line short, which left a wide empty strip down the right of a phone's text (and of the key points' columns
up to 1303 px). Instead `static/js/main.js` keeps a single word off a block's last line (and off each caption
paragraph's): where one is left alone it is tied to the word before it with a no-break space, measured, unless that
would leave the line above less than 55 % full; the lightbox's copy of a caption gets the same when it opens. Names and
number ranges in `.nowrap` spans stay whole, as do a few short compounds and phrases on a narrow screen (`.wd`:
red-boxed, "in Remote Sensing Imagery"; `.wd-p`: "Generation for Small Objects" on a phone, whose title takes four
lines) and an abbreviation with its meaning in a table's key (`.kv`: "CT: container"); the long compounds marked
`nowrap-l` (layout-to-image, FLUX.2 [klein] 4B, ...) may break at their own hyphen, dash or space, as words do. The subtitles of the
collapsible sections are balanced on their one or two lines. One-line blocks stay centred. Nothing of this applies
above 1100 px, where the page is exactly as described above.

## Phones

On a phone the end of `static/css/style.css` changes a few things; wider screens are as described above.

- Up to 560 px, the tab rows (paper figures, results) become a grid of two tabs per row, an odd last tab across both, so no
  tab is scrolled out of sight; the three dataset chips of the gallery share one row, each with its count under its name.
- Up to 640 px, the gallery hint sits 28 px under the gallery, its two parts on two centred lines ("Swipe or use ... to
  change example" / "Tap an image to open the comparison slider"), and the footer is one centred column (mark, venue,
  affiliation, links).
- Up to 679 px, where the five hero buttons do not fit on one row, they stand three to a row, all one width (at most
  150 px): Code, arXiv and Paper (the paper's resources) on the first row, Gallery and BibTeX (this page's) centred under
  them; Paper's "soon" chip becomes a small tag on its corner, so every button holds just its icon and name.
- At any width, the two co-corresponding authors (†) are kept together (`.author-pair`), so on a phone the authors read
  "Taehwan Kim" on the first line and "Jeonghyeok Do† Munchurl Kim†" on the second, never two names and then one; the
  e-mail addresses follow the same order and break the same way (`.mail-pair`; set in 12 px up to 480 px, so the pair
  fits on one line from 360 px).
- At any width, the affiliation is two parts, the institute's name and "(KAIST), South Korea" (`.affil-name`,
  `.affil-place`): where the whole does not fit on one line, the place takes a line of its own under the name, which is
  on one line or on two balanced ones ("Korea Advanced Institute / of Science and Technology"); 15 px up to 480 px.
- On a touch screen, "Tap to enlarge" is a small label under each enlargeable image, inside its white sheet (on the white
  page, just under the image), not a part of the caption, so every caption starts with its title.

At any width the BibTeX block never scrolls sideways: on a computer it is wide enough (960 px) for its longest line, the
title, and on a narrower screen a line too long for it wraps under its own value (a hanging indent); the copied text keeps
the source's line breaks. Up to 400 px it is set in 12 px; there the title and author lines wrap that way (the
journal line too, up to 375 px), and the key and year lines keep to one line.

At any width, a tap or a click never leaves a focus ring round a container (the gallery carousel, a tab panel, a table
scroller): Safari focuses the nearest focusable container on a tap, and a closing dialog hands focus back to it. `main.js`
marks the page `.pointer-input` on a pointer press and clears it on a key press, so the keyboard keeps every ring.

The stylesheets and scripts are linked with a `?v=` query in `index.html` (the first 8 hex digits of the file's MD5); change it whenever one of those files
changes, so that browsers holding the old file in their cache (GitHub Pages lets them keep it for ten minutes) load the
new one at once.

## Paper and arXiv links

Link order: Code, arXiv, then Paper, in the hero buttons and in the footer; the navigation bar's button is Code. The
colours match the badges of the code repository's README and are taken from the logo, one step lighter so that they sit
with the page: Code (the link to the other home) in purple `#6F64B3`, arXiv in the car's red `#B74751`, Paper in blue
`#3A74B2`, Gallery in teal `#178378` and BibTeX in charcoal `#353D4D` (`static/css/style.css`, end of the file). A link
that is not public yet keeps its colour and carries a "soon" chip until its real address is set.

- arXiv: the paper is arXiv:2611.38211 (https://arxiv.org/abs/2611.38211, submitted 27 Nov 2026). The hero's arXiv
  button and the footer's arXiv link point to it. (A link whose `href` holds the placeholder `XXXX.XXXXX` is shown as
  pending, with a "soon" badge, and does not navigate; the family pages use it until a paper is on arXiv.)
- BibTeX: the entry is Google Scholar's own export (Cite, then BibTeX: `@article` with
  `journal={arXiv preprint arXiv:2611.38211}` and the authors written "Last, First"), key `kim2026geograin`; the code
  repository's README cites the same entry, character for character.
- Paper: not public yet. The hero's Paper button and the footer's Paper link carry a `data-soon` attribute: they are
  shown as pending and do not navigate, with or without JavaScript. To publish the paper, put the PDF at
  `static/paper/GeoGrain.pdf`, set it as their `href` and remove `data-soon` in `index.html`.
- Contact: the footer's Contact link writes to the first author, taehwankim@kaist.ac.kr.
-->
