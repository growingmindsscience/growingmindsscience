/** One stretch of a lesson's words: plain text, or a number a phone can dial. */
export type HelpLinePart = string | { shown: string; href: string };

/**
 * The help lines the lessons name. The scripts spell some of them out ("nine eight eight") so the
 * narration says them clearly, and the written lesson is that same script.
 */
const HELP_LINES: readonly { said: readonly string[]; shown: string; href: string }[] = [
  { said: ["one, eight three three, T L C, mama", "1-833-TLC-MAMA"], shown: "1-833-TLC-MAMA", href: "tel:+18338526262" },
  { said: ["one, eight hundred, seven nine nine, seven two three three"], shown: "1-800-799-7233", href: "tel:+18007997233" },
  { said: ["one eight hundred, four two two, four four five three"], shown: "1-800-422-4453", href: "tel:+18004224453" },
  { said: ["nine eight eight", "988"], shown: "988", href: "tel:988" },
  { said: ["nine one one", "911"], shown: "911", href: "tel:911" },
];

const SAID = new RegExp(`\\b(${HELP_LINES.flatMap((line) => line.said).join("|")})\\b`);

/**
 * A lesson's words with each help line as digits to dial, so a parent reading never has to turn
 * words back into a phone number. Used only where the words are shown: the stored lesson, and
 * everything that matches against it, stays as it is.
 */
export function helpLineParts(text: string): HelpLinePart[] {
  return text.split(SAID).filter(Boolean).map((part) => {
    const line = HELP_LINES.find(({ said }) => said.includes(part));
    return line ? { shown: line.shown, href: line.href } : part;
  });
}
