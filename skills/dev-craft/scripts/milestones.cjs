'use strict';
// Local project timeline. Run from the chosen project root.
const fs = require('node:fs');
const path = require('node:path');
const title = '# 项目里程碑';
const root = fs.realpathSync(process.cwd());
const file = 'MILESTONES.md';

function locate() {
  const docs = path.join(root, 'docs');
  const hasDocs = fs.lstatSync(docs, {throwIfNoEntry:false})?.isDirectory();
  const candidates = [path.join(root, file)];
  if (hasDocs) candidates.push(path.join(docs, file));
  const existing = candidates.filter(p => fs.lstatSync(p, {throwIfNoEntry:false}));
  if (existing.length > 1) throw Error('发现多份里程碑，请按项目约定选定主记录。');
  return existing[0] || candidates.at(-1);
}

function read(target) {
  const info = fs.lstatSync(target, {throwIfNoEntry:false});
  if (!info) return '';
  if (!info.isFile() || info.nlink !== 1) throw Error('目标不是独立普通文件，请核实记录位置。');
  return fs.readFileSync(target, 'utf8');
}

function localTimestamp(date) {
  const offset = -date.getTimezoneOffset();
  const local = new Date(date.getTime() + offset * 60000);
  const hh = String(Math.floor(Math.abs(offset) / 60)).padStart(2, '0');
  const mm = String(Math.abs(offset) % 60).padStart(2, '0');
  return local.toISOString().slice(0, 16).replace('T',' ') + (offset < 0 ? ' -' : ' +') + hh + ':' + mm;
}

function append(target, input) {
  if (!input || /[\p{Cc}\p{Zl}\p{Zp}]/u.test(input)) throw Error('请提供一行项目事件。');
  const event = input.trim().replace(/ +/g,' ');
  if (!event) throw Error('事件为空。');
  if (path.parse(root).root === root) throw Error('请进入项目目录。');
  const lock = target + '.pending';
  const fd = fs.openSync(lock, 'wx', 0o600);
  try {
    const current = read(target);
    if (current && current.replace(/^\uFEFF/, '').split(/\r?\n/)[0] !== title)
      throw Error('已有自定义记录，请按原格式维护。');
    const last = current.trimEnd().split(/\r?\n/).at(-1);
    if (last?.replace(/^- \d{4}-\d\d-\d\d \d\d:\d\d [+-]\d\d:\d\d · /,'') === event) {
      console.log('已存在相同的最新事件。');
      return;
    }
    const eol = current.includes('\r\n') ? '\r\n' : '\n';
    const line = '- ' + localTimestamp(new Date()) + ' · ' + event;
    const prefix = current ? (current.endsWith('\n') ? '' : eol) : title + eol + eol;
    const text = prefix + line + eol;
    fs.writeFileSync(target, text, {flag:current || fs.existsSync(target) ? 'a' : 'wx', flush:true});
    if (!read(target).endsWith(text)) throw Error('并发修改，请先复核最后一条记录。');
    console.log(path.relative(root,target),line);
  } finally {
    fs.closeSync(fd);
    fs.unlinkSync(lock);
  }
}

try {
  const [op, ...args] = process.argv.slice(2);
  const target = locate();
  if (op === 'show') {
    const lines = read(target).split(/\r?\n/);
    const hits = lines.filter(line => line.trim() && args.every(x => line.toLowerCase().includes(x.toLowerCase())));
    console.log(hits.join('\n') || '当前项目没有匹配记录。');
  } else if (op === 'add' && args.length === 1) {
    append(target, args[0]);
  } else {
    throw Error('用法：show [关键词…] 或 add "事件及结果"');
  }
} catch (error) {
  console.error(error.code === 'EEXIST' ? '有并发写入或待核对的临时文件，请先重新读取。' : error.message);
  process.exitCode = 1;
}
