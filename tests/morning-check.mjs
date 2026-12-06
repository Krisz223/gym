// Run: node tests/morning-check.mjs  (checks the morning page's pure logic)
import fs from "fs"; import assert from "assert";
const js=fs.readFileSync(new URL("../morning.html",import.meta.url),"utf8").split("<script>")[1].split("</script>")[0];
const f=new Function(js+";return{gymFor,wtext,greet}")();
const day=n=>new Date(2026,11,6+n); // 2026-12-07 is a Monday when n=1
assert.equal(f.gymFor(day(1)),"Felső A");assert.equal(f.gymFor(day(2)),"Alsó A");assert.equal(f.gymFor(day(3)),null);
assert.equal(f.gymFor(day(4)),"Felső B");assert.equal(f.gymFor(day(5)),"Alsó B");assert.equal(f.gymFor(day(6)),null);assert.equal(f.gymFor(day(0)),null);
assert.equal(f.wtext(0),"Derült");assert.equal(f.wtext(63),"Eső");assert.equal(f.wtext(95),"Zivatar");
assert.equal(f.greet(7),"Jó reggelt, Kriszó");console.log("morning ok");
