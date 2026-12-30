---
name: From Little Onward
description: A developmental-science education for parents of children 0 to 5, set as a living field guide. White paper with washes of sage and early light, forest ink, one deep green action color, research blue for sources, and the hill in the sunrise signature as a real place, from morning at the top of a page to one lit window at the foot of it.
colors:
  paper: "#FFFFFF"
  paper-2: "#EFF6F5"
  surface: "#FFFFFF"
  surface-2: "#E4EFED"
  ink: "#123F3B"
  ink-soft: "#405951"
  ink-muted: "#4F665F"
  ink-700: "#2A3F3B"
  forest: "#154E48"
  forest-deep: "#316E59"
  on-forest: "#FFFFFF"
  sage: "#C9DFDA"
  sage-deep: "#A9CBC3"
  sage-mist: "#EFF6F5"
  sage-mist-2: "#DBEAE7"
  field-ink: "#123F3B"
  field-ink-2: "#1C4F4A"
  on-ink: "#F6FBF9"
  on-ink-soft: "#D4E0D7"
  on-ink-muted: "#B1C9BF"
  research: "#426B91"
  note-warm: "#CC8329"
  clay-text: "#8D5413"
  note-amber: "#E3A036"
  border: "#CBDCD9"
  border-soft: "#DDE8E6"
  danger: "#A6371F"
  success: "#2F6B4A"
typography:
  display:
    fontFamily: "Lora, Georgia, Times New Roman, serif"
    fontSize: "clamp(3.25rem, 2rem + 5.2vw, 7rem)"
    fontWeight: 400
    lineHeight: 0.96
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Lora, Georgia, Times New Roman, serif"
    fontSize: "clamp(2.25rem, 1.4rem + 3.4vw, 4.25rem)"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Lora, Georgia, Times New Roman, serif"
    fontSize: "clamp(2.125rem, 1.4rem + 2.8vw, 3.75rem)"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  subhead:
    fontFamily: "Lora, Georgia, Times New Roman, serif"
    fontSize: "clamp(1.5rem, 1.2rem + 1.2vw, 2.25rem)"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  row-name:
    fontFamily: "Lora, Georgia, Times New Roman, serif"
    fontSize: "clamp(1.25rem, 1.05rem + 0.7vw, 1.625rem)"
    fontWeight: 400
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  statement:
    fontFamily: "Lora, Georgia, Times New Roman, serif"
    fontSize: "clamp(1.25rem, 1.1rem + 0.5vw, 1.5rem)"
    fontWeight: 400
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  lead:
    fontFamily: "DM Sans, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(1.125rem, 1rem + 0.5vw, 1.375rem)"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "normal"
  body:
    fontFamily: "DM Sans, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(1.0625rem, 1rem + 0.25vw, 1.1875rem)"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "normal"
  article:
    fontFamily: "DM Sans, Helvetica Neue, Arial, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.7
    letterSpacing: "normal"
  meta:
    fontFamily: "DM Sans, Helvetica Neue, Arial, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
  label:
    fontFamily: "DM Sans, Helvetica Neue, Arial, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: "0"
  small:
    fontFamily: "DM Sans, Helvetica Neue, Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "normal"
  button:
    fontFamily: "DM Sans, Helvetica Neue, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "normal"
rounded:
  none: "0"
  sm: "4px"
  md: "6px"
  lg: "14px"
  full: "999px"
spacing:
  gutter: "clamp(16px, 4vw, 56px)"
  container: "1320px"
  section: "clamp(72px, 10vw, 150px)"
  section-tight: "clamp(48px, 6vw, 88px)"
  hub-section: "clamp(56px, 8vw, 120px)"
  split-gap: "clamp(32px, 5vw, 80px)"
  row: "22px"
  panel: "clamp(24px, 3vw, 36px)"
  control-gap: "12px"
  choice-gap: "8px"
components:
  button-primary:
    backgroundColor: "{colors.forest}"
    textColor: "{colors.on-forest}"
    typography: "{typography.button}"
    rounded: "{rounded.full}"
    padding: "0 1.25rem"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.forest-deep}"
    textColor: "{colors.on-forest}"
  button-paper:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.full}"
    padding: "0 1.25rem"
    height: "48px"
  button-paper-hover:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.full}"
    padding: "0 1.25rem"
    height: "48px"
  button-quiet-hover:
    backgroundColor: "{colors.sage-mist}"
    textColor: "{colors.ink}"
  choice:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "12px 16px"
    height: "48px"
  choice-hover:
    backgroundColor: "{colors.sage-mist}"
    textColor: "{colors.ink}"
  choice-active:
    backgroundColor: "{colors.forest}"
    textColor: "{colors.on-forest}"
  chip:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "8px 14px"
    height: "44px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "10px 14px"
    height: "48px"
  panel-mist:
    backgroundColor: "{colors.sage-mist}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "clamp(24px, 3vw, 36px)"
  panel-surface:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "clamp(20px, 3vw, 32px)"
  mechanism-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "16px 18px"
  plate-label:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.small}"
    rounded: "{rounded.md}"
    padding: "10px 12px"
  close-band:
    backgroundColor: "{colors.field-ink}"
    textColor: "{colors.on-ink}"
    rounded: "{rounded.none}"
    padding: "clamp(56px, 8vw, 120px) 0"
  ink-door:
    backgroundColor: "{colors.field-ink}"
    textColor: "{colors.on-ink}"
    rounded: "{rounded.lg}"
    padding: "clamp(22px, 3vw, 36px)"
  age-line:
    backgroundColor: "{colors.sage}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "clamp(24px, 3vw, 40px) 0"
  age-line-current:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-ink}"
  range-track:
    backgroundColor: "{colors.sage-mist}"
    rounded: "{rounded.sm}"
    height: "8px"
  figure-plate:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "clamp(18px, 3vw, 32px)"
  say:
    backgroundColor: "{colors.sage-mist}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "16px 20px 18px"
  crisis-line:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "6px 14px"
    height: "44px"
  confirm:
    backgroundColor: "{colors.sage-mist}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "clamp(24px, 3vw, 40px)"
  grade-step:
    backgroundColor: "{colors.sage-mist-2}"
    rounded: "{rounded.sm}"
    height: "8px"
  grade-step-on:
    backgroundColor: "{colors.ink}"
---

# Design System: From Little Onward

## The sunrise brand (December 2026): read this first

The brand is From Little Onward, with the sunrise signature. The values at the top of this file are current. The sections below were written for the look before it, and their layout, spacing, components and rules still hold. Where one of them names an older value, use this one:

| Where a section says | Use |
| --- | --- |
| Growing Minds Science, the leaf mark, the "from little ONWARD" lockup | From Little Onward and the sunrise signature: `assets/flo/signature-color.svg`, `signature-dark.svg` on dark |
| Newsreader | Lora. It ships in one weight, 400 (and italic), so headings are never bold |
| Inter | DM Sans, at 400 and 700. A 500 shows as 400 and a 600 as 700 |
| Haze ground | White, with pale sage (`#EFF6F5`) for every second band |
| Verdigris | Forest (`#154E48`), with leaf (`#316E59`) on hover |
| Clay and ochre marks | Gold (`#E3A036`), and brown (`#8D5413`) for small warm text |
| 6px buttons and chips | Fully round. Taller choices take 14px |
| A chosen option fills with verdigris | It is pale sage with a green outline and bold words, at every size ("On a phone", below) |
| 10px panels and photographs | 14px |
| The dark ink footer, the ink close band | The hill at night (next section) |
| Photographs only, no illustration | Watercolors, with handwritten notes in Caveat, on every kind of page. The only photographs are the real ones of Matthew |
| No gradient, no decorative illustration | Still no gradients or glow. The hill, the paint edges and the cat are the exceptions, and they follow the rules below |
| Warm color never larger than a mark | Early and late light may tint a whole band (next section). Never a button or a heading |
| Text at 13px | Nothing is under 14px, on the site or in the class app |
| A 62 to 68ch reading measure | `--read`, 42rem: about 80 letters of DM Sans, whose letters are narrower than Inter's |

**Where it lives.** Inner pages load `assets/css/brand-sunrise.css` last; it resets the shared values and leaves page layouts alone. The homepage loads `assets/css/flo-home.css` instead. The class app keeps the same values in `nsc/app/globals.css`. A color change goes in all three. The homepage has the same header and footer as every other page, and `flo-home.css` repeats how `brand-sunrise.css` styles them, so a change to either goes in both.

**The same everywhere.** These hold on every page and in the class app:

- What a parent has picked looks the same on a phone and on a laptop. The rules are one block in `hill.css`.
- A form that finds a mistake keeps everything that was typed, moves to the field, and says beside it what to do. A form that was sent says so in place of the form.
- A link to someone else's site opens a new tab (`target="_blank" rel="noopener"`). A link to a page of ours never does.
- The menu marks where you are. A guide, a tool, an article, a claim and the playground story count as Free guides and tools.
- The phone browser's own bar takes the page's color in both themes (`chrome.js`, `rightnow.js`, and the theme switch in the class app).
- A shared link shows the page's own title. When a title changes, repaint its card with `scripts/build-og-cards.mjs`, one job at a time: a busy machine can cut a picture short.

**One name for each thing.** A page, a button, a menu row and a sentence all call it the same, so a parent who met a name once knows it the next time. A bare name never stands alone where someone meets it for the first time: a few words say what it is.

| Address | Name | In a few words |
| --- | --- | --- |
| `/explore/` | Free help by age | A free page for each age |
| `/tools/right-now` | It's hard right now | Pick what's happening. Get three steps and something to say |
| `/tools/` | Free guides and tools | Everything free, on one page. The guides come first |
| `/articles/` | Articles | Longer reads on one subject, with the studies listed |
| `/claims/` | Parenting claims | Things parents hear a lot, checked against the research |
| `/tools/ask-the-research` | Ask the research | Type a question. An AI answers from our research library |
| `/tools/activity-library` | Activity library | Play ideas with things you have at home, birth to three |
| `/milestones` | Milestone tracker | What's typical at each age, birth to three |
| `/tools/reading-prompt-cards` | Reading prompt cards | Questions to ask while you read, 18 months to 5 |
| `/tools/communication-snapshot` | Communication snapshot | Turn what you notice about talking into notes for a checkup |
| `/tools/checkup-prep` | Before your child's checkup | Write down what you've noticed and print one page to bring |
| `/nsc` | Tallykin | A counting check-in, ages 2 to 5. It needs a free account |
| `/lens/leaving-the-playground` | Leaving the playground | A one-minute picture story |
| `/classes/` | Online classes | Short video lessons to watch or read. $49 each, paid once |
| `/programs/` | For libraries and programs | |
| `/faq/` | Common questions | |

A **guide** says what to do and say in one situation. A **tool** is something you use. An **article** is a longer read. A **claim** is one thing parents hear, checked. A **lesson** is part of a class. A **story** is the one-minute picture story. None of these words is used for another.

**In the dark theme** the ground is `#142522`, bands are `#1B302B`, type is `#FFFBF3` and the action color lifts to `#A6D5BC`.

## The hill (December 2026)

**The hill in the signature is a real place, and every page is one day on it.** The sun is up when a page opens. By the footer it is night, and one window is still lit: somebody is up with the baby. Everything decorative on the site comes from that one idea. If a new ornament has nothing to do with the hill, the house, the people who live there or their cat, leave it out.

**Where it lives.** `assets/css/hill.css` is the last stylesheet on every page with a footer, the homepage included. `assets/js/chrome.js` (its last function) hides the cat and lights the window. The class app repeats the night, the morning and the signature in `nsc/app/globals.css` and `nsc/components/horizon.tsx`; its pictures in `nsc/public/world/` are copies, and `nsc/tests/world.test.ts` fails if one drifts.

**Where the pictures come from.** `scripts/paint/paint.py` paints every file in `assets/flo/world/`, `assets/flo/hill/` and `assets/flo/people/`, the same way every time, so a picture is changed by changing the script. The people and the cat are the site's own watercolors, still in `assets/flo/` and `assets/img/site/`, gone over with the hill's brush. The brush leaves faces, hands, toys and the picture book as they were drawn, and never touches a picture of Matthew.

| Part | Markup | Rule |
| --- | --- | --- |
| The opening | `.on-hill` on the title section, `.horizon` as the last thing in it, one family in `.horizon__who` | One per page, under the title, never above it (the class app's page after paying is the one exception: its title is inside the card that stands on the hill). Pick the family for the page: the climb for a class about toddlers, the listening pair for a claim about talking |
| The place | `.horizon` is the house. `--swing` is the big tree with a rope swing and a stuck kite, `--mailbox` is where the path to the house starts, `--bare` is grass | The house for classes, prices, who made this, and hard moments at home. The swing for playing and watching. The mailbox for articles, claims and questions. Bare for a page whose own picture stands there. The page's head fetches the same place by name, so change both |
| Painted bands | `.wash`, then `--dawn`, `--late` or `--dusk` | The light only moves forward down a page: sage, early light, late light, dusk, night. Text sits on the settled middle, never on the edge |
| A painted panel | `.patch` | One in a page's opening. It takes any size |
| The night | `<div class="night">` inside the footer; `.hub-close` and `.cl-free-section` are the top of the same sky | Links on the sky, small print on the grass |
| The doorframe | homepage only | Marks are spaced by real growth (WHO length and height for age, 50th percentile), so the gaps shrink as a child gets older. It is seen from inside the house with the green door open. Phones have a narrower door of their own. Nothing is picked for the visitor: the answer appears when they pick, and it leads to the free page for that age |
| The cat | hidden by script in a `.wash` band, unless it has `data-no-cat` | One per page, never on top of anything to read or press. What it says stays on the screen and off the links. The footer mentions a cat only when there is one, and says "one more cat" where a picture on the page already has one. `scripts/smoke-cat.cjs` checks all of it |
| Handwriting | Caveat, around 24px | Only for words a person says or pencils on something. Never for a heading, a label or a button |
| A shared link | `scripts/build-og-cards.mjs` | The page's own title over its own place and family. Run it when a title, a place or a family changes |

**Loading.** The hill under the title is the first picture a visitor sees, so each page's head fetches it at once. `html.far` holds back the art below the first screen until the visitor moves or the page has settled. Without scripts everything simply loads.

**Leave these plain.** `tools/right-now.html` is for a parent in the middle of a meltdown: no hill, no cat, no paint, no motion, nothing extra to load. Sign-in, checkout and lesson pages have the night at the foot and nothing else to look at.

**Color.** The paint files hold no color of their own: opacity is pigment, and `--pig` supplies the tint, so one file serves every band in both themes. A settled wash is 40% pigment (`--wash`). In the dark theme the moon is up, the lamp is on and the figures are dimmed a little so they sit in the evening.

**Motion.** The sun rises once when the homepage opens. The family arrives once when a page opens. The parent in the window rocks for about five seconds when the footer comes into view, and again when a pointer rests on it. The cat ducks and comes back when pressed. Nothing loops, and with reduced motion everything is simply in place.

**Where the art comes from.** Our own code, `scripts/paint/` (numpy and Pillow): it lays washes on simulated cotton paper, so edges pool, dry brush breaks and glazes deepen the way they do in paint. Repaint one file with `python3 scripts/paint/paint.py <name>`. No image generator, no stock and no stretched copies: add a size in the script instead.

## On a phone (December 2026)

**Most parents are here on a phone, often with one hand and a child nearby, so the phone is designed first.** Each screen has one thing to look at first and one thing to press. Color, weight and size say which. When a wider layout and a phone want different things, the phone decides, and nothing factual, legal, medical or quoted is dropped to make room.

**What each signal means.** One meaning each, on every page:

| Signal | Means | Never |
| --- | --- | --- |
| A green filled button | The next step. One per screen or section, full width. | Two choices side by side, both filled |
| An outlined button | One of several equals, such as the classes in a list (`peer` in the class app) | The main step |
| A plain underlined link, regular weight, in ink | Every other way on, including the second choice in an opening | Bold, underlined and green together |
| Pale sage with a green outline and bold words | What you have chosen: an age, a chip, a tab, a filter | A green fill. That is for the next step |
| A sage block or tile, or a white one on sage | Something to pick: an age, a situation, "It's hard right now". The answers to a question also have a green outline | Decoration |
| A row with an arrow beside the name | Somewhere to go. The whole row can be tapped, and a link inside its description still opens its own page | A box around each one |
| The small amber sun (`.try-this`) | Something to try or say with your child | Marking what is selected, or a highlight behind words |
| A painted sage patch (`.patch`) | The short answer, or the class you picked | More than one on a screen |
| Blue | Where a fact comes from | Any other link |
| Night | The page is ending. The lamp-yellow link there is the way back in | The middle of a page. The door to the hard-moment page is a night card only on wide screens |

**Size and weight.** The page title is 34 to 36px, a section's heading 28px (the one over a page's closing links too), and headings inside a section 20 to 24px, all in Lora. Body text is 17px, supporting text 15 or 16px, and nothing is under 14px. A section's heading is the largest thing in it. Labels go under headings, in regular weight and in ink, because green words look tappable. Bold is for buttons, form labels, grades, prices, the chosen item, the key words of a fact, and the first words of something to try.

**Order.** The question or title, then what to do, then the picture, then the detail. Five rules follow from it:

- A picture never comes between a heading and the thing it introduces, and the same people never appear twice in a row.
- What a parent pays, what that includes and how to get it back sit beside the button that charges them, at 15px or more.
- Lists of parallel things are rows with a line between them, not a stack of boxes.
- A result says how serious it is once, in its heading, and then what to do. What the parent told us, and advice that fits every result, come after.
- A screen reader and a keyboard meet things in the order the page shows them. Change the order in the HTML; use CSS `order` only where a wider layout needs the other one.

**One question at a time.** The front page answers what this is, what to do now and what it costs, in that order, before anything else: the headline, one line on what is free and what isn't, three ways on (your child's age, it's hard right now, the classes), and who makes it. After that each section is one idea: how old your child is, questions parents ask, what's free, the classes, Matthew, families, one thing to watch for today. An age page goes from what you might see, to what's developing and what to try, to what most children do by the next birthday and when to ask, to something to do together, to the hard parts, and last to the class. A page never asks for the child's age again when the visitor has just picked it.

**One thing first in every homepage section.** Size or a filled shape picks it out, and everything beside it stays at reading size: the age question, the green door for a hard moment, the price, the small sun with a play mark on each free lesson, and the line Matthew believes. The words were cut to make this room, so don't fill it again. A blurred picture of the page should still show these and little else.

**Fold what is optional.** Extra filters (`.more-filters`, `.ms-narrow`), a list of seven or more sources past its third entry (`shortenSources` in `chrome.js`) and the homepage's six answers start closed and open with one tap. Safety lines, prices, refund terms and what to do in a hard moment are never folded, and a crisis line in a list of sources always shows. A claim page never folds its sources: they are what the page is for. Print, wider screens and a page without its script always show everything.

**Thumbs.** Anything to press is at least 44px tall, and links in small print sit on lines 44px apart.

**How the words are set.** Quotation marks and apostrophes are curly. Ranges are written out in a sentence ("6 to 9 months") and shortened only in a tag ("6–9 months"). Times are "5 p.m." A heading has no period at the end, with one exception: a sentence said to a parent who is worried or in the middle of it ("You can put your baby down."). A hyphenated word in a big heading stays on one line (`.nb`), and so does the site's name. Tools are named in sentence case, "Communication snapshot" as a title and "the communication snapshot" in a sentence, and "Ask the research" keeps its capital. Each class has one everyday name: the baby class, the toddler class, the preschool class, the family class.

**Where the rules live.** Shared phone rules are in `assets/css/hill.css`, the last stylesheet on every page with a footer: places to go, what you picked, sources, small print and the footer. The homepage's are the last block of `flo-home.css`, and the class app's the last block of `nsc/app/globals.css`, on the same condition as Tailwind's `max-sm:` so that both follow a reader's text size. Each page's own sheet keeps what is only true there.

## Overview

**Creative North Star: "The Living Field Guide"**

The site reads like a well-made field guide to the first five years. An ordinary moment (a parent, a child, a playground, a walk home) is shown as a real photograph, and the science is laid over it as typeset labels the visitor reveals on request. The same plate, re-labeled step by step, becomes the Developmental Lens: Observe, Understand, Respond, Reflect. Every other page carries the guide's notation rather than its pictures: a Newsreader name, a quiet line of Inter metadata, rows separated by hairline rules, explanations on sage mist, and sources in research blue.

The ground is haze, a near-white with a faint cool blue cast, and every word is forest ink. One deep verdigris green does all the acting (buttons, links, chosen options, focus), sage mist holds anything that explains, and a single inverted ink field closes each page with one statement and one action before the footer continues on the same field. Nothing lifts. Surfaces separate by a tone step or a 1px rule, corners are calm (6px on controls, 10px on panels and photographs), and the warm accents (clay, ochre) appear only at the size of an annotation mark.

The tone is calm and collegiate, warm but not sentimental. Photographs are observational and real or absent; there is no stock imagery and no decorative illustration filling space. The visual test, from the brand guidelines: the page should still read as From Little Onward with the logo removed.

**Key Characteristics:**
- Haze ground, forest ink type, one verdigris action color, sage mist for explanatory panels.
- Newsreader for headings, names and statements over Inter for reading, labels and controls.
- Calm corners: 6px controls, 10px panels and photographs, square bands and rows.
- Quiet 1px rules between rows; a 2px ink rule opens an index list; no shadows at rest.
- Research blue marks sources and evidence and nothing else.
- Annotated observation: real photographs with labels revealed on request.
- One inverted ink field closing each page: the close band, flowing into the footer (the homepage also sets its mission on the field).
- Full light and dark theming through `[data-theme="dark"]`.

## Colors

A cool haze-and-forest palette with one action green, one explanatory mist, and three accents held to annotation size.

### Primary
- **Deep Verdigris** (`forest`): the one action color. Filled buttons, text links, the chosen option in every choice set, the forest segment of the age-range bar, focus outlines and text selection. **Verdigris Deep** (`forest-deep`) is its hover. Text on it is **Soft White** (`on-forest`).

### Secondary
- **Sage Mist** (`sage-mist`): the explanatory surface. "The short version" beside an article title, callouts, checklists, guide panels, the claim's grade, the method note, the contact form and its confirmation, words to say, the Lens section ground, the hover wash on quiet buttons, choices and whole-row links. **Sage Mist Deep** (`sage-mist-2`) is the hairline inside a mist panel and the inactive bar in the class timeline.
- **Field Sage** (`sage`): the one place a whole band is sage, the Explore age line. **Sage Deep** (`sage-deep`) is the hover on that band and the leaf in the brand mark.

### Tertiary
- **Research Blue** (`research`): sources, references, evidence lines inside mechanism cards, the "Fig." marker and source line on every figure, the link from a grade to its sources. Never an action, never a heading outside a sources module.
- **Discovery Clay** (`note-warm`) and **Golden Ochre** (`note-amber`): annotation marks only. Ochre is the dot that leads each plate label, the bullet on Lens lists and mechanism cards, the swatch on the label toggle and the you-are-here dot in a contents list; clay is the mark inside a figure. **Clay Text** (`clay-text`) is the small-text form of clay (5.1:1 on paper), used for the Lens step numerals and the Read, Try, Learn headings on the Lens page.

### Neutral
- **Haze** (`paper`): the page ground and the paper button on dark grounds. **Paper Step** (`paper-2`): the scrolled header, the trust section, the "All tools" row in the menu.
- **Soft White** (`surface`): reading surfaces: decoder answers, tool working cards, the class timeline, mechanism cards, alternating `hub-sec--white` sections, form inputs on mist. **Paper Tint** (`surface-2`): header icon buttons.
- **Forest Ink** (`ink`): all type and the 2px index rules. **Ink Soft** (`ink-soft`, 7.6:1) for ledes and secondary copy; **Ink Muted** (`ink-muted`, 5.2:1) for meta lines, captions, fine print, input outlines.
- **The Ink Field** (`field-ink`, raised step `field-ink-2`): the close band, the footer, the tools hub's hard-moment door, the homepage's mission band. Text tiers on it are `on-ink`, `on-ink-soft`, `on-ink-muted`.
- **Hairline** (`border`) for choice and chip outlines; **Hairline Soft** (`border-soft`) for every rule between rows.
- **Danger** (`danger`) for field errors and invalid borders; **Success** (`success`) for confirmations.

### Named Rules
**The One Action Color Rule.** Verdigris is the only color that acts. A filled button, a link, a chosen option and a focus ring are forest; nothing else is. Sage, research blue, clay and ochre never fill a button.

**The Annotation Scale Rule.** Clay and ochre never appear larger than a mark: a 10px dot, an 8px bullet, a numeral, a 14px label. No warm fill at the size of a panel, a button or a heading.

**The Research Blue Rule.** Blue means "this is evidence". It is reserved for sources modules, reference links and evidence lines, so a parent can find the citations on any page by color alone.

## Typography

**Display Font:** Newsreader (with "Newsreader Fallback": local Georgia, size-adjust 98%)
**Body Font:** Inter (with a local Helvetica Neue or Arial fallback)

Both load from Google Fonts with `display=swap`: Newsreader with italics and optical size 6 to 72 at weights 400 to 600, Inter at 400, 500 and 600. The nsc app self-hosts the same pair through `next/font`.

**Character:** Newsreader is the editor's voice: page titles, section headings, the names in every row, statements, the Lens questions and reflection prompts. Inter is the field notebook: running text, ledes, metadata, labels, form fields, buttons and navigation. Headings are medium weight and tightly tracked; body is open and plain.

### Hierarchy
- **Display** (Newsreader, homepage hero only, 0.98, -0.025em): the homepage title beside the painting.
- **Headline** (Newsreader 500, 1.1, so a title that wraps does not touch itself; -0.025em): the page title in every title block (hubs, classes, Explore, the Lens page steps up to `clamp(2.75rem, 1.6rem + 4vw, 5rem)`; articles step down to `clamp(2rem, 1.35rem + 2.5vw, 3.25rem)` at 26ch).
- **Title** (Newsreader 500, 1.1, -0.02em): section headings on the homepage; hub split headings use `clamp(1.75rem, 1.3rem + 1.6vw, 2.75rem)`; the close band heading `clamp(2rem, 1.3rem + 2.4vw, 3.25rem)`.
- **Subhead** (Newsreader 500, 1.1): Lens questions, the age columns, menu-row class names, topic headings on the tools hub.
- **Row name** (Newsreader 500, 1.15): the name in every quiet-ruled row: tools, articles, principles, places to go, guide lists.
- **Statement** (Newsreader 400, 1.3): callouts, scripts to say, reflection prompts, the claim verdict, the right-now "Try" line. Set large, never a heading.
- **Lead** (Inter 400, 1.45, max 44 to 52ch, ink-soft): the line under every page title.
- **Body** (Inter 400, 17 to 19px, 1.55, never wider than `--read`): running text everywhere. Article bodies set at 18px, 1.7.
- **Meta** (Inter 400, 15px, ink-muted): the one meta line under a title (section, byline, topic, read time), captions, fine print.
- **Label** (Inter 600, 15px, no tracking): sources headings, Lens subheads, the article contents heading, form labels.
- **Small** (Inter, 14px): row meta, plate labels, figure captions, the age axis.
- **Button** (Inter 500, 16px).

### Named Rules
**The Two Hands Rule.** Newsreader names and states; Inter explains, labels and acts. A row's name is Newsreader, its description and meta are Inter. A button or a form label in Newsreader is a mistake.

**The Label Below Rule.** Nothing sits above a heading. Section names, ages, topics and page names go below the title as a meta line or a subline. The code enforces this where old markup put them first: the right-now step name and the tools hub's card labels are reordered under their headings with CSS `order`, and the article's section link opens the meta line instead of standing over the headline.

## Layout

One container, `min(100% - 2 × gutter, 1320px)`, with a gutter of `clamp(16px, 4vw, 56px)`. Homepage sections run `clamp(72px, 10vw, 150px)` of vertical padding (`clamp(48px, 6vw, 88px)` when tight); hub sections run `clamp(56px, 8vw, 120px)`. Sections alternate haze, soft white (`hub-sec--white`) and sage mist (`hub-sec--mist`); the change of ground is the separator. The header is 72px and its height is a token so sticky asides and scroll margins read it.

The recurring composition is the **split**: a heading and its one-line explanation in a 4-column left track, the content (rows, a panel, a form) in an 8-column right track, with a `clamp(32px, 5vw, 80px)` column gap. Title blocks use 7 to 5 (title and lead beside one photograph or one panel). Below about 860px every split becomes one column; where a split holds a photograph, the list comes first on a phone and the photograph follows.

Reading pages (articles, guides, claims, legal and FAQ pages) are one column at a reading measure (`--read`, 42rem) sharing the title block's left edge. From 1100px the long ones gain a contents rail: articles and `.hb-read` pages put a sticky contents list in a 3-column track beside a 9-column text, and the guides put their "On this page" rail to the right of an 880px column (`.g-layout`).

Every inline link that sits in a list or action row reaches a 44px touch target with negative block margins, so the line keeps its rhythm. A row name, which can wrap to a second line, takes 7px of inline block padding instead: a flex box with negative margins is only as tall as one line, and the meta beneath ran into a wrapped name. Breakpoints that matter: 1100 (contents rails appear beside reading columns), 1000 (header menu becomes a sheet), 900 (hero stacks, labels become a list), 860 (splits go single column; the homepage age line becomes a five-cell strip), 760 (rows stack), 700 (the homepage Lens frames become a swiped carousel), 640 (action-row buttons go full width).

## Elevation & Depth

Flat. Depth is a tone step (paper, paper-2, soft white, sage mist) or the inverted ink field, and structure is a rule. No box-shadow appears at rest anywhere on the field-guide pages: `--shadow-sm` and `--shadow-lg` are `none`, the field-guide layer sets the header menu's shadow to `none` and marks it with a 6px forest top bar instead, and panels, figures and cards carry no shadow. The one shadow-shaped declaration in use is the quiet button's and the choice outline's `inset 0 0 0 1.5px`, which draws a border, not a lift.

Hover is a tone change (a sage-mist wash, a deeper verdigris, a field-ink-2 step on the ink field), never a lift. Press is a 1px downward move.

### Named Rules
**The Flat At Rest Rule.** Nothing casts a shadow. If an element needs to stand apart, give it a tone step or a rule. `--shadow-md` remains defined for a truly floating overlay and is not used by any field-guide page.

## Shapes

Calm corners, set by role. Controls (buttons, choices, chips, inputs, plate labels, mechanism cards, the Lens tabs) take 6px (`rounded.md`). Panels and photographs (sage-mist panels, soft-white answer panels, the timeline, the hard-moment door, every framed photograph and the Lens plate) take 10px (`rounded.lg`). Tracks and badges take 4px (`rounded.sm`). Full-bleed bands (the close, the footer, the age line, the homepage hero plate on desktop), rows, rules and tables stay square.

Rows are separated by a 1px `border-soft` rule on top of each item, with the first item's rule removed so a list never starts on a line. An index list (the age line's stages, the first moment or topic on an Explore page, the Lens's age doors, the right-now sequence, the class beside a period) opens with a 2px ink rule. Inside a mist panel the internal rule is `sage-mist-2`. There are no side stripes: no `border-left` or `border-right` accent bar on any panel or callout.

Round shapes are reserved for marks: the ochre leader dot on plate labels, the 8px bullet on Lens lists, the swatch on the label toggle.

## Components

### Buttons
One shape, flat, calm corners, feedback on press.
- **Shape:** 6px corners, `min-height: 48px`, `0 1.25rem`, Inter 500 at 16px; `:active` moves down 1px. Full width under 640px in title blocks, price rows and the close.
- **Default (forest):** verdigris fill, soft-white text; hover deepens to `forest-deep`. The one action per surface (Enroll, $49; Browse the classes; Send).
- **Paper:** field-paper fill with ink text, hover soft white. The primary action on the ink field and on photographs.
- **Quiet:** transparent with a 1.5px inset ink outline, ink text; hover washes sage mist. The second action ("See the class", "Watch a lesson free"). On the ink field the outline and text turn `on-ink` and hover steps to `field-ink-2`.
- **Focus:** a 2.5px verdigris outline at 3px offset site-wide (2px at 2px offset inside forms and choice sets); `on-ink` on the ink field.

### Choices and chips
Calm outlined buttons, pale sage with a forest outline when chosen. Used by the guides' decoder, pattern, scenario and stage pickers, the Before / During / After tabs, and the tool apps' chips and filters.
- **Rest:** transparent, 1.5px inset `border` outline, ink text, 6px corners, 15px Inter; decoder options are full-width left-aligned blocks (48px), chips are inline (44px, `8px 14px`) in an 8px-gap wrap.
- **Hover:** sage-mist wash, outline darkens to `ink-muted`.
- **Chosen:** pale sage, a verdigris outline and bold words. The bold is a thin line drawn around each letter (`-webkit-text-stroke:.04em`), so a picked button keeps its size and nothing beside it moves. A title in it that is bold already gets no line. The answer appears beside the choices on a soft-white 10px panel.
- **Right now:** the hard-moment router's situations are full-width rows instead (Newsreader, 1px rules above and below, sage-mist hover), so a parent in a hurry reads a list, not a grid of buttons.

### Rows with quiet rules
The site's list form: tools, articles, guides, prices, principles, credentials, places to go, the homepage menu of classes. A grid of name (Newsreader row name), one-line description (Inter, ink-soft) and an action or price at the end, `22px` of block padding, a 1px `border-soft` rule on top of every row but the first. Hover turns the name verdigris and underlines it. Prices use tabular numerals at Inter 500. Below 760px the row stacks.

**Whole-row links** (`.row--link`): when a row goes to one place, the name's link is stretched over the whole row, so the row is the target. Hover washes the row sage mist (soft white on a mist section), reaching 12px past the column on each side while the words and rules keep the column's edge, and a trailing drawn arrow turns verdigris and moves 3px. Focus draws the 2.5px verdigris outline round the whole row. One link per row; a row with its own action (`.row__go`) keeps that instead of the arrow.

### Questions
`<details>` rows under the same 1px rules (top of each, plus a closing rule under the last), a 56px Inter 500 summary with a drawn plus whose upright folds away into a minus when open, hover verdigris, the answer in ink-soft at 60ch with its lists styled. Every question carries a stable id (the slug of the question), so a link to `#refunds` opens that question and scrolls it under the header, on load and on a hash change.

### Hub title block
The top of every inner page: the Newsreader headline, the lead in ink-soft, one meta or fine-print line in ink-muted, then the actions (12px gap). A 7 to 5 grid puts one photograph (10px corners, 4:3 or a 4:5 tall crop, sage-mist behind it while it loads) or one panel beside it; the solo variant drops the second column. No eyebrow above the title.

### Sage-mist panels
The explanatory surface: sage-mist fill, 10px corners, `clamp(24px, 3vw, 36px)` padding, no border, no shadow, internal rows ruled in `sage-mist-2`. Used for the article's short version and callouts (callout text in Newsreader), guide glance and "what this covers" panels, the claim's grade and method, tool recaps and scripts, the contact form, the free-lesson panel on class pages. Small inline variants (scripts to say, tab tips) use 6px corners.

**The short version** (`.hb-short`) is the general form, for FAQ, legal pages and anything that opens with a summary: a Newsreader 500 title, one or two sentences in ink-soft, then a list ruled in `sage-mist-2`, with verdigris links.

### The research-blue source module
Sources sit under a 2px research-blue top rule with 20px of space above the list. The heading is Inter 600 at 15px in research blue (Newsreader at subhead size on class pages), and every source link is research blue with a 44px target. The same blue marks the evidence line inside a mechanism card and the "Fig." marker. Shipped on articles, guides, claims, class pages and the Lens page.

### Figures
The site's native imagery: a drawing or a small chart as a textbook figure (`.hb-fig`). The plate is soft white with 10px corners (sage mist on a soft-white section, or with `.hb-fig--mist`), holding inline SVG or HTML. Under it the caption, Inter 14px in ink-soft at 62ch, opens with "Fig. 1" in research blue, and the source line ("After Kuhl (2007)", "A schematic of this guide's sequence, not measured data") follows in research blue. Drawings use the theme-safe helper classes, never raw colors: ink, ink-soft, ink-muted and verdigris fills, a `sage-mist-2` area fill, and clay or ochre only for marks (dots, rings, arrowheads). Every figure has a `<title>`, a `<desc>` and a visible caption. "Fig." is reserved for evidence; a procedural sequence or a map of the site takes a plain caption.

### Keep reading
The two to four places to go next, before the close band (`.hb-next`): a Newsreader heading ("Keep reading", "Keep going"), then rows opened by a 2px ink rule with 1px rules between. Each name is a Newsreader link stretched over its row, with one Inter line in ink-soft (reused from that page's hub description) and an optional meta line. When the block is 620px wide or more, wherever it sits, name and line go two-up (5 to 7). The split variant puts the heading in a 4-column track beside the rows. Guides leave it out of print.

### Reading layout and contents
Long reading pages put "On this page" beside the text (`.hb-read`, `.hb-toc`): at 1100px and up a sticky 3-column contents list under the header, read as a label; below that a closed details row that closes again after a choice. The list is Inter 15px in ink-soft under quiet rules with 44px rows. As the reader moves, the section in view is marked: ink, 600, with an 8px ochre dot hung in the gutter. Every linked heading has an id and clears the header when jumped to.

The guides use their own form of the same idea (`.g-layout`): the sections in an 880px column and a sticky rail to the right holding the "In this guide" list (same words as the headings) and, where it helps, one quiet print button. Below 1100px it is one closed row above the first section, which closes again after a choice; the print button shows only on the rail.

### Words to say
A script a parent can say, or a single move, set apart (`.hb-say`; `.g-say` inside the guides' answers): an Inter 600 label in ink-soft ("Try saying", "Try:", "Say to yourself:"), then the words in Newsreader at statement size, in typographic quotes, on sage mist with 6px corners and `16px 20px 18px` of padding. Inside a mist panel or on a mist section it steps to soft white. The label is never verdigris: it names, it does not act.

### Crisis lines
Help lines are tappable `tel:` and `sms:` links, never plain text (`.hb-crisis`): the number in Inter 600 with tabular numerals, a few words beside it ("Call or text the crisis line"), as a 44px chip with 6px corners and a 1.5px hairline outline, 8 to 12px apart. No alarm color; calm is the point. Hover washes sage mist (soft white on mist). On the ink field the outline and text turn `on-ink` and hover steps to `field-ink-2`.

### Form confirmation
A sent form is replaced by a confirmation panel that takes focus (`.hb-confirm`): sage mist, 10px corners, a drawn check in `success` beside a Newsreader statement ("Thanks, your message is on its way."), one ink-soft line about what happens next, a short list of places to go meanwhile under `sage-mist-2` rules, and a quiet "Send another message" button. Errors stay with the form, in `danger`, announced as an alert.

### The grade (parenting claims)
Every claim is graded on two independent scales, drawn as figures, not as badges. Evidence strength has five steps: Contradicted by evidence, Not enough evidence, Limited evidence, Moderate evidence, Strong evidence. The first step stands 7px apart from the four that rise, because contradicted is a different kind of answer, not a weaker one. Consensus has four steps: Fringe position, Field is divided, Most researchers agree on this answer, Researchers agree on this answer. Each step is an 8px segment with 4px corners and 3px gaps, `sage-mist-2` with a 1px `sage-deep` inset outline; the claim's own step fills ink. Above each scale sits the axis name in ink-soft and the value in Inter 600 ink; under it the two ends in ink-muted at 14px. On a claim page the grade sits on sage mist beside the claim: the verdict in Newsreader first, then both scales under a `sage-mist-2` rule, then a research-blue link to the sources. The claims hub groups claims by evidence strength (each group opened by a 2px ink rule) and keeps an open key to both scales. A small form (`.hub-claim`: the claim in Newsreader, a 16px-per-step scale, the verdict and a research-blue link) carries one graded claim onto other pages; the homepage's tools section shows one the same way, as a Newsreader verdict with its two labels. The grade is never colored by how good or bad the news is.

### The close band
The inverted ink field closing each inner page: `field-ink` ground, square, full bleed, one Newsreader statement in `on-ink`, one supporting line in `on-ink-soft` at 46ch, and one or two buttons (paper or forest, plus a quiet button in on-ink outline) kept together on the left. Focus outlines turn `on-ink`. The footer continues on the same field directly below, so the page ends on one dark mass. The homepage variant sets the statement over the last photograph in the right-hand column: the photograph at `brightness(0.8)` under a forest-ink scrim that deepens toward the words (the one gradient on the site, there only to keep type legible over a photograph). Under 800px the photograph stacks above the words, unfiltered, and the scrim goes.

### The age line (Explore)
The one full sage band: a five-column row of periods (birth to 1, 1 to 2, 2 to 3, 3 to 4, 4 to 5) under a 2px ink rule, separated by 1px translucent ink rules, each with tabular years in Inter 500 and the period name in Newsreader. Hover deepens to `sage-deep`; the current period fills ink with paper text (the reverse in dark). The axis sits under the periods as a scale, never above them. On a period's page it becomes compact navigation (years only on phones, 44px cells).

On the homepage the same five periods are a list in the classes section's left column, sticky beside the class menu on screens 861px wide and 700px tall or more: under a 2px ink rule, each row has the years in Inter 500 tabular ink-soft, the period's name in Newsreader and its one-line summary in Inter 14px, with 1px `border-soft` rules between; hover turns the name verdigris. At 860px and under it becomes a five-cell strip of years above the classes (48px cells, 1px rules between, sage-mist hover). The class menu and the class pages use the smaller **age-range bar**: an 8px sage-mist track with a forest segment from `--from` to `--to`, 4px corners.

### The Lens (signature)
Annotated observation in four steps. On the homepage it opens as the hero plate (2026-11-09): one watercolor moment on bare paper, in the hand of the playground story and with the same two people, read like a plate in a field guide. The title runs wide across the top on two lines (one sentence each, the second in forest) with one line of copy, a forest button ("Find help for this moment", to the right-now tool) and a quieter underlined forest link ("Explore the classes") under it. The painting runs the full width along the ground: the cat far left, the toddler and parent far right. Three pencil strokes cross the open paper between them, each with a note set in Newsreader on its own stroke: a loop round the cat ("They notice the cat."), a long solid sweep from the pointing hand to the loop that ends in the one amber dot ("They point, to share it with you.", leaning with the line), and a dotted arc from the parent over the toddler's head onto the point ("You look too."). Pencil is `ink-soft`, 1.75px at any size. The lesson's name hangs under the cat in 14px Inter 600 with the ochre dot ("Joint attention, from about 12 months."), and a quiet underlined link at the lower right leads into the playground story ("That was an easy moment. Here is a harder one."). Pointing at the cat, the toddler, the parent or a note draws that stroke again and lets the other two fall back; on a touch screen a tap does it and a second tap, or a tap elsewhere, puts the plate back. On phones and upright tablets the order is title, line, actions, then the painting edge to edge with the cat a short hop from the hand; there the strokes carry small numerals and the three notes are a numbered list under the painting, then the name, then the way on. The painting is two pieces cut where the paper was bare (`scripts/hero-art.py`, sources in `docs/hero/source/`), stood on one ground line by `.hero__stage`, with the playground story's darken-over-Haze technique so no rectangle shows. On the night page the plate keeps a Haze sheet with 10px corners and the words stand clear above it. The Lens plates keep the older typeset labels (paper chips, ochre leader dot, note label inverted to ink).

The full Lens page sits on sage mist: a sticky 4:5 plate (10px corners) beside the panel. Four tabs (Observe, Understand, Respond, Reflect) in a four-column grid, 6px corners, translucent soft white at rest, ink fill with paper text when selected, each with its clay step numeral. Each step re-labels the same plate; Reflect desaturates it. Understand lists mechanisms as soft-white 6px cards with an ochre dot and a research-blue evidence line; Respond lists options under quiet rules; Reflect sets prompts in Newsreader. The full Lens page adds a title block, a text alternative under a `sage-mist-2` rule, Read / Try / Learn link columns, the sources module and the age doors. A step change sets the new labels on the same photograph at once, with no motion. Without script every panel shows in order and only the Observe labels stay on the plate. On phones the step tabs move above the plate and the labels become a list under the photograph.

The homepage's guided-scene variant uses Haze as the light section ground. Four short passages remain visible in sequence beside one sticky photograph. Native scrolling changes a precise focus frame and caption as the reader moves from Observe to Understand, Respond, and Reflect; the four-stage notation is informational. On phones the compact photograph stays below the site header, leaving the lesson underneath; short landscape viewports use a static photograph. A single 420ms FLIP transition guides attention, with immediate changes for reduced motion. Image coordinates adapt to the crop so each frame stays on its subject. One optional link opens the full Lens with sources. Without the enhancement every lesson remains readable. The standalone Lens retains its existing presentation. Haze also supplies the light ground of Right Now.

The Right Now tool uses a two-column question and situation list on desktop and one column on phones. Answers show all three steps by default, with optional one-step reading and previous/next controls. The existing spoken phrase sits on sage mist with a copy action; the original explanation is under “Why this helps.” Save, Listen, Ask, Print, answer deep links, browser Back, and the existing safety line remain available. A single 180ms guided-step transition respects reduced motion. Narrated text and recording hashes are independent of interface labels and must stay byte-identical.

### Forms
Labels above fields in Inter 600 at 15px; optional hints in ink-muted. Inputs are 48px tall, `10px 14px`, 1.5px `ink-muted` border, 6px corners, soft-white fill on mist panels and field-paper fill elsewhere. Focus adds a 2px verdigris outline at 2px offset and turns the border verdigris. Invalid fields take a `danger` border with a 14px `danger` message; empty error and status slots collapse. Textareas start at 160px and resize vertically. The send button is full width in the contact form; the inline email signup pairs one input with one button.

### Header and footer
One header and one footer on every page, structured and scripted in `chrome.css` and `chrome.js`, tuned for the field guide in `field-guide.css`.
- **Wordmark lockup:** the brand mark (inline SVG, 32px: the small two-arc drawing in currentColor rising into a leaf in sage-deep; sage arcs and a pale sage leaf in dark mode and on the footer), then lowercase "from little" in Newsreader 500 at 1.5rem, then "ONWARD" in Inter 500 at 11px, uppercase, tracked 0.32em, nudged onto the name's baseline. No disc or border behind the mark. `assets/img/brand/lockup-*.svg` are the same lockup as files, drawn with the full three-arc mark.
- **Header:** 72px, steps to paper-2 once scrolled, no shadow. Links at 15px, ink-soft at rest, ink on hover with a 2px bar that scales in underneath (held on the current page). Order: It's hard right now, Free help by age, Free guides and tools (a details menu; "Free tools" between 1001 and 1379px, where the longer name has no room), About, My classes, then one outlined button, "Classes, from $49". It is outlined because the page's own next step is the filled one.
- **The guides and tools menu:** two named groups. "Things to read" holds guides, articles and parenting claims; "Things to use" holds the tools. Every row has a name and a few words saying what it is, with who answers (an AI), which ages, and what needs an account. The last row leads to the page that lists everything.
- **The phone menu:** below 1000px the list becomes a full-width sheet under the bar, reaching the foot of the screen, with "It's hard right now" first on a sage tile, then the five ages as chips under "Free help by age", then the rest. It scrolls inside itself.
- **Footer:** the hill at night (`hill.css`): the name, one line on what this is, then three short lists (Guides and tools, Classes, About), 18 links in all, then the small print on the grass. It is a way back in, not a site map: a page that isn't in the menu or the footer needs a row on `/tools/`.

### Dark theme
`[data-theme="dark"]` swaps the token values and nothing else: a deep green-black paper (`#141F1C`), light ink (`#EDEBE3`), verdigris lifted to `#8FC4AE` with near-black text on it so it still reads as the one action color, sage mist darkened to `#22362F`, research blue lifted to `#9DBBDD`, clay text to `#E0A48E`. The ink field goes darker than the ground (`#0B1210`) so the close and footer still read as the closing mass. The theme toggle works on every page.

### Print
Printing shows everything, with closed folds opened, and the header and footer are hidden. The tool apps print their own sheets (the visit sheet, the activity pocket card) in black Georgia at 12pt with Helvetica headings, independent of the screen system.

### Motion
Pages are simply there. Words, pictures, rows and buttons never fade, slide or wait: a tired parent can read from the first moment, however fast they scroll. (Until December 2026 every block rose and faded in; on a phone more than half the words on some pages were still see-through a fifth of a second after they reached the screen.)

- **Drawings that explain something may draw once.** Mark the figure `data-draw`. If it starts below the first screen, `home.js` holds its strokes (`.is-waiting`) and plays them once as it comes into view (`.is-in`): `.hb-draw` strokes in order (1.1s each, 160ms apart), the claim's step on each grade scale from the left, an article figure's labels one after another. In the first screen, with reduced motion, without script and in print it is finished from the start.
- **The hill has its own small moments** (see "The hill"): the sun rises once, the family arrives once, a window lights at the foot of the page, the cat ducks when pressed. On the doorframe a pencil ring and the gold fill mark the age you pick.
- Nothing loops, nothing follows the pointer, and nothing that can be read or pressed depends on motion. Hover and press transitions are 140 to 180ms.

### The class app (`/nsc`)
The Next.js class app reads the same field-guide values under its own Tailwind token names in `nsc/app/globals.css`: `ground` is haze, `surface` is white, `tint` and `sea-glass` are sage mist, `ink`, `ink-deep` and `ink-800` are forest ink (`ink-900` a deeper `#12302D`), `teal` is deep verdigris with `teal-soft` and `teal-hover` as its hover and `on-teal` as soft white, `teal-light` is sage. The retired amber names now resolve to the field guide (`amber` is sage for marks on ink, `amber-bright` is sage-deep, `amber-deep` is verdigris for label text, `amber-tint` is sage mist). `line` and `line-soft` are the two hairlines, and `field-line` (`#789690`) is an app-only input outline at 3:1. Fonts are Newsreader over Inter through `next/font`; `radius-control` is 6px and `radius-card` / `radius-panel` are 10px; every shadow is `none` except `shadow-lg`, kept for real overlays.

### Arcade palettes
The games on `/arcade` keep their own isolated retro palettes in `arcade.css` and `pong.css`. They are not design-system drift.

## Do's and Don'ts

### Do:
- **Do** set every word in forest ink on haze, and use deep verdigris for every action and nothing else (The One Action Color Rule).
- **Do** put explanation on a sage-mist panel with 10px corners and no border.
- **Do** separate rows with a 1px `border-soft` rule on top of each row but the first, and open an index list with a 2px ink rule.
- **Do** put sources in the research-blue module: a 2px research-blue rule, an Inter 600 heading, research-blue links.
- **Do** set names, headings and statements in Newsreader and everything a parent reads, taps or fills in, in Inter (The Two Hands Rule).
- **Do** use the three button shapes only: forest, paper, and quiet with a 1.5px inset outline; 48px tall, 6px corners.
- **Do** draw choices as calm outlined buttons that turn pale sage with a green outline when chosen (see "On a phone").
- **Do** close each inner page with one statement and one action on the ink field, flowing into the footer.
- **Do** use real, observational photographs at 10px corners, or none.
- **Do** let pages be simply there, keep motion for drawings that explain something (`data-draw`), honor reduced motion, and keep every panel visible without script.
- **Do** reach for the shared parts before writing a local one: `.hb-next`, `.row--link`, `.hb-fig`, `.hb-short`, `.hb-read` with `.hb-toc`, `.hb-say` (`.g-say` in guides), `.hb-crisis`, `.hb-confirm`, `.g-layout`.
- **Do** make every help line a tappable `tel:` or `sms:` link.
- **Do** write copy without em dashes; use commas, colons or a new sentence.

### Don't:
- **Don't** put a kicker, eyebrow, step label or category above a heading; it goes below as a meta line (The Label Below Rule).
- **Don't** add a box-shadow at rest, lift on hover, or use a gradient (The Flat At Rest Rule). The one gradient is the scrim that keeps the homepage close legible over its photograph.
- **Don't** use clay, ochre or amber at any size larger than an annotation mark, or on a button or heading (The Annotation Scale Rule).
- **Don't** use research blue for anything that is not a source or evidence (The Research Blue Rule).
- **Don't** use stock photography, generated photographs, generic smiling families, brain imagery or decorative icons that fill space.
- **Don't** stack heavy colored cards; a list is rows under quiet rules.
- **Don't** use `border-left` or `border-right` as a colored accent stripe on a panel or callout.
- **Don't** restyle `.site-header` or `.site-footer` outside `chrome.css`, the field-guide layer in `field-guide.css` and the night in `hill.css`.
- **Don't** reintroduce a retired value from an earlier system (Geologica, Literata, Besley, amber highlighter, square-only corners).
