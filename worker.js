importScripts('gen.js');
onmessage=e=>{const {id,n,k,seed}=e.data;const p=KDgen(n,k,seed);postMessage({id,p});};
