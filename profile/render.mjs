import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadData } from './data.mjs';
import { renderCards } from './art.mjs';
import { profileLayout } from './layout.mjs';

const root=path.dirname(fileURLToPath(import.meta.url));
async function main() {
  const cfg=JSON.parse(await fs.readFile(path.join(root,'config.json'),'utf8'));
  const data=await loadData(cfg.username);
  const dir=path.join(root,'cards');
  await fs.mkdir(dir,{recursive:true});
  for(const theme of ['dark','light']) {
    const cards=await renderCards(cfg,data,theme);
    for(const [name,svg] of Object.entries(cards)) {
      await fs.writeFile(path.join(dir,name+(theme==='light'?'-light':'')+'.svg'),svg+'\n');
    }
  }
  // Replace the old combined links card with individual linked cards.
  for(const name of ['links.svg','links-light.svg']) await fs.rm(path.join(dir,name),{force:true});
  await fs.writeFile(path.join(root,'../README.md'),profileLayout(cfg));
  console.log('Rendered light and dark cards using '+data.source+' data.');
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
