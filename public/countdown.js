/* Countdown to a kid's 18th birthday.
 *
 * There is no separate "date of birth" field: a kid's birth date is whatever their
 * birthday entry on the calendar says, since that entry already stores the full date
 * (year included) to show the age they are turning.
 *
 * Loaded by the browser as a plain script (window.Countdown), and by the server and the
 * tests via require().
 */
(function (root) {
  const pad = n => String(n).padStart(2, '0');
  const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
  const DAY = 86400000;

  /* Which birthday entry is this kid's? One explicitly linked to them wins. Failing
     that, one whose title starts with their name ("Darrow's birthday", "Darrow") —
     starts with, not contains, so "Darrow's friend Sam" style titles can't be mistaken
     for the kid's own. Returns 'YYYY-MM-DD' or null. */
  function birthdateFor(kid, birthdays) {
    if (!kid) return null;
    const valid = (birthdays || []).filter(b => b && DATE.test(b.date || ''));
    const linked = valid.find(b => b.kid_id != null && b.kid_id === kid.id);
    if (linked) return linked.date;
    const name = String(kid.name || '').trim().toLowerCase();
    if (!name) return null;
    const named = valid.find(b => {
      if (b.kid_id != null) return false;          // linked to a different kid
      const title = String(b.title || '').trim().toLowerCase();
      if (!title.startsWith(name)) return false;
      const next = title.charAt(name.length);
      return next === '' || !/[a-z0-9]/.test(next); // "Rowan" is not "Row"
    });
    return named ? named.date : null;
  }

  /* The day they turn 18, as 'YYYY-MM-DD'. Someone born on Feb 29 turns 18 in a year
     with no Feb 29, so theirs lands on Mar 1 — the Date constructor rolls it over. */
  function turns18(birthdate) {
    const m = DATE.exec(birthdate || '');
    if (!m) return null;
    const d = new Date(+m[1] + 18, +m[2] - 1, +m[3]);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  /* Time left until local midnight at the start of the 18th birthday.
     Counted in calendar days plus the time left today, rather than by dividing
     milliseconds, so a daylight-saving change in between can't make it read an hour off.
     Returns null without a usable birth date; otherwise
       { date, state:'counting', days, hours, minutes, seconds }
       { date, state:'today' }   on the birthday itself
       { date, state:'past' }    after it */
  function remaining(birthdate, now) {
    const date = turns18(birthdate);
    if (!date) return null;
    now = now || new Date();
    const [y, mo, d] = date.split('-').map(Number);
    const target = new Date(y, mo - 1, d);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const daysAway = Math.round((target - today) / DAY);
    if (daysAway < 0) return { date, state: 'past' };
    if (daysAway === 0) return { date, state: 'today' };
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const secs = Math.max(0, Math.ceil((tomorrow - now) / 1000));
    // Exactly on the stroke of midnight the whole of today is left: carry it into days.
    const carry = now.getTime() === today.getTime() ? 1 : 0;
    const rest = carry ? 0 : secs;
    return {
      date, state: 'counting',
      days: daysAway - 1 + carry,
      hours: Math.floor(rest / 3600),
      minutes: Math.floor(rest % 3600 / 60),
      seconds: rest % 60
    };
  }

  const clock = r => `${pad(r.hours)}:${pad(r.minutes)}:${pad(r.seconds)}`;

  const api = { birthdateFor, turns18, remaining, clock };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Countdown = api;
})(typeof window !== 'undefined' ? window : globalThis);
