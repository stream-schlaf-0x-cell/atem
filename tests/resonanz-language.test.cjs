const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');
const main=html.slice(html.indexOf('    const safeStorage'),html.lastIndexOf("    document.addEventListener('DOMContentLoaded'"));
for(const [saved,languages,want] of [['de',['en-US'],'de'],['en',['de-DE'],'en'],[null,['it','de-AT','en'],'de'],['invalid',['fr','en-GB','de'],'en'],[null,['fr'],'en'],[null,[],'en']]){
    test('language priority: '+JSON.stringify([saved,languages]),()=>{
        const ctx={window:{},navigator:{languages},console};
        const got=vm.runInNewContext(main+"\ntypeof resolveLanguage==='function' && resolveLanguage(saved,navigator.languages)",{...ctx,saved});
        assert.equal(got,want);
    });
}
test('a blocked storage getter does not prevent detection or an in-memory change',()=>{
    const ctx={window:{get localStorage(){throw new Error('blocked')}},navigator:{languages:['de-CH']},console};
    assert.equal(vm.runInNewContext(main+"\nsafeStorage.set('atem-language','en'); resolveLanguage(safeStorage.get('atem-language',null),navigator.languages)",ctx),'de');
});
