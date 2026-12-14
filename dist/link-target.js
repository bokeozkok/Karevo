'use strict';
((root) => {
  // Bare text is a link only when it starts with a complete domain and optional URL parts.
  const bareDomain = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})(?::\d{1,5})?(?:[/?#].*)?$/i;
  function websiteTarget(value) {
    if (typeof value !== 'string') return null;
    const text = value.trim();
    if (!text || /[\s\u0000-\u001f\u007f\\]/u.test(text)) return null;
    const hasScheme = /^https?:\/\/[^/]/i.test(text);
    if (!hasScheme && !bareDomain.test(text)) return null;
    try {
      const target = new URL(hasScheme ? text : 'https://' + text);
      if (!['https:', 'http:'].includes(target.protocol) || !target.hostname || target.username || target.password) return null;
      return target.href;
    } catch {
      return null;
    }
  }
  if (typeof module === 'object' && module.exports) module.exports = websiteTarget;
  else root.signalWebsiteTarget = websiteTarget;
})(globalThis);
