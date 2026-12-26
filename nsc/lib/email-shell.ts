/**
 * The frame every email wears: the site's ink on its pale ground, a Lora
 * heading over DM Sans. Mail apps rarely have either font, so each names the
 * closest one they do have. Whatever goes in must already be HTML-safe.
 */
const DISPLAY = "Lora,Georgia,'Times New Roman',serif";
const BODY = "'DM Sans',Helvetica,Arial,sans-serif";
/** Says who is writing; a parent may only know one of the two names. */
export const MAIL_FROM_WHOM = `Tallykin is part of <a href="https://www.fromlittleonward.com/" style="color:#154E48">From Little Onward</a>.`;

/** A short word with a hyphen ("check-in", "two-knower") never splits at the end of a line. */
const whole = (html: string) =>
  html.replace(/(?<![\p{L}\d-])[\p{L}\d]{1,10}-[\p{L}\d]{1,10}(?![\p{L}\d-])/gu, `<span style="white-space:nowrap">$&</span>`);

export const mailParagraph = (html: string) =>
  `<p style="margin:0 0 14px;color:#123F3B;font-size:16px;line-height:1.55">${whole(html)}</p>`;

export const mailButton = (href: string, label: string) =>
  `<a href="${href}" style="display:inline-block;margin-top:6px;background:#154E48;color:#FFFFFF;text-decoration:none;font-size:16px;font-weight:bold;line-height:1.4;padding:12px 24px;border-radius:999px">${whole(label)}</a>`;

export function emailShell({ heading, body, foot = MAIL_FROM_WHOM }: { heading: string; body: string; foot?: string }): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;padding:0;background:#EFF6F5;font-family:${BODY}">
  <div style="max-width:520px;margin:0 auto;padding:32px 20px">
    <p style="margin:0 0 18px;color:#154E48;font-family:${DISPLAY};font-size:20px">Tallykin</p>
    <div style="background:#FFFFFF;border:1px solid #CBDCD9;border-radius:16px;padding:28px 24px">
      <h1 style="margin:0 0 16px;color:#123F3B;font-family:${DISPLAY};font-size:24px;font-weight:normal;line-height:1.25;text-wrap:balance">${whole(heading)}</h1>
      ${body}
    </div>
    <p style="margin:20px 0 0;color:#4F665F;font-size:14px;line-height:1.5">${foot}</p>
  </div>
</body></html>`;
}
