'use strict';
// Compare the default rg file list with directory entries in one selected source tree.
// Never read file contents, follow directory links, or persist an index.
const fs = require('node:fs');
const path = require('node:path');
const {spawn} = require('node:child_process');

async function inventory(root) {
  const rg = spawn('rg', ['--no-config','--files','--null','--no-follow','.'],
    {cwd:root, windowsHide:true, stdio:['ignore','pipe','inherit']});
  const done = new Promise((resolve,reject) => {
    rg.on('error',reject);
    rg.on('close',resolve);
  });
  const files = new Set();
  let pending = '';
  rg.stdout.setEncoding('utf8');
  rg.stdout.on('data', chunk=>{
    const paths = (pending + chunk).split('\0');
    pending = paths.pop();
    for (const item of paths) files.add(path.normalize(item));
  });
  const code = await done;
  if (pending || !(code === 0 || (code === 1 && !files.size)))
    throw Error('rg 文件清单不完整，请核实上方错误。');
  return files;
}

async function compare(input, showPaths) {
  const root = fs.realpathSync(input);
  if (root === path.parse(root).root || !fs.statSync(root).isDirectory())
    throw Error('请指定项目中的源码目录。');
  const files = await inventory(root);
  const total = files.size;
  const stack = [''];
  const gaps = new Map();
  const links = [], errors = [];
  let physical = 0, missed = 0;
  while (stack.length) {
    const folder = stack.pop();
    let entries;
    try { entries = fs.readdirSync(path.join(root,folder),{withFileTypes:true}); }
    catch (e) { errors.push([folder || '.',e.code]); continue; }
    for (const item of entries) {
      const relative = path.join(folder,item.name);
      if (item.name === '.git') { files.delete(relative); continue; }
      if (item.isSymbolicLink()) { links.push(relative); continue; }
      if (item.isDirectory()) { stack.push(relative); continue; }
      if (!item.isFile()) continue;
      physical++;
      if (files.delete(relative)) continue;
      missed++;
      const group = showPaths ? relative : folder || '.';
      gaps.set(group,(gaps.get(group) || 0) + 1);
    }
  }
  const status = errors.length || files.size ? 'partial' : missed || links.length ? 'review' : 'same-file-list';
  const report = {
    root, status, rgFiles:total, regularFiles:physical, missed,
    [showPaths?'missedPaths':'missedByFolder']:showPaths ? [...gaps.keys()] : Object.fromEntries(gaps),
    linksNotFollowed:links, errors, rgOnly:[...files]
  };
  console.log(JSON.stringify(report,null,2));
  if (status === 'partial') process.exitCode = 2;
}
const [input, option, ...extra] = process.argv.slice(2);
if (!input || (option && option !== '--paths') || extra.length) {
  console.error('用法：node scope.cjs <源码目录> [--paths]');
  process.exitCode = 1;
} else {
  compare(input,option === '--paths').catch(e => { console.error(e.message); process.exitCode = 2; });
}
