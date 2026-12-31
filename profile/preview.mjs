import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { profileLayout } from './layout.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const cfg=JSON.parse(await fs.readFile(path.join(root,'profile/config.json'),'utf8'));
const panel=theme=>'<section class="'+theme+'" id="'+theme+'"><h2>'+theme+' mode</h2><article>'+profileLayout(cfg,theme)+'</article></section>';
const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
  '<title>Profile card preview</title><style>'+
  '*{box-sizing:border-box}body{margin:0;background:#e9ebee;color:#24292f;font:15px system-ui,sans-serif}'+
  'header{padding:20px 24px;position:sticky;top:0;background:#e9ebee;z-index:2;border-bottom:1px solid #ccd1d7}'+
  'h1{font-size:20px;margin:0 0 5px}header p{margin:0 0 10px}nav a{margin-right:18px;color:#0969da}'+
  'main{display:flex;flex-direction:column;align-items:center;gap:28px;padding:20px 12px 40px}'+
  'section{width:min(896px,100%);padding:24px;border-radius:10px;scroll-margin-top:130px}'+
  '.light{background:#fff;color:#24292f}.dark{background:#0d1117;color:#f0f6fc}'+
  'h2{font-size:16px;margin:0 0 14px;text-transform:capitalize}article{line-height:1.5}'+
  'article img{vertical-align:middle;max-width:100%;height:auto}article p{margin:8px 0}'+
  'article>a,article>picture,article>img{display:block;margin-bottom:8px}'+
  '</style></head><body><header><h1>GitHub profile preview</h1><p>GitHub-style README width · 896 px maximum</p>'+
  '<nav><a href="#light">Light</a><a href="#dark">Dark</a></nav></header><main>'+panel('light')+panel('dark')+'</main></body></html>';
const server=http.createServer(async (req,res)=>{
  try {
    const url=new URL(req.url,'http://127.0.0.1');
    if(url.pathname==='/') {res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html);return;}
    if(!/^\/profile\/cards\/v2\/[a-z0-9-]+\.svg$/.test(url.pathname)) {res.writeHead(404);res.end();return;}
    const contents=await fs.readFile(path.join(root,url.pathname.slice(1)));
    res.writeHead(200,{'Content-Type':'image/svg+xml','Cache-Control':'no-cache'});res.end(contents);
  } catch {res.writeHead(404);res.end();}
});
const port=Number(process.env.PORT||4173);
server.listen(port,'127.0.0.1',()=>console.log('Preview: http://127.0.0.1:'+port));
