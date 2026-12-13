const fs=require('fs'),path=require('path');
let s=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8').split('<script>')[1].split('</script>')[0];
global.document={getElementById:()=>({}),querySelector:()=>({}),querySelectorAll:()=>[],addEventListener:()=>{},activeElement:1,body:2};
global.window={scrollY:0};global.scrollTo=()=>{};
s+=`
const out={};const F=(k,m)=>{(out[k]=out[k]||[]).push(m)};
// ---------- 1. veri doğrulama ----------
Object.values(ING).forEach(g=>{const e=4*g.p+4*g.c+9*g.f,d=Math.abs(e-g.k)/g.k;if(d>.2&&g.k>50)F('veri kcal/makro uyumsuz',g.n+' '+g.k+' vs '+e.toFixed(0))});
const validA=new Set(AL.map(a=>a[2]));
Object.values(ING).forEach(g=>{if(!/^[A-Z]*$/.test(g.t))F('geçersiz etiket',g.n+' '+g.t);g.a.forEach(a=>{if(!validA.has(a))F('geçersiz alerjen kodu',g.n+' '+a)})});
if(Object.keys(ING).length<70)F('malzeme sayısı az',Object.keys(ING).length);
if(R.length<100)F('tarif sayısı az',R.length);
const unsure=[];D2.split('\\n').forEach(l=>{const a=l.split('|');a[4].split(',').forEach(x=>{const id=x.split(':')[0];if(!ING[id])unsure.push(a[0]+':'+id)})});
if(unsure.length)F('bilinmeyen malzeme',unsure.slice(0,3).join(','));
['ss','th','kv','yf'].forEach(id=>{if(!ING[id])F('yeni malzeme yok',id)});
['SS','KV','YF'].forEach(c=>{if(!R.some(r=>r.i.some(x=>ING[x.id].a.includes(c))))F('alerjen tarifi yok',c)});
// ---------- 2. hedef formülü ----------
S=Object.assign(S,{cal:null,pro:null});
S.sex='m';S.age=20;S.h=175;S.w=70;S.act=0;S.goal='mus';let t=T();
if(t.bmr!==1699)F('BMR erkek',t.bmr);
S.sex='f';S.age=30;S.h=165;S.w=60;t=T();if(t.bmr!==1320)F('BMR kadın',t.bmr);
S.sex='m';S.age=30;S.h=180;S.w=80;S.act=2;S.goal='cut';const tc=T();
S.goal='mus';const tm=T();
if(!(tc.k<tm.k))F('hedef yönü',tc.k+' vs '+tm.k);
S.cal=3333;S.pro=222;const tcus=T();if(tcus.k!==3333||tcus.p!==222)F('özel hedef',tcus.k+' '+tcus.p);
S.cal=null;S.pro=null;
// ---------- 3. rastgele profiller ----------
let _seed=20261213;Math.random=()=>{_seed|=0;_seed=_seed+0x6D2B79F5|0;let t=Math.imul(_seed^_seed>>>15,1|_seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const pick=(a,n)=>a.filter(()=>Math.random()<n),rn=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
let N=400,warned=0;
for(let i=0;i<N;i++){
 S=Object.assign(S,{sex:Math.random()<.5?'m':'f',age:rn(18,65),h:rn(150,195),w:rn(48,110),act:rn(0,4),
  goal:['cut','mus','dec','bud','fam','hlt','ene','den'][rn(0,7)],
  diet:pick(['vegetaryen','vegan','pesketaryen','lc'],.25),ex:pick(EX.map(e=>e[0]),.2),al:pick(AL.map(a=>a[0]),.15),dis:pick(Object.keys(ING),.08),
  eq:pick(['o','f','m','a','s','d','g','b'],.6),mm:{b:1,l:1,d:1,s1:Math.random()<.3?1:0,s2:Math.random()<.3?1:0},
  hot:rn(0,1),rep:['v','m','b'][rn(0,2)],ad:rn(1,5),kids:rn(0,2),form:{},cal:null,pro:null,
  days:pick([0,1,2,3,4,5,6],.8),pf:pick(['lif','dia','kalp','anti'],.2),start:rn(0,6),seed:rn(1,999),bpp:rn(880,4320),sw:{},bar:pick([0,1,2,3,4,5,6,7],.3)});
 if(!S.days.length)S.days=[1];
 build();const p=S.plan,tt=T(),ban=banned();const w=p.warn.length;if(w)warned++;
 const exp=[0,1,2,3,4,5,6].filter(j=>{const d=new Date();d.setHours(12);d.setDate(d.getDate()+S.start+j);return S.days.includes(d.getDay())}).length;
 if(p.days.length!=exp)F('yanlış gün sayısı',i);
 const lunches=new Set(),dins=new Set();
 p.days.forEach(d=>{
  if(!S.days.includes(d.dt.getDay()))F('planlanmayan gün',i);
  d.ms.forEach(m=>{
   if(m.sk=='l')lunches.add(m.r.n);if(m.sk=='d')dins.add(m.r.n);
   const sl=m.sk[0]=='s'?'s':m.sk;
   m.it.forEach(x=>{const g=ING[x.id];
    for(const c of ban)if(g.t.includes(c)||g.a.includes(c))F('YASAKLI malzeme',i+' '+g.n+' '+c);
    if(S.dis.includes(x.id))F('istenmeyen malzeme',i+' '+g.n);
    if(S.diet.includes('lc')&&(sl=='l'||sl=='d')&&g.t.includes('C'))F('düşük karb ihlali',i+' '+m.r.n+' '+g.n);
    if(!ING[x.id])F('bilinmeyen malzeme',x.id)});
   if(!w&&m.r.q&&![...m.r.q].some(c=>S.eq.includes(c)))F('ekipman uyumsuz',i+' '+m.r.n+' '+m.r.q);
   if(!w&&sl=='l'&&S.hot&&m.r.tg.includes('cold'))F('sıcak istedi soğuk geldi',i);
   if(!m.sk)F('öğün anahtarı yok',i);
   const k=m.it.reduce((a,x)=>a+ING[x.id].k*x.g/100,0),pr=m.it.reduce((a,x)=>a+ING[x.id].p*x.g/100,0);
   if(Math.abs(k-m.k)>1||Math.abs(pr-m.p)>.5)F('öğün toplamı tutmuyor',i+' '+m.r.n)});
  const rk=d.k/tt.k,rp=d.p/tt.p;
  if(!w&&(rk<.93||rk>1.07))F('günlük kcal hedefi dışında (±7%)',i+' '+rk.toFixed(2));
  if(!w&&rp<.97&&!S.diet.includes('vegan')&&!S.diet.includes('pesketaryen')&&!S.diet.includes('vegetaryen'))F('protein altında',i+' '+rp.toFixed(2));
  if(d.p*4/d.k>.45)F('protein enerjinin %45 üstü',i+' '+(d.p*4/d.k).toFixed(2));
 });
 if(!w&&S.rep=='b'&&lunches.size>1)F('batch modunda farklı öğle',i);
 if(!w&&S.rep=='m'&&lunches.size>2)F('mix modunda >2 öğle',i);
 // alışveriş
 const sh=p.shop,ag={},mkA=activeMarkets();
 p.days.forEach(d=>d.ms.forEach(m=>m.it.forEach(x=>ag[x.id]=(ag[x.id]||0)+x.g*people())));
 sh.rows.forEach(r=>{if(r.buy+1e-6<ag[r.id])F('alışveriş eksik',i+' '+r.g.n)});
 if(Object.keys(ag).length!=sh.rows.length)F('alışveriş satır sayısı',i);
 sh.rows.forEach(r=>{if(!mkA.includes(r.mk))F('satır marketi seçili değil',r.mk);const c=r.buy*mcost(r.mk,r.id)/1000;if(Math.abs(c-r.c)>.01)F('satır fiyatı',r.g.n)});
 const tot=sh.rows.reduce((a,r)=>a+r.c,0);if(Math.abs(tot-sh.tot)>.01)F('toplam fiyat tutmuyor',i);
 if(sh.tot>bud())F('bütçe aşıldı (bilgi)',i);
}
console.log('profil',N,'uyarılı',warned);
// ---------- 4. tüm alerjenler seçili ----------
S=Object.assign(S,{goal:'hlt',act:1,sex:'m',age:30,h:175,w:75,diet:[],ex:[],al:AL.map(a=>a[0]),dis:[],form:{},
 eq:['o','f','m','a','s','d','g','b'],mm:{b:1,l:1,d:1,s1:1,s2:1},pf:[],hot:1,rep:'v',days:[0,1,2,3,4,5,6],start:1,seed:7,bpp:3000,ad:1,kids:0,cal:null,pro:null});
build();
let allergyHit=0;
S.plan.days.forEach(d=>d.ms.forEach(m=>m.it.forEach(x=>{const g=ING[x.id];if(g.a.some(a=>AL.map(y=>y.c).includes(a)))allergyHit++})));
console.log('alerjen planı',allergyHit===0?'temiz':'İHLAL '+allergyHit, 'uyarı',S.plan.warn.length);
if(allergyHit)F('alerjen planında ihlal',allergyHit);
// ---------- 5. susam / kereviz / yer fıstığı ayrımı ----------
S.al=['Susam'];S.ex=[];S.diet=[];S.eq=['o','f','m','a','s','d','g','b'];S.seed=9;build();
const sesHit=S.plan.days.some(d=>d.ms.some(m=>m.it.some(x=>ING[x.id].a.includes('SS'))));
console.log('susam seçili:',sesHit?'İHLAL':'temiz');
if(sesHit)F('susam alerjisi ihlali',1);
Object.keys(out).forEach(k=>console.log(k.padEnd(42),out[k].length,out[k].slice(0,3).join(' ; ')));
if(!Object.keys(out).length)console.log('hiç hata yok');
`;
eval(s);
