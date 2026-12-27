/**
 * The visit counter reports a page's whole address, and an address here can
 * hold an age filter, a Stripe checkout id, or the code of a child's own page
 * (/app/child/<code>/plan). This tells it the page alone, with "id" where a
 * code stood, plus the campaign tags (utm_…) a link carries. If that fails,
 * nothing is reported. The browser names the page a request came from, too, so the
 * Referrer-Policy in the site's vercel.json (strict-origin) cuts that to the
 * site alone. The static site's chrome.js has the same rule, less the codes,
 * which its addresses never hold; tests/counter.test.ts holds the two together.
 */
export const COUNTER_SCRIPT =
  "window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};window.va('beforeSend',function(r){try{var u=new URL(r.url),t=new URLSearchParams();u.searchParams.forEach(function(v,k){if(k.indexOf('utm_')===0)t.append(k,v)});return Object.assign({},r,{url:u.origin+u.pathname.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/gi,'id')+(t.toString()?'?'+t:'')})}catch(e){return null}});";
