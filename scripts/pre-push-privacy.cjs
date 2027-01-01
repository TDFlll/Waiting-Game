// Fail closed before any ordinary publication. Never print identity/secret values.
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const root = path.resolve(__dirname, '..');
const approvedUrl = 'https://github.com/TDFlll/Waiting-Game.git';
const approvedEmail = '289674266+TDFlll@users.noreply.github.com';
const approvedName = 'TDFlll';
const zero = '0'.repeat(40);
const shaPattern = /^[a-f0-9]{40}$/i;
const git = (...args) => execFileSync('git', args, {cwd:root, encoding:'utf8', maxBuffer:32*1024*1024, stdio:['ignore','pipe','pipe']});
function verifyIdentity(sha) {
  const [an, ae, cn, ce] = git('show', '-s', '--format=%an%n%ae%n%cn%n%ce',sha).trimEnd().split('\n');
  if (an !== approvedName || cn !== approvedName ||
      ae?.toLowerCase() !== approvedEmail.toLowerCase() ||
      ce?.toLowerCase() !== approvedEmail.toLowerCase()) {
    throw Error('Unexpected author or committer identity in '+sha.slice(0,12));
  }
}
function check(remote, url, input) {
  if (remote !== 'origin' || url !== approvedUrl) throw Error('Unapproved publication destination');
  const refs = input.trim().split(/\r?\n/).filter(Boolean);
  for (const line of refs) {
    const fields = line.trim().split(/\s+/);
    if (fields.length !== 4) throw Error('Invalid ref update');
    const [,head,remoteRef,base] = fields;
    if (remoteRef !== 'refs/heads/main' || !shaPattern.test(head) || !shaPattern.test(base) ||
        head === zero || base === zero) throw Error('Only an existing main branch may be updated');
    git('merge-base','--is-ancestor',base,head);
    // Validate every outgoing commit, including ancestors from merged branches.
    const commits = git('rev-list',base+'..'+head).trim().split('\n').filter(Boolean);
    for (const sha of commits) verifyIdentity(sha);
    execFileSync(process.execPath,[path.join(root,'scripts/check-privacy.cjs'),'--commits',base,head],{cwd:root,stdio:['ignore','inherit','inherit']});
    console.log('Pre-push privacy check passed: '+commits.length+' outgoing commit(s).');
  }
}
try { check(process.argv[2],process.argv[3],fs.readFileSync(0,'utf8')); }
catch (err) {
  // Subprocess errors can contain arguments/output. Do not echo them.
  console.error('Push blocked: '+(err.status !== undefined ? 'history or privacy verification failed' : err.message));
  process.exitCode = 1;
}
