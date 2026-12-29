// Exercise the embedded production generator and hint logic. No DOM needed.
const fs=require('fs'),assert=require('assert/strict');
const src=fs.readFileSync(__dirname+'/../lounge/game.html','utf8');
const extract=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const body=extract('const DIFFS','const board =')+extract('function shuffle','function cfgOf')+extract('function newState','function nowMs');
const test=async function(){
 const store={settings:{noguess:true}}, noop=()=>{}, startTimer=noop,setStatus=noop,renderAll=noop,toast=noop;
 let G,active;
 function doLive(a,i){G.cells[i]=1}
 const performance={now:()=>0};
 let seed=12345;
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(const [key,cfg] of Object.entries(DIFFS)){
  const rounds=key==='expert'?60:100;
  for(let r=0;r<rounds;r++){
   G=active=newState(cfg);
   const n=G.cells.length,first=r===0?0:r===1?n-1:Math.floor(Math.random()*n);
   await startAt(G,first);
   assert.equal(G.status,'playing');
   assert.equal(G.mines.size,cfg.mines);
   assert(!G.mines.has(first));assert.equal(G.nums[first],0);
   for(let i=0;i<n;i++)assert.equal(G.nums[i],G.near[i].filter(j=>G.mines.has(j)).length);
   // Simulate a player opening all zeros and acting on each single highlighted tile.
   let open=1;
   while(open<n-cfg.mines){
    const q=G.cells.flatMap((v,i)=>v===1&&!G.nums[i]?[i]:[]);
    while(q.length)for(const j of G.near[q.pop()])if(!G.cells[j]){
     assert(!G.mines.has(j));G.cells[j]=1;open++;if(!G.nums[j])q.push(j);
    }
    if(open===n-cfg.mines)break;
    G.smart=null;smartHint();assert(G.smart);
    const i=[...(G.smart.safe||G.smart.mines)][0];
    assert.equal(G.cells[i],0);assert.equal(G.mines.has(i),!!G.smart.mines);
    if(G.smart.safe){G.cells[i]=1;open++}else G.cells[i]=2;
   }
  }
  console.log(key,rounds,'passed');
 }
 let rejects=0;solvableNoGuess=()=>{rejects++;return false};
 G=active=newState({cols:5,rows:5,mines:15});await startAt(G,12);
 assert.equal(rejects,600);assert.equal(G.status,'idle');assert.equal(G.mines,null);console.log('rejection passed');
}
new Function('assert','return ('+test.toString().replace('{','{'+body)+')()')(assert).catch(e=>{console.error(e);process.exitCode=1});
