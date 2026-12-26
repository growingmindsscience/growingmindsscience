# Milestone Navigator — attorney review packet

Prepared 2026-07-19 for the scoped legal review that is the Navigator's launch
blocker (DECISIONS.md D3; budget placeholder $1,500-$3,000, scoped as a
disclaimer/terms review). Everything counsel needs should be in this packet,
the generated copy inventory beside it, and the live page.

## What is being reviewed

**Milestone Navigator**, a free, no-account web tool at
`https://growingmindsscience.com/tools/milestone-navigator` (currently live but
unlinked and noindexed pending this review). A parent picks a developmental
worry (talking, understanding, walking/movement, hands, play, social
connection, hearing, behavior), answers 2-6 plain-language yes/no/not-yet
questions about their child, and receives one of three results:

- **typical_range** — reassurance that nothing reported crosses a published
  research line, always ending with a standing invitation to raise anything
  that still feels off with their pediatrician;
- **discuss** — a suggestion to bring specific observations to their
  pediatrician (or audiology, for hearing), with practical steps;
- **priority_discuss** — a suggestion to call and ask for an appointment
  "soon, ideally within a week or two", framed as not an emergency for a
  change that has built up gradually, and not a diagnosis. Every such result
  also carries a standing sudden-change sentence (added 2026-11-02, see
  question 8): a sudden change with signs such as one-sided weakness, a
  drooping face or a seizure means calling the local emergency number now,
  and any other sudden change means calling the pediatrician today.

The result never names a condition, never assigns risk or probability, never
recommends or discourages treatment, and never tells a parent not to seek
care. The most cautious result a parent can receive is "you're fine, and you
can still ask"; the strongest is "call your pediatrician soon".

A companion tool, the **Communication Snapshot**
(`/tools/communication-snapshot`), is already launched and uses the same
architecture and disclaimer posture; counsel may wish to skim it since any
finding here likely applies there.

## Where every user-visible word lives

- `ATTORNEY-REVIEW-copy.md` (beside this file) — every question, help text,
  flag, note, result body, and call script, generated directly from the
  shipping data file. This is the complete dynamic copy.
- `tools/milestone-navigator.html` — the static copy: hero ("what this is,
  and isn't" card), the disclaimer paragraphs, and the "How this works"
  section.

Current disclaimer language (appears under the tool and again under every
result):

> This tool offers educational information, not medical advice, diagnosis, or
> screening. It cannot see your child; it can only organize what you report.
> Decisions about your child's health belong with you and your child's
> clinician. If your child is in immediate danger or distress, call your local
> emergency number.

Site-wide footer on every page: "Educational content only. Not medical or
psychological advice."

## Substantiation posture

Every threshold that changes a result class is tied to a published source
(AAP guidance, CDC/Zubler milestones, JCIH 2019, and the primary screening
literature), stored in `keel/artifacts/shared/floor_sources.v1.json`, and a
deterministic CI check fails any site update that would classify a
red-line observation more softly than the stored floors. A separate scientific
verification pass (keel/REVIEW.md) is running in parallel with this review.

## Data practices

- No account, no sign-in, no server-side processing. Answers are held in
  page memory and discarded on navigation; nothing about the child is
  transmitted to us or any third party. Updated 2026-12-26, one exception the
  parent chooses: a result has an "Ask the research" button, which writes a
  question from the child's age and what was flagged and puts it in the box on
  that page. It stays in the browser (it travels after the # in the address)
  until the parent sends it. Then it goes to our server and to Anthropic,
  whose AI writes the answer, and we do not save it.
- The optional site-wide child profile (name/birthdate for age prefill) lives
  in the browser's localStorage only.
- The site serves Vercel Analytics (aggregate page views). No answer data
  reaches it.
- The printable "notes for our visit" sheet is generated client-side and goes
  only to the user's printer.

## Questions for counsel

1. **Disclaimer adequacy and placement.** Is the disclaimer above sufficient
   in content and placement (under the tool + under every result + site
   footer), or should it require acknowledgment (e.g. a "start" interstitial)?
2. **Practice-of-medicine / individualized-assessment line.** The tool maps
   parent-reported observations to published referral thresholds and returns
   educational framing. Does the age-specific, child-specific output move it
   toward regulated territory (state practice-of-medicine, FDA
   general-wellness/CDS guidance), and if so what wording or structural
   changes keep it clearly educational?
3. **The severity vocabulary.** "Worth a conversation with your pediatrician"
   and "call your pediatrician and ask for an appointment soon" — any concern
   with the urgency implied by the latter, or conversely with reassurance
   implied by "in the typical range right now"? The reassurance side is the
   one we consider higher-risk and it always carries the standing invitation.
4. **Terms of use.** The site currently has no clickwrap terms. Is a terms
   page (limitation of liability, no clinician-patient relationship,
   informational use) needed before launch, and does it need affirmative
   assent for this tool specifically?
5. **Minors' data.** Parents enter observations about their child. Nothing
   leaves the device unless the parent sends a question to Ask the research.
   That question can hold the child's age and what was flagged; it goes to our
   server and to Anthropic, and we do not save it. Confirm COPPA and state
   minor-privacy statutes are satisfied by this design, and whether the privacy
   representation on the page creates any warranty exposure. Updated
   2026-12-26: it now reads "Everything stays on this device, unless you choose
   to send a question about it in Ask the research."
6. **The hearing pathway.** For hearing, the tool advises seeking a hearing
   test on caregiver concern alone (consistent with JCIH 2019) and, on the
   priority path, asking for an "urgent audiology referral". Comfortable?
   Updated 2026-11-02: hearing now has no watch-and-wait branch at all. The
   hearing questions carry no "check again later" notes; not turning toward
   sounds is flagged whenever it is asked (from 4 months), and "only some of
   the time" answers are flagged too. A CI check now fails any update that
   reintroduces a wait-and-see answer for hearing.
7. **Geographic scope.** Copy references US structures (early intervention,
   the public school district). Any need for a US-only statement or
   geo-neutral wording? Updated 2026-11-02: the earlier "most US states"
   wording is replaced with the IDEA position: "Every US state has an early
   intervention program for children under 3; you can call it yourself
   without a doctor's referral, and the evaluation is free. From age 3, ask
   your local public school district for an evaluation instead, also free."
   (34 CFR 303.521(b) and 300.111; services after evaluation may carry state
   sliding-scale fees, so the copy claims only that the evaluation is free.)
   Please confirm this is accurate enough to state as fact.
8. **The sudden-change sentence (added 2026-11-02).** Every "Talk soon"
   result now ends with: "If what you noticed came on suddenly, over hours or
   a day or two, and it involves weakness on one side of the body, a drooping
   face, trouble speaking, or new trouble walking or keeping their balance, or
   it comes with a seizure, a severe headache, or unusual sleepiness, call
   your local emergency number now. Any other change that came on suddenly
   shouldn't wait for an appointment: call your pediatrician today." The
   "soon does not mean emergency" line is now limited to changes that built
   up gradually, and the result fine print repeats the emergency-number line.
   Sourced to the 2024 AHA and American Red Cross First Aid Guidelines
   (signs of stroke in children). Since 2026-12-25 the Communication Snapshot
   carries the same sentence on its own "Talk soon" result (lost skills). Any
   concern with naming emergency signs in an educational tool, or with the
   list being incomplete?
9. **Thin-coverage results (added 2026-11-02).** At ages where a category asks
   few or no age-specific questions (for example walking after 24 months, or
   play before 8 months), a clean result no longer says "in the typical
   range"; it uses separate wording saying the tool has little to check at
   this age and links to the CDC milestone checklists. The bands are listed
   per category in the copy inventory. Is that wording appropriately modest?

## Also for counsel: the whole site

These two notes used to sit as comments in the source of the public pages. They
are kept here instead.

- **The company's legal name and structure.** Please confirm the entity name and
  structure to use. It affects the copyright line at the foot of every page
  ("© 2026 From Little Onward"), "Using the site" and "Our content" in the terms,
  "Who we are" in the privacy policy, and the terms of sale.
- **Number Path is now Tallykin.** The privacy policy, the terms and the terms of
  sale use the new name. Please read them once with the rename in mind.

## Launch mechanics once cleared

One command: `node keel/scripts/launch-navigator.mjs`. It removes the page's
robots noindex meta, uncomments the tools-index card, and adds the sitemap
entry. Nothing else moves.
