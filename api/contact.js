export const config = { runtime: "edge" };

import { cleanHeaderText, cleanText, isValidEmail, jsonResponse, normalizeEmail, parseRequestBody } from "./_security.js";
import { checkRateLimit } from "./_ratelimit.js";
import { logSiteEvent } from "./_site-events.js";

const WEB3FORMS_URL = "https://api.web3forms.com/submit";

function acceptsHtml(request) {
  return (request.headers.get("accept") || "").includes("text/html");
}

function redirectResponse(location) {
  return new Response(null, {
    status: 303,
    headers: { location, "cache-control": "no-store" },
  });
}

function htmlErrorResponse(status, message) {
  const safeMessage = message.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[char]));
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Contact | From Little Onward</title></head><body><main><h1>Your message didn’t go through</h1><p>${safeMessage}</p><p><a href="/contact/">Back to contact</a></p></main></body></html>`,
    { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } },
  );
}

function errorResponse(request, status, message) {
  if (acceptsHtml(request)) return htmlErrorResponse(status, message);
  return jsonResponse(status, { error: message });
}

export default async function handler(request) {
  if (request.method !== "POST") {
    return jsonResponse(405, { error: "Use POST to send a contact message." });
  }

  const rl = checkRateLimit(request, { key: "contact", limit: 5, windowMs: 10 * 60 * 1000 });
  if (rl.limited) return errorResponse(request, 429, "Too many requests. Please wait a moment and try again.");

  const accessKey = process.env.WEB3FORMS_ACCESS_KEY;
  if (!accessKey) {
    return errorResponse(request, 503, "Your message didn’t go through. Please try again in a few minutes.");
  }

  let payload;
  try {
    payload = await parseRequestBody(request);
  } catch (error) {
    return errorResponse(request, error.status || 400, error.message);
  }

  // Without JavaScript the browser lands back on the form's own page, where
  // #sent shows the confirmation (the waitlist's /thank-you is not a reply to a message).
  const sentPage = payload.topic === "programs" ? "/programs/#sent" : "/contact/#sent";

  if (payload.botcheck || payload["bot-field"]) {
    return acceptsHtml(request) ? redirectResponse(sentPage) : jsonResponse(200, { ok: true });
  }

  const email = normalizeEmail(payload.email);
  if (!isValidEmail(email)) {
    return errorResponse(request, 400, "Please enter a valid email address.");
  }

  const message = cleanText(payload.message, 2000);
  if (!message) {
    return errorResponse(request, 400, "Please enter a message.");
  }

  // The /programs form marks itself so organization inquiries stand out.
  const isProgram = payload.topic === "programs";
  const organization = cleanHeaderText(payload.organization, 200);

  const submission = {
    access_key: accessKey,
    subject: isProgram ? "Program inquiry, From Little Onward" : "Contact Request, From Little Onward",
    // Header-bound (sender name): no CR/LF or other control characters.
    name: cleanHeaderText(payload.name, 100),
    email,
    message,
    from_name: "From Little Onward Contact Form",
  };
  if (organization) submission.organization = organization;

  let upstreamResponse;
  try {
    upstreamResponse = await fetch(WEB3FORMS_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(submission),
    });
  } catch (_) {
    return errorResponse(request, 502, "Your message didn’t go through. Please try again in a few minutes.");
  }

  if (!upstreamResponse.ok) {
    return errorResponse(request, 502, "Your message didn’t go through. Please try again in a few minutes.");
  }

  // Awaited for the same reason as the waitlist's Kit call: an Edge function
  // can stop once its response is returned. Never fails the request.
  await logSiteEvent(isProgram ? "program_inquiry" : "contact", isProgram ? "Program inquiry" : "Contact form");

  if (acceptsHtml(request)) return redirectResponse(sentPage);
  return jsonResponse(200, { ok: true });
}
