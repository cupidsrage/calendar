const { test } = require('node:test');
const assert = require('node:assert/strict');
const C = require('../public/countdown.js');

test('a kid\'s birth date comes from their birthday entry', () => {
  const darrow = { id: 1, name: 'Darrow' }, row = { id: 2, name: 'Row' };
  // Linked by kid wins over a title match, whatever order they were added in.
  assert.equal(C.birthdateFor(darrow, [
    { kid_id: null, title: "Darrow's birthday", date: '2001-01-01' },
    { kid_id: 1, title: 'Birthday!', date: '2012-03-09' }
  ]), '2012-03-09');
  // Unlinked: the title has to start with the whole name.
  assert.equal(C.birthdateFor(darrow, [{ kid_id: null, title: "darrow's birthday", date: '2012-03-09' }]), '2012-03-09');
  assert.equal(C.birthdateFor(darrow, [{ kid_id: null, title: 'Darrow', date: '2012-03-09' }]), '2012-03-09');
  assert.equal(C.birthdateFor(row, [{ kid_id: null, title: "Rowan's birthday", date: '2012-03-09' }]), null);
  assert.equal(C.birthdateFor(row, [{ kid_id: null, title: "Darrow's birthday", date: '2012-03-09' }]), null);
  assert.equal(C.birthdateFor(darrow, [{ kid_id: null, title: "Grandma's birthday", date: '1950-03-09' }]), null);
  // A birthday linked to a sibling is never borrowed, even if the title matches.
  assert.equal(C.birthdateFor(darrow, [{ kid_id: 2, title: 'Darrow and Row party', date: '2014-05-05' }]), null);
  assert.equal(C.birthdateFor(darrow, []), null);
  assert.equal(C.birthdateFor(darrow, [{ kid_id: 1, title: 'x', date: 'not a date' }]), null);
});

test('the 18th birthday date', () => {
  assert.equal(C.turns18('2012-03-09'), '2030-03-09');
  assert.equal(C.turns18('2012-02-29'), '2030-03-01');   // 2030 has no Feb 29
  assert.equal(C.turns18(null), null);
  assert.equal(C.turns18('March 9'), null);
});

test('time remaining counts down to midnight on the 18th birthday', () => {
  const at = (y, m, d, h = 0, mi = 0, s = 0) => new Date(y, m - 1, d, h, mi, s);
  assert.deepEqual(C.remaining('2012-03-09', at(2026, 12, 17, 18, 30, 15)),
    { date: '2030-03-09', state: 'counting', days: 1177, hours: 5, minutes: 29, seconds: 45 });
  // The last evening: no whole days left, just the clock.
  assert.deepEqual(C.remaining('2012-03-09', at(2030, 3, 8, 23, 59, 59)),
    { date: '2030-03-09', state: 'counting', days: 0, hours: 0, minutes: 0, seconds: 1 });
  // On the stroke of midnight a full day reads as a day, not as 24:00:00.
  assert.deepEqual(C.remaining('2012-03-09', at(2030, 3, 8)),
    { date: '2030-03-09', state: 'counting', days: 1, hours: 0, minutes: 0, seconds: 0 });
  assert.equal(C.remaining('2012-03-09', at(2030, 3, 9)).state, 'today');
  assert.equal(C.remaining('2012-03-09', at(2030, 3, 9, 23, 59)).state, 'today');
  assert.equal(C.remaining('2012-03-09', at(2030, 3, 10)).state, 'past');
  assert.equal(C.remaining(null, at(2026, 1, 1)), null);
  assert.equal(C.clock({ hours: 5, minutes: 9, seconds: 0 }), '05:09:00');
});
