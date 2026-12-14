'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createHistory, createBatch, toCSV} = require('../dist/scan-log.js');
const date = 1711900000000;
const code = (value, kind = 'QR_CODE') => ({kind, value});
const memory = () => {
  const map = new Map();
  return {map, getItem: (key) => map.get(key), setItem: (key, value) => map.set(key, value)};
};
const eligible = ({value}) => !value.startsWith('WIFI:');

test('history is off by default and only opted-in eligible records persist', () => {
  const storage = memory();
  const history = createHistory({storage, canPersist: eligible});
  assert.equal(history.isEnabled(), false);
  assert.equal(history.add(code('not stored'), date).status, 'skipped');
  assert.equal(storage.map.size, 0);
  assert.equal(history.setEnabled(true), true);
  assert.equal(history.add(code('first'), date).persisted, true);
  assert.equal(history.add(code('WIFI:S:office;P:example;;'), date).status, 'skipped');
  assert.equal(history.add(code('https://example.net'), date + 1).status, 'added');
  assert.equal(JSON.stringify([...storage.map.values()]).includes('office'), false);
  const reopened = createHistory({storage, canPersist: eligible});
  assert.equal(reopened.isEnabled(), true);
  assert.deepEqual(reopened.list().map(({value}) => value), ['https://example.net', 'first']);
  assert.equal(reopened.setEnabled(false), true);
  assert.equal(reopened.add(code('also not stored'), date).status, 'skipped');
  assert.equal(createHistory({storage, canPersist: eligible}).isEnabled(), false);
  assert.equal(createHistory({storage, canPersist: eligible}).list().length, 2);
});

test('history cap, removing one, clearing all, and copies are enforced', () => {
  const storage = memory();
  const history = createHistory({storage, maxEntries: 2, canPersist: eligible});
  history.setEnabled(true);
  history.add(code('old'), date);
  history.add(code('second'), date + 1);
  const third = history.add(code('third'), date + 2).entry;
  assert.equal(third.scannedAt, new Date(date + 2).toISOString());
  let snapshot = history.list();
  assert.deepEqual(snapshot.map(({value}) => value), ['third', 'second']);
  snapshot[0].value = 'mutation';
  assert.equal(history.list()[0].value, 'third');
  assert.equal(history.remove(third.id), true);
  assert.deepEqual(createHistory({storage, canPersist: eligible}).list().map(({value}) => value), ['second']);
  assert.equal(history.clear(), true);
  assert.deepEqual(createHistory({storage, canPersist: eligible}).list(), []);
});

test('history fails closed without permission and filters stale records on rehydration', () => {
  const storage = memory();
  const unsafeWriter = createHistory({storage, canPersist: () => true});
  unsafeWriter.setEnabled(true);
  unsafeWriter.add(code('WIFI:S:office;P:sample;;'), date);
  const history = createHistory({storage, canPersist: eligible});
  assert.equal(history.list().length, 0);
  assert.equal(JSON.stringify([...storage.map.values()]).includes('sample'), false);
  const safeDefault = createHistory({storage});
  assert.equal(safeDefault.add(code('uncategorized'), date).status, 'skipped');
  const predicateFails = createHistory({storage, canPersist: () => { throw Error('no decision'); }});
  assert.equal(predicateFails.add(code('uncategorized'), date).status, 'skipped');
});

test('blocked storage is surfaced without failing scans', () => {
  const blocked = {
    getItem() { throw Error('blocked'); },
    setItem() { throw Error('blocked'); }
  };
  const history = createHistory({storage: blocked, canPersist: eligible});
  assert.equal(history.setEnabled(true), false);
  assert.deepEqual(history.add(code('valid'), date), {
    status: 'added', entry: history.list()[0], persisted: false
  });
  assert.equal(history.clear(), false);
  assert.equal(history.list().length, 0);
});

test('batch is session-only and de-duplicates same format/value until removed', () => {
  const batch = createBatch({maxEntries: 2});
  assert.equal(batch.add({kind: 999, value: 'invalid'}).status, 'invalid');
  assert.equal(batch.add(code('a', 'qr_code'), 'bad date').status, 'invalid');
  const first = batch.add(code('a', 'qr_code'), date);
  assert.equal(first.status, 'added');
  assert.equal(first.entry.kind, 'QR_CODE');
  assert.equal(batch.add(code('a'), date + 1).status, 'duplicate');
  assert.equal(batch.add(code('a', 'CODE_39'), date + 2).status, 'added');
  assert.equal(batch.add(code('b'), date + 3).status, 'full');
  assert.equal(batch.remove(first.entry.id), true);
  assert.equal(batch.add(code('a'), date + 4).status, 'added');
  assert.equal(batch.list().length, 2);
  assert.equal(createBatch().list().length, 0);
  batch.clear();
  assert.equal(batch.list().length, 0);
});

test('CSV quotes separators, line breaks, quote characters and guards spreadsheet formulas', () => {
  const batch = createBatch();
  for (const value of ['a, "quoted"', 'ordinary\nsecond line', '=2+1', ' +SUM(1)', '\tvalue', '\u200f@cmd', '＝3', '\ufeff-3', '\u0000=2']) batch.add(code(value), date);
  const csv = toCSV(batch.list());
  assert.match(csv, /^timestamp,format,value\r\n/);
  assert.ok(csv.includes('"a, ""quoted"""\r\n'));
  assert.ok(csv.includes('"ordinary\nsecond line"\r\n'));
  for (const value of ['=2+1', ' +SUM(1)', '\tvalue', '\u200f@cmd', '＝3', '\ufeff-3']) {
    assert.ok(csv.includes('"' + "'" + value + '"\r\n'), JSON.stringify(value));
  }
  assert.ok(csv.includes('"\\0=2"\r\n'));
  assert.equal(toCSV([]), 'timestamp,format,value\r\n');
});
