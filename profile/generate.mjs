import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const cards = path.join(root, 'cards');
const colors = ['#161b22', '#0e4429', '#006d32', '#26a641', '#39d353'];
const escapeXml = value => String(value ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);

// GitHub's public contribution graph includes a tooltip with the exact count
// for each dated cell. Fail if its format changes instead of inventing values.
export function parseCalendar(html) {
  const cells = /<td\b([^>]*\bdata-date="(\d{4}-\d{2}-\d{2})"[^>]*)><\/td>\s*<tool-tip\b[^>]*>([^<]*)<\/tool-tip>/g;
  const days = new Map();
  for (const match of html.matchAll(cells)) {
    const level = match[1].match(/\bdata-level="([0-4])"/);
    const count = match[3].trim().match(/^([\d,]+) contributions? on /);
    const none = /^No contributions on /.test(match[3].trim());
    if (!level || (!count && !none)) throw new Error('Unrecognized contribution cell');
    days.set(match[2], {
      date: match[2],
      count: count ? Number(count[1].replaceAll(',', '')) : 0,
      level: Number(level[1])
    });
  }
  const result = [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
  if (result.length < 350 || result.length > 380) {
    throw new Error('Unexpected GitHub calendar size: ' + result.length);
  }
  for (let i = 1; i < result.length; i++) {
    const previous = Date.parse(result[i - 1].date + 'T00:00:00Z');
    const current = Date.parse(result[i].date + 'T00:00:00Z');
    if (current - previous !== 86400000) throw new Error('GitHub calendar has a missing day');
  }
  return result;
}

export function summarizeCalendar(days, today) {
  const elapsed = days.filter(day => day.date <= today);
  let longest = 0, run = 0;
  for (const day of elapsed) {
    run = day.count > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  let i = elapsed.length - 1;
  // A day with no activity yet does not break a streak until it has ended.
  if (elapsed[i]?.date === today && elapsed[i].count === 0) i--;
  let current = 0;
  while (i >= 0 && elapsed[i].count > 0) { current++; i--; }
  return {
    contributions: elapsed.reduce((sum, day) => sum + day.count, 0),
    activeDays: elapsed.filter(day => day.count > 0).length,
    current, longest
  };
}

async function get(url, format) {
  const response = await fetch(url, {
    headers: { 'User-Agent': 'jeevanhs9-profile-cards', Accept: format === 'json' ? 'application/vnd.github+json' : 'text/html' },
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw new Error('GitHub returned HTTP ' + response.status + ' for ' + url);
  return format === 'json' ? response.json() : response.text();
}

async function collect(username) {
  const encoded = encodeURIComponent(username);
  const repos = [];
  for (let page = 1; ; page++) {
    const batch = await get('https://api.github.com/users/' + encoded + '/repos?type=owner&per_page=100&page=' + page, 'json');
    if (!Array.isArray(batch)) throw new Error('Unexpected repository response');
    repos.push(...batch);
    if (batch.length < 100) break;
  }
  const html = await get('https://github.com/users/' + encoded + '/contributions', 'html');
  const calendar = parseCalendar(html);
  const collectedAt = new Date().toISOString();
  const summary = summarizeCalendar(calendar, collectedAt.slice(0, 10));
  const counts = new Map();
  for (const repo of repos) {
    if (repo.language) counts.set(repo.language, (counts.get(repo.language) || 0) + 1);
  }
  const languages = [...counts].map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  return {
    schemaVersion: 2, username, collectedAt,
    publicRepos: repos.length,
    publicStars: repos.reduce((sum, repo) => sum + repo.stargazers_count, 0),
    ...summary, languages, calendar
  };
}

function text(x, y, value, size = 12, cls = 'white', extra = '') {
  return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" class="' + cls + '" ' + extra + '>' + escapeXml(value) + '</text>';
}
function box(x, y, w, h, fill, radius = 5, stroke = 'none') {
  return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + radius + '" fill="' + fill + '" stroke="' + stroke + '"/>';
}
function shell(title, height, body) {
  return '<svg xmlns="http://www.w3.org/2000/svg" width="560" height="' + height + '" viewBox="0 0 560 ' + height + '">' +
    '<title>' + escapeXml(title) + '</title><style>' +
    'text{font-family:ui-monospace,SFMono-Regular,Consolas,monospace}.muted{fill:#8b949e}.white{fill:#f0f6fc}.green{fill:#39d353}' +
    '</style>' + box(0.5, 0.5, 559, height - 1, '#0d1117', 16, '#30363d') + body + '</svg>';
}
function label(number, name) { return text(26, 34, 'PROFILE / ' + number + ' — ' + name, 11, 'muted'); }
function wrap(value, limit) {
  const lines = [];
  for (const word of String(value).split(/\s+/)) {
    if (!lines.length || (lines.at(-1) + ' ' + word).length > limit) lines.push(word);
    else lines[lines.length - 1] += ' ' + word;
  }
  return lines;
}
function weekStart(date) {
  const d = new Date(date + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() - d.getUTCDay());
  return d.getTime();
}
function grid(days, x, y, columns, dx, dy, size) {
  if (!days.length) return '';
  const end = weekStart(days.at(-1).date);
  const start = end - (columns - 1) * 7 * 86400000;
  let body = '';
  for (const day of days) {
    const date = new Date(day.date + 'T00:00:00Z');
    const col = Math.round((weekStart(day.date) - start) / (7 * 86400000));
    if (col < 0 || col >= columns) continue;
    const level = Math.max(0, Math.min(4, day.level));
    body += '<g><title>' + escapeXml(day.date + ': ' + day.count + ' contributions') + '</title>' +
      box((x + col * dx).toFixed(2), (y + date.getUTCDay() * dy).toFixed(2), size, size, colors[level], 1.5) + '</g>';
  }
  return body;
}
function light(svg) {
  const palette = {
    '#0d1117': '#ffffff', '#161b22': '#eaeef2', '#30363d': '#d0d7de',
    '#f0f6fc': '#24292f', '#8b949e': '#57606a', '#39d353': '#1a7f37',
    '#26a641': '#2da44e', '#006d32': '#3fb950', '#0e4429': '#9be9a8'
  };
  return Object.entries(palette).reduce((result, [from, to]) => result.replaceAll(from, to), svg);
}

export function render(cfg, stats, avatar) {
  const result = {};
  const calendar = stats.calendar;
  const innerAvatar = avatar.match(/<svg\b[^>]*>([\s\S]*?)<\/svg>/)?.[1];
  if (!innerAvatar) throw new Error('Avatar must be an SVG');
  // Inline the portrait. External images inside an SVG are not reliably loaded
  // when GitHub displays that SVG as an image.
  let body = label('001', 'IDENTITY') +
    '<svg x="28" y="55" width="168" height="168" viewBox="0 0 400 400">' + innerAvatar + '</svg>' +
    text(224, 101, cfg.name, 30) + text(226, 129, cfg.role, 11, 'green') +
    text(226, 155, cfg.location + ' · @' + cfg.username, 11, 'muted');
  wrap(cfg.tagline, 42).forEach((line, i) => { body += text(226, 183 + i * 15, line, 11); });
  body += grid(calendar, 226, 216, 24, 12.5, 12, 9);
  body += text(28, 258, 'CONTRIBUTION', 10, 'muted') + text(28, 275, 'SQUARE PROFILE', 10, 'green');
  result.header = shell('Jeevan H S profile', 320, body);

  body = label('002', 'ABOUT');
  let y = 65;
  cfg.about.forEach((line, i) => {
    body += box(28, y - 9, 9, 9, colors[3], 2) + text(48, y, 'commit ' + String(i + 1).padStart(3, '0'), 11, 'green');
    y += 22;
    wrap(line, 63).forEach(part => { body += text(48, y, part, 12); y += 17; });
    y += 18;
  });
  result.about = shell('About Jeevan', y + 5, body);

  body = label('003', 'TOOLCHAIN');
  cfg.stack.forEach((item, i) => {
    const x = 26 + (i % 4) * 132, y = 58 + Math.floor(i / 4) * 68;
    body += box(x, y, 120, 54, '#161b22', 8, '#30363d') + text(x + 10, y + 26, item, 12) +
      box(x + 10, y + 38, 24, 3, colors[1 + i % 4], 1);
  });
  result.stack = shell('Technology stack', 66 + Math.ceil(cfg.stack.length / 4) * 68, body);

  body = label('004', 'GITHUB METRICS');
  [['CONTRIBUTIONS', stats.contributions], ['PUBLIC REPOS', stats.publicRepos],
    ['PUBLIC STARS', stats.publicStars], ['ACTIVE DAYS', stats.activeDays]].forEach(([name, value], i) => {
    const x = 26 + i * 128;
    body += box(x, 60, 120, 85, '#161b22', 8, '#30363d') + text(x + 12, 98, value, 24, 'green') +
      text(x + 12, 124, name, 9, 'muted');
  });
  body += text(26, 174, 'GitHub profile activity · snapshot ' + stats.collectedAt.slice(0, 10) + ' UTC', 10, 'muted');
  result.stats = shell('GitHub profile metrics', 195, body);

  body = label('005', 'PRIMARY LANGUAGES');
  const total = stats.languages.reduce((sum, item) => sum + item.count, 0);
  let langs = stats.languages.slice(0, 5);
  const remainder = total - langs.reduce((sum, item) => sum + item.count, 0);
  if (remainder) langs = [...langs, { name: 'Other', count: remainder }];
  if (!total) body += text(26, 80, 'No primary language reported for public repositories.', 11, 'muted');
  let offset = 26;
  langs.forEach((item, i) => {
    const width = 508 * item.count / total;
    body += box(offset, 56, width, 12, colors[1 + i % 4], 0);
    offset += width;
    const y = 96 + i * 23;
    body += box(28, y - 9, 9, 9, colors[1 + i % 4], 2) + text(48, y, item.name, 12) +
      text(530, y, item.count + ' repos', 11, 'green', 'text-anchor="end"');
  });
  body += text(26, 96 + langs.length * 23 + 12, 'Public repositories with a reported primary language', 10, 'muted');
  result.languages = shell('Primary languages by repository', 126 + langs.length * 23, body);

  body = label('006', 'CONTRIBUTION YEAR') +
    text(26, 60, stats.contributions + ' contributions · ' + stats.current + ' day current streak · ' + stats.longest + ' day best', 11);
  body += grid(calendar, 26, 80, 53, 9.55, 14, 7.5);
  body += text(26, 205, 'GitHub contribution calendar · ' + calendar[0].date + ' to ' + calendar.at(-1).date, 10, 'muted');
  result.streak = shell('GitHub contribution calendar', 224, body);

  body = label('007', 'SELECTED BUILDS');
  cfg.projects.forEach((project, i) => {
    const x = 26 + (i % 2) * 258, y = 56 + Math.floor(i / 2) * 100;
    body += box(x, y, 242, 88, '#161b22', 8, '#30363d') + text(x + 12, y + 22, project.name, 12, 'green');
    wrap(project.description, 34).slice(0, 2).forEach((line, j) => { body += text(x + 12, y + 40 + j * 13, line, 10); });
    body += text(x + 12, y + 76, project.stack, 9, 'muted');
  });
  result.projects = shell('Featured projects', 66 + Math.ceil(cfg.projects.length / 2) * 100, body);
  body = label('008', 'FIND ME HERE');
  ['GITHUB', 'LINKEDIN', 'INSTAGRAM', 'EMAIL'].forEach((name, i) => {
    const x = 26 + i * 132;
    body += box(x, 62, 120, 48, '#161b22', 8, '#30363d') + text(x + 60, 91, name, 11, 'green', 'text-anchor="middle"');
  });
  result.links = shell('Social links', 132, body);
  body = text(26, 42, '$ profile --refresh', 12, 'green');
  for (let i = 0; i < 36; i++) body += box(26 + i * 14, 60, 9, 9, colors[1 + i % 4], 2);
  body += text(26, 104, 'Built with curiosity · Jeevan H S', 12);
  result.footer = shell('Profile footer', 130, body);
  return result;
}

async function main() {
  const cfg = JSON.parse(fs.readFileSync(path.join(root, 'config.json'), 'utf8'));
  const statsPath = path.join(root, 'stats.json');
  const cached = process.argv.includes('--cached');
  const stats = cached ? JSON.parse(fs.readFileSync(statsPath, 'utf8')) : await collect(cfg.username);
  if (stats.schemaVersion !== 2 || stats.username !== cfg.username || !stats.calendar?.length) {
    throw new Error('No valid profile snapshot. Run without --cached to collect one.');
  }
  const avatar = fs.readFileSync(path.join(root, 'avatar.svg'), 'utf8');
  const rendered = render(cfg, stats, avatar);
  fs.mkdirSync(cards, { recursive: true });
  if (!cached) fs.writeFileSync(statsPath, JSON.stringify(stats, null, 2) + '\n');
  for (const [name, svg] of Object.entries(rendered)) {
    fs.writeFileSync(path.join(cards, name + '.svg'), svg + '\n');
    fs.writeFileSync(path.join(cards, name + '-light.svg'), light(svg) + '\n');
  }
  console.log('Generated ' + Object.keys(rendered).length * 2 + ' SVG cards from ' + stats.collectedAt);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
