import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';
import { fetchProfile } from './fetch.mjs';
import { loadData, summarize } from './data.mjs';
import { cardFileName, profileLayout } from './layout.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const cfg=JSON.parse(await fs.readFile(path.join(root,'profile/config.json'),'utf8'));

test('fetch without a token exits successfully',()=>{
  const env={...process.env};
  delete env.GITHUB_TOKEN;
  const result=spawnSync(process.execPath,['profile/fetch.mjs'],{cwd:root,env,encoding:'utf8'});
  assert.equal(result.status,0);
  assert.match(result.stdout,/No GITHUB_TOKEN/);
});

test('GraphQL pages are aggregated by byte size and contribution type',async ()=>{
  const calls=[];
  const makeUser=(nodes,hasNextPage,endCursor)=>({
    login:'example',followers:{totalCount:4},
    contributionsCollection:{totalCommitContributions:7,totalPullRequestContributions:2,totalIssueContributions:1,
      contributionCalendar:{totalContributions:10,weeks:[{contributionDays:[
        {date:'2026-01-01',contributionCount:3,contributionLevel:'FIRST_QUARTILE'}
      ]}]}},
    repositories:{nodes,pageInfo:{hasNextPage,endCursor}}
  });
  const repo=(stars,size)=>({stargazerCount:stars,languages:{pageInfo:{hasNextPage:false},
    edges:[{size,node:{name:'Python',color:'#123456'}}]}});
  const result=await fetchProfile('example','test-token',async (_,opts)=>{
    const body=JSON.parse(opts.body); calls.push(body.variables.cursor);
    const user=calls.length===1?makeUser([repo(2,30)],true,'next'):makeUser([repo(3,70)],false,null);
    return {ok:true,json:async()=>({data:{user}})};
  });
  assert.deepEqual(calls,[null,'next']);
  assert.equal(result.repos,2); assert.equal(result.stars,5);
  assert.equal(result.commits,7); assert.equal(result.pullRequests,2); assert.equal(result.issues,1);
  assert.equal(result.followers,4); assert.equal(result.languages[0].size,100);
  assert.equal(result.calendar[0].level,1);
});

test('GraphQL errors do not become sample data',async ()=>{
  await assert.rejects(fetchProfile('example','test-token',async()=>({
    ok:true,json:async()=>({errors:[{message:'Unavailable'}]})
  })),/Unavailable/);
});

test('streaks respect consecutive days and stale snapshots',()=>{
  const days=[1,2,0,1,1].map((count,i)=>({date:'2026-01-0'+(i+1),count}));
  assert.equal(summarize(days,'2026-01-05').longest,2);
  assert.equal(summarize(days,'2026-01-06').current,2);
  assert.equal(summarize(days,'2026-01-08').current,0);
});

test('layout uses linked cards and theme variants',async ()=>{
  const layout=profileLayout(cfg);
  assert.equal(layout.match(/<picture>/g).length,16);
  assert.equal(layout.match(/<a href=/g).length,8);
  assert.equal(layout.match(/width="49%"/g).length,6);
  assert.equal(layout.match(/width="23%"/g).length,4);
  assert.equal((await fs.readFile(path.join(root,'README.md'),'utf8')).replaceAll('\r\n','\n'),layout);
  const data=await loadData(cfg.username);
  if(data.source!=='graphql') assert.ok(data.sampleFields.length);
});

test('all 32 SVG cards render and contain embedded fonts and reduced-motion styles',async ()=>{
  const names=['header','about','stack','stats','languages','streak','projects','footer',
    ...cfg.projects.map((_,i)=>'project-'+(i+1)),...Object.keys(cfg.links).map(n=>'link-'+n.toLowerCase())];
  assert.equal(names.length,16);
  for(const name of names) for(const suffix of ['','-light']) {
    const svg=await fs.readFile(path.join(root,'profile/cards/v2',cardFileName(name)+suffix+'.svg'),'utf8');
    assert.match(svg,/data:font\/woff2;base64,/);
    assert.match(svg,/prefers-reduced-motion:reduce/);
    assert.doesNotMatch(svg,/<script\b|<foreignObject\b|(?:href|src)="https?:/i);
    const png=await sharp(Buffer.from(svg),{density:12}).resize({width:80}).png().toBuffer();
    assert.ok(png.length>100,name+suffix);
  }
});
