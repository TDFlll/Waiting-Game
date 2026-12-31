// Lightweight supplemental check: never print matched secret values.
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const root = path.resolve(__dirname, '..');
const git = (...args) => execFileSync('git', args, {cwd:root, encoding:'utf8', maxBuffer:32*1024*1024});
const patterns = [
  ['private key', /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----/],
  ['GitHub token', /\b(?:gh[pousr]_[a-z0-9]{30,}|github_pat_[a-z0-9_]{30,})\b/i],
  ['API token', /\b(?:AIza[0-9A-Za-z_-]{35}|(?:AKIA|ASIA)[A-Z0-9]{16}|sk-(?:proj-|svcacct-)?[a-z0-9_-]{24,}|(?:sk|rk)_live_[a-z0-9]{16,}|xox[baprs]-[a-z0-9-]{15,})\b/i],
  ['credential literal', /(?:["']?(?:api[_-]?key|client[_-]?secret|access[_-]?token|refresh[_-]?token|auth[_-]?token|password|secret[_-]?key)["']?\s*[:=]\s*)["']([^"'\r\n]{8,150})["']/i],
  ['embedded URL credentials', /https?:\/\/[^\s/:<>"']+:[^\s/@<>"']+@/i],
  ['bearer token', /\bbearer\s+[a-z0-9_./+=-]{20,}/i],
  ['JWT', /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{12,}\b/]
];
const safeEmail = e => /@users\.noreply\.github\.com$/i.test(e) || /^noreply@github\.com$/i.test(e) ||
  /@example\.(?:com|org|net)$/i.test(e) || /@example\.invalid$/i.test(e);
const safeCommitEmail = e => /@users\.noreply\.github\.com$/i.test(e) || /^noreply@github\.com$/i.test(e);
function scan(text) {
  const kinds=[];
  for(const [kind,re] of patterns) if(re.test(text))kinds.push(kind);
  const emails=text.match(/[A-Za-z0-9_.+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g)||[];
  if(emails.some(e=>!safeEmail(e))) kinds.push('non-noreply email');
  return kinds;
}
function checkFiles() {
  const issues=[];
  const files=git('ls-files','-z','--cached','--others','--exclude-standard').split('\0').filter(Boolean);
  for(const file of files) {
    const name=path.basename(file);
    if(/^(?:\.env(?:\.|$)|id_rsa|id_ed25519|credentials\.json|secrets\.json|service-account.*\.json)$/i.test(name)&&name!=='.env.example' ||
      /\.(?:pem|key|pfx|p12)$/i.test(name) || file.split('/').includes('secrets')) issues.push([file,'credential file']);
    const p=path.join(root,file);if(!fs.existsSync(p)||!fs.statSync(p).isFile())continue;
    const data=fs.readFileSync(p);
    if(data.subarray(0,8192).includes(0))continue; // binary assets need separate review
    for(const kind of scan(data.toString('utf8')))issues.push([file,kind]);
  }
  return issues;
}
function checkCommits(base,head) {
  if(!/^[0-9a-f]{40}$/i.test(base)||!/^[0-9a-f]{40}$/i.test(head))throw Error('Expected full commit hashes');
  const issues=[];
  const commits=git('rev-list',base+'..'+head).trim().split('\n').filter(Boolean);
  for(const sha of commits) {
    const [author,committer]=git('show','-s','--format=%ae%n%ce',sha).trim().split('\n');
    if(!safeCommitEmail(author)||!safeCommitEmail(committer))issues.push([sha.slice(0,12),'author/committer email must be noreply']);
    for(const kind of scan(git('show','-s','--format=%B',sha)))issues.push([sha.slice(0,12),'commit message: '+kind]);
    const changed=git('diff-tree','--root','-m','--no-commit-id','--name-only','--diff-filter=ACMRT','-r','-z',sha).split('\0').filter(Boolean);
    for(const file of new Set(changed)) {
      let data;
      try {data=execFileSync('git',['show',sha+':'+file],{cwd:root,maxBuffer:32*1024*1024});}catch{continue;}
      if(data.subarray(0,8192).includes(0))continue;
      for(const kind of scan(data.toString('utf8')))issues.push([sha.slice(0,12)+' '+file,kind]);
    }
  }
  return issues;
}
function main() {
  const args=process.argv.slice(2);
  const issues=args[0]==='--commits'?checkCommits(args[1],args[2]):checkFiles();
  for(const [where,kind] of issues)console.error(where+': '+kind);
  if(issues.length)process.exitCode=1;
  else console.log('Privacy check passed (pattern-based; binary contents and full history not covered).');
}
if(require.main===module)try{main()}catch(e){console.error('Privacy check could not complete: '+e.message);process.exitCode=1}
module.exports={scan,safeEmail,safeCommitEmail};
