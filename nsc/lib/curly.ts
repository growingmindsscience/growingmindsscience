/**
 * Straight apostrophes and quotation marks as the site prints them. For words that are stored with
 * straight ones (lesson titles, summaries and transcripts), used only where they are shown: the
 * stored text, and everything that matches against it, stays as it is.
 */
export function curly(text: string): string {
  return text
    .replace(/(^|[\s([{/–—-])"/g, "$1“")
    .replace(/"/g, "”")
    // A dropped letter or year, 'em or '90s, takes an apostrophe even at the start of a word.
    .replace(/'(?=(?:em|til|cause|tis|twas|\d\ds?)\b)/gi, "’")
    .replace(/(^|[\s([{/“–—-])'/g, "$1‘")
    .replace(/'/g, "’");
}
