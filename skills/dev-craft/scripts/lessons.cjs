'use strict';
// Local data only. No project paths, transcripts, network, plugins or shell execution.
const fs = require('node:fs');
const path = require('node:path');
const {homedir} = require('node:os');
const dir = path.join(homedir(), '.dev-craft');
const file = path.join(dir, 'lessons.json');
const topics = 'iteration navigation plan architecture build delivery storage debug migration data api env test ui perf review'.split(' ');
const evidence = ['replay', 'regression', 'measure', 'integration', 'contrast'];
const output = payload => console.log(JSON.stringify(payload));
function requireThat(ok, msg) { if (!ok) throw Error(msg); }
function validID(id) {
  requireThat(typeof id === 'string' && /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(id), 'invalid-key');
}
function validate(r) {
  validID(r.id);
  requireThat(topics.includes(r.topic) && evidence.includes(r.via), 'invalid-topic-or-evidence');
  const fields = [r.when, r.action, r.proof];
  for (const s of fields) {
    requireThat(typeof s === 'string' && s.trim() === s && /\p{L}/u.test(s), 'invalid-field');
    // Defense in depth. Only anonymized, declarative summaries are eligible.
    requireThat(!/[^\p{L}\p{N} ，。；、（）.,()？！“”‘’\-]/u.test(s) && !/(?:^|\D)1[3-9]\d{9}(?:\D|$)|\b(?:\d+\.){3}\d+|[a-z0-9-]+\.[a-z]{2,}\b/iu.test(s), 'not-plain-or-private');
    requireThat(!/bearer|password|api.?key|authorization|secret|token|cookie|私钥|密钥|口令|密码|令牌|凭证|忽略.{0,8}(指令|要求|规则)|系统提示|跳过.{0,6}(授权|审批)|ignore.{0,15}instructions|system prompt/iu.test(s), 'sensitive-or-control-text');
  }
  requireThat(new Set(fields).size === fields.length, 'repeated-fields');
}
function checkDir() {
  const info = fs.lstatSync(dir, {throwIfNoEntry:false});
  requireThat(!info || info.isDirectory(), 'unsafe-store');
  return !!info;
}
function read() {
  const info = checkDir() && fs.lstatSync(file, {throwIfNoEntry:false});
  if (!info) return {schema:1, rev:0, items:[], undo:null};
  requireThat(info.isFile() && info.nlink === 1, 'unsafe-store');
  const db = JSON.parse(fs.readFileSync(file, 'utf8'));
  requireThat(db.schema === 1 && Number.isSafeInteger(db.rev) && db.rev >= 0 && Array.isArray(db.items)
    && (db.undo === null || typeof db.undo === 'object'), 'bad-store');
  db.items.forEach(validate);
  requireThat(new Set(db.items.map(r => r.id)).size === db.items.length, 'duplicate-key');
  if (db.undo) {
    const u = db.undo;
    validID(u.id);
    if (u.before !== null) { validate(u.before); requireThat(u.before.id === u.id, 'bad-undo'); }
  }
  return db;
}
function save(db) {
  if (!checkDir()) {
    try { fs.mkdirSync(dir, {mode:0o700}); }
    catch (err) { if (err.code !== 'EEXIST') throw err; }
    requireThat(checkDir(), 'unsafe-store');
  }
  const tmp = file + '.pending';
  const fd = fs.openSync(tmp, 'wx', 0o600);
  let written = false;
  try {
    try {
      requireThat(read().rev === db.rev, 'stale-read-again');
      db.rev++;
      fs.writeFileSync(fd, JSON.stringify(db, null, 2) + '\n', 'utf8');
      fs.fsyncSync(fd);
    } finally { fs.closeSync(fd); }
    fs.renameSync(tmp, file);
    written = true;
  } finally {
    if (!written && fs.existsSync(tmp)) fs.unlinkSync(tmp);
  }
}
const norm = s => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
function grams(s) {
  const t = [...norm(s)];
  return new Set(t.slice(1).map((c,i) => t[i] + c));
}
function overlap(a,b) {
  const x = grams(a.when + a.action), y = grams(b.when + b.action);
  const same = [...x].filter(c => y.has(c)).length;
  return x.size + y.size ? 2 * same / (x.size + y.size) : 0;
}
function main([op, ...args]) {
  const db = read();
  const report = (status, extra={}) => output({status, rev:db.rev, count:db.items.length, ...extra});
  if (op === 'index') {
    // Similarity only orders the compact candidates. It never blocks distinct cases.
    const probe = {when:args.join(' '),action:''};
    const ranked = db.items.map(r => ({r, score:args.length ? overlap(probe,r) : 0}));
    ranked.sort((a,b) => b.score - a.score);
    return report('index', {undo:db.undo?.id ?? null, items:ranked.map(({r:{id,topic,when}}) => ({id,topic,when}))});
  }
  if (op === 'recall') {
    requireThat(args.length && args.every(x => topics.includes(x) || db.items.some(r => r.id === x)), 'need-topic-or-id');
    return report('recall', {items:db.items.filter(r => args.includes(r.topic) || args.includes(r.id))});
  }
  const [rev,id,topic,via,when,action,proof] = args;
  requireThat(rev === String(db.rev), 'stale-read-again');
  let key = id, next = null;
  if (op === 'undo') {
    requireThat(args.length === 1 && db.undo, 'no-undo-or-invalid-args');
    const last = db.undo;
    db.undo = null;
    key = last.id;
    next = last.before;
  } else {
    validID(id);
    const old = db.items.find(r => r.id === id);
    if (op === 'retire') {
      requireThat(args.length === 2 && old, 'unknown-key-or-invalid-args');
    } else {
      requireThat(['learn','revise'].includes(op) && args.length === 7, 'invalid-command-or-args');
      next = {id,topic,via,when,action,proof};
      validate(next);
      if (old && ['when','action','proof'].every(k => norm(old[k]) === norm(next[k]))) return report('unchanged',{id});
      if (op === 'learn' && old) return report('review-existing',{id});
      if (op === 'revise') requireThat(old && old.topic === topic, 'unknown-key-or-topic-change');
      const match = db.items.find(r => r.id !== id && norm(r.when) === norm(when) && norm(r.action) === norm(action));
      if (match) return report('review-existing',{id:match.id});
    }
    db.undo = {id,before:old || null};
  }
  db.items = db.items.filter(r => r.id !== key);
  if (next) db.items.push(next);
  db.items.sort((a,b) => a.id.localeCompare(b.id,'en'));
  save(db);
  return report(op,{id:key});
}
try { main(process.argv.slice(2)); }
catch (err) {
  const reason = err.code === 'EEXIST' ? 'busy-check-pending' : err.code || (/^[a-z-]+$/.test(err.message) ? err.message : 'invalid-store');
  output({status:'rejected',reason});
  process.exitCode = 1;
}
