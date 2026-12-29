const T=require('/home/claude/raff-reader/vendor/tajwid.js'),fs=require('fs'),Q=JSON.parse(fs.readFileSync('/home/claude/raff-reader/quran.json'));
const A=[];Q.p.forEach(p=>p.forEach(([s,a,t])=>t.split(' ').forEach((x,i)=>A.push({s,a,i,x}))));
A.forEach(o=>{o.w=T.parse(o.x)});const BS=A.slice(0,4);
const out=A.map((o,k)=>{const n=A[k+1]&&A[k+1].s===o.s?A[k+1]:null,p=A[k-1]&&A[k-1].s===o.s?A[k-1]:null;
 if(T.MUQAT.has(`${o.s}:${o.a}:${o.i}`))return{k:`${o.s}:${o.a}:${o.i}`,x:o.x,m:1};
 const R=T.wasl(p?.w,o.w,n?.w),W=T.weight(p?.w,o.w,n?.w),q=T.waqf(o.w,n?.w,T.raKey(o.w,o.s,o.a)),b=T.ibtida(o.w);
 return{k:`${o.s}:${o.a}:${o.i}`,x:o.x,r:R.map(x=>x.id),t:W.map(x=>x.c+x.h),q,b:b&&b.id,e:!n}});
fs.writeFileSync('/tmp/w/tj/mine.json',JSON.stringify(out));console.log(out.length);
const c={};out.forEach(o=>o.r?.forEach(x=>c[x]=(c[x]||0)+1));console.log(c);
