import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const query = 'query Profile($login:String!, $cursor:String) {' +
  ' user(login:$login) { login followers { totalCount }' +
  ' contributionsCollection { totalCommitContributions totalPullRequestContributions' +
  ' totalIssueContributions contributionCalendar { totalContributions weeks {' +
  ' contributionDays { date contributionCount contributionLevel } } } }' +
  ' repositories(first:100, after:$cursor, ownerAffiliations:[OWNER], privacy:PUBLIC) {' +
  ' pageInfo { hasNextPage endCursor } nodes { name stargazerCount' +
  ' languages(first:100, orderBy:{field:SIZE,direction:DESC}) {' +
  ' pageInfo { hasNextPage } edges { size node { name color } } } } } } }';

export function aggregate(user, repositories) {
  const collection = user.contributionsCollection;
  const calendar = collection.contributionCalendar.weeks.flatMap(w => w.contributionDays)
    .map(d => ({ date: d.date, count: d.contributionCount,
      level: ['NONE','FIRST_QUARTILE','SECOND_QUARTILE','THIRD_QUARTILE','FOURTH_QUARTILE'].indexOf(d.contributionLevel) }))
    .sort((a, b) => a.date.localeCompare(b.date));
  const languages = new Map();
  for (const repo of repositories) {
    if (repo.languages.pageInfo.hasNextPage) throw new Error('A repository has more than 100 languages.');
    for (const edge of repo.languages.edges) {
      const entry = languages.get(edge.node.name) || { name: edge.node.name, color: edge.node.color, size: 0 };
      entry.size += edge.size;
      languages.set(entry.name, entry);
    }
  }
  return {
    schemaVersion: 1, username: user.login, collectedAt: new Date().toISOString(),
    commits: collection.totalCommitContributions,
    pullRequests: collection.totalPullRequestContributions,
    issues: collection.totalIssueContributions,
    contributions: collection.contributionCalendar.totalContributions,
    followers: user.followers.totalCount, repos: repositories.length,
    stars: repositories.reduce((sum, r) => sum + r.stargazerCount, 0),
    languages: [...languages.values()].sort((a, b) => b.size - a.size || a.name.localeCompare(b.name)),
    calendar
  };
}

export async function fetchProfile(login, token, fetcher = fetch) {
  let cursor = null, user;
  const repositories = [];
  do {
    const response = await fetcher('https://api.github.com/graphql', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', 'User-Agent': 'contribution-profile' },
      body: JSON.stringify({ query, variables: { login, cursor } }),
      signal: AbortSignal.timeout(30000)
    });
    if (!response.ok) throw new Error('GitHub GraphQL returned HTTP ' + response.status);
    const result = await response.json();
    if (result.errors?.length) throw new Error('GitHub GraphQL: ' + result.errors.map(e => e.message).join('; '));
    user = result.data?.user;
    if (!user) throw new Error('GitHub user not found.');
    repositories.push(...user.repositories.nodes);
    const page = user.repositories.pageInfo;
    cursor = page.hasNextPage ? page.endCursor : null;
    if (page.hasNextPage && !cursor) throw new Error('Missing repository page cursor.');
  } while (cursor);
  return aggregate(user, repositories);
}

async function main() {
  if (!process.env.GITHUB_TOKEN) {
    console.log('No GITHUB_TOKEN set. Skipping fetch; rendering can use the saved snapshot or sample data.');
    return;
  }
  const config = JSON.parse(await fs.readFile(path.join(root, 'config.json'), 'utf8'));
  const data = await fetchProfile(config.username, process.env.GITHUB_TOKEN);
  const dir = path.join(root, 'data');
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, 'github.json.tmp'), JSON.stringify(data, null, 2) + '\n');
  await fs.rename(path.join(dir, 'github.json.tmp'), path.join(dir, 'github.json'));
  console.log('Saved public profile data to profile/data/github.json.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
