const {test}=require('node:test');
const assert=require('node:assert/strict');
const {scan,safeEmail,safeCommitEmail}=require('../scripts/check-privacy.cjs');
test('detects ordinary email, token, credential and private key without echoing values',()=>{
  assert.ok(scan('person'+'@'+'mail.test').includes('non-noreply email'));
  assert.ok(scan('gh'+'p_'+'a'.repeat(36)).includes('GitHub token'));
  assert.ok(scan('password'+' = "'+'abcd'.repeat(4)+'"').includes('credential literal'));
  assert.ok(scan('-----BEGIN '+'PRIVATE KEY-----').includes('private key'));
});
test('allows public Formspree ID and GitHub noreply, example addresses',()=>{
  assert.deepEqual(scan('https://formspree.io/f/abcdefgh'),[]);
  assert.equal(safeEmail('1+user'+'@'+'users.noreply.github.com'),true);
  assert.equal(safeEmail('sample'+'@'+'example.com'),true);
  assert.equal(safeCommitEmail('sample'+'@'+'example.com'),false);
});
