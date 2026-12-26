/**
 * The visit counter reports a page's whole address, and an address here can
 * hold an age filter or a Stripe checkout id. This tells it the page alone,
 * plus the campaign tags (utm_…) a link carries. If that fails, nothing is
 * reported. The browser names the page a request came from, too, so the
 * Referrer-Policy in the site's vercel.json (strict-origin) cuts that to the
 * site alone. Same rule as the static site's chrome.js; tests/counter.test.ts
 * holds the two together.
 */
export const COUNTER_SCRIPT =
  "window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};window.va('beforeSend',function(r){try{var u=new URL(r.url),t=new URLSearchParams();u.searchParams.forEach(function(v,k){if(k.indexOf('utm_')===0)t.append(k,v)});return Object.assign({},r,{url:u.origin+u.pathname+(t.toString()?'?'+t:'')})}catch(e){return null}});";
