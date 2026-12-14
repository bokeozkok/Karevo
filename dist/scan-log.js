'use strict';
((root) => {
  const STORAGE_KEY = 'signal-studio:scan-history:v1';
  const MAX_VALUE_LENGTH = 8192;
  const MAX_STORAGE_LENGTH = 3_000_000;
  const idPattern = /^[A-Za-z0-9_-]{1,80}$/;
  const kindPattern = /^[A-Za-z0-9_-]{1,40}$/;
  let nextId = 0;

  const cappedLimit = (n, fallback) => Number.isSafeInteger(n) && n > 0 ? Math.min(n, 500) : fallback;
  function copy(entry) { return {...entry}; }
  function normalize(result) {
    if (!result || typeof result.kind !== 'string' || !kindPattern.test(result.kind)) return null;
    if (typeof result.value !== 'string' || !result.value.length || result.value.length > MAX_VALUE_LENGTH) return null;
    return {kind: result.kind.toUpperCase(), value: result.value};
  }
  function isoTime(value) {
    const stamp = new Date(value);
    return Number.isFinite(stamp.getTime()) ? stamp.toISOString() : null;
  }
  function newEntry(result, time) {
    const scannedAt = isoTime(time);
    if (!scannedAt) return null;
    const id = typeof root.crypto?.randomUUID === 'function'
      ? root.crypto.randomUUID()
      : Date.now().toString(36) + '-' + (++nextId).toString(36) + '-' + Math.random().toString(36).slice(2);
    return {id, ...result, scannedAt};
  }

  function createHistory({storage, canPersist = () => false, maxEntries = 200, key = STORAGE_KEY} = {}) {
    const limit = cappedLimit(maxEntries, 200);
    let enabled = false;
    let entries = [];
    function allowed(result) {
      try { return canPersist(copy(result)) === true; } catch { return false; }
    }
    function persist() {
      try {
        if (typeof storage?.setItem !== 'function') return false;
        storage.setItem(key, JSON.stringify({enabled, entries}));
        return true;
      } catch { return false; }
    }
    try {
      const serialized = storage?.getItem(key);
      const parsed = typeof serialized === 'string' && serialized.length <= MAX_STORAGE_LENGTH ? JSON.parse(serialized) : null;
      if (parsed && typeof parsed === 'object') {
        enabled = parsed.enabled === true;
        if (Array.isArray(parsed.entries)) {
          const ids = new Set();
          for (const entry of parsed.entries) {
            const result = normalize(entry);
            if (!result || typeof entry.id !== 'string' || !idPattern.test(entry.id) || ids.has(entry.id)
                || typeof entry.scannedAt !== 'string' || !allowed(result)) continue;
            const scannedAt = isoTime(entry.scannedAt);
            if (!scannedAt) continue;
            ids.add(entry.id);
            entries.push({id: entry.id, ...result, scannedAt});
            if (entries.length >= limit) break;
          }
          if (entries.length !== parsed.entries.length) persist();
        }
      } else if (typeof serialized === 'string' && serialized.length > MAX_STORAGE_LENGTH) {
        persist();
      }
    } catch { /* bad/missing/blocked storage must not prevent scanning */ }
    return {
      isEnabled: () => enabled,
      setEnabled(value) {
        enabled = value === true;
        return persist();
      },
      add(raw, time = Date.now()) {
        const result = normalize(raw);
        if (!result) return {status: 'invalid'};
        if (!enabled || !allowed(result)) return {status: 'skipped'};
        const entry = newEntry(result, time);
        if (!entry) return {status: 'invalid'};
        entries.unshift(entry);
        if (entries.length > limit) entries.length = limit;
        return {status: 'added', entry: copy(entry), persisted: persist()};
      },
      list: () => entries.map(copy),
      remove(id) {
        entries = entries.filter((entry) => entry.id !== id);
        return persist();
      },
      clear() {
        entries = [];
        return persist();
      }
    };
  }

  function createBatch({maxEntries = 250} = {}) {
    const limit = cappedLimit(maxEntries, 250);
    const entries = new Map();
    const byId = new Map();
    const getKey = ({kind, value}) => kind + '\u0000' + value;
    return {
      add(raw, time = Date.now()) {
        const result = normalize(raw);
        if (!result) return {status: 'invalid'};
        const key = getKey(result);
        if (entries.has(key)) return {status: 'duplicate', entry: copy(entries.get(key))};
        if (entries.size >= limit) return {status: 'full'};
        const entry = newEntry(result, time);
        if (!entry) return {status: 'invalid'};
        entries.set(key, entry);
        byId.set(entry.id, key);
        return {status: 'added', entry: copy(entry)};
      },
      list: () => Array.from(entries.values(), copy),
      remove(id) {
        if (!byId.has(id)) return false;
        entries.delete(byId.get(id));
        byId.delete(id);
        return true;
      },
      clear() {
        entries.clear();
        byId.clear();
      }
    };
  }

  function csvCell(value) {
    let text = String(value ?? '').replaceAll('\u0000', '\\0');
    // Disarm formulas even after opening the export in a spreadsheet that ignores
    // initial whitespace or formatting characters. Quotes alone are not enough.
    if (/^[\t\r\n]|^[\s\p{Cc}\p{Cf}]*[=+@\-＝＋－＠]/u.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  }
  function toCSV(entries) {
    const rows = ['timestamp,format,value'];
    for (const entry of entries) rows.push([entry.scannedAt, entry.kind, entry.value].map(csvCell).join(','));
    return rows.join('\r\n') + '\r\n';
  }

  const api = {createHistory, createBatch, toCSV};
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.signalScanLog = api;
})(globalThis);
