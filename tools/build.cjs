'use strict';
const fs=require('node:fs');
const path=require('node:path');
const esbuild=require('esbuild');
const root=path.join(__dirname,'..');
process.chdir(root);
const read=f=>fs.readFileSync(f,'utf8');
const notices=['LICENSE','licenses/three.txt','licenses/Salmon-Run.txt',
  'licenses/quickjs-emscripten-core.txt','licenses/quickjs-ffi-types.txt',
  'licenses/quickjs-singlefile-cjs-release-sync.txt','licenses/esbuild.txt'];
const legal=notices.map(f=>f+'\n'+read(f)).join('\n\n');
const js=(file,opts={})=>esbuild.buildSync({
  absWorkingDir:root,entryPoints:[file],platform:'browser',target:'chrome112',
  bundle:true,write:false,charset:'utf8',minify:true,legalComments:'inline',
  nodePaths:(process.env.NODE_PATH||'').split(path.delimiter).filter(Boolean),...opts
}).outputFiles[0].text;
// Functions copied into QuickJS via toString() require their own local names.
const worker=js('app/worker.js',{external:['fs'],minifyIdentifiers:false});
const cli=js('tools/trial.cjs',{platform:'node',target:'node20',minifyIdentifiers:false});
const web='window.SODA_WORKER='+JSON.stringify(worker)+';\nwindow.SODA_LEGAL='+JSON.stringify(legal)+';\n'+js('app/main.js');
const html=read('app/index.html').replace('/*STYLE*/',()=>read('app/style.css'))
  .replace('/*SCRIPT*/',()=>web.replace(/<\/script/gi,'<\\/script'));
fs.writeFileSync('双击开跑.html',html);
fs.writeFileSync('试跑.cjs','/*\n'+legal.replace(/\*\//g,'* /')+'\n*/\n'+cli);
console.log('已构建双击开跑.html 和试跑.cjs，网页 '+(Buffer.byteLength(html)/1048576).toFixed(2)+' MiB');
