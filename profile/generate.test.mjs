import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseCalendar, summarizeCalendar, render } from './generate.mjs';

test('calendar parser reads exact counts and rejects incomplete graphs', () => {
  // Synthetic cells are test fixtures only.
  const cells = Array.from({ length: 365 }, (_, i) => {
    const date = new Date(Date.UTC(2025, 0, i + 1)).toISOString().slice(0, 10);
    const active = i === 4;
    return '<td data-date="' + date + '" data-level="' + (active ? 2 : 0) + '"></td>' +
      '<tool-tip>' + (active ? '3 contributions on January 5th.' : 'No contributions on a day.') + '</tool-tip>';
  }).join('');
  const days = parseCalendar(cells);
  assert.equal(days.length, 365);
  assert.deepEqual(days[4], { date: '2025-01-05', count: 3, level: 2 });
  assert.throws(() => parseCalendar(cells.slice(0, 100)), /calendar size/);
  assert.throws(() => parseCalendar(cells.replace('2025-01-05', '2026-01-05')), /missing day/);
});

test('streaks use consecutive days and allow an unfinished current day', () => {
  const days = [1, 2, 0, 1, 1, 0].map((count, i) => ({
    date: '2025-01-0' + (i + 1), count, level: count ? 1 : 0
  }));
  assert.deepEqual(summarizeCalendar(days, '2025-01-06'), {
    contributions: 5, activeDays: 4, current: 2, longest: 2
  });
  assert.equal(summarizeCalendar(days, '2025-01-07').current, 0);
});

test('cards embed the portrait and escape profile text', () => {
  const cfg = {
    name: 'A & B', role: 'Student', location: 'City', username: 'test',
    tagline: 'Hello', about: ['A < B'], stack: ['C++'],
    projects: [{ name: 'Example', description: 'A & B', stack: 'Python' }]
  };
  const stats = {
    calendar: [{ date: '2025-01-01', count: 2, level: 1 }],
    contributions: 2, activeDays: 1, current: 1, longest: 1,
    publicRepos: 1, publicStars: 0, languages: [{ name: 'Python', count: 1 }],
    collectedAt: '2025-01-01T00:00:00Z'
  };
  const result = render(cfg, stats, '<svg><rect width="400" height="400"/></svg>');
  assert.equal(Object.keys(result).length, 9);
  assert.match(result.header, /A &amp; B/);
  assert.match(result.header, /<svg x="28" y="55"/);
  assert.doesNotMatch(result.header, /href=/);
  assert.match(result.about, /A &lt; B/);
});

test('README image paths and profile links exist', () => {
  const readme = fs.readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  const config = JSON.parse(fs.readFileSync(new URL('./config.json', import.meta.url), 'utf8'));
  const paths = [...readme.matchAll(/(?:src|srcset)="(profile\/cards\/[^"]+)"/g)].map(m => m[1]);
  assert.equal(paths.length, 18);
  for (const file of paths) assert.ok(fs.existsSync(new URL('../' + file, import.meta.url)), file);
  for (const url of [config.github, config.linkedin, config.instagram, 'mailto:' + config.email,
    ...config.projects.map(p => p.url)]) assert.ok(readme.includes('(' + url + ')'), url);
});

test('the card workflow runs daily and invokes the generator', () => {
  const workflow = fs.readFileSync(new URL('../.github/workflows/profile-cards.yml', import.meta.url), 'utf8');
  assert.match(workflow, /schedule:\s*\r?\n\s*-\s*cron:\s*'17 0 \* \* \*'/);
  assert.match(workflow, /run:\s*node profile\/generate\.mjs/);
});
