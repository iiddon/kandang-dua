// Kandang Dua puzzle generator (Star Battle). Works in browser worker & node.
function KDmulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function KDgen(N,K,seed){
  const rnd=KDmulberry(seed);
  const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
  // row options: sets of K columns, non-adjacent
  const opts=[];
  (function rec(start,cur){if(cur.length===K){opts.push(cur.slice());return;}for(let c=start;c<N;c++){if(cur.length&&c-cur[cur.length-1]<2)continue;cur.push(c);rec(c+1,cur);cur.pop();}})(0,[]);
  function solution(){
    const cols=new Array(N).fill(0),rows=[];let steps=0;
    function rec(r){
      if(++steps>20000)return false;
      if(r===N)return true;
      for(const o of shuf(opts.slice())){
        if(o.some(c=>cols[c]>=K))continue;
        if(r>0&&o.some(c=>rows[r-1].some(p=>Math.abs(p-c)<=1)))continue;
        // feasibility: remaining rows must fill columns
        rows.push(o);o.forEach(c=>cols[c]++);
        if(rec(r+1))return true;
        rows.pop();o.forEach(c=>cols[c]--);
      }
      return false;
    }
    return rec(0)?rows:null;
  }
  function regions(rows){
    const g=[];for(let r=0;r<N;r++)g.push(new Array(N).fill(-1));
    const stars=[];rows.forEach((cs,r)=>cs.forEach(c=>stars.push([r,c])));
    let groups=[];
    if(K===1)groups=stars.map(s=>[s]);
    else{
      const left=shuf(stars.slice());
      while(left.length){const s=left.shift();let bi=0,bd=1e9;left.forEach((t,i)=>{const d=Math.abs(t[0]-s[0])+Math.abs(t[1]-s[1])+rnd()*1.5;if(d<bd){bd=d;bi=i;}});groups.push([s,left.splice(bi,1)[0]]);}
    }
    for(let i=0;i<groups.length;i++){
      const [s,t]=groups[i];g[s[0]][s[1]]=i;
      if(t){let r=s[0],c=s[1];const path=[];
        while(r!==t[0]||c!==t[1]){if(r!==t[0]&&(c===t[1]||rnd()<.5))r+=t[0]>r?1:-1;else c+=t[1]>c?1:-1;path.push([r,c]);}
        for(const [a,b] of path){if(g[a][b]!==-1&&g[a][b]!==i)return null;g[a][b]=i;}}
    }
    // check stars belong to own group (paths may not cross stars of others)
    for(let i=0;i<groups.length;i++)for(const s of groups[i])if(g[s[0]][s[1]]!==i)return null;
    const size=new Array(N).fill(0);g.forEach(row=>row.forEach(v=>{if(v>=0)size[v]++;}));
    let empty=N*N-size.reduce((a,b)=>a+b,0);
    while(empty>0){
      const front=[];
      for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(g[r][c]===-1){
        const nb=[[r+1,c],[r-1,c],[r,c+1],[r,c-1]].filter(([a,b])=>a>=0&&b>=0&&a<N&&b<N&&g[a][b]>=0).map(([a,b])=>g[a][b]);
        if(nb.length)front.push([r,c,nb]);}
      const [r,c,nb]=front[Math.floor(rnd()*front.length)];
      // prefer smaller regions
      nb.sort((a,b)=>size[a]-size[b]+(rnd()-.5)*4);
      g[r][c]=nb[0];size[nb[0]]++;empty--;
    }
    return g;
  }
  function connected(g,id,without){
    let start=-1,total=0;
    for(let i=0;i<N*N;i++)if(i!==without&&g[(i/N)|0][i%N]===id){total++;if(start<0)start=i;}
    if(total===0)return false;
    const seen=new Set([start]),st=[start];
    while(st.length){const i=st.pop(),r=(i/N)|0,c=i%N;
      for(const [a,b] of [[r+1,c],[r-1,c],[r,c+1],[r,c-1]]){if(a<0||b<0||a>=N||b>=N)continue;const j=a*N+b;if(j===without||seen.has(j)||g[a][b]!==id)continue;seen.add(j);st.push(j);}}
    return seen.size===total;
  }
  for(let attempt=0;attempt<200;attempt++){
    const rows=solution();if(!rows)continue;
    const T=new Set();rows.forEach((cs,r)=>cs.forEach(c=>T.add(r*N+c)));
    const g=regions(rows);if(!g)continue;
    for(let it=0;it<400;it++){
      const sols=KDsolve(N,K,g,2);
      if(sols.length===1){return {n:N,k:K,g:g.map(r=>r.join('')),sol:[...T].sort((a,b)=>a-b),seed};}
      const alt=sols.find(s=>s.some(i=>!T.has(i)));
      const cand=shuf(alt.filter(i=>!T.has(i)));
      let moved=false;
      for(const x of cand){const r=(x/N)|0,c=x%N,a=g[r][c];
        const nbs=shuf([[r+1,c],[r-1,c],[r,c+1],[r,c-1]].filter(([p,q])=>p>=0&&q>=0&&p<N&&q<N&&g[p][q]!==a).map(([p,q])=>g[p][q]));
        if(!nbs.length||!connected(g,a,x))continue;
        g[r][c]=nbs[0];moved=true;break;}
      if(!moved)break;
    }
  }
  return null;
}
function KDsolve(N,K,g,limit){
  const opts=[];(function rec(start,cur){if(cur.length===K){opts.push(cur.slice());return;}for(let c=start;c<N;c++){if(cur.length&&c-cur[cur.length-1]<2)continue;cur.push(c);rec(c+1,cur);cur.pop();}})(0,[]);
  const maxRow=new Array(N).fill(0);for(let r=0;r<N;r++)for(let c=0;c<N;c++)maxRow[g[r][c]]=Math.max(maxRow[g[r][c]],r);
  const cols=new Array(N).fill(0),reg=new Array(N).fill(0),out=[],cur=[];
  function rec(r,prev){
    if(out.length>=limit)return;
    if(r===N){out.push(cur.slice());return;}
    const rem=N-1-r;
    for(const o of opts){
      let ok=true;
      for(const c of o){if(cols[c]>=K||reg[g[r][c]]>=K){ok=false;break;}if(prev)for(const p of prev)if(p-c<=1&&c-p<=1){ok=false;break;}if(!ok)break;}
      if(!ok)continue;
      for(const c of o){cols[c]++;reg[g[r][c]]++;}
      let good=true;
      for(const c of o)if(reg[g[r][c]]>K)good=false;
      if(good)for(let q=0;q<N;q++)if(maxRow[q]===r&&reg[q]!==K){good=false;break;}
      if(good)for(let c=0;c<N;c++)if(K-cols[c]>rem){good=false;break;}
      if(good){for(const c of o)cur.push(r*N+c);rec(r+1,o);cur.length-=K;}
      for(const c of o){cols[c]--;reg[g[r][c]]--;}
    }
  }
  rec(0,null);return out;
}
if(typeof module!=='undefined')module.exports={KDgen,KDsolve};
