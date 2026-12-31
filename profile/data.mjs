import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));

// Explicitly illustrative values, used only when a GraphQL snapshot is unavailable.
export const sampleMetrics = {
  commits: 240, pullRequests: 12, issues: 8, stars: 19, repos: 14,
  languages: [
    { name: 'Python', size: 58 }, { name: 'JavaScript', size: 26 },
    { name: 'HTML', size: 10 }, { name: 'CSS', size: 6 }
  ]
};

function sampleCalendar() {
  const today = new Date();
  const end = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  return Array.from({ length: 365 }, (_, i) => {
    const date = new Date(end - (364 - i) * 86400000).toISOString().slice(0, 10);
    const count = (i * 17 + Math.floor(i / 7) * 11) % 13;
    return { date, count: count < 5 ? 0 : count - 4, level: count < 5 ? 0 : Math.min(4, 1 + Math.floor((count - 5) / 2)) };
  });
}

export async function loadData(username) {
  try {
    const data = JSON.parse(await fs.readFile(path.join(root, 'data/github.json'), 'utf8'));
    if (data.schemaVersion !== 1 || data.username.toLowerCase() !== username.toLowerCase() || !data.calendar?.length) {
      throw new Error('The GraphQL snapshot does not match the configured user.');
    }
    return { ...data, source: 'graphql', sampleFields: [] };
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  try {
    const old = JSON.parse(await fs.readFile(path.join(root, 'stats.json'), 'utf8'));
    if (old.username.toLowerCase() === username.toLowerCase() && old.calendar?.length) {
      return { ...sampleMetrics, ...old, repos: old.publicRepos, stars: old.publicStars,
        languages: sampleMetrics.languages, source: 'legacy', sampleFields: ['commits','pullRequests','issues','languages'] };
    }
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  const calendar = sampleCalendar();
  return { ...sampleMetrics, username, calendar, contributions: calendar.reduce((n, d) => n + d.count, 0),
    source: 'sample', sampleFields: ['commits','pullRequests','issues','stars','repos','languages','calendar'] };
}

export function summarize(calendar, today = new Date().toISOString().slice(0, 10)) {
  let longest = 0, run = 0, bestEnd = -1;
  for (let i = 0; i < calendar.length; i++) {
    run = calendar[i].count > 0 ? run + 1 : 0;
    if (run > longest) { longest = run; bestEnd = i; }
  }
  let i = calendar.length - 1;
  const yesterday = new Date(Date.parse(today + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10);
  if (!calendar[i] || calendar[i].date < yesterday) i = -1;
  if (calendar[i]?.date === today && calendar[i].count === 0) i--;
  let current = 0;
  const currentEnd = i;
  while (i >= 0 && calendar[i].count > 0) { current++; i--; }
  return { longest, current, bestEnd, bestStart: bestEnd - longest + 1,
    currentEnd: current ? currentEnd : -1, currentStart: current ? currentEnd - current + 1 : -1 };
}
