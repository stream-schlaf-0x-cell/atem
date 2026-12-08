const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const file=path.resolve(__dirname,'../scripts/serve-resonanz.cjs');
test('the local preview exposes the app, both compositions and required samples, not the entire checkout',()=>{
    assert.ok(fs.existsSync(file),'missing allowlisted preview server');
    const {assets}=require(file);
    for (const name of ['', 'index.html','audio/yrrpheus_coherence.mp3','audio/yrrpheus_coherence 5.5.mp3','assets/type/forum-latin.woff2'])assert.ok(assets.has(name));
    for (const name of ['.git/config','docs/superpowers','audio/altus_session3.mp3','audio/03 Photosynthesis.mp3','video/'])assert.equal(assets.has(name),false);
});
test('long music files support initial, open-ended and suffix playback ranges',()=>{
    assert.ok(fs.existsSync(file),'missing range support');
    const {range}=require(file);
    assert.deepEqual(range('bytes=0-1',100),[0,1]);assert.deepEqual(range('bytes=90-',100),[90,99]);
    assert.deepEqual(range('bytes=-4',100),[96,99]);assert.deepEqual(range('bytes=0-1000',100),[0,99]);
    assert.equal(range('bytes=100-',100),false);assert.equal(range('bytes=80-70',100),false);
    assert.equal(range('bytes=-0',100),false);assert.equal(range(undefined,100),null);
});
