import assert from 'node:assert/strict';
import test from 'node:test';
import { bestAddress, compareAddress, emailStatus, parseCsv, plan, splitStreet, toCsv } from '../skills/launify-data-cleanup/scripts/clean.mjs';

const address = (over = {}) => ({
  street: 'Národní 223/2', city: 'Praha - Nové Město', postcode: '11000', country: 'CZ',
  details: { housenumber: '223', orientationnumber: '2', street: 'Národní', city: 'Praha', district: 'Nové Město', municipality: '' },
  ...over,
});
const row = (over = {}) => ({ street: 'Národní 223/2', city: 'Praha', zip: '110 00', country: 'CZ', email: '', phone: '', companyId: '', ...over });

test('CSV keeps quotes, delimiters, line breaks and leading zeros', () => {
  const { delimiter, rows } = parseCsv('﻿name;note;id\r\n"Novák; Jan";"says ""hi""\nthere";07204591\r\n');
  assert.equal(delimiter, ';');
  assert.deepEqual(rows[1], ['Novák; Jan', 'says "hi"\nthere', '07204591']);
  assert.deepEqual(parseCsv(toCsv(rows, delimiter)).rows, rows);
});

test('splits the street from its numbers', () => {
  assert.deepEqual(splitStreet('Národní 223/2'), { name: 'narodni', numbers: ['223', '2'] });
  assert.deepEqual(splitStreet('17. listopadu 5a'), { name: '17 listopadu', numbers: ['5a'] });
  assert.deepEqual(splitStreet('Hlavní'), { name: 'hlavni', numbers: [] });
});

test('verified: same street, number, postcode and city', () => {
  assert.equal(compareAddress(row(), address()), 'verified');
  assert.equal(compareAddress(row({ street: 'narodni 2' }), address()), 'verified');
});

test('corrected: wrong postcode, or a typo in the street', () => {
  assert.equal(compareAddress(row({ zip: '12000' }), address()), 'corrected');
  assert.equal(compareAddress(row({ street: 'Národnní 223' }), address()), 'corrected');
});

test('review: different number, street or town', () => {
  assert.equal(compareAddress(row({ street: 'Národní 99' }), address()), 'review');
  assert.equal(compareAddress(row({ street: 'Národní' }), address()), 'review');
  assert.equal(compareAddress(row({ street: 'Dlouhá 2' }), address()), 'review');
  assert.equal(compareAddress(row({ city: 'Brno', zip: '60200' }), address()), 'review');
});

test('picks the best candidate, not the first one', () => {
  const best = bestAddress(row(), [address({ postcode: '73601', city: 'Havířov', details: { housenumber: '223', street: 'Národní', city: 'Havířov' } }), address()]);
  assert.equal(best.status, 'verified');
  assert.equal(best.candidate.postcode, '11000');
  assert.equal(bestAddress(row(), []), null);
});

test('unknown mailbox is uncertain, not invalid', () => {
  assert.equal(emailStatus({ valid: true, checks: { mailboxExists: null } }), 'uncertain');
  assert.equal(emailStatus({ valid: true, checks: { mailboxExists: true } }), 'valid');
  assert.equal(emailStatus({ valid: false, checks: { mailboxExists: false } }), 'invalid');
  assert.equal(emailStatus({ valid: true, checks: {}, suggestion: { full: 'a@gmail.com' } }), 'typo');
});

test('plans only useful requests and restores leading zeros', () => {
  assert.deepEqual(Object.keys(plan(row({ country: '' }))), []);
  assert.equal(plan(row({ companyId: '7204591' })).company.params.identificationNumber, '07204591');
  assert.equal(plan(row({ companyId: 'abc' })).company, undefined);
});
