const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {prepare,search}=require('../site-search.js');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const ctx={window:{}};
vm.runInNewContext(read('site-search-index.js'),ctx);
const rows=ctx.window.KTHQ_SEARCH_INDEX;
const index=prepare(rows);
const find=(q,k)=>search(index,q,k);
test('every indexed destination is allowed and unique',()=>{
  assert.equal(index.length,rows.length);
  assert.equal(new Set(rows.map(x=>x.href)).size,rows.length);
  for(const {href} of rows) assert.ok(fs.existsSync(path.resolve(__dirname,'..',href.split('#')[0])),href);
});
test('builders and examples surface without needing to know the library name',()=>{
  for(const q of ['IGCE','QASP','PWS']) {
    assert.ok(find(q)[0].title.startsWith(q+' Builder'));
    assert.equal(find(q,'Template')[0].href,'templates.html#'+q.toLowerCase());
  }
  const opts=find('How do I exercise an option?').slice(0,4).map(x=>x.href);
  assert.match(opts[0],/#option$/);
  assert.ok(opts.includes('options.html') && opts.includes('contract-file-checklist.html'));
  assert.match(find('FAR 52.217-9')[0].href,/#option$/);
  assert.match(find('sole source')[0].href,/^far-part/);
  assert.equal(find('COC')[0].href,'contractor-responsibility.html');
  assert.ok(find('market research','Video').length);
});
test('invalid links, unsupported GAO hosts, blank and unrelated queries are excluded',()=>{
  const bad=['javascript:alert(1)','//x.test/file.html','../../index.html','file:///test.html','https://x.test/'];
  assert.equal(prepare(bad.map(href=>({href})),[{link:'https://www.gao.gov.evil.example/products/b-11111'}]).length,0);
  for (const t of ['','a','and the','zzzzzzzzzz']) assert.equal(find(t).length,0);
});
test('GAO feed can be searched by case number, case name or topic',()=>{
  const cases=prepare(rows,[{caseName:'Example Services',link:'https://www.gao.gov/products/b-424714.2%2Cb-424714.3',bNumberText:'B-424714.2, B-424714.3',tags:['Corrective action']}]);
  for(const q of ['b-424714.2','B-424714.3','example services','corrective action']) assert.equal(search(cases,q,'Decision')[0].title,'Example Services');
});
test('finder travels with page navigation and Training sits above its course rows',()=>{
  for(const p of ['index.html','tools.html','training.html']) {
    const html=read(p);
    assert.match(html,/<body[\s\S]*<script src="site-search\.js\?v=/);
    assert.match(html,/<style [^>]*>@import url\("site-search\.css/);
  }
  assert.match(read('training.html'),/\.training-topline#tracks \{z-index:4/);
  assert.ok(read('tools.html').indexOf('site-search.js')>read('tools.html').indexOf("search.addEventListener('input', render)"));
});
