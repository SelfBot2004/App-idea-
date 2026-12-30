const assert=require('node:assert/strict')
const P=require('../assets/service_puzzle.js')
const counts=new Set()
for(let seed=0;seed<4096;seed++){
 let s=P.create(seed),copy=P.create(seed)
 assert.deepEqual(s,copy)
 assert.ok(P.matched(s)<=1)
 assert.ok(!P.solved(s))
 let n=0
 for(let i=0;i<3;i++){
  assert.ok(s.goal[i]>=0&&s.goal[i]<3)
  assert.ok(s.current[i]>=0&&s.current[i]<3)
  while(s.current[i]!==s.goal[i]){
   const old=s;s=P.rotate(s,i);assert.notEqual(s,old);assert.notEqual(s.current,old.current)
   assert.equal(s.moves,++n);assert.ok(n<=5)
  }
 }
 assert.ok(n>=2&&n<=5);counts.add(n)
 assert.equal(P.matched(s),3);assert.ok(P.solved(s))
 assert.match(P.hint(s),/Test the signal/)
 assert.deepEqual(P.create(seed),copy,'Reset must restore original state')
 assert.strictEqual(P.rotate(s,-1),s);assert.strictEqual(P.rotate(s,3),s);assert.strictEqual(P.rotate(s,0.5),s)
}
assert.deepEqual([...counts].sort(),[2,3,4,5])
for(const seed of ['',null,undefined,'2026-12-30|station-service-training','🌙'.repeat(1500)]){
 assert.deepEqual(P.create(seed),P.create(seed))
 assert.match(P.hint(P.create(seed)),/turn [12] time/)
}
console.log('SERVICE_PUZZLE_PURE_PASS 4096 deterministic seeds; all solutions 2–5 turns, reset + hint + invalid input guards')
