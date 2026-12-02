// SDF Walkers · The rating network's core: a multi-output MLP (tanh hidden layer, sigmoid outputs) and its training.
// A classic script shared by the page (network.js, io.js) and the training thread (train-worker.js, importScripts) —
// no DOM here. netRand is Mulberry32, the same numbers as mulberry() in traits.js (and js/core/rng.js mulberry32), so a
// seed gives the same weights on the page and in the worker.
//   createNet(inputs, hidden, seed, outputs = OUTS) → { act(x) → { a, p }, predict(x), step(X, Y, M, epochs, Wt?), W1, b1, W2, b2, epoch, loss }
//   netWeights(m) → plain copy of the weights (to post between threads); setNetWeights(m, w)
function netRand(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}}
function createNet(n,h,seed,K=OUTS){
  const r=netRand(seed),rn=()=>(r()-.5)*.6;
  const m={n,h,K,W1:Array.from({length:h},()=>Array.from({length:n},rn)),b1:new Array(h).fill(0),
    W2:Array.from({length:K},()=>Array.from({length:h},rn)),b2:new Array(K).fill(0),epoch:0,loss:[]};
  m.act=x=>{
    const a=new Array(h);
    for(let j=0;j<h;j++){let z=m.b1[j];for(let k=0;k<n;k++)z+=m.W1[j][k]*x[k];a[j]=Math.tanh(z);}
    const p=new Array(K);
    for(let o=0;o<K;o++){let z=m.b2[o];for(let j=0;j<h;j++)z+=m.W2[o][j]*a[j];p[o]=1/(1+Math.exp(-z));}
    return{a,p};
  };
  m.predict=x=>m.act(x).p[0];
  // Y: targets per output, M: 1 where that target is known (a Bad with no tags says nothing about parts)
  m.step=(X,Y,M,E,Wt)=>{
    const lr=.15,l2=.002,N=X.length;
    for(let e=0;e<E;e++){
      const gW1=m.W1.map(row=>row.map(()=>0)),gb1=new Array(h).fill(0),gW2=m.W2.map(row=>row.map(()=>0)),gb2=new Array(K).fill(0);let L=0;
      for(let s=0;s<N;s++){
        const {a,p}=m.act(X[s]),x=X[s],da=new Array(h).fill(0),w=Wt?Wt[s]:1;
        for(let o=0;o<K;o++){
          if(!M[s][o])continue;
          const d=(p[o]-Y[s][o])*w;
          L-=w*(Y[s][o]?Math.log(p[o]+1e-9):Math.log(1-p[o]+1e-9));
          gb2[o]+=d;
          for(let j=0;j<h;j++){gW2[o][j]+=d*a[j];da[j]+=d*m.W2[o][j];}
        }
        for(let j=0;j<h;j++){const dz=da[j]*(1-a[j]*a[j]);gb1[j]+=dz;for(let k=0;k<n;k++)gW1[j][k]+=dz*x[k];}
      }
      for(let j=0;j<h;j++){m.b1[j]-=lr*gb1[j]/N;for(let k=0;k<n;k++)m.W1[j][k]-=lr*(gW1[j][k]/N+l2*m.W1[j][k]);}
      for(let o=0;o<K;o++){m.b2[o]-=lr*gb2[o]/N;for(let j=0;j<h;j++)m.W2[o][j]-=lr*(gW2[o][j]/N+l2*m.W2[o][j]);}
      m.epoch++;m.loss.push(L/N);
    }
  };
  return m;
}
function netWeights(m){return{W1:m.W1.map(r=>r.slice()),b1:m.b1.slice(),W2:m.W2.map(r=>r.slice()),b2:m.b2.slice(),epoch:m.epoch,loss:m.loss.slice()};}
function setNetWeights(m,w){m.W1=w.W1;m.b1=w.b1;m.W2=w.W2;m.b2=w.b2;m.epoch=w.epoch;m.loss=w.loss;}
