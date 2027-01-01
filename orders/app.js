/* شوجر ستور | سيستم الأوردرات */
const SUPA_URL='https://yomiwucdhbnkktafijpo.supabase.co';
const SUPA_KEY='sb_publishable_k7Z5ugAwF0YVybO9xYjkTQ_JnlfWLf2';
const sb=supabase.createClient(SUPA_URL,SUPA_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storage:window.localStorage}});
const root=document.getElementById('root');

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl=u=>{const v=String(u||'').trim();return /^https?:\/\//i.test(v)?v:'';};
const normPhone=p=>{let d=String(p||'').replace(/\D/g,'');if(d.startsWith('0020'))d=d.slice(2);if(d.startsWith('0'))d='2'+d;return d;};
const waLink=(p,t)=>`https://wa.me/${normPhone(p)}?text=${encodeURIComponent(t)}`;
const WASVG='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2C6.5 2 2 6.5 2 12c0 1.8.5 3.4 1.3 4.9L2 22l5.2-1.3c1.4.8 3.1 1.2 4.8 1.2 5.5 0 10-4.5 10-10S17.5 2 12 2zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3.1.8.8-3-.2-.3C4 15 3.6 13.5 3.6 12 3.6 7.4 7.4 3.6 12 3.6S20.4 7.4 20.4 12 16.6 20.2 12 20.2z"/><path d="M17.5 14.4c-.3-.2-1.8-.9-2.1-1-.3-.1-.5-.2-.7.2-.2.3-.7 1-.9 1.2-.2.2-.3.2-.6.1-.3-.2-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6.1-.1.3-.4.5-.6.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5 0-.2-.7-1.7-.9-2.3-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.4s1 2.8 1.2 3c.1.2 1.9 3 4.7 4.1 2.3.9 2.8.8 3.3.7.5-.1 1.6-.7 1.8-1.3.2-.6.2-1.2.2-1.3-.1-.2-.3-.3-.6-.4z"/></svg>';
const waBtn=p=>p?`<span class="wabtn noprint" data-wa="${normPhone(p)}" role="link" tabindex="0" title="شات واتساب ${esc(p)}" aria-label="شات واتساب">${WASVG}</span>`:'';
/* صف الرقم في الفاتورة/الكشف: الرقم + أيقونة تفتح شات واتساب، أو تنبيه واضح إن مفيش رقم */
function invPhoneRow(label,phone){
  const p=String(phone||'').trim();
  if(!p)return `<div class="cl"><span>${esc(label)}</span><b style="color:#c92a2a;font-weight:700">مفيش رقم محفوظ</b></div>`;
  return `<div class="cl"><span>${esc(label)}</span><b style="direction:ltr">${esc(p)}${waBtn(p)}</b></div>`;
}
/* توضيح الفرق بين الزر الوردي (بيبعت ملف PDF) والأيقونة الخضرا (بتفتح الشات) */
const INV_NOTE=`<div class="muted noprint invnote">📤 الزر الوردي بيبعت الملف <b>PDF</b> على واتساب.<br>والأيقونة الخضرا جنب الرقم بتفتح شات الشخص على طول من غير ملف.</div>`;
/* ===== PDF حقيقي من أي شاشة فاتورة (html2canvas + jsPDF) ===== */
async function pdfFromEl(el,name,opts){
  opts=opts||{};
  await ssNeedPdf();
  if(!window.jspdf)throw new Error('no jspdf');
  const canvas=await html2canvas(el,{scale:2,backgroundColor:'#ffffff',useCORS:true});
  const pdf=new window.jspdf.jsPDF({unit:'pt',format:'a4',compress:true});
  const pw=pdf.internal.pageSize.getWidth(),ph=pdf.internal.pageSize.getHeight();
  const ratio=pw/canvas.width,pagePx=Math.floor(ph/ratio);
  /* v162: قصّ الصفحات عند حدود السطور عشان الصف ما يتقسمش على صفحتين */
  let cuts=null;
  if(opts.rowSafe){
    try{
      const box=el.getBoundingClientRect();
      if(box.height>0){
        const sy=canvas.height/box.height;
        cuts=[...el.querySelectorAll('tr')].map(n=>Math.round((n.getBoundingClientRect().bottom-box.top)*sy)).filter(v=>v>4).sort((a,b)=>a-b);
        cuts=[...new Set(cuts)];
      }
    }catch(e){cuts=null;}
  }
  let y=0,i=0;
  while(y<canvas.height){
    let h=Math.min(pagePx,canvas.height-y);
    if(cuts&&cuts.length&&y+h<canvas.height){
      let best=0;
      for(const c of cuts){if(c>y&&c<=y+h)best=c-y;}
      if(best>pagePx*0.22)h=best;
    }
    const c=document.createElement('canvas');c.width=canvas.width;c.height=h;
    c.getContext('2d').drawImage(canvas,0,y,canvas.width,h,0,0,canvas.width,h);
    if(i)pdf.addPage();
    pdf.addImage(c.toDataURL('image/jpeg',0.92),'JPEG',0,0,pw,h*ratio);
    y+=h;i++;
  }
  return new File([pdf.output('blob')],name,{type:'application/pdf'});
}
/* أيقونة الواتساب: span مش رابط عشان مايحصلش <a> جوه <a> في الكروت */
document.addEventListener('click',ev=>{
  const w=ev.target&&ev.target.closest?ev.target.closest('[data-wa]'):null;
  if(!w)return;
  ev.preventDefault();ev.stopPropagation();
  const n=w.getAttribute('data-wa');
  if(n)window.open('https://wa.me/'+n,'_blank','noopener');
},true);
const APP_VER='235';
/* v226: كاش محلي للقراءة السريعة — الشاشة تفتح بمحتواها فورًا وبعدين تتحدث في الخلفية */
function ssC(k){try{const v=localStorage.getItem('ssc_'+k);return v?JSON.parse(v):null;}catch(e){return null;}}
function ssPut(k,v){try{localStorage.setItem('ssc_'+k,JSON.stringify(v));}catch(e){}}
function ssForget(k){try{localStorage.removeItem('ssc_'+k);}catch(e){}}
/* v226: هيكل تحميل بدل شاشة فاضية */
function ssSkeleton(n){
  n=n||4;let h='<div class="skelwrap">';
  for(let i=0;i<n;i++)h+='<div class="skelcard"><div class="skl w60"></div><div class="skl w90"></div><div class="skl w40"></div></div>';
  return h+'</div>';
}
/* v226: مكتبات الـPDF بتتحمّل وقت الحاجة بس — مش على أول فتح */
let __pdfLoading=null;
function ssNeedPdf(){
  if(window.jspdf&&window.html2canvas)return Promise.resolve();
  if(__pdfLoading)return __pdfLoading;
  const load=src=>new Promise((res,rej)=>{const sc=document.createElement('script');sc.src=src;sc.async=true;sc.onload=()=>res();sc.onerror=()=>rej(new Error('مش عارف يحمّل '+src));document.head.appendChild(sc);});
  __pdfLoading=Promise.all([
    load('https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js'),
    load('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js')
  ]).then(()=>{__pdfLoading=null;}).catch(e=>{__pdfLoading=null;throw e;});
  return __pdfLoading;
}

const fmt=n=>(+n||0).toLocaleString('en-EG',{maximumFractionDigits:2});
const money=n=>fmt(n)+' ج.م';
const cairoDay=d=>new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
const fmtD=iso=>new Intl.DateTimeFormat('ar-EG',{timeZone:'Africa/Cairo',day:'numeric',month:'long',year:'numeric'}).format(new Date(iso));

/* ===== سجل التغييرات (who did what, old -> new) ===== */
const CH_ENT={ss_orders:'أوردر',ss_order_items:'قطعة',ss_payments:'دفعة',ss_bags:'باج',ss_bag_prices:'سعر في الباج',ss_sellers:'سيلر',supplier_ledger:'حركة سيلر',ss_traders:'تاجر',ss_trader_ledger:'حركة تاجر'};
const CH_ACT={insert:'إضافة',update:'تعديل',delete:'حذف',cancel:'إلغاء',adjust:'تسوية'};
const CH_LBL={customer_name:'اسم العميلة',customer_phone:'الموبايل',address:'العنوان',status:'الحالة',delivery:'الاستلام',delivery_fee:'الشحن',paid_egp:'المدفوع',paid_override:'المدفوع من العميل (يدوي)',notes:'ملاحظات',link:'لينك المنتج',bag_id:'الباج',description:'وصف القطعة',size:'المقاس',qty:'العدد',price_egp:'السعر',cost_egp:'التكلفة',amount:'المبلغ',method:'الطريقة',note:'ملاحظة',name:'الاسم',confirm_date:'تاريخ التأكيد',supplier_total:'إجمالي السيلر',seller_id:'السيلر',value_override:'قيمة مخصصة',phone:'الموبايل',kind:'النوع',entry_date:'التاريخ',amount_egp:'المبلغ',items:'القطع',item_key:'القطعة',seller_price:'سعر السيلر',label:'الاسم',trader_id:'التاجر',order_id:'الأوردر',entered_by:'سجّله'};
const CH_MONEY=/price|amount|fee|total|paid|cost/;
const dtBox=(id,val,ph)=>`<div style="position:relative;border:1.5px solid #e7d8dd;border-radius:12px;background:#fff;padding:11px 12px;font-size:14px;text-align:center"><span data-dtxt="${id}"${val?'':' class="muted"'}>${val?fmtD(String(val).slice(0,10)):(ph||'اختاري التاريخ')}</span><input id="${id}" type="date" value="${esc(String(val||'').slice(0,10))}" style="position:absolute;inset:0;width:100%;height:100%;opacity:0;border:0;margin:0;padding:0"></div>`;
document.addEventListener('change',e=>{const t=e.target;if(!t||t.type!=='date'||!t.id)return;const s=document.querySelector('[data-dtxt="'+t.id+'"]');if(!s||!t.value)return;s.textContent=fmtD(t.value);s.classList.remove('muted');},true);
const fmtDT=iso=>{try{return new Intl.DateTimeFormat('ar-EG',{timeZone:'Africa/Cairo',day:'numeric',month:'long',hour:'numeric',minute:'2-digit'}).format(new Date(iso));}catch(e){return String(iso||'');}};
function chWho(){try{return {actor_email:(me&&me.email)||'',actor_name:(me&&me.name)||''};}catch(e){return {actor_email:'',actor_name:''};}}
function chLabel(t,r){r=r||{};try{
  if(t==='ss_orders')return 'أوردر #'+(r.id||'');
  if(t==='ss_order_items')return 'قطعة «'+String(r.description||'').slice(0,30)+'» — أوردر #'+(r.order_id||'');
  if(t==='ss_payments')return 'دفعة '+money(+r.amount||0)+' — أوردر #'+(r.order_id||'');
  if(t==='ss_bags')return 'باج «'+(r.name||'')+'»';
  if(t==='ss_bag_prices')return 'سعر «'+(r.label||r.item_key||'')+'» في باج #'+(r.bag_id||'');
  if(t==='ss_sellers')return 'سيلر «'+(r.name||'')+'»';
  if(t==='supplier_ledger')return (r.kind==='paid'?'دفعة للسيلر ':'مستحق للسيلر ')+money(+r.amount_egp||0);
  if(t==='ss_traders')return 'تاجر «'+(r.name||'')+'»';
  if(t==='ss_trader_ledger')return (r.kind==='sale'?'فاتورة تاجر ':'دفعة من تاجر ')+money(+r.amount_egp||0);
}catch(e){}return CH_ENT[t]||t;}
function chVal(k,v){
  if(v===null||v===undefined||v==='')return '—';
  if(k==='note'){const nm=payMeta({note:String(v)}).note;return nm?nm.slice(0,60):'—';}
  if(Array.isArray(v))return v.length?v.map(x=>x&&x.desc?(x.desc+' '+(x.qty||1)+'×'+(x.price??'')):String(x)).join('، '):'—';
  if(typeof v==='object')return JSON.stringify(v);
  if(k==='kind')return ({paid:'دفعة',sale:'بضاعة',owed:'مستحق',payment:'دفعة',cost:'تكلفة'})[v]||String(v);
  if(typeof v==='number')return CH_MONEY.test(k)?money(v):String(v);
  if(/^\d{4}-\d{2}-\d{2}T/.test(v))return fmtDT(v);
  return String(v).slice(0,60);
}
function chDiff(t,b,a){
  const out=[];
  for(const k of Object.keys(CH_LBL)){
    const vb=b?b[k]:undefined, va=a?a[k]:undefined;
    if(!b){ if(va!==undefined&&va!==null&&va!=='')out.push([k,null,va]); }
    else if(!a){ if(vb!==undefined&&vb!==null&&vb!=='')out.push([k,vb,null]); }
    else if(String(vb??'')!==String(va??''))out.push([k,vb,va]);
  }
  return out;
}
const chFrom=sb.from.bind(sb);
async function chBefore(t,f){try{let q2=chFrom(t).select('*');for(const [m,k,v] of f){q2=(m==='in')?q2.in(k,v):q2.eq(k,v);}const r=await q2;return (r&&r.data)||[];}catch(e){return[];}}
function chWrite(row){try{chFrom('ss_changelog').insert(Object.assign({at:new Date().toISOString()},chWho(),row)).then(()=>{},()=>{});}catch(e){}}
function chWrap(b,st){
  if(!b||b.__chw)return b;
  b.__chw=1;
  const METH=['insert','update','upsert','delete','select','single','maybeSingle','order','limit','range','match','eq','in','is','not','or','filter','csv','count'];
  METH.forEach(m=>{
    const orig=b[m]; if(typeof orig!=='function')return;
    b[m]=function(){const a=[].slice.call(arguments);
      if(m==='insert'||m==='update'||m==='upsert'){st.op=(m==='upsert')?'insert':m;st.pay=a[0];}
      else if(m==='delete'){st.op='delete';}
      else if(m==='eq'||m==='in'||m==='match'||m==='is'){st.f.push([m,a[0],a[1]]);}
      const r=orig.apply(b,a); return (r===b)?b:chWrap(r,st);};
  });
  if(typeof b.then==='function'){
    const ot=b.then.bind(b);
    b.then=function(onF,onR){
      const p=(async()=>{
        let before=[];
        if(st.op==='update'||st.op==='delete')before=await chBefore(st.t,st.f);
        const res=await ot(function(x){return x;});
        try{
          if(st.op&&res&&!res.error){
            const rows=(res.data&&Array.isArray(res.data))?res.data:(res.data?[res.data]:[]);
            if(st.op==='insert'){
              const src=rows.length?rows:[].concat(st.pay||[]);
              src.forEach(function(r){chWrite({action:'insert',entity:st.t,entity_id:String((r&&r.id)||''),label:chLabel(st.t,r||st.pay||{}),before:null,after:r||st.pay||null});});
            }else if(before.length){
              before.forEach(function(b2){
                let a=null;
                if(st.op!=='delete'){a=rows.filter(function(x){return x&&String(x.id)===String(b2.id);})[0]||Object.assign({},b2,st.pay||{});}
                chWrite({action:st.op,entity:st.t,entity_id:String(b2.id),label:chLabel(st.t,b2),before:b2,after:a});
              });
            }else if(st.pay){
              chWrite({action:st.op,entity:st.t,entity_id:'',label:CH_ENT[st.t]||st.t,before:null,after:st.pay});
            }
          }
        }catch(e){}
        return res;
      })();
      return onF?p.then(onF,onR):p;
    };
  }
  return b;
}
sb.from=function(t){
  const q2=chFrom(t);
  if(!CH_ENT[t]||!q2)return q2;
  return chWrap(q2,{t:t,op:null,pay:null,f:[]});
};
let CHROWS=null,CHFILTER='all';
function chCard(r){
  const act=CH_ACT[r.action]||r.action;
  const col=r.action==='delete'?'#e03131':(r.action==='insert'?'#2f9e44':(r.action==='adjust'?'#a05d12':'#a61e4d'));
  let diffs=chDiff(r.entity,r.before,r.after);
  if(r.action==='insert')diffs=diffs.filter(function(x){return ['order_id','bag_id','seller_id','trader_id'].indexOf(x[0])<0;}).slice(0,5);
  const lines=diffs.slice(0,7).map(function(d){
    const k=d[0],b=d[1],a=d[2];
    const tail=(b!=null&&a!=null)?' → '+esc(chVal(k,a)):(a==null?'':' '+esc(chVal(k,a)));
    return '<div class="muted" style="font-size:13px">'+esc(CH_LBL[k]||k)+': '+(b==null?'':esc(chVal(k,b)))+tail+'</div>';
  }).join('');
  return '<div class="card" style="padding:10px 12px">'
    +'<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">'
    +'<span style="background:'+col+';color:#fff;border-radius:8px;padding:2px 8px;font-size:12px">'+esc(act)+'</span>'
    +'<b style="flex:1;font-size:14px">'+esc(r.label||CH_ENT[r.entity]||r.entity)+'</b></div>'
    +'<div class="muted" style="font-size:12px;margin-top:4px">'+esc(r.actor_name||r.actor_email||'—')+' · '+esc(fmtDT(r.at))+'</div>'
    +(lines?'<div style="margin-top:6px">'+lines+'</div>':'')+'</div>';
}
async function changelogScreen(){
  shell('سجل التغييرات','مين عدّل ومين حذف وامتى',ssSkeleton(4),'home');
  let rows=[];
  try{const r=await sb.from('ss_changelog').select('*').order('at',{ascending:false}).limit(300);rows=(r&&r.data)||[];}catch(e){}
  CHROWS=rows;
  const groups={orders:['ss_orders','ss_order_items','ss_payments'],bags:['ss_bags','ss_bag_prices','supplier_ledger','ss_sellers'],traders:['ss_traders','ss_trader_ledger']};
  const chips=[['all','الكل'],['orders','الأوردرات'],['bags','الباجات والسيلرز'],['traders','التجار']];
  const draw=function(){
    const f=CHFILTER;
    const shown=(f==='all')?rows:rows.filter(function(r){return (groups[f]||[]).indexOf(r.entity)>=0;});
    let out='<div class="row" style="flex-wrap:wrap;gap:6px;margin-bottom:10px">';
    chips.forEach(function(c){out+='<button class="chip'+(f===c[0]?' on':'')+'" data-chf="'+c[0]+'"'+(f===c[0]?' style="background:#a61e4d;color:#fff;border-color:#a61e4d"':'')+'>'+c[1]+'</button>';});
    out+='</div>';
    if(!shown.length){out+='<div class="card"><div class="muted">مفيش حاجة مسجّلة هنا لسه. أي تعديل أو حذف بعد كده هيتسجل لوحده.</div></div>';}
    else{let last='';shown.forEach(function(r){const d=cairoDay(new Date(r.at));if(d!==last){last=d;out+='<div class="mb mt"><b>'+esc(fmtD(r.at))+'</b></div>';}out+=chCard(r);});}
    const body=document.getElementById('chBody');
    if(body){body.innerHTML=out;
      body.querySelectorAll('[data-chf]').forEach(function(x){x.onclick=function(){CHFILTER=x.dataset.chf;draw();};});}
  };
  shell('سجل التغييرات','مين عدّل ومين حذف وامتى','<div id="chBody"></div>','home');
  draw();
}
const STATUSES=['جديد','اتطلب من شي إن','وصل','اتسلم'];
const BAGST=['مفتوح','اتأكد','وصل'];
const BAGSTC={'مفتوح':'st-جديد','اتأكد':'st-وصل','وصل':'st-اتسلم'};
const PAYMETHODS=['كاش','فودافون كاش','اتصالات كاش','إنستاباي'];
const methodOpts=v=>PAYMETHODS.map(m=>`<option ${m===v?'selected':''}>${m}</option>`).join('');
let BAGS=[];
let BAGS_ALL=[];
async function loadBagsAll(){return dq('bagsAll',async()=>{const {data}=await sb.from('ss_bags').select('*').order('created_at',{ascending:false});BAGS_ALL=data||[];return BAGS_ALL;});}
async function loadBags(){BAGS=await dq('bags',async()=>{const all=await loadBagsAll();return (all||[]).filter(b=>!bagOutOfBooks(b));});return BAGS;}
const bagById=id=>BAGS.find(b=>b.id===+id)||BAGS_ALL.find(b=>b.id===+id)||null;
function cairoOffsetMs(ts){
  const p=new Intl.DateTimeFormat('en-US',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).formatToParts(new Date(ts));
  const g=k=>+p.find(x=>x.type===k).value;
  return Date.UTC(g('year'),g('month')-1,g('day'),g('hour')%24,g('minute'),g('second'))-ts;
}
function shiftToDate(iso,dateStr){
  const d=new Date(iso||Date.now());
  const p=new Intl.DateTimeFormat('en-US',{timeZone:'Africa/Cairo',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}).formatToParts(d);
  const g=k=>+p.find(x=>x.type===k).value;
  const hh=g('hour')%24,mm=g('minute'),ss=g('second');
  let t=Date.UTC(+dateStr.slice(0,4),+dateStr.slice(5,7)-1,+dateStr.slice(8,10),hh,mm,ss);
  const base=t;
  t=base-cairoOffsetMs(base);
  t=base-cairoOffsetMs(t);
  return new Date(t).toISOString();
}
const itemBagOf=(o,i)=>{const v=(i&&i.bag_id!=null)?+i.bag_id:((o&&o.bag_id!=null)?+o.bag_id:null);return v||null;};
const itemSellerOf=(o,i)=>{const v=(i&&i.seller_id!=null)?+i.seller_id:null;if(v)return v;const b=bagById(itemBagOf(o,i));return (b&&b.seller_id)?+b.seller_id:null;};
/* ===== v152: حالة وصول المنتج من الباج ===== */
const pieceBagItem=(o,i)=>{try{const bid=itemBagOf(o,i);return (bid&&typeof window.bagItemMatch==='function')?window.bagItemMatch(bid,i.description):null;}catch(e){return null;}};
const pieceStateOf=(o,i)=>{try{const bid=itemBagOf(o,i);return (bid&&typeof window.bagItemState==='function')?window.bagItemState(bid,i.description):null;}catch(e){return null;}};
/* v158: عدّاد المنتجات — الكل / وصل / باقي (بيتحسب من علامة «وصل» في الباج) */
const orderSplit=(o)=>{let q=0,arr=0;((o&&o.ss_order_items)||[]).forEach(i=>{const n=+i.qty||1;const st=(i&&i.delivered)?'ok':pieceStateOf(o,i);q+=n;if(st!=='in')arr+=n;});return {q:q,arr:arr,rem:q-arr};};
const splitStrip=(sp,label)=>`<div class="ostrip"><span>${label||'المنتجات'} <b>${sp.q}</b></span><span class="g">وصل <b>${sp.arr}</b></span><span class="r">باقي <b>${sp.rem}</b></span></div>`;
const pieceNotArrived=(o,i)=>{try{const bid=itemBagOf(o,i);const st=(bid&&typeof window.bagItemState==='function')?window.bagItemState(bid,i.description):null;return st==='in';}catch(e){return false;}};
const etaShort=v=>{try{const s=String(v||'').slice(0,10);if(!s)return '';const d=new Date(s+'T00:00:00');if(isNaN(d.getTime()))return '';const today=cairoDay(new Date());const diff=Math.round((new Date(cairoDay(d)+'T00:00:00')-new Date(today+'T00:00:00'))/86400000);if(diff===0)return 'النهاردة';if(diff===1)return 'بكرة';if(diff===-1)return 'امبارح';if(diff<0)return 'فات معاده';return d.toLocaleDateString('ar-EG',{day:'numeric',month:'long'});}catch(e){return '';}};
const inBag=(o,bid)=>{const its=o.ss_order_items||[];if(!its.length)return +o.bag_id===+bid;return its.some(i=>itemBagOf(o,i)===+bid);};
const orderBagIds=o=>{const out=[];(o.ss_order_items||[]).forEach(i=>{const v=itemBagOf(o,i);if(v&&out.indexOf(v)<0)out.push(v);});if(!out.length&&o.bag_id)out.push(+o.bag_id);return out;};
function ibagOpts(o,i){
  const cur=(i.bag_id!=null)?+i.bag_id:null;
  const inh='زي الأوردر';
  return '<option value="" '+(cur==null?'selected':'')+'>'+inh+'</option>'+
    BAGS.map(b=>'<option value="'+b.id+'" '+(cur===b.id?'selected':'')+'>'+esc(b.name)+'</option>').join('');
}
function isellerOpts(o,i){
  const cur=(i&&i.seller_id!=null)?+i.seller_id:null;
  return '<option value="" '+(cur==null?'selected':'')+'>💼 زي باج القطعة</option>'+
    SELLERS.map(x=>'<option value="'+x.id+'" '+(cur===x.id?'selected':'')+'>'+esc(x.name)+'</option>').join('');
}
let SELLERS=[];
async function loadSellers(){SELLERS=await dq('sellers',async()=>{const {data}=await sb.from('ss_sellers').select('*').order('name');return data||[];});return SELLERS;}
const sellerById=id=>SELLERS.find(x=>x.id===+id);
const STC={'جديد':'st-جديد','اتطلب من شي إن':'st-اتطلب','وصل':'st-وصل','اتسلم':'st-اتسلم','ملغي':'st-ملغي'};
const USERS=[{email:'mohamedabdelmonemezzplusmember+zeinab@gmail.com',name:'زينب',ic:'👩🏻'},{email:'mohamedabdelmonemezzplusmember@gmail.com',name:'محمد',ic:'🧔🏻'}];
const SUGAR_EMAILS=USERS.map(u=>u.email);
const OWNER_EMAILS=['mohamedabdelmonemezzplusmember@gmail.com','mohamedabdelmonemezzplusmember+zeinab@gmail.com'];
const isOwner=em=>OWNER_EMAILS.indexOf(String(em||(me&&me.email)||'').toLowerCase())>=0;

/* ===== الإلغاء بدل المسح — مفيش مسح نهائي للحركات المالية من الواجهة =====
   الدفعات وحركات السيلر والتجار بتتحفظ والصف بيفضل، وبينكتب في أول الملاحظة:
   «⛔ملغية · اسم اللي لغى · التاريخ والوقت · الملاحظة الأصلية».
   الباجات والأوردرات ليها حالة (status) بتتحول لـ«ملغية»/«ملغي»،
   ومين لغاها وامتى بيتقرا من سجل التغييرات (action='cancel'). */
const CANCEL_TAG='⛔ملغية';
const isCancelled=r=>!!r&&String(r.note||'').trim().indexOf(CANCEL_TAG)===0;
const isBagCancelled=b=>!!b&&b.status==='ملغية';
const BAG_CLOSED='مقفول';
const isBagClosed=b=>!!b&&b.status===BAG_CLOSED;
const bagOutOfBooks=b=>isBagCancelled(b)||isBagClosed(b);
/* باج ١٩ نوفمبر (id=14) مستثنى صراحةً بقرار محمد: بيفضل على رقمه المحفوظ ومش بيتحسب من السطور */
const BAG_FROZEN_IDS=[14];
const bagFrozen=b=>!!b&&(isBagClosed(b)||BAG_FROZEN_IDS.indexOf(+b.id)>=0);
/* دفعات الباجات المقفولة: مربوطة بالباج مباشرة، أو كل توزيعها رايح على باجات مقفولة */
async function closedPaidSet(){
  let allocs=[];try{allocs=await getSupAlloc();}catch(e){}
  const m={};try{(BAGS_ALL||[]).forEach(b=>{if(isBagClosed(b))m[+b.id]=1;});}catch(e){}
  const tot={},cl={};
  (allocs||[]).forEach(a=>{const p=+a.payment_id;if(!p)return;tot[p]=(tot[p]||0)+(+a.amount_egp||0);if(m[+a.bag_id])cl[p]=(cl[p]||0)+(+a.amount_egp||0);});
  const out={};Object.keys(cl).forEach(p=>{if(Math.abs((cl[p]||0)-(tot[p]||0))<0.005)out[p]=1;});
  return out;
}
const paidOutOfAccount=(r,set)=>{if(!r)return false;if(r.bag_id!=null){try{if(isBagClosed(bagById(r.bag_id)))return true;}catch(e){}}return !!(set&&set[+r.id]);};
const isOrderCancelled=o=>!!o&&o.status==='ملغي';
function cancelStamp(){
  const who=(me&&me.name)||'';
  let when='';
  try{when=new Intl.DateTimeFormat('ar-EG',{timeZone:'Africa/Cairo',day:'numeric',month:'long',hour:'numeric',minute:'2-digit'}).format(new Date());}
  catch(e){when=new Date().toISOString().slice(0,16);}
  return CANCEL_TAG+' · '+who+' · '+when;
}
function cancelInfo(r){
  const s0=String((r&&r.note)||'').trim();
  if(s0.indexOf(CANCEL_TAG)!==0)return null;
  const parts=s0.split(' · ');
  return {who:parts[1]||'',when:parts[2]||'',note:parts.slice(3).join(' · ')};
}
const cxBadge=(who,when)=>'<span class="cxbadge">ملغية</span>'+(who?' <span class="muted" style="font-size:11.5px">'+esc(who)+(when?' · '+esc(when):'')+'</span>':'');
const cancelBadge=r=>{const ci=cancelInfo(r);return ci?cxBadge(ci.who,ci.when):'';};
let CANCELS={};
async function loadCancels(){
  const rows=await dq('cancels',async()=>{const {data}=await sb.from('ss_changelog').select('entity,entity_id,actor_name,at').eq('action','cancel').order('at',{ascending:false}).limit(1000);return data||[];});
  const m={};(rows||[]).forEach(r=>{const k=r.entity+':'+String(r.entity_id);if(!m[k])m[k]={who:r.actor_name||'',at:r.at};});
  CANCELS=m;return m;
}
const cancelBy=(t,id)=>{const c=CANCELS[t+':'+String(id)];return c?{who:c.who,when:fmtDT(c.at)}:null;};
async function chCancel(entity,entityId,label,before){
  try{await chFrom('ss_changelog').insert(Object.assign({at:new Date().toISOString()},chWho(),{action:'cancel',entity,entity_id:String(entityId),label:label||chLabel(entity,before||{}),before:before||null,after:null}));}catch(e){}
}

let me=null, settings={dueDays:7}, photoCache={};
const telHref=p=>'tel:'+String(p||'').replace(/[^0-9+]/g,'');
const daysSince=d=>{const t=new Date(d).getTime();if(!t)return 0;return Math.max(0,Math.floor((Date.now()-t)/86400000));};

/* theme */
function getTheme(){return localStorage.getItem('ss-theme')||'light';}
function applyTheme(){document.documentElement.dataset.theme=getTheme();
  document.querySelector('meta[name=theme-color]')?.setAttribute('content',getTheme()==='dark'?'#1e1218':'#d6336c');}
function toggleTheme(){localStorage.setItem('ss-theme',getTheme()==='dark'?'light':'dark');applyTheme();route();}
applyTheme();

function toast(msg){const t=document.createElement('div');t.className='toast';t.textContent=msg;document.body.appendChild(t);setTimeout(()=>t.remove(),2200);}
async function loadSettings(){
  const {data}=await sb.from('settings').select('*');
  (data||[]).forEach(r=>{
    if(r.key==='due_days')settings.dueDays=+r.value||7;
  });
  ssPut('settings',{dueDays:settings.dueDays});
}
function orderTotals(o){
  const items=(o.ss_order_items||[]).reduce((a,i)=>a+(+i.price_egp||0)*(+i.qty||1),0);
  const cost=(o.ss_order_items||[]).reduce((a,i)=>a+(+i.cost_egp||0)*(+i.qty||1),0);
  const total=items+(+o.delivery_fee||0);
  return {items,total,paid:+o.paid_egp||0,rem:total-(+o.paid_egp||0),cost,profit:items-cost};
}
/* v220: توقيع صور صفوف كتير في نداء واحد */
async function signedPhotoMap(pairs){
  const all=[...new Set((pairs||[]).flatMap(x=>(x&&x.paths)||[]).filter(Boolean))];
  if(all.length)await signedPhotos(all);
  const out={};
  (pairs||[]).forEach(x=>{if(!x)return;out[x.id]=(x.paths||[]).map(p=>photoCache[p]).filter(Boolean);});
  return out;
}
const PHOTO_INF={};
async function signedPhotos(paths){
  /* v219: توقيع مجمّع — نداء واحد لكل الصور. v223: نفس الصور ما تتطلبش مرتين في نفس اللحظة */
  const want=(paths||[]).filter(Boolean);
  const uniq=[...new Set(want)];
  const key=uniq.slice().sort().join('|');
  const miss=uniq.filter(p=>!photoCache[p]);
  if(miss.length){
    if(PHOTO_INF[key]){await PHOTO_INF[key];return want.map(p=>photoCache[p]).filter(Boolean);}
    let _done;PHOTO_INF[key]=new Promise(r=>{_done=r;});
    try{
      try{
        const {data}=await sb.storage.from('order-photos').createSignedUrls(miss,3600);
        (data||[]).forEach((d,i)=>{const p=(d&&d.path)||miss[i];if(d&&d.signedUrl)photoCache[p]=d.signedUrl;});
      }catch(e){}
      const left=miss.filter(p=>!photoCache[p]);
      if(left.length){
        await Promise.all(left.map(async p=>{
          try{const {data}=await sb.storage.from('order-photos').createSignedUrl(p,3600);if(data&&data.signedUrl)photoCache[p]=data.signedUrl;}catch(e){}
        }));
      }
    }finally{delete PHOTO_INF[key];_done&&_done();}
  }
  return want.map(p=>photoCache[p]).filter(Boolean);
}

/* ===== الدفعة: رقم مرجعي + صورة إيصال (الاتنين اختياري) ===== */
let PAYNEW={photo:''};
function payMeta(p){
  let note=String((p&&p.note)||''),ref='',photo='';
  const mr=note.match(/\[\[ref:([^\]]{0,160})\]\]/);
  if(mr){ref=mr[1].trim();note=note.replace(mr[0],' ');}
  const mp=note.match(/\[\[ph:([^\]]{0,300})\]\]/);
  if(mp){photo=mp[1].trim();note=note.replace(mp[0],' ');}
  return {ref,photo,note:note.replace(/\s{2,}/g,' ').trim()};
}
function payNoteBuild(note,ref,photo){
  let s=String(note||'').trim();
  if(ref){const r2=String(ref).replace(/[\[\]]/g,'').trim();if(r2)s+=(s?' ':'')+'[[ref:'+r2+']]';}
  if(photo){const p2=String(photo).replace(/[\[\]]/g,'').trim();if(p2)s+=(s?' ':'')+'[[ph:'+p2+']]';}
  return s.trim();
}
async function fillPayPhotos(root){
  const els=[...((root||document).querySelectorAll('img[data-payph]'))];
  await Promise.all(els.map(async e=>{
    const pth=e.getAttribute('data-payph');if(!pth)return;
    try{const u=(await signedPhotos([pth]))[0];if(u)e.src=u;}catch(err){}
  }));
}

function openPhotoBox(urls,i,ctx){
  urls=(urls||[]).filter(Boolean);if(!urls.length)return;
  let k=Math.max(0,Math.min(i||0,urls.length-1));
  const d=document.createElement('div');d.className='lbx';
  const draw=()=>{d.innerHTML='<button class="x" data-lbx="x">✕</button><img src="'+urls[k]+'" alt="صورة">'
    +(ctx&&(ctx.onReplace||ctx.onDelete)?'<div class="lbbtns">'
        +(ctx.onReplace?'<button data-lbx="rep">🔄 غيّر الصورة</button>':'')
        +(ctx.onDelete?'<button data-lbx="del" class="del">🗑 امسح الصورة</button>':'')+'</div>':'')
    +(urls.length>1?'<button class="pv" data-lbx="p">›</button><button class="nx" data-lbx="n">‹</button><div class="c">'+(k+1)+' / '+urls.length+'</div>':'');};
  const close=()=>{d.remove();document.removeEventListener('keydown',key);};
  const key=e=>{if(e.key==='Escape')close();};
  d.onclick=e=>{const b=e.target.closest('[data-lbx]'),a=b&&b.dataset.lbx;
    if(a==='x'||(!b&&e.target===d))return close();
    if(a==='p'){k=(k-1+urls.length)%urls.length;draw();}
    if(a==='n'){k=(k+1)%urls.length;draw();}
    if(a==='rep'&&ctx&&ctx.onReplace){close();ctx.onReplace(k);return;}
    if(a==='del'&&ctx&&ctx.onDelete){close();ctx.onDelete(k);return;}};
  draw();document.body.appendChild(d);document.addEventListener('keydown',key);
}

/* ===== data cache (45s في الذاكرة + نسخة محفوظة على الجهاز) — بيتفضى مع أي كتابة ===== */
const DC={};
const SSD='ssd_';
function ssdGet(k){try{const s=localStorage.getItem(SSD+k);if(!s)return null;const o=JSON.parse(s);return o&&o.v!==undefined?o:null;}catch(e){return null;}}
function ssdPut(k,v){try{const s=JSON.stringify({v,at:Date.now()});if(s.length<400000)localStorage.setItem(SSD+k,s);}catch(e){}}
function ssdClear(){try{Object.keys(localStorage).filter(x=>x.indexOf(SSD)===0).forEach(x=>localStorage.removeItem(x));}catch(e){}}
function dqBust(){Object.keys(DC).forEach(k=>delete DC[k]);ssdClear();}
const DCF={};   /* v223: طلبات شغالة — نفس المفتاح مايتكررش على الشبكة */
let __rrT=0;
function routeSoon(){clearTimeout(__rrT);__rrT=setTimeout(()=>{try{route();}catch(e){}},250);}
async function dq(key,fn,ttl=45){
  let e=DC[key];
  if(e&&(Date.now()-e.t)<ttl*1000)return e.v;
  if(DCF[key])return DCF[key];
  if(!e){const s=ssdGet(key);if(s){DC[key]={t:0,v:s.v};e=DC[key];}}   /* v233: آخر بيانات محفوظة ترجع فورًا */
  if(e){
    if(!e.r){e.r=1;fn().then(v=>{
      const old=JSON.stringify(e.v),nw=JSON.stringify(v);
      DC[key]={t:Date.now(),v};ssdPut(key,v);
      if(old!==nw&&!document.querySelector('input:focus,textarea:focus,select:focus')&&!/^#\/(new|edit)/.test(location.hash))routeSoon();
    }).catch(()=>{e.r=0;});}
    return e.v;
  }
  DCF[key]=(async()=>{try{const v=await fn();DC[key]={t:Date.now(),v};ssdPut(key,v);return v;}finally{delete DCF[key];}})();
  return DCF[key];
}
const getOrders=()=>dq('orders',async()=>(await getOrdersAll()).filter(o=>o.status!=='ملغي'));
const getOrdersAll=()=>dq('ordersAll',async()=>{const {data}=await sb.from('ss_orders').select('*,ss_order_items(*)').order('created_at',{ascending:false});return data||[];});
const getPayments=()=>dq('pays',async()=>{const {data}=await sb.from('ss_payments').select('*');return data||[];});
const getSupLedgerAll=()=>dq('supLedAll',async()=>{const {data}=await sb.from('supplier_ledger').select('*').order('created_at',{ascending:false});return data||[];});
const getSupLedger=()=>dq('supLed',async()=>(await getSupLedgerAll()).filter(r=>!isCancelled(r)));
const getFormNew=()=>dq('formNew',async()=>{const {data}=await sb.from('orders').select('*').eq('status','جديد').order('created_at',{ascending:false});return data||[];},20);
const getTraders=()=>dq('traders',async()=>{const {data}=await sb.from('ss_traders').select('*').order('name');return data||[];});
const getTraderLedgerAll=()=>dq('traderLedAll',async()=>{const {data}=await sb.from('ss_trader_ledger').select('*');return data||[];});
const getTraderLedger=()=>dq('traderLed',async()=>(await getTraderLedgerAll()).filter(r=>!isCancelled(r)));

/* network helpers: timeout wrapper + photo compression + direct upload */
function withTimeout(p,ms,label){
  let to;const t=new Promise((_,rej)=>{to=setTimeout(()=>rej(new Error('timeout:'+label)),ms);});
  return Promise.race([p,t]).finally(()=>clearTimeout(to));
}
async function compressPhoto(file){
  try{
    let img;
    try{img=await createImageBitmap(file);}
    catch(e){img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=URL.createObjectURL(file);});}
    const max=1280;let w=img.width,h=img.height;
    if(Math.max(w,h)>max){const s=max/Math.max(w,h);w=Math.round(w*s);h=Math.round(h*s);}
    const c=document.createElement('canvas');c.width=w;c.height=h;
    c.getContext('2d').drawImage(img,0,0,w,h);
    const blob=await new Promise(res=>c.toBlob(res,'image/jpeg',0.82));
    if(blob&&blob.size<file.size)return blob;
  }catch(e){}
  return file;
}
async function uploadPhotoOnce(path,blob,contentType){
  const {data:{session}}=await sb.auth.getSession();
  const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),60000);
  try{
    const r=await fetch(SUPA_URL+'/storage/v1/object/order-photos/'+path,{
      method:'POST',signal:ctl.signal,
      headers:{apikey:SUPA_KEY,Authorization:'Bearer '+((session&&session.access_token)||SUPA_KEY),'Content-Type':contentType||'image/jpeg'},
      body:blob});
    if(!r.ok)throw new Error('upload '+r.status);
  }finally{clearTimeout(to);}
}
async function uploadPhoto(path,blob,contentType){
  try{await withTimeout(uploadPhotoOnce(path,blob,contentType),60000,'upload1');}
  catch(e){console.warn('photo upload retry',e);
    await withTimeout(uploadPhotoOnce(path,blob,contentType),60000,'upload2');}
}

/* ===== رجوع (بيرجع للشاشة اللي جيت منها فعلاً) ===== */
let NAV=[];
function navPush(h){const cur=h||location.hash||'#/home';if(NAV[NAV.length-1]!==cur){NAV.push(cur);if(NAV.length>40)NAV.shift();}}
function backFallback(h){
  let m;
  if((m=h.match(/^#\/order\/(\d+)/)))return '#/order/'+m[1];
  if((m=h.match(/^#\/bags\/(\d+)/)))return '#/bags/'+m[1];
  if(h.indexOf('#/sellers/')===0)return '#/sellers';
  if(h.indexOf('#/traders/')===0)return '#/traders';
  if(h.indexOf('#/customer/')===0)return '#/orders';
  if(h==='#/import')return '#/orders';
  if(h==='#/dues')return '#/summary';
  return '#/home';
}
function goBack(fallback){
  const cur=location.hash||'#/home';
  while(NAV.length&&NAV[NAV.length-1]===cur)NAV.pop();
  const prev=NAV[NAV.length-1];
  const target=(prev&&prev!==cur)?prev:(fallback||'#/home');
  if(target!==cur)location.hash=target;
}
function hasBackLink(wrap){
  if(!wrap)return true;
  if(wrap.querySelector('[data-back],.back'))return true;
  return Array.from(wrap.querySelectorAll('a,button')).some(e=>(e.textContent||'').indexOf('رجوع')>-1);
}
function ensureBack(){
  if(typeof DRAWER_NAV!=='undefined'&&DRAWER_NAV)return;
  const wrap=document.querySelector('.wrap');
  if(!wrap)return;
  const h=location.hash||'#/home';
  if(h==='#/home'||h==='#/'||h==='')return;
  if(hasBackLink(wrap))return;
  const fb=backFallback(h);
  const a=document.createElement('a');
  a.className='btn ghost noprint';
  a.setAttribute('data-back','1');
  a.setAttribute('href',fb);
  a.style.cssText='text-decoration:none;display:flex;margin-bottom:12px';
  a.textContent='→ رجوع';
  a.addEventListener('click',ev=>{ev.preventDefault();goBack(fb);});
  wrap.insertBefore(a,wrap.firstChild);
}
document.addEventListener('click',ev=>{
  const a=(ev.target&&ev.target.closest)?ev.target.closest('a[href^="#/"]'):null;
  if(!a||a.hasAttribute('data-back'))return;
  if((a.textContent||'').indexOf('رجوع')<0)return;
  ev.preventDefault();
  goBack(a.getAttribute('href'));
});

/* ===== grid / list view (الاختيار محفوظ لكل شاشة) ===== */
const viewKey=n=>'ss-view-'+n;
const getView=n=>{try{return localStorage.getItem(viewKey(n))||'list';}catch(e){return 'list';}};
const setView=(n,v)=>{try{localStorage.setItem(viewKey(n),v);}catch(e){}};
function viewToggle(n){
  const v=getView(n);
  return `<div class="vt noprint" data-vt="${n}">
    <button type="button" data-v="grid" class="${v==='grid'?'on':''}" aria-label="شبكة">▦</button>
    <button type="button" data-v="list" class="${v==='list'?'on':''}" aria-label="قائمة">☰</button>
  </div>`;
}
function bindViewToggle(n,rerender){
  document.querySelectorAll('.vt[data-vt="'+n+'"] button').forEach(b=>{
    b.onclick=()=>{setView(n,b.dataset.v);rerender();};
  });
}

/* shell */
const DRAWER_NAV=(()=>{try{return new URLSearchParams(location.search).get('nav')!=='old';}catch(e){return true;}})();
function shell(title,sub,body,tab){
  try{const mm=(location.hash||'').match(/^#\/order\/(\d+)\/invoice/);document.title=(mm&&window.__invTitle)?(window.__invTitle+' | شوجر ستور'):'شوجر ستور | الأوردرات';}catch(e){}
  const __H=location.hash||'#/home';
  const __isHome=(__H==='#/home'||__H==='#/'||__H==='');
  root.innerHTML=`
  <div class="topbar">
    <img src="logo.jpg" alt="شوجر ستور">
    ${DRAWER_NAV?'<button class="iconbtn" id="menuBtn" title="القائمة">☰</button>':''}
    <div class="tt"><b>${title}</b><span>${sub||''}</span></div>
    <button class="iconbtn bagsq" id="bagsBtn" title="الباجات">👜</button>
    <button class="iconbtn" id="searchBtn" title="بحث سريع">🔍</button>
    <button class="iconbtn" id="calcBtn" title="حاسبة السعر">🧮</button>
    <button class="iconbtn" id="themeBtn" title="المظهر">${getTheme()==='dark'?'☀️':'🌙'}</button>
    ${__isHome?'':'<button class="iconbtn" id="backBtn" title="رجوع" aria-label="رجوع"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M12 5l7 7-7 7"/></svg></button>'}
  </div>
  <div class="wrap">${body}</div>
  <nav class="tabbar">
    <a href="#/home" class="${tab==='home'?'on':''}"><span class="ic">🏠</span>الرئيسية</a>
    <a href="#/orders" class="${tab==='orders'?'on':''}"><span class="ic">📦</span>أوردرات</a>
    <a href="#/new" class="${tab==='new'?'on':''}"><span class="ic">➕</span>جديد</a>
    <a href="#/money" class="${tab==='money'?'on':''}"><span class="ic">💰</span>الفلوس</a>
    <a href="#/accounts" class="${tab==='accounts'?'on':''}"><span class="ic">👥</span>حسابات</a>
    <a href="#/summary" class="${tab==='summary'?'on':''}"><span class="ic">📊</span>ملخص</a>
    <a href="#/settings" class="${tab==='settings'?'on':''}"><span class="ic">⚙️</span>إعدادات</a>
  </nav>`;
  document.body.classList.add('calm');
  try{const __w=document.querySelector('.wrap');if(__w)__w.dataset.scr=(((location.hash||'#/home').replace(/^#\//,'').split('/')[0])||'home');}catch(e){}
  document.getElementById('themeBtn').onclick=toggleTheme;
  const __bk=document.getElementById('backBtn');
  if(__bk)__bk.onclick=()=>goBack(backFallback(location.hash||'#/home'));
  document.getElementById('calcBtn').onclick=()=>{location.hash='#/calc';};
  document.getElementById('searchBtn').onclick=()=>{location.hash='#/search';};
  document.getElementById('bagsBtn').onclick=()=>{location.hash='#/bags';};
  if(String(location.hash||'').indexOf('#/bags')===0){const bb=document.getElementById('bagsBtn');if(bb)bb.classList.add('on');}
  if(DRAWER_NAV){
    document.body.classList.add('drnav');
    const tb=document.querySelector('.tabbar');if(tb)tb.remove();
    ['bagsBtn','calcBtn','searchBtn'].forEach(id=>{const el=document.getElementById(id);if(el)el.remove();});
    const mb=document.getElementById('menuBtn');if(mb)mb.onclick=()=>openDrawer();
    mountDrawer();
  }
}

/* ===== الستارة (القائمة الجانبية) ===== */
const DRAWER_ITEMS=[
  {g:'الرئيسية'},
  ['#/home','🏠','الرئيسية'],
  ['#/alerts','🔔','محتاج تصرف'],
  {g:'الشغل اليومي'},
  ['#/orders','📦','الأوردرات'],
  ['#/new','➕','أوردر جديد'],
  ['#/assign','🧩','تعيين المنتجات'],
  ['#/search','🔍','بحث سريع'],
  ['#/quick','🛍','منتجات فوري'],
  {g:'الحسابات'},
  ['#/bags','👜','الباجات'],
  ['#/sellers','💼','السيلرات'],
  ['#/traders','🏬','تجار الجملة'],
  ['#/dues','👥','العملاء والمتأخرات'],
  ['#/accounts','🧾','كل الحسابات'],
  {g:'الفلوس والتقارير'},
  ['#/money','💰','الفلوس'],
  ['#/summary','📊','الملخص'],
  ['#/log','🗂','سجل التغييرات'],
  ['#/reviews','⭐','تقييمات العملاء'],
  ['#/notes','📝','الملاحظات'],
  ['#/calc','🧮','حاسبة السعر'],
  {g:'الإعدادات'},
  ['#/settings','⚙️','الإعدادات']
];
function drawerHtml(){
  const cur=location.hash||'#/home';
  const nm=(me&&me.name)||'شوجر ستور';
  const items=DRAWER_ITEMS.map(it=>{
    if(it.g)return `<div class="dg">${esc(it.g)}</div>`;
    const on=(it[0]==='#/home'?(cur==='#/home'||cur==='#/'||cur===''):cur===it[0])?'on':'';
    return `<a class="di ${on}" href="${it[0]}"><span class="dic">${it[1]}</span>${esc(it[2])}</a>`;
  }).join('');
  return `<div class="dh"><img src="logo.jpg" alt=""><div class="dt"><b>شوجر ستور</b><span>${esc(nm)} · أوردرات وحسابات</span></div><button class="iconbtn" id="drClose" title="قفل">✕</button></div>${items}`;
}
function mountDrawer(){
  const o=document.getElementById('dr'),ob=document.getElementById('drbg');
  if(o)o.remove(); if(ob)ob.remove();
  const bg=document.createElement('div');bg.className='drbg';bg.id='drbg';bg.onclick=closeDrawer;document.body.appendChild(bg);
  const d=document.createElement('div');d.className='drawer';d.id='dr';d.innerHTML=drawerHtml();document.body.appendChild(d);
  const cl=document.getElementById('drClose');if(cl)cl.onclick=closeDrawer;
  d.querySelectorAll('a.di').forEach(a=>a.addEventListener('click',()=>closeDrawer()));
}
function openDrawer(){const d=document.getElementById('dr'),b=document.getElementById('drbg');if(d)d.classList.add('on');if(b)b.classList.add('on');}
function closeDrawer(){const d=document.getElementById('dr'),b=document.getElementById('drbg');if(d)d.classList.remove('on');if(b)b.classList.remove('on');}

/* ===== account not allowed ===== */
function notAllowedScreen(email){
  root.innerHTML=`
  <div class="login">
    <img src="logo.jpg" alt="شوجر ستور">
    <h1>شوجر ستور</h1>
    <p>الحساب ده مش تابع لشوجر ستور</p>
    <div class="card"><div class="muted" style="direction:ltr;text-align:center">${esc(email||'')}</div></div>
    <div class="muted mb" style="font-size:13px">سجّل خروج وادخل بحساب زينب أو محمد.</div>
    <button class="btn" id="outNow">🚪 خروج ودخول بحساب تاني</button>
  </div>`;
  document.getElementById('outNow').onclick=async()=>{await sb.auth.signOut();me=null;location.hash='';loginScreen();};
}

/* ===== password recovery ===== */
async function handleRecovery(){
  const h=location.hash||'';
  if(!/type=recovery/.test(h))return false;
  const p=new URLSearchParams(h.replace(/^#/,''));
  const at=p.get('access_token'),rt=p.get('refresh_token');
  const emsg=p.get('error_description')||p.get('error');
  history.replaceState(null,'',location.pathname);
  if(emsg||!at){toast('اللينك مش شغال، اطلبي واحد جديد');loginScreen();return true;}
  const {error}=await sb.auth.setSession({access_token:at,refresh_token:rt||''});
  if(error){toast('اللينك انتهت صلاحيته، اطلبي واحد جديد');loginScreen();return true;}
  resetPasswordScreen();
  return true;
}
function resetPasswordScreen(){
  root.innerHTML=`
  <div class="login">
    <img src="logo.jpg" alt="شوجر ستور">
    <h1>باسورد جديد</h1>
    <p>اكتبي الباسورد الجديد (١٢ حرف على الأقل)</p>
    <div class="field"><input type="password" id="np" placeholder="الباسورد الجديد" autocomplete="new-password"></div>
    <div class="field"><input type="password" id="np2" placeholder="تاني مرة" autocomplete="new-password"></div>
    <button class="btn" id="ns">💾 احفظي الباسورد</button>
    <div id="err"></div>
    <p class="mt"><button class="chip" id="th">${getTheme()==='dark'?'☀️ وش فاتح':'🌙 وش غامق'}</button></p>
  </div>`;
  document.getElementById('th').onclick=toggleTheme;
  const err=document.getElementById('err');
  document.getElementById('ns').onclick=async()=>{
    const a=document.getElementById('np').value,b=document.getElementById('np2').value;
    err.innerHTML='';
    if(a.length<12){err.innerHTML='<div class="err">الباسورد لازم ١٢ حرف على الأقل</div>';return;}
    if(a!==b){err.innerHTML='<div class="err">الباسوردين مش زي بعض</div>';return;}
    const btn=document.getElementById('ns');
    btn.disabled=true;btn.innerHTML='<span class="spin"></span>';
    const {error}=await sb.auth.updateUser({password:a});
    btn.disabled=false;btn.textContent='💾 احفظي الباسورد';
    if(error){err.innerHTML='<div class="err">'+esc(error.message||'حصلت مشكلة، حاولي تاني')+'</div>';return;}
    await sb.auth.signOut();me=null;
    toast('الباسورد اتغير ✅ ادخلي بيه');
    loginScreen();
  };
}

/* ===== login ===== */
function loginScreen(picked){
  picked=picked||USERS[0];
  root.innerHTML=`
  <div class="login">
    <img src="logo.jpg" alt="شوجر ستور">
    <h1>شوجر ستور</h1>
    <p>سيستم الأوردرات</p>
    <div class="userpick">
      ${USERS.map(u=>`<button data-e="${u.email}" class="${u.email===picked.email?'on':''}">${u.ic} ${u.name}</button>`).join('')}
    </div>
    <div class="field"><input type="password" id="pw" inputmode="text" placeholder="الباسورد" autocomplete="current-password"></div>
    <button class="btn" id="go">دخول</button>
    <div id="err"></div>
    <p class="mt"><button class="chip" id="fp">نسيت الباسورد؟</button></p>
    <div id="fpBox" style="display:none">
      <div class="field"><input id="fpEm" inputmode="email" dir="ltr" style="text-align:left" placeholder="الإيميل" value="${esc(picked.email)}"></div>
      <button class="btn ghost" id="fpGo">📧 ابعتيلي لينك استعادة</button>
    </div>
    <p class="mt"><button class="chip" id="th">${getTheme()==='dark'?'☀️ وش فاتح':'🌙 وش غامق'}</button></p>
  </div>`;
  root.querySelectorAll('.userpick button').forEach(b=>b.onclick=()=>loginScreen(USERS.find(u=>u.email===b.dataset.e)));
  document.getElementById('th').onclick=toggleTheme;
  const pw=document.getElementById('pw');
  const go=async()=>{
    document.getElementById('err').innerHTML='';
    if(!pw.value)return;
    document.getElementById('go').innerHTML='<span class="spin"></span>';
    const {error}=await sb.auth.signInWithPassword({email:picked.email,password:pw.value});
    if(error){document.getElementById('err').innerHTML=`<div class="err">الباسورد مش صح، جربي تاني</div>`;document.getElementById('go').textContent='دخول';return;}
    me=picked; await loadSettings(); location.hash='#/home'; route();
  };
  document.getElementById('go').onclick=go;
  document.getElementById('fp').onclick=()=>{
    const b=document.getElementById('fpBox');
    b.style.display=b.style.display==='none'?'':'none';
  };
  document.getElementById('fpGo').onclick=async()=>{
    const em=(document.getElementById('fpEm').value||'').trim().toLowerCase();
    const err=document.getElementById('err');
    if(!em||!em.includes('@')||em.length<5){err.innerHTML='<div class="err">اكتبي الإيميل صح</div>';return;}
    const btn=document.getElementById('fpGo');
    btn.disabled=true;btn.innerHTML='<span class="spin"></span>';
    const {error}=await sb.auth.resetPasswordForEmail(em,{redirectTo:location.origin+location.pathname});
    btn.disabled=false;btn.textContent='📧 ابعتيلي لينك استعادة';
    err.innerHTML=error
      ? '<div class="err">مش عارفين نبعت دلوقتي، حاولي تاني بعد شوية</div>'
      : '<div class="muted" style="color:var(--green);font-weight:800;margin-top:10px">لو الإيميل ده مسجل، لينك تغيير الباسورد هيوصله خلال دقيقة. بصي في الرسايل والسبام.</div>';
  };
  pw.onkeydown=e=>{if(e.key==='Enter')go();};
  pw.focus();
}

/* ===== orders list ===== */
let listFilter='الكل', listQ='';
async function ordersScreen(){
  shell('الأوردرات','كل طلبات العملا',`<div class="center" style="padding:40px"><span class="spin"></span></div>`,'orders');
  const [orders,formNew]=await Promise.all([getOrdersAll(),getFormNew(),loadBags(),loadCancels()]);
  const counts={'الكل':(orders||[]).length};
  STATUSES.concat(['ملغي']).forEach(s=>counts[s]=(orders||[]).filter(o=>o.status===s).length);
  counts['عليها باقي']=(orders||[]).filter(o=>orderTotals(o).rem>0).length;
  counts['مش في باج']=(orders||[]).filter(o=>!orderBagIds(o).length).length;
  const norm=s=>String(s||'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي');
  let list=(orders||[]);
  if(listFilter==='عليها باقي')list=list.filter(o=>orderTotals(o).rem>0);
  else if(listFilter==='مش في باج')list=list.filter(o=>!orderBagIds(o).length);
  else if(listFilter!=='الكل')list=list.filter(o=>o.status===listFilter);
  if(listQ.trim()){const t=norm(listQ);list=list.filter(o=>norm(o.customer_name).includes(t)||(o.customer_phone||'').includes(listQ.trim()));}
  const wrap=document.querySelector('.wrap');
  wrap.innerHTML=`
    ${(formNew||[]).length?`<div class="card" style="border-color:var(--pink)"><b>📨 في ${formNew.length} طلب من فورم العملاء</b><div class="muted mb">لسه متضافش هنا</div><a class="btn sm" href="#/import" style="text-decoration:none;color:#fff;display:flex">راجعيهم وضيفيهم</a></div>`:''}
    <div class="field"><input id="q" placeholder="🔍 دوّر بالاسم أو الموبايل" value="${esc(listQ)}"></div>
    ${viewToggle('orders')}
    <div class="tabbar2">${['الكل','عليها باقي','مش في باج'].concat(STATUSES,['ملغي']).map(s=>`<button class="tbtn ${listFilter===s?'on':''}" data-s="${s}">${s}${counts[s]?' '+counts[s]:''}</button>`).join('')}</div>
    <div class="chips" style="margin-bottom:10px"><a class="chip" href="#/bags" style="text-decoration:none">👜 الباجات</a><a class="chip" href="#/assign" style="text-decoration:none">🧩 تعيين المنتجات</a></div>
    <div id="lst" class="${getView('orders')==='grid'?'grid2':''}">
    ${list.length?list.map(o=>{const t=orderTotals(o);return `
      <a class="card ocard ${t.rem>0?'tint-red':'tint-green'}" href="#/order/${o.id}">
        <div class="h"><b>${esc(o.customer_name)}</b><span class="st ${STC[o.status]||''}">${o.status}</span></div>
        ${isOrderCancelled(o)?`<div>${cxBadge((cancelBy('ss_orders',o.id)||{}).who||'',(cancelBy('ss_orders',o.id)||{}).when||'')}</div>`:''}
        <div class="muted"><span style="white-space:nowrap">${esc(o.customer_phone||'')}${waBtn(o.customer_phone)}</span> · ${fmtD(o.created_at)}${(()=>{const bs=orderBagIds(o).map(x=>bagById(x)).filter(Boolean);if(!bs.length)return '';return ' · 👜 '+esc(bs[0].name)+(bs.length>1?' +'+(bs.length-1):'');})()}</div>
        <div class="nums"><span>الإجمالي <b>${money(t.total)}</b></span><span>المدفوع <b>${money(t.paid)}</b></span>${t.rem>0?`<span>الباقي <b style="color:var(--red)">${money(t.rem)}</b></span>`:'<span style="color:var(--green)">✅ خالص</span>'}</div>
      </a>`;}).join(''):'<div class="empty"><span class="ic">📭</span>مفيش أوردرات هنا</div>'}
    </div>`;
  bindViewToggle('orders',ordersScreen);
  wrap.querySelectorAll('.tbtn[data-s]').forEach(c=>c.onclick=()=>{listFilter=c.dataset.s;ordersScreen();});
  const q=document.getElementById('q');
  q.oninput=()=>{listQ=q.value;clearTimeout(q._t);q._t=setTimeout(ordersScreen,350);};
  if(listQ){q.focus();q.setSelectionRange(q.value.length,q.value.length);}
}

/* ===== import from customer form ===== */
async function importScreen(){
  shell('طلبات الفورم','اللي جه من لينك العملا',ssSkeleton(4),'orders');
  const rows=await getFormNew();
  const wrap=document.querySelector('.wrap');
  if(!rows||!rows.length){wrap.innerHTML='<div class="empty"><span class="ic">✅</span>مفيش طلبات جديدة من الفورم</div>';return;}
  wrap.innerHTML=rows.map(o=>`
    <div class="card">
      <div class="h" style="display:flex"><b style="flex:1">${esc(o.customer_name||'بدون اسم')}</b><span class="muted">${fmtD(o.created_at)}</span></div>
      <div class="muted">${esc(o.customer_phone||'')} ${o.product?'· '+esc(o.product):''} ${o.size_color?'· '+esc(o.size_color):''}</div>
      ${o.shein_link?`<div class="muted" style="direction:ltr;text-align:right;font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(o.shein_link)}</div>`:''}
      <button class="btn sm mt" data-id="${o.id}">➕ ضيفيها للأوردرات</button>
    </div>`).join('');
  wrap.querySelectorAll('button[data-id]').forEach(b=>b.onclick=async()=>{
    b.innerHTML='<span class="spin"></span>';b.disabled=true;
    const o=rows.find(r=>r.id==b.dataset.id);
    let egp=o.price_egp;
    const {data:nw,error}=await sb.from('ss_orders').insert({
      customer_name:o.customer_name||'بدون اسم',customer_phone:o.customer_phone,
      delivery:o.shipping?'توصيل':'استلام',paid_egp:o.paid_egp||0,notes:o.notes,
      link:o.shein_link,photos:o.photos||[],entered_by:me.name,source:'الفورم'}).select().single();
    dqBust();
    if(error){toast('حصلت مشكلة، حاولي تاني');b.disabled=false;b.textContent='➕ ضيفيها للأوردرات';return;}
    if(o.product||o.size_color||egp!=null)
      await sb.from('ss_order_items').insert({order_id:nw.id,description:o.product,size:o.size_color,qty:1,price_egp:egp||0});
      dqBust();
    await sb.from('orders').update({status:'مستلم'}).eq('id',o.id);
    dqBust();
    toast('اتضافت ✅');importScreen();
  });
}

/* ===== new order ===== */
let draftItems=[];
async function newScreen(){
  draftItems=[{description:'',size:'',qty:1,price_egp:'',cost_egp:''}];
  await loadBags();
  const openBags=BAGS.slice();
  shell('أوردر جديد','يتكتب في نص دقيقة ⚡',`
  <form id="f">
    <div class="card">
      <div class="field"><label>اسم العميل *</label><input name="customer_name" required placeholder="مثال: منى أحمد"></div>
      <div class="row">
        <div class="field"><label>الموبايل</label><input name="customer_phone" inputmode="tel" placeholder="01xxxxxxxxx"></div>
        <div class="field"><label>العنوان</label><input name="address" placeholder="المنطقة / الشارع"></div>
      </div>
      <div class="field"><label>صور المنتج</label>
        <div class="ppick" id="pp"><label class="add">＋<input type="file" id="pfile" accept="image/*" multiple hidden></label></div>
      </div>
      <div class="field"><label>لينك شي إن (اختياري)</label><input name="link" inputmode="url" placeholder="https://..."></div>
      <div class="field"><label>👜 الباج (اختياري)</label>
        <select name="bag_id"><option value="">من غير باج</option>${openBags.map(b=>`<option value="${b.id}">${esc(b.name)}${b.confirm_date?' · '+fmtD(b.confirm_date):''} (${b.status})</option>`).join('')}</select>
      </div>
    </div>
    <div id="custBox"></div>
    <div class="card">
      <div class="mb"><b>القطع المطلوبة</b></div>
      <div class="row" style="margin-bottom:8px">
        <div class="field" style="margin:0"><label style="font-size:11.5px">سعر الصرف (ريال ← جنيه)</label><input id="rateIn" inputmode="decimal" placeholder="مثال: 12.90" value="${(JSON.parse(localStorage.getItem('ss_calc')||'{}').r)||''}"></div>
        <div class="field" style="margin:0"><label style="font-size:11.5px">المكسب الافتراضي %</label><input id="margIn" inputmode="decimal" placeholder="مثال: 35" value="${(JSON.parse(localStorage.getItem('ss_calc')||'{}').m)||''}"></div>
      </div>
      <div class="muted" style="font-size:11.5px;margin-bottom:8px">مش لازم: اكتبي سعر القطعة بالمصري على طول، أو اكتبي سعر شي إن بالريال وهو يتحسب لوحده.</div>
      <div id="items"></div>
      <button type="button" class="btn ghost sm" id="addItem">＋ قطعة تانية</button>
    </div>
    <div class="card">
      <div class="field"><label>التسليم</label>
        <div class="seg" id="dlvSeg">
          <button type="button" data-v="استلام" class="on">🙋‍♀️ العميل يستلم</button>
          <button type="button" data-v="توصيل">🛵 توصيل</button>
        </div>
      </div>
      <div class="row">
        <div class="field" id="dlvFeeF" style="display:none"><label>الشحن (ج.م)</label><input name="delivery_fee" inputmode="decimal" placeholder="0"></div>
        <div class="field"><label>العربون المدفوع (ج.م)</label><input name="paid_egp" inputmode="decimal" placeholder="0"></div>
      </div>
      <div class="field"><label>ملاحظات</label><textarea name="notes" placeholder="أي حاجة زيادة..."></textarea></div>
    </div>
    <div class="card tbox" id="liveTot"></div>
    <button class="btn" id="save">💾 احفظي الأوردر</button>
  </form>`,'new');

  const photos=[];
  const draftToken='t'+Date.now().toString(36)+Math.random().toString(36).slice(2,10);
  const pp=document.getElementById('pp'), pfile=document.getElementById('pfile');
  const drawPhotos=()=>{
    pp.querySelectorAll('.th').forEach(x=>x.remove());
    photos.forEach((p,i)=>{
      const d=document.createElement('div');d.className='th';
      d.innerHTML=`<img src="${p.url}"><i>✕</i>`;
      d.querySelector('i').onclick=()=>{photos.splice(i,1);drawPhotos();};
      pp.prepend(d);
    });
  };
  pfile.onchange=()=>{
    [...pfile.files].forEach(f=>photos.push({file:f,url:URL.createObjectURL(f)}));
    pfile.value='';drawPhotos();
  };

  const itemsEl=document.getElementById('items');
  const liveTot=document.getElementById('liveTot');
  const f=document.getElementById('f');

  /* ملف العميلة: لو رقم قديم، هاتي أوردراتها وكمّلي بياناتها */
  const custBox=document.getElementById('custBox');
  let custT=null;
  f.customer_phone.addEventListener('input',()=>{
    clearTimeout(custT);
    custT=setTimeout(async()=>{
      const ph=f.customer_phone.value.trim();
      if(ph.length<6){custBox.innerHTML='';return;}
      const {data:prev}=await sb.from('ss_orders').select('id,customer_name,address,created_at,status,delivery_fee,ss_order_items(price_egp,qty)')
        .eq('customer_phone',ph).order('created_at',{ascending:false}).limit(5);
      if(f.customer_phone.value.trim()!==ph)return;
      if(!prev||!prev.length){custBox.innerHTML='';return;}
      const last=prev[0];
      if(!f.customer_name.value.trim()&&last.customer_name)f.customer_name.value=last.customer_name;
      if(!f.address.value.trim()&&last.address)f.address.value=last.address;
      custBox.innerHTML=`<div class="card" style="border-color:var(--pink)">
        <div class="mb"><b>💕 عميلة راجعة — عندها ${prev.length} ${prev.length===1?'أوردر':'أوردرات'} قبل كده</b></div>
        ${prev.map(p=>{
          const tot=(p.ss_order_items||[]).reduce((a,i)=>a+(+i.price_egp||0)*(+i.qty||1),0)+(+p.delivery_fee||0);
          return `<a href="#/order/${p.id}" style="display:flex;justify-content:space-between;padding:6px 0;text-decoration:none;color:inherit;border-top:1px solid var(--line)">
            <span>#${p.id} · ${fmtD(p.created_at)}</span><span class="muted">${p.status} · ${money(tot)}</span></a>`;}).join('')}
      </div>`;
    },600);
  });
  const drawItems=()=>{
    itemsEl.innerHTML=draftItems.map((it,i)=>`
      <div class="itemrow">
        ${draftItems.length>1?`<button type="button" class="del" data-i="${i}">🗑</button>`:''}
        <div class="g">
          <div class="field" style="flex:3;margin:0"><input data-k="description" data-i="${i}" placeholder="وصف القطعة" value="${esc(it.description)}"></div>
          <div class="field" style="flex:2;margin:0"><input data-k="size" data-i="${i}" placeholder="المقاس" value="${esc(it.size)}"></div>
        </div>
        <div class="g mt">
          <div class="field" style="margin:0"><input data-k="qty" data-i="${i}" inputmode="numeric" placeholder="العدد" value="${it.qty}"></div>
          <div class="field" style="margin:0"><input data-k="price_egp" data-i="${i}" inputmode="decimal" placeholder="سعر البيع بالجنيه" value="${it.price_egp}"></div>
          <div class="field" style="margin:0"><input data-k="cost_egp" data-i="${i}" inputmode="decimal" placeholder="سعر الشراء (اختياري)" value="${it.cost_egp||''}"></div>
        </div>
        <div class="g mt">
          <div class="field" style="margin:0"><input data-k="riyal" data-i="${i}" inputmode="decimal" placeholder="سعر شي إن (ريال) — اختياري" value="${it.riyal||''}"></div>
          <div class="field" style="margin:0"><input data-k="margin" data-i="${i}" inputmode="decimal" placeholder="مكسب % (اختياري)" value="${it.margin!=null?it.margin:''}"></div>
        </div>
      </div>`).join('');
    itemsEl.querySelectorAll('input').forEach(inp=>inp.oninput=()=>{
      const i=+inp.dataset.i,k=inp.dataset.k;
      draftItems[i][k]=k==='qty'?(+inp.value||1):inp.value;
      if(k==='riyal'||k==='margin'||k==='price_egp')fromRiyal(i,k);
      calc();
    });
    itemsEl.querySelectorAll('.del').forEach(d=>d.onclick=()=>{draftItems.splice(+d.dataset.i,1);drawItems();calc();});
  };
  const rateVal=()=>+document.getElementById('rateIn').value||0;
  const margVal=()=>{const m=document.getElementById('margIn').value;return m===''?(+JSON.parse(localStorage.getItem('ss_calc')||'{}').m||0):+m;};
  const fromRiyal=(i,src)=>{
    const it=draftItems[i];if(!it)return;
    const r=+it.riyal||0, rate=rateVal();
    if(src==='price_egp')return; // typed the EGP price by hand: leave it
    if(r>0&&rate>0){
      const m=it.margin!==''&&it.margin!=null?+it.margin:margVal();
      const egp=Math.round(r*rate*(1+m/100)*100)/100;
      it.price_egp=egp;
      const el=itemsEl.querySelector(`input[data-k="price_egp"][data-i="${i}"]`);
      if(el)el.value=egp;
    }
  };
  const persistCalc=()=>{const c=JSON.parse(localStorage.getItem('ss_calc')||'{}');c.r=document.getElementById('rateIn').value;c.m=document.getElementById('margIn').value;localStorage.setItem('ss_calc',JSON.stringify(c));};
  ['rateIn','margIn'].forEach(id=>document.getElementById(id).oninput=()=>{persistCalc();draftItems.forEach((it,idx)=>{if(+it.riyal>0)fromRiyal(idx,'riyal');});calc();});
  let delvMode='استلام';
  const calc=()=>{
    const items=draftItems.reduce((a,it)=>a+(+it.price_egp||0)*(+it.qty||1),0);
    const dlv=delvMode==='توصيل'?(+f.delivery_fee.value||0):0;
    const paid=+f.paid_egp.value||0;
    const total=items+dlv;
    liveTot.innerHTML=`
      <div class="l"><span>القطع</span><b>${money(items)}</b></div>
      ${dlv?`<div class="l"><span>الشحن</span><b>${money(dlv)}</b></div>`:''}
      <div class="l tot"><span>الإجمالي</span><b>${money(total)}</b></div>
      <div class="l"><span>العربون</span><b>${money(paid)}</b></div>
      <div class="l rem"><span>الباقي على العميل</span><b>${money(total-paid)}</b></div>`;
  };
  drawItems();calc();
  ['delivery_fee','paid_egp'].forEach(n=>f[n].oninput=calc);
  // small hint if the customer being typed already has a note
  const notesAll=await getNotes();
  const hint=document.createElement('div');
  hint.id='custNoteHint';
  hint.style.cssText='font-size:12.5px;margin-top:6px;color:var(--red);font-weight:800';
  f.customer_phone.parentElement.insertAdjacentElement('afterend',hint);
  const updHint=()=>{
    const k='p'+String(f.customer_phone.value||'').replace(/\D/g,'');
    if(k==='p'){hint.textContent='';return;}
    const hits=(notesAll||[]).filter(n=>n.entity_kind==='customer'&&String(n.entity_key)===k&&!n.done);
    hint.textContent=hits.length?'📝 عندها '+hits.length+' ملاحظة: '+hits[0].body.slice(0,50):'';
  };
  f.customer_phone.addEventListener('input',updHint);
  document.getElementById('addItem').onclick=()=>{draftItems.push({description:'',size:'',qty:1,price_egp:'',cost_egp:'',riyal:'',margin:''});drawItems();calc();};
  document.querySelectorAll('#dlvSeg button').forEach(b=>b.onclick=()=>{
    delvMode=b.dataset.v;
    document.querySelectorAll('#dlvSeg button').forEach(x=>x.classList.toggle('on',x===b));
    const feeF=document.getElementById('dlvFeeF');
    if(delvMode==='توصيل'){feeF.style.display='';}
    else{feeF.style.display='none';f.delivery_fee.value='';}
    calc();
  });

  f.onsubmit=async e=>{
    e.preventDefault();
    const sv=document.getElementById('save');
    const reEnable=()=>{sv.innerHTML='💾 احفظي الأوردر';sv.disabled=false;};
    sv.disabled=true;
    let ord=null;
    try{
      if(photos.length){
        const paths=[];let i=0;
        for(const p of photos){
          i++;
          sv.innerHTML=`<span class="spin"></span> بترفع الصور (${i}/${photos.length})...`;
          const blob=await withTimeout(compressPhoto(p.file),30000,'compress');
          const ext=blob===p.file?((p.file.name.split('.').pop()||'jpg').toLowerCase()):'jpg';
          const path=`ss/${Date.now()}-${Math.random().toString(36).slice(2,8)}.${ext}`;
          await uploadPhoto(path,blob,blob.type||'image/jpeg');
          paths.push(path);
        }
        photos.paths=paths;
      }
      sv.innerHTML='<span class="spin"></span> بيتحفظ...';
      const payload={
        customer_name:f.customer_name.value.trim(),customer_phone:f.customer_phone.value.trim(),
        address:f.address.value.trim(),delivery:delvMode,delivery_fee:delvMode==='توصيل'?(+f.delivery_fee.value||0):0,
        paid_egp:+f.paid_egp.value||0,notes:f.notes.value.trim(),link:f.link.value.trim(),
        photos:photos.paths||[],entered_by:me.name,client_token:draftToken,bag_id:+f.bag_id.value||null};
      try{
        const {data:o2,error}=await withTimeout(sb.from('ss_orders').insert(payload).select().single(),30000,'order');
        dqBust();
        if(error)throw error;
        ord=o2;
      }catch(err){
        const {data:ex}=await sb.from('ss_orders').select('*').eq('client_token',draftToken).maybeSingle();
        if(ex)ord=ex;else throw err;
      }
      const items=draftItems.filter(it=>it.description||it.price_egp);
      try{
        if(items.length){
          const {data:cur}=await sb.from('ss_order_items').select('id').eq('order_id',ord.id);
          if(!cur||!cur.length)
            await withTimeout(sb.from('ss_order_items').insert(items.map(it=>({
              order_id:ord.id,description:it.description,size:it.size,qty:+it.qty||1,
              price_egp:+it.price_egp||null,cost_egp:+it.cost_egp||null}))),30000,'items');
            dqBust();
        }
        if((+f.paid_egp.value||0)>0){
          const {data:ps}=await sb.from('ss_payments').select('id').eq('order_id',ord.id);
          if(!ps||!ps.length)
            await withTimeout(sb.from('ss_payments').insert({order_id:ord.id,amount:+f.paid_egp.value,method:'عربون',note:'عربون الحجز'}),30000,'pay');
            dqBust();
        }
      }catch(e2){
        toast('الأوردر اتحفظ، بس في تفاصيل محتاجة مراجعة');
        location.hash='#/order/'+ord.id;
        return;
      }
      toast('الأوردر اتحفظ ✅');
      location.hash='#/order/'+ord.id;
    }catch(err){
      console.warn('save failed',err);
      toast('النت بطيء أو قطع - الأوردر متسجلش، دوسي حفظ تاني');
      reEnable();
    }
  };
}

/* ===== order detail ===== */
let ED={item:null,ship:false,info:false,pay:null,paid:false};
const numIn=v=>{const n=parseFloat(String(v||'').replace(/[^\d.]/g,''));return isFinite(n)?n:NaN;};
function itemEditor(i){
  const isNew=!i;i=i||{};
  return `<div class="edcard">
    <div class="mb"><b>${isNew?'قطعة جديدة':'تعديل القطعة'}</b></div>
    <div class="field"><label>اسم المنتج</label><input id="ie-d" value="${esc(i.description||'')}" placeholder="مثلاً فستان"></div>
    <div class="row">
      <div class="field" style="flex:1"><label>المقاس / اللون</label><input id="ie-s" value="${esc(i.size||'')}"></div>
      <div class="field" style="flex:0 0 84px"><label>العدد</label><input id="ie-q" inputmode="numeric" value="${i.qty||1}"></div>
    </div>
    <div class="row">
      <div class="field" style="flex:1"><label>سعر البيع (ج.م) للقطعة</label><input id="ie-p" inputmode="decimal" placeholder="لو فاضي = محتاج تسعير" value="${i.price_egp??''}"></div>
      <div class="field" style="flex:1"><label>سعر الشراء (اختياري)</label><input id="ie-c" inputmode="decimal" value="${i.cost_egp??''}"></div>
    </div>
    <div class="row">
      <div class="field" style="flex:1"><label>👜 باج القطعة</label><select id="ie-bag"><option value="">من غير باج</option>${BAGS.map(b=>`<option value="${b.id}" ${(i.bag_id!=null&&+i.bag_id===b.id)?'selected':''}>${esc(b.name)}</option>`).join('')}</select></div>
      <div class="field" style="flex:1"><label>💼 سيلر القطعة</label><select id="ie-sel"><option value="">زي باج القطعة</option>${SELLERS.map(x=>`<option value="${x.id}" ${(i.seller_id!=null&&+i.seller_id===x.id)?'selected':''}>${esc(x.name)}</option>`).join('')}</select></div>
    </div>
    ${isNew?'':`<div class="field"><label>لو هتشيلي القطعة — السبب (بيتسجل في السجل)</label><select id="ie-why"><option value="اترجعت من العميلة">اترجعت من العميلة</option><option value="هتتنقل لباج تانية">هتتنقل لباج تانية</option><option value="غلطة تسجيل">غلطة تسجيل</option></select></div>`}
    <div class="row">
      <button class="btn green sm" data-isave="${isNew?'new':i.id}">حفظ</button>
      <button class="btn ghost sm" id="ie-x" style="flex:none;width:auto">إلغاء</button>
      ${isNew?'':`<button class="btn line sm" data-idel="${i.id}" style="flex:none;width:auto">🗑 حذف القطعة</button>`}
    </div>
  </div>`;
}
/* نقل قطعة بين الأوردرات أو فصلها في أوردر لوحدها — بيتغير الأوردر بس، القطعة تفضل زي ما هي */
function moveEditor(o,i,all){
  const others=(all||[]).filter(x=>+x.id!==+o.id&&x.status!=='ملغي'&&custKey(x)===custKey(o))
    .sort((a,c)=>String(c.created_at).localeCompare(String(a.created_at)));
  const split=ED.moveMode==='split';
  return `<div class="edcard">
    <div class="mb"><b>${split?'✂️ فصل «':'↔ نقل «'}${esc(i.description||'قطعة')}${split?'» في أوردر لوحده':'» لأوردر تاني'}</b></div>
    <div class="muted" style="font-size:12px;margin-bottom:8px">هيتغير الأوردر بس — القطعة تفضل زي ما هي: الاسم، السعر، التكلفة، الباج، السيلر، وتاريخ التسجيل.</div>
    ${split?'':`<div class="field"><label>الأوردر الجديد</label>
      <select id="mv-ord">
        <option value="">➕ أوردر جديد للعميلة</option>
        ${others.map(x=>{const t=orderTotals(x),bb=x.bag_id?bagById(x.bag_id):null;return `<option value="${x.id}">#${x.id} · ${fmtD(x.created_at)} · ${esc(x.status)} · ${money(t.total)}${bb?' · 👜 '+esc(bb.name):''}</option>`;}).join('')}
      </select></div>`}
    <div class="muted" id="mv-prev" style="font-size:12px;line-height:1.9;margin:6px 0"></div>
    <div class="muted" id="mv-warn" style="font-size:12px;color:var(--red);font-weight:800;margin-bottom:6px"></div>
    <div class="row"><button class="btn green sm" id="mv-save">${split?'افصل في أوردر جديد':'انقل القطعة'}</button><button class="btn ghost sm" id="mv-x" style="flex:none;width:auto">إلغاء</button></div>
  </div>`;
}
let EDID=null;
async function detailScreen(id){
  if(EDID!==+id){ED={item:null,move:null,moveMode:null,ship:false,info:false,pay:null,paid:false};EDID=+id;PAYNEW={photo:''};ED.payPh=undefined;}
  shell('تفاصيل الأوردر','',ssSkeleton(4),'orders');
  const [oList,paysAll]=await Promise.all([getOrdersAll(),getPayments(),loadBags(),loadSellers()]);
  const o=oList.find(x=>+x.id===+id);
  if(!o){document.querySelector('.wrap').innerHTML='<div class="empty">الأوردر مش موجود</div>';return;}
  const pays=paysAll.filter(p=>+p.order_id===+id).sort((a,c)=>String(c.created_at).localeCompare(String(a.created_at)));
  const oBag=o.bag_id?bagById(o.bag_id):null;
  const t=orderTotals(o);
  const photos=await signedPhotos(o.photos);
  let adj=[];try{adj=(await dq('adj'+id,async()=>{const {data}=await sb.from('ss_changelog').select('*').eq('entity','ss_orders').eq('entity_id',String(id)).eq('action','adjust').order('at',{ascending:false}).limit(5);return data||[];}))||[];}catch(e){adj=[];}
  const curIdx=STATUSES.indexOf(o.status);
  document.querySelector('.wrap').innerHTML=`
    <div class="card">
      <div style="display:flex;align-items:center;gap:8px">
        <a href="#/customer/${encodeURIComponent(custKey(o))}" style="flex:1;text-decoration:none;color:inherit"><b class="big">${esc(o.customer_name)}</b><div class="muted" style="font-size:11.5px">📋 سجل العميلة</div></a>
        <span class="st ${STC[o.status]||''}">${o.status}</span>
      </div>
      <div class="muted">أوردر #${o.id} · ${fmtD(o.created_at)}${o.entered_by?' · سجّله '+esc(o.entered_by):''}${o.source&&o.source!=='app'?' · '+esc(o.source):''}</div>
      <button class="btn ghost sm mt noprint" id="info-edit">✏️ تعديل بيانات الأوردر</button>
      ${ED.info?`<div class="edcard">
        <div class="field"><label>اسم العميلة</label><input id="oi-n" value="${esc(o.customer_name||'')}"></div>
        <div class="field"><label>الموبايل</label><input id="oi-p" inputmode="tel" value="${esc(o.customer_phone||'')}"></div>
        <div class="field"><label>العنوان</label><input id="oi-a" value="${esc(o.address||'')}"></div>
        <div class="field"><label>الاستلام</label><select id="oi-d"><option ${o.delivery==='توصيل'?'selected':''} value="توصيل">🛵 توصيل</option><option ${o.delivery!=='توصيل'?'selected':''} value="استلام">🙋‍♀️ العميل يستلم</option></select></div>
        <div class="field"><label>ملاحظات</label><textarea id="oi-t">${esc(o.notes||'')}</textarea></div>
        <div class="field"><label>لينك المنتج</label><input id="oi-l" dir="ltr" value="${esc(o.link||'')}"></div>
        <div class="row"><button class="btn green sm" id="oi-save">حفظ</button><button class="btn ghost sm" id="oi-x" style="flex:none;width:auto">إلغاء</button></div>
      </div>`:''}
      <a class="btn ghost sm mt noprint" href="#/order/${o.id}/label" style="text-decoration:none;display:flex">🏷️ ملصق الأوردر (للطباعة)</a>
      <div class="mt">
        ${o.customer_phone?`<div>📞 <a href="${esc(telHref(o.customer_phone))}" style="color:var(--pink);font-weight:800">${esc(o.customer_phone)}</a>${waBtn(o.customer_phone)}</div>`:''}
        ${o.address?`<div>📍 ${esc(o.address)}</div>`:''}
        <div>${o.delivery==='توصيل'?'🛵 توصيل':'🙋‍♀️ العميل يستلم'}</div>
        ${(()=>{const ids=orderBagIds(o);if(ids.length<2)return '';return `<div>🧩 مقسّم على ${ids.length} باجات: ${ids.map(x=>esc((bagById(x)||{}).name||'')).filter(Boolean).join(' · ')}</div>`;})()}
        ${oBag?`<div>👜 <a href="#/bags/${oBag.id}" style="color:var(--pink);font-weight:800;text-decoration:none">${esc(oBag.name)}</a>${oBag.confirm_date?' · تأكيد '+fmtD(oBag.confirm_date):''} · ${oBag.status}</div>`:''}
        ${safeUrl(o.link)?`<div style="direction:ltr;text-align:right"><a href="${esc(safeUrl(o.link))}" target="_blank" rel="noopener noreferrer" style="color:var(--pink);font-size:13px;word-break:break-all">🔗 لينك شي إن</a></div>`:''}
        ${o.notes?`<div class="muted mt">📝 ${esc(o.notes)}</div>`:''}
      </div>
      ${photos.length?`<div class="photos mt">${photos.map((u,ix)=>`<div class="phcell"><a href="${u}" target="_blank" rel="noopener noreferrer"><img src="${u}" loading="lazy" decoding="async"></a><div class="phbtns noprint"><button type="button" data-phrep="${ix}" title="تغيير الصورة">🔄 غيّر</button><button type="button" class="del" data-phdel="${ix}" title="مسح الصورة">🗑 امسح</button></div></div>`).join('')}</div>`:''}
      <div class="noprint order-photo-add">
        <label for="order-photo-add">${photos.length?'➕ صورة تانية':'➕ إضافة صورة'}</label>
        <input type="file" id="order-photo-add" accept="image/*" aria-label="إضافة صورة للأوردر">
        <span class="muted">تغيير الصورة أو مسحها مش بيغير أي رقم.</span>
      </div>
      <input type="file" id="phfile" accept="image/*" hidden>
    </div>
    <div class="card noprint">
      <div class="mb"><b>👜 الباج</b></div>
      <div class="row">
        <div class="field" style="margin:0;flex:1"><select id="bagSel"><option value="">من غير باج</option>${BAGS.map(b=>`<option value="${b.id}" ${+o.bag_id===b.id?'selected':''}>${esc(b.name)} (${b.status})</option>`).join('')}</select></div>
        <button class="btn sm" id="bagSave" style="flex:none;width:auto">حفظ</button>
      </div>
      <div class="muted mt" style="font-size:12px">ده بيحوّل كل قطع الأوردر للباج ده ويلغي أي توزيع فردي. لو عايزة توزيع مختلف، اختاري باج كل قطعة من تحت.</div>
    </div>
    <div class="card noprint">
      <div class="mb"><b>حالة الأوردر</b></div>
      <div class="steps">
        ${STATUSES.map((s,i)=>`<button data-s="${s}" class="${i<curIdx?'done':i===curIdx?'now':''}">${s}</button>`).join('')}
      </div>
      ${o.status!=='ملغي'?`<button class="chip" id="cancel">إلغاء الأوردر</button>`:''}
    </div>
    <div class="card">
      <div class="mb" style="display:flex;align-items:center;gap:8px"><b style="flex:1">القطع</b>${ED.item==='new'?'':`<button class="chip noprint" id="ie-add">➕ قطعة</button>`}</div>
      ${splitStrip(orderSplit(o))}
      ${(o.ss_order_items||[]).slice().sort((a,c)=>a.id-c.id).map(i=>{const bi=pieceBagItem(o,i);const deliv=!!i.delivered;const notArr=!deliv&&!!(bi&&bi.item.st!=='ok');const etaTxt=(notArr&&bi&&bi.item.stEta)?etaShort(bi.item.stEta):'';return ED.item===i.id?itemEditor(i):ED.move===i.id?moveEditor(o,i,oList):`
        <div class="itm order-item">
          <div class="d">
            <b class="order-item-name" title="${esc(i.description||'قطعة')}">${esc(i.description||'قطعة')}</b>
            <div class="order-item-summary">
              <span class="muted">${i.size?esc(i.size)+' · ':''}العدد: ${esc(i.qty||1)}</span>
              ${(+i.price_egp||0)>0?`<span class="pr">${money((+i.price_egp||0)*(+i.qty||1))}</span>`:`<span class="needp">⚠️ محتاج تسعير</span>`}
            </div>
            <div class="pstatus">
              ${notArr?`<span class="pbadge miss">⏳ ناقص — لسه ما وصلش</span>`:''}
              ${deliv?`<span class="pbadge ok">✅ وصل للعميل</span>`:''}
              ${etaTxt?`<span class="pmeta">${esc(etaTxt)}</span>`:''}
            </div>
            ${notArr&&bi.item.stNote?`<div class="pmeta pnotestrip">📝 ${esc(bi.item.stNote)}</div>`:''}
            <button class="chip noprint pdeliv ${deliv?'on':''}" data-pdeliv="${i.id}">${deliv?'↩️ تراجع عن التسليم':'✅ وصل للعميل'}</button>
            ${BAGS.length?`<div class="ibagrow noprint"><span>👜</span><select data-ibag="${i.id}" aria-label="باج القطعة">${ibagOpts(o,i)}</select></div>`:''}
            ${SELLERS.length?`<div class="ibagrow noprint"><span>💼</span><select data-isel="${i.id}" aria-label="سيلر القطعة">${isellerOpts(o,i)}</select></div>`:''}
          </div>
          <div class="order-item-actions noprint">
            <button class="chip" data-iedit="${i.id}">✏️ تعديل</button>
            <button class="chip" data-imove="${i.id}" title="نقل لأوردر تاني">↔ نقل</button>
            <button class="chip" data-isplit="${i.id}" title="فصل في أوردر لوحده">✂️ فصل</button>
          </div>
        </div>`;}).join('')||(ED.item==='new'?'':'<div class="muted">مفيش قطع مسجلة</div>')}
      ${ED.item==='new'?itemEditor(null):''}
      <div class="tbox mt">
        <div class="l"><span>القطع</span><b>${money(t.items)}</b></div>
        ${ED.ship?`<div class="l" style="gap:6px"><span>الشحن</span><input id="ship-v" inputmode="decimal" value="${+o.delivery_fee||0}" style="width:90px;text-align:center;border:1.5px solid var(--line);border-radius:10px;padding:6px;font:inherit"><button class="chip" id="ship-save">حفظ</button><button class="chip" id="ship-x">إلغاء</button></div>`:`<div class="l"><span>الشحن</span><b>${money(o.delivery_fee||0)} <button class="chip noprint" id="ship-edit">✏️ تعديل</button></b></div>`}
        <div class="l tot"><span>الإجمالي</span><b>${money(t.total)}</b></div>
        ${ED.paid?`<div class="l" style="gap:6px"><span>المدفوع</span><input id="paid-v" inputmode="decimal" value="${t.paid}" style="width:95px;text-align:center;border:1.5px solid var(--line);border-radius:10px;padding:6px;font:inherit"><button class="chip" id="paid-save">حفظ</button><button class="chip" id="paid-x">إلغاء</button></div>
        <div class="field" style="margin:8px 0 0"><label style="font-size:11.5px">سبب التعديل (بيتسجل في السجل)</label><input id="paid-why" value="المنتج رجع" placeholder="مثال: المنتج رجع واتنقل لباج تانية"></div>
        <div class="muted" id="paid-prev" style="font-size:12px"></div>`:`<div class="l"><span>المدفوع</span><b style="color:var(--green)">${money(t.paid)} <button class="chip noprint" id="paid-edit">✏️ تعديل</button></b></div>`}
        <div class="l rem"><span>الباقي</span><b>${money(t.rem)}</b></div>
        ${(adj||[]).map(a=>`<div class="muted" style="font-size:12px;color:#a05d12">🧾 ${esc(a.label||'')} · ${esc(fmtDT(a.at))}</div>`).join('')}
        ${t.cost>0?`<div class="l"><span>سعر الشراء</span><b>${money(t.cost)}</b></div>
        <div class="l"><span>الربح</span><b style="color:var(--green)">${money(t.profit)}</b></div>`:''}
      </div>
    </div>
    ${o.customer_phone?`<div class="card noprint">
      <div class="mb"><b>📤 رسايل واتساب للعميلة</b></div>
      <div class="row">
        <a class="btn ghost sm" style="text-decoration:none" target="_blank" rel="noopener noreferrer" href="${waLink(o.customer_phone,`أهلًا ${o.customer_name} 🌸\nطلبك من شوجر ستور وصل 🎉\nهنكلمك للتسليم قريب 💕`)}">📦 الأوردر وصل</a>
        <a class="btn ghost sm" style="text-decoration:none" target="_blank" rel="noopener noreferrer" href="${waLink(o.customer_phone,`شكرًا يا ${o.customer_name} 💕\nطلبك اتسلم — يارب يعجبك 🌸\nولو محتاجة أي حاجة إحنا موجودين`)}">✅ الأوردر اتسلم</a>
      </div>
      ${t.rem>0?`<a class="btn sm mt" style="text-decoration:none" target="_blank" rel="noopener noreferrer" href="${waLink(o.customer_phone,`أهلًا ${o.customer_name} يا قمر 🌸\nمعاكي شوجر ستور 💕\nفاكراكي بالباقي على طلبك رقم #${o.id}: ${money(t.rem)}\nوشكرًا ليكي دايمًا`)}">💰 فاكرها بالباقي (${money(t.rem)})</a>`:''}
    </div>`:''}
    <div class="card noprint">
      <div class="mb"><b>الدفعات</b></div>
      ${(pays||[]).map(p=>ED.pay===p.id?`<div class="edcard">
        <div class="mb"><b>تعديل الدفعة</b></div>
        <div class="row"><div class="field" style="flex:1"><label>المبلغ</label><input id="pe-a" inputmode="decimal" value="${+p.amount||0}"></div>
        <div class="field" style="flex:1"><label>الطريقة</label><select id="pe-m">${methodOpts(p.method)}${PAYMETHODS.includes(p.method)?'':`<option selected>${esc(p.method||'')}</option>`}</select></div></div>
        <div class="field"><label>ملاحظة</label><input id="pe-n" value="${esc((cancelInfo(p)||{}).note||payMeta(p).note||'')}"></div>
        <div class="field"><label>رقم مرجعي (اختياري)</label><input id="pe-r" value="${esc(payMeta(p).ref)}" placeholder="رقم عملية فودافون كاش أو التحويل"></div>
        <div class="field"><label>صورة الإيصال (اختياري)</label><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><img id="pe-ph" data-payph="${esc(((ED.payPh===undefined?payMeta(p).photo:ED.payPh)||''))}" style="width:52px;height:52px;object-fit:cover;border-radius:10px;border:1px solid var(--line);${(ED.payPh===undefined?payMeta(p).photo:ED.payPh)?'':'display:none'}"><button type="button" class="chip" data-paypick="edit">📷 ${(ED.payPh===undefined?payMeta(p).photo:ED.payPh)?'غيّر الصورة':'ضيف صورة'}</button><button type="button" class="chip" data-payphx="edit" style="${(ED.payPh===undefined?payMeta(p).photo:ED.payPh)?'':'display:none'}">🗑 امسح</button></div></div>
        <div class="row"><button class="btn green sm" data-psave="${p.id}">حفظ</button><button class="btn ghost sm" id="pe-x" style="flex:none;width:auto">رجوع</button><button class="btn line sm" data-pdel="${p.id}" style="flex:none;width:auto">⛔ إلغاء الدفعة</button></div>
      </div>`:isCancelled(p)?`<div class="led cancelled"><span class="a">${money(p.amount)}</span><span style="flex:1">${cancelBadge(p)}${payMeta({note:(cancelInfo(p)||{}).note}).note?' <span class="muted" style="font-size:12px">· '+esc(payMeta({note:(cancelInfo(p)||{}).note}).note)+'</span>':''}</span><span class="muted">${fmtD(p.created_at)}</span></div>`:`<div class="led" style="align-items:flex-start"><span class="a in">+${money(p.amount)}</span><span style="flex:1">${esc(p.method||'')}${payMeta(p).note?' · '+esc(payMeta(p).note):''}${payMeta(p).ref?`<div class="muted" style="font-size:12px">🔖 مرجع: ${esc(payMeta(p).ref)}</div>`:''}${payMeta(p).photo?`<a href="#" data-payphlink="${esc(payMeta(p).photo)}"><img data-payph="${esc(payMeta(p).photo)}" alt="إيصال" style="width:50px;height:50px;object-fit:cover;border-radius:10px;border:1px solid var(--line);margin-top:6px;display:block"></a>`:''}</span><span class="muted">${fmtD(p.created_at)}</span><button class="chip noprint" data-pedit="${p.id}">✏️ تعديل</button></div>`).join('')||'<div class="muted mb">مفيش دفعات مسجلة</div>'}
      <div class="row">
        <div class="field" style="margin:0"><input id="payAmt" inputmode="decimal" placeholder="المبلغ"></div>
        <div class="field" style="margin:0"><input id="payNote" placeholder="ملاحظة (اختياري)"></div>
      </div>
      <div class="field" style="margin:8px 0 0"><label style="font-size:11.5px">رقم مرجعي (اختياري)</label><input id="payRef" placeholder="رقم عملية فودافون كاش أو التحويل"></div>
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:6px">
        <img id="payThumb" data-payph="${esc(PAYNEW.photo||'')}" style="width:52px;height:52px;object-fit:cover;border-radius:10px;border:1px solid var(--line);${PAYNEW.photo?'':'display:none'}">
        <button type="button" class="chip" data-paypick="new">📷 ${PAYNEW.photo?'غيّر صورة الإيصال':'صورة الإيصال (اختياري)'}</button>
        <button type="button" class="chip" data-payphx="new" style="${PAYNEW.photo?'':'display:none'}">🗑 امسح</button>
      </div>
      <button class="btn green sm mt" id="addPay">💵 سجّلي دفعة</button>
      <input type="file" id="payfile" accept="image/*" style="display:none">
    </div>
    <div class="row noprint">
      <a class="btn" href="#/order/${o.id}/invoice" style="text-decoration:none;color:#fff">🧾 الفاتورة</a>
    </div>`;
  const redo=()=>detailScreen(id);
  document.getElementById('info-edit')?.addEventListener('click',()=>{ED.info=!ED.info;redo();});
  document.getElementById('oi-x')?.addEventListener('click',()=>{ED.info=false;redo();});
  document.querySelectorAll('[data-pdeliv]').forEach(b=>b.onclick=async()=>{
    const iid=+b.dataset.pdeliv;
    const it=(o.ss_order_items||[]).find(x=>+x.id===iid);
    if(!it)return;
    const to=!it.delivered;
    b.disabled=true;
    const {error}=await sb.from('ss_order_items').update({delivered:to,delivered_at:to?new Date().toISOString():null}).eq('id',iid);
    if(error){toast('مش عارف أحفظ، جربي تاني');b.disabled=false;return;}
    dqBust();toast(to?'اتعلم «وصل للعميل» ✅':'اتشالت العلامة');redo();
  });

  document.getElementById('oi-save')?.addEventListener('click',async()=>{
    const n=document.getElementById('oi-n').value.trim();
    if(!n){toast('اكتبي اسم العميلة');return;}
    const lk=document.getElementById('oi-l').value.trim();
    if(lk&&!safeUrl(lk)){toast('اللينك لازم يبدأ بـ http');return;}
    const row={customer_name:n,customer_phone:document.getElementById('oi-p').value.trim()||null,address:document.getElementById('oi-a').value.trim()||null,delivery:document.getElementById('oi-d').value,notes:document.getElementById('oi-t').value.trim()||null,link:lk||null};
    const {error}=await sb.from('ss_orders').update(row).eq('id',id);
    if(error){toast('مش عارف أحفظ: '+error.message);return;}
    dqBust();ED.info=false;toast('بيانات الأوردر اتعدلت ✅');redo();
  });
  /* ===== صور الأوردر: تغيير / مسح من غير ما يتمسح الأوردر ولا يتغير أي رقم ===== */
  (()=>{
    const phFile=document.getElementById('phfile');
    let phIdx=null;
    document.querySelectorAll('[data-phrep]').forEach(b=>b.onclick=()=>{phIdx=+b.dataset.phrep;if(phFile){phFile.value='';phFile.click();}});
    const saveOrderPhoto=async(f,photoIndex)=>{
      if(!f||photoIndex===null)return;
      const cur=Array.isArray(o.photos)?o.photos.slice():[];
      try{
        toast('بترفع الصورة...');
        const blob=await withTimeout(compressPhoto(f),30000,'compress');
        const ext=(blob===f)?((f.name.split('.').pop()||'jpg').toLowerCase()):'jpg';
        const path='ss/'+Date.now()+'-'+Math.random().toString(36).slice(2,8)+'.'+ext;
        await uploadPhoto(path,blob,blob.type||'image/jpeg');
        const adding=photoIndex<0;
        if(adding)cur.push(path);else cur[photoIndex]=path;
        const {error}=await sb.from('ss_orders').update({photos:cur}).eq('id',id);
        if(error){toast('الصورة اترفعت بس مش اتحفظت: '+error.message);return;}
        chWrite({action:'update',entity:'ss_orders',entity_id:String(id),
          label:(adding?'إضافة صورة للأوردر (بقى '+cur.length+' صورة)':'تغيير الصورة رقم '+(photoIndex+1)+' في الأوردر'),
          before:{photos_count:adding?cur.length-1:cur.length},after:{photos_count:cur.length}});
        dqBust();photoCache={};phIdx=null;
        toast(adding?'الصورة اتضافت — الأوردر والأرقام زي ما هي ✅':'الصورة اتغيرت — الأوردر والأرقام زي ما هي ✅');
        redo();
      }catch(e){toast('مش عارف أرفع الصورة: '+((e&&e.message)||e));}
    };
    phFile?.addEventListener('change',()=>saveOrderPhoto(phFile.files?.[0],phIdx));
    const photoAdd=document.getElementById('order-photo-add');
    photoAdd?.addEventListener('change',async()=>{
      const f=photoAdd.files?.[0];if(!f)return;
      photoAdd.disabled=true;
      try{await saveOrderPhoto(f,-1);}finally{photoAdd.disabled=false;photoAdd.value='';}
    });
    document.querySelectorAll('[data-phdel]').forEach(b=>b.onclick=async()=>{
      const ix=+b.dataset.phdel;
      const cur=Array.isArray(o.photos)?o.photos.slice():[];
      if(!confirm('تمسحي الصورة رقم '+(ix+1)+' من الأوردر؟\nالقطعة والأرقام مش هتتغير — الصورة بس اللي هتتشال.'))return;
      cur.splice(ix,1);
      const {error}=await sb.from('ss_orders').update({photos:cur}).eq('id',id);
      if(error){toast('مش عارف أمسح: '+error.message);return;}
      chWrite({action:'update',entity:'ss_orders',entity_id:String(id),
        label:'مسح صورة من الأوردر (فاضل '+cur.length+' صورة)',before:{photos_count:cur.length+1},after:{photos_count:cur.length}});
      dqBust();photoCache={};toast('الصورة اتشالت — الأوردر والأرقام زي ما هي ✅');
      redo();
    });
  })();
  document.querySelectorAll('[data-pedit]').forEach(b=>b.onclick=()=>{ED.pay=+b.dataset.pedit;ED.payPh=undefined;redo();});
  document.getElementById('pe-x')?.addEventListener('click',()=>{ED.pay=null;ED.payPh=undefined;redo();});
  document.querySelectorAll('[data-psave]').forEach(b=>b.onclick=async()=>{
    const old=pays.find(x=>x.id===+b.dataset.psave);if(!old)return;
    if(isCancelled(old)){toast('الدفعة ملغية — مش بتتعدل');ED.pay=null;redo();return;}
    const a=numIn(document.getElementById('pe-a').value);
    if(!(a>0)){toast('اكتبي المبلغ');return;}
    const pRef=(document.getElementById('pe-r')?.value||'').trim();
    const pPh=(ED.payPh===undefined?payMeta(old).photo:ED.payPh);
    const {error}=await sb.from('ss_payments').update({amount:a,method:document.getElementById('pe-m').value,note:payNoteBuild(document.getElementById('pe-n').value.trim(),pRef,pPh)}).eq('id',old.id);
    if(error){toast('مش عارف أحفظ: '+error.message);return;}
    const {error:e2}=await sb.from('ss_orders').update({paid_egp:Math.max(0,(+o.paid_egp||0)+(a-(+old.amount||0)))}).eq('id',id);
    dqBust();ED.pay=null;
    if(e2){toast('الدفعة اتعدلت لكن المدفوع محصلش تحديث، راجعيه');}else toast('الدفعة اتعدلت ✅');redo();
  });
  document.querySelectorAll('[data-pdel]').forEach(b=>b.onclick=async()=>{
    const old=pays.find(x=>x.id===+b.dataset.pdel);if(!old)return;
    if(isCancelled(old)){toast('الدفعة دي ملغية أصلاً');return;}
    if(!confirm('هتلغي الدفعة دي ('+money(old.amount)+')؟ الصف هيفضل في الداتا بشارة «ملغية»، والمدفوع هينقص بنفس المبلغ.'))return;
    const {error}=await sb.from('ss_payments').update({note:cancelStamp()+(old.note?' · '+old.note:'')}).eq('id',old.id);
    if(error){toast('مش عارف ألغي: '+error.message);return;}
    await chCancel('ss_payments',old.id,'إلغاء دفعة '+money(+old.amount||0)+' — أوردر #'+(old.order_id||id),old);
    const {error:e2}=await sb.from('ss_orders').update({paid_egp:Math.max(0,(+o.paid_egp||0)-(+old.amount||0))}).eq('id',id);
    dqBust();ED.pay=null;
    if(e2){toast('الدفعة اتلغت لكن المدفوع محصلش تحديث، راجعيه');}else toast('الدفعة اتلغت');redo();
  });
  document.getElementById('ie-add')?.addEventListener('click',()=>{ED.item='new';ED.ship=false;redo();});
  document.querySelectorAll('[data-iedit]').forEach(b=>b.onclick=()=>{ED.item=+b.dataset.iedit;ED.ship=false;redo();});
  document.getElementById('ie-x')?.addEventListener('click',()=>{ED.item=null;redo();});
  document.getElementById('ship-edit')?.addEventListener('click',()=>{ED.ship=true;ED.item=null;redo();});
  document.getElementById('ship-x')?.addEventListener('click',()=>{ED.ship=false;redo();});
  document.getElementById('ship-save')?.addEventListener('click',async()=>{
    const v=numIn(document.getElementById('ship-v').value);
    if(!(v>=0)){toast('اكتبي رقم الشحن صح');return;}
    const {error}=await sb.from('ss_orders').update({delivery_fee:v}).eq('id',id);
    if(error){toast('مش عارف أحفظ: '+error.message);return;}
    dqBust();ED.ship=false;toast('الشحن اتعدل ✅');redo();
  });

  /* ===== تعديل المدفوع: بيخصم/بيزود المدفوع ويسجل الفرق صريح في السجل ===== */
  document.getElementById('paid-edit')?.addEventListener('click',()=>{ED.paid=true;ED.item=null;ED.ship=false;redo();});
  document.getElementById('paid-x')?.addEventListener('click',()=>{ED.paid=false;redo();});
  (()=>{
    const pv=document.getElementById('paid-v');if(!pv)return;
    const prev=document.getElementById('paid-prev');
    const upd=()=>{
      const v=numIn(pv.value);
      if(!prev)return;
      if(!isFinite(v)||v<0){prev.textContent='اكتبي مبلغ صح';prev.style.color='var(--red)';return;}
      const r=Math.round((t.total-v)*100)/100;
      prev.style.color=r<0?'var(--violet)':'var(--ink2)';
      prev.textContent='الباقي بعد التعديل: '+money(r)+(r<0?' (زيادة '+money(-r)+' عن الإجمالي)':'');
    };
    pv.oninput=upd;upd();
  })();
  document.getElementById('paid-save')?.addEventListener('click',async()=>{
    const v=numIn(document.getElementById('paid-v').value);
    if(!isFinite(v)||v<0){toast('اكتبي المبلغ صح');return;}
    const old=+o.paid_egp||0,diff=Math.round((v-old)*100)/100;
    if(Math.abs(diff)<0.01){ED.paid=false;redo();return;}
    const why=((document.getElementById('paid-why')||{}).value||'').trim();
    const {error}=await sb.from('ss_orders').update({paid_egp:v}).eq('id',id);
    if(error){toast('مش عارف أحفظ: '+error.message);return;}
    chWrite({action:'adjust',entity:'ss_orders',entity_id:String(id),
      label:'تسوية مدفوع: '+(diff<0?'−':'+')+money(Math.abs(diff))+(why?' · '+why:' · من غير سبب مكتوب'),
      before:{paid_egp:old},after:{paid_egp:v}});
    dqBust();ED.paid=false;
    toast(diff<0?('المدفوع اتخصم '+money(-diff)+' — الفرق متسجل في السجل ✅'):('المدفوع اتزود '+money(diff)+' ✅'));
    redo();
  });
  document.querySelectorAll('[data-isave]').forEach(b=>b.onclick=async()=>{
    const d=document.getElementById('ie-d').value.trim(),sz=document.getElementById('ie-s').value.trim();
    const q=Math.round(numIn(document.getElementById('ie-q').value));
    const pRaw=document.getElementById('ie-p').value.trim(),pr=pRaw===''?null:numIn(pRaw);
    const cRaw=document.getElementById('ie-c').value.trim(),c=cRaw===''?null:numIn(cRaw);
    if(!d){toast('اكتبي اسم المنتج');return;}
    if(!(q>=1)){toast('العدد لازم 1 أو أكتر');return;}
    if(pr!==null&&!(pr>=0)){toast('سعر البيع مش مظبوط');return;}
    if(c!==null&&!(c>=0)){toast('التكلفة مش مظبوطة');return;}
    const bagEl=document.getElementById('ie-bag'),selEl=document.getElementById('ie-sel');
    const row={description:d,size:sz||null,qty:q,price_egp:pr,cost_egp:c,bag_id:bagEl&&bagEl.value?+bagEl.value:null,seller_id:selEl&&selEl.value?+selEl.value:null};
    b.disabled=true;
    let error;
    if(b.dataset.isave==='new'){({error}=await sb.from('ss_order_items').insert({order_id:+id,...row}));}
    else{
      const old=(o.ss_order_items||[]).find(x=>x.id===+b.dataset.isave);
      ({error}=await sb.from('ss_order_items').update(row).eq('id',+b.dataset.isave));
      /* لو الباج فيه سعر سيلر للمنتج ده واتغير اسمه/مقاسه، ننقل السعر للاسم الجديد */
      if(!error&&old&&o.bag_id&&itemKeyOf(old)!==itemKeyOf(row)){
        try{
          const oldK=itemKeyOf(old),newK=itemKeyOf(row);
          const others=oList.some(x=>+x.bag_id===+o.bag_id&&(x.ss_order_items||[]).some(y=>y.id!==old.id&&itemKeyOf(y)===oldK));
          if(!others){
            const {data:ex}=await sb.from('ss_bag_prices').select('item_key').eq('bag_id',o.bag_id).in('item_key',[oldK,newK]);
            const has=(ex||[]).map(r=>r.item_key);
            if(has.includes(oldK)&&!has.includes(newK))await sb.from('ss_bag_prices').update({item_key:newK,label:d,size:sz||null}).eq('bag_id',o.bag_id).eq('item_key',oldK);
          }
        }catch(e){}
      }
    }
    if(error){b.disabled=false;toast('مش عارف أحفظ: '+error.message);return;}
    dqBust();ED.item=null;toast('اتحفظ ✅');redo();
  });
  const mvPrice=()=>{const it=(o.ss_order_items||[]).find(x=>x.id===ED.move);return it?((+it.price_egp||0)*(+it.qty||1)):0;};
  const mvPrev=()=>{
    const pv=document.getElementById('mv-prev'),wn=document.getElementById('mv-warn'),sel=document.getElementById('mv-ord');
    if(!pv)return;
    const it=(o.ss_order_items||[]).find(x=>x.id===ED.move);if(!it)return;
    const price=mvPrice(),t0=orderTotals(o);
    let html='<div>أوردر #'+o.id+': الإجمالي '+money(t0.total)+' ← '+money(t0.total-price)+' · الباقي '+money(t0.rem)+' ← '+money(t0.rem-price)+'</div>';
    if(+o.delivery_fee||0)html+='<div>الشحن ('+money(o.delivery_fee)+') هيفضل على أوردر #'+o.id+'.</div>';
    if(wn)wn.textContent='';
    const v=sel?(+sel.value||0):0;
    if(v){
      const d=(oList||[]).find(x=>+x.id===v);
      if(d){const t1=orderTotals(d);html+='<div>أوردر #'+d.id+': الإجمالي '+money(t1.total)+' ← '+money(t1.total+price)+' · الباقي '+money(t1.rem)+' ← '+money(t1.rem+price)+'</div>';
        if(['وصل','اتسلم'].indexOf(d.status)>=0&&wn)wn.textContent='⚠️ أوردر #'+d.id+' حالته «'+d.status+'» — إجماليه وباقيه هيتغيروا.';}
    }else{
      html+='<div>هيتعمل أوردر جديد للعميلة بالقطعة دي بس.</div>';
      if((o.photos||[]).some(Boolean))html+='<div>صور الأوردر الأصلي هتتنسخ للأوردر الجديد، والأصل هيفضل زي ما هو.</div>';
    }
    pv.innerHTML=html;
  };
  document.querySelectorAll('[data-imove]').forEach(b=>b.onclick=()=>{ED.move=+b.dataset.imove;ED.moveMode='move';ED.item=null;redo();});
  document.querySelectorAll('[data-isplit]').forEach(b=>b.onclick=()=>{ED.move=+b.dataset.isplit;ED.moveMode='split';ED.item=null;redo();});
  document.getElementById('mv-x')?.addEventListener('click',()=>{ED.move=null;ED.moveMode=null;redo();});
  document.getElementById('mv-ord')?.addEventListener('change',mvPrev);
  if(document.getElementById('mv-prev'))mvPrev();
  document.getElementById('mv-save')?.addEventListener('click',async()=>{
    const it=(o.ss_order_items||[]).find(x=>x.id===ED.move);
    if(!it){toast('القطعة مش موجودة');return;}
    const sel=document.getElementById('mv-ord');
    let destId=sel?(+sel.value||0):0;
    const price=mvPrice();
    const btn=document.getElementById('mv-save');btn.disabled=true;
    try{
      if(destId){
        const d=(oList||[]).find(x=>+x.id===destId);
        if(!d||d.status==='ملغي'){toast('الأوردر ده مش متاح');btn.disabled=false;return;}
        const t1=orderTotals(d);
        if(!confirm('ننقل «'+(it.description||'القطعة')+'» ('+money(price)+') من أوردر #'+o.id+' لأوردر #'+d.id+'؟\nأوردر #'+d.id+': الإجمالي '+money(t1.total)+' ← '+money(t1.total+price)+' · الباقي '+money(t1.rem)+' ← '+money(t1.rem+price))){btn.disabled=false;return;}
      }else{
        if(!confirm('نفصل «'+(it.description||'القطعة')+'» ('+money(price)+') في أوردر جديد للعميلة؟\nأوردر #'+o.id+': الإجمالي '+money(orderTotals(o).total)+' ← '+money(orderTotals(o).total-price))){btn.disabled=false;return;}
        const {data,error}=await sb.from('ss_orders').insert({customer_name:o.customer_name,customer_phone:o.customer_phone||null,address:o.address||null,delivery:o.delivery||'استلام',delivery_fee:0,paid_egp:0,notes:null,link:o.link||null,photos:[...new Set((o.photos||[]).filter(Boolean))],status:'جديد',bag_id:null,entered_by:(me&&me.name)||null}).select().single();
        if(error)throw error;
        destId=+data.id;
      }
      const patch={order_id:destId};
      if(it.bag_id==null&&o.bag_id!=null)patch.bag_id=+o.bag_id;
      const {error:e2}=await sb.from('ss_order_items').update(patch).eq('id',it.id);
      if(e2)throw e2;
      chWrite({action:'move',entity:'ss_order_items',entity_id:String(it.id),label:'نقل قطعة «'+String(it.description||'').slice(0,30)+'» من أوردر #'+o.id+' لأوردر #'+destId,before:{order_id:o.id},after:{order_id:destId}});
      dqBust();ED.move=null;ED.moveMode=null;
      toast('اتنقلت لأوردر #'+destId+' ✅');
      redo();
    }catch(err){btn.disabled=false;toast('مش عارف أنقل القطعة، جربي تاني');}
  });
  document.querySelectorAll('[data-idel]').forEach(b=>b.onclick=async()=>{
    const iid=+b.dataset.idel;
    const it=(o.ss_order_items||[]).find(x=>+x.id===iid);
    const why=((document.getElementById('ie-why')||{}).value||'اتشالت من الأوردر').trim();
    const price=Math.round(((+((it||{}).price_egp)||0)*(+((it||{}).qty)||1))*100)/100;
    const t0=orderTotals(o);
    const newTotal=Math.round((t0.total-price)*100)/100;
    const newRem=Math.round((newTotal-t0.paid)*100)/100;
    if(!confirm('هتشيلي «'+((it&&it.description)||'القطعة')+'» ('+money(price)+') من الأوردر؟'
      +'\nالإجمالي هيبقى '+money(newTotal)+' والباقي '+money(newRem)
      +(newRem<0?'\nالمدفوع زايد '+money(-newRem)+' — بعد الشيل عدّليه من ✏️ جنب المدفوع.':'')))return;
    const {error}=await sb.from('ss_order_items').delete().eq('id',iid);
    if(error){toast('مش عارف أمسح: '+error.message);return;}
    chWrite({action:'adjust',entity:'ss_orders',entity_id:String(id),
      label:'شيل قطعة «'+((it&&it.description)||'')+'» '+money(price)+' · السبب: '+why
        +' · الإجمالي بقى '+money(newTotal)+' والباقي '+money(newRem)
        +(newRem<0?' (المدفوع زايد '+money(-newRem)+' لحد ما يتعدل)':''),
      before:{items:t0.items,paid_egp:t0.paid},after:{items:Math.round((t0.items-price)*100)/100,paid_egp:t0.paid}});
    dqBust();ED.item=null;
    toast('القطعة اتشالت — الفرق اتسجل في السجل');
    redo();
  });
  document.getElementById('bagSave').onclick=async()=>{
    const v=document.getElementById('bagSel').value;
    const prevBags=(o.ss_order_items||[]).map(x=>({it:x,from:itemBagOf(o,x)}));
    await sb.from('ss_orders').update({bag_id:+v||null}).eq('id',id);
    const {error:ie}=await sb.from('ss_order_items').update({bag_id:null}).eq('order_id',id);
    if(ie){toast('الباج اتحفظ بس القطع محصلش تصفيرها، جربي تاني');return;}
    dqBust();
    if(v){for(const x of prevBags){if(x.from&&+x.from!==+v){try{await moveBagItemLine(x.it,x.from,+v);}catch(e){}}}}
    const touched=prevBags.map(x=>x.from).concat(v?[+v]:[]).filter((x,ix,a)=>x&&a.indexOf(x)===ix);
    for(const bid of touched){await syncBagSellerTotal(bid);}
    toast('كل قطع الأوردر اتحولت للباج ✅');detailScreen(id);
  };
  document.querySelectorAll('[data-ibag]').forEach(sel=>{
    sel.onchange=async()=>{
      const iid=+sel.dataset.ibag,v=sel.value?+sel.value:null;
      const it=(o.ss_order_items||[]).find(x=>+x.id===iid);
      const fromBag=it?itemBagOf(o,it):null;
      const before=orderBagIds(o);
      const {error}=await sb.from('ss_order_items').update({bag_id:v}).eq('id',iid);
      if(error){toast('مش اتحفظ، جربي تاني');return;}
      dqBust();
      if(it&&fromBag&&v&&+fromBag!==+v){try{await moveBagItemLine(it,fromBag,v);}catch(e){}}
      const touched=before.concat(orderBagIds(o)).filter((x,ix,a)=>a.indexOf(x)===ix);
      for(const bid of touched){if(bid)await syncBagSellerTotal(bid);}
      toast('باج القطعة اتحفظ ✅');detailScreen(id);
    };
  });
  document.querySelectorAll('[data-isel]').forEach(sel=>{
    sel.onchange=async()=>{
      const iid=+sel.dataset.isel,v=sel.value?+sel.value:null;
      const {error}=await sb.from('ss_order_items').update({seller_id:v}).eq('id',iid);
      if(error){toast('مش اتحفظ، جربي تاني');return;}
      dqBust();toast('سيلر القطعة اتحفظ ✅');detailScreen(id);
    };
  });
  document.querySelectorAll('.steps button').forEach(b=>b.onclick=async()=>{
    await sb.from('ss_orders').update({status:b.dataset.s}).eq('id',id);
    dqBust();
    toast('الحالة اتغيرت ✅');detailScreen(id);
  });
  document.getElementById('cancel')?.addEventListener('click',async()=>{
    if(!confirm('هتلغي الأوردر ده؟ الصف هيفضل في الداتا بشارة «ملغي» ومش هيتحسب في أي رصيد ولا تقرير. تمام؟'))return;
    const {error}=await sb.from('ss_orders').update({status:'ملغي'}).eq('id',id);
    if(error){toast('مش عارف ألغي: '+error.message);return;}
    await chCancel('ss_orders',id,'إلغاء أوردر #'+id+(o.customer_name?' — '+o.customer_name:''),o);
    dqBust();toast('الأوردر اتلغى');detailScreen(id);
  });
  document.getElementById('addPay').onclick=async()=>{
    const a=+document.getElementById('payAmt').value||0;
    if(a<=0){toast('اكتبي المبلغ الأول');return;}
    const pRef=(document.getElementById('payRef')?.value||'').trim();
    await sb.from('ss_payments').insert({order_id:+id,amount:a,method:'دفعة',note:payNoteBuild(document.getElementById('payNote').value.trim(),pRef,PAYNEW.photo)});
    dqBust();
    await sb.from('ss_orders').update({paid_egp:t.paid+a}).eq('id',id);
    dqBust();
    PAYNEW={photo:''};
    toast('الدفعة اتسجلت ✅');detailScreen(id);
  };
  (()=>{
    const pf=document.getElementById('payfile');
    let mode=null;
    document.querySelectorAll('[data-paypick]').forEach(b=>b.onclick=()=>{mode=b.dataset.paypick;if(pf){pf.value='';pf.click();}});
    document.querySelectorAll('[data-payphx]').forEach(b=>b.onclick=()=>{
      if(b.dataset.payphx==='new'){PAYNEW.photo='';}else{ED.payPh='';}
      const im=(b.dataset.payphx==='new')?document.getElementById('payThumb'):document.getElementById('pe-ph');
      if(im){im.removeAttribute('src');im.style.display='none';}
      b.style.display='none';
    });
    if(pf)pf.addEventListener('change',async()=>{
      const f=pf.files&&pf.files[0];if(!f||!mode)return;
      try{
        toast('بترفع صورة الإيصال...');
        const blob=await withTimeout(compressPhoto(f),30000,'compress');
        const ext=(blob===f)?((f.name.split('.').pop()||'jpg').toLowerCase()):'jpg';
        const path='ss/pay-'+Date.now()+'-'+Math.random().toString(36).slice(2,8)+'.'+ext;
        await uploadPhoto(path,blob,blob.type||'image/jpeg');
        if(mode==='new'){PAYNEW.photo=path;}else{ED.payPh=path;}
        const im=(mode==='new')?document.getElementById('payThumb'):document.getElementById('pe-ph');
        if(im){im.src=URL.createObjectURL(blob);im.style.display='';}
        const dl=document.querySelector('[data-payphx="'+(mode==='new'?'new':'edit')+'"]');if(dl)dl.style.display='';
        toast('صورة الإيصال اترفعت ✅');
      }catch(e){toast('مش عارف أرفع الصورة: '+((e&&e.message)||e));}
    });
    document.querySelectorAll('[data-payphlink]').forEach(a=>a.onclick=async e=>{
      e.preventDefault();
      const u=(await signedPhotos([a.dataset.payphlink]))[0];
      if(u)window.open(u,'_blank','noopener');else toast('مش عارف أفتح الصورة');
    });
  })();
  fillPayPhotos();
}

/* ===== invoice ===== */
async function invoiceScreen(id){
  shell('الفاتورة','جاهزة تتبعت للعميل',ssSkeleton(4),'orders');
  const o=(await getOrdersAll()).find(x=>+x.id===+id);
  if(!o){document.querySelector('.wrap').innerHTML='<div class="empty">الأوردر مش موجود</div>';return;}
  const t=orderTotals(o);
  /* صور القطع: صورة الأوردر لو موجودة، وإلا صورة نفس المنتج في الباج */
  let bagsInv=[];
  try{bagsInv=await loadBags();}catch(e){bagsInv=(typeof BAGS!=='undefined'&&BAGS)?BAGS:[];}
  const bagPhotoOf=(it)=>{
    let bid=0;
    try{bid=(typeof itemBagOf==='function')?+itemBagOf(o,it):0;}catch(e){bid=0;}
    if(!bid)bid=(it&&it.bag_id!=null)?+it.bag_id:((o.bag_id!=null)?+o.bag_id:0);
    if(!bid)return null;
    const bag=(bagsInv||[]).find(x=>+x.id===+bid)||(((typeof BAGS!=='undefined')&&BAGS)?BAGS.find(x=>+x.id===+bid):null);
    if(!bag||!Array.isArray(bag.items))return null;
    let k='';try{k=itemKeyOf(it);}catch(e){k='';}
    const hit=k?bag.items.find(x=>{try{return itemKeyOf({description:x.label,size:''})===k;}catch(e){return false;}}):null;
    if(hit&&hit.photo)return hit.photo;
    const nm=String((it&&it.description)||'').trim();
    const hit2=nm?bag.items.find(x=>String(x.label||'').trim()===nm):null;
    return (hit2&&hit2.photo)?hit2.photo:null;
  };
  const invRows=(o.ss_order_items||[]);
  /* v156: وصل / باقي لكل سطر — بيتحسب من علامة «وصل» على منتج الباج */
  const invSplit=(i)=>{const q=+i.qty||1;const st=(i&&i.delivered)?'ok':pieceStateOf(o,i);if(st==null)return {q:q,arr:null,rem:null};const arr=(st==='in')?0:q;return {q:q,arr:arr,rem:q-arr};};
  const invTot=invRows.reduce((a,i)=>{const sp=invSplit(i);if(sp.arr==null)return a;a.q+=sp.q;a.arr+=sp.arr;a.rem+=sp.rem;a.n++;return a;},{q:0,arr:0,rem:0,n:0});
  const invPaths=invRows.map((it,idx)=>{
    const op=(o.photos&&o.photos[idx])?o.photos[idx]:null;
    return op||bagPhotoOf(it)||null;
  });
  const invUniq=[...new Set(invPaths.filter(Boolean))];
  const invSigned={};
  if(invUniq.length){
    try{const urls=await signedPhotos(invUniq);invUniq.forEach((pp,kk)=>{invSigned[pp]=urls[kk]||'';});}catch(e){}
  }
  document.querySelector('.wrap').innerHTML=`
  <div class="invwrap">
    <div class="inv" id="inv">
      <div class="head">
        <img src="logo.jpg">
        <div class="t"><b>شوجر ستور</b><span>فاتورة طلب</span></div>
        <div class="no">#${o.id}<br>${fmtD(o.created_at)}</div>
      </div>
      <div class="cl"><span>الاسم</span><b>${esc(o.customer_name)}</b></div>
      ${invPhoneRow('الموبايل',o.customer_phone)}
      ${o.address?`<div class="cl"><span>العنوان</span><b>${esc(o.address)}</b></div>`:''}
      <div class="cl"><span>التسليم</span><b>${o.delivery==='توصيل'?'توصيل':'استلام'}</b></div>
      <table>
        <thead><tr><th></th><th>القطعة</th><th>المقاس</th><th>العدد</th><th>السعر</th></tr></thead>
        <tbody>${invRows.map((i,idx)=>{const u=invPaths[idx]?(invSigned[invPaths[idx]]||''):'';return `<tr><td style="width:56px">${u?`<img src="${u}" crossorigin="anonymous" style="width:46px;height:46px;object-fit:cover;border-radius:8px;display:block">`:`<div class="invph" title="مفيش صورة">👜</div>`}</td><td>${esc(i.description||'قطعة')}${(()=>{const sp=invSplit(i);return sp.arr==null?'':'<div class="invsplit">وصل '+sp.arr+' من '+sp.q+(sp.rem>0?' · باقي '+sp.rem:'')+'</div>';})()}</td><td>${esc(i.size||'-')}</td><td>${i.qty}</td><td>${fmt((+i.price_egp||0)*(+i.qty||1))}</td></tr>`;}).join('')}</tbody>
      </table>
      <div class="sums">
        ${+o.delivery_fee?`<div class="cl"><span>الشحن</span><b>${money(o.delivery_fee)}</b></div>`:''}
        ${invTot.n?`<div class="cl"><span>وصل / باقي</span><b>${invTot.arr} وصل · ${invTot.rem} باقي (من ${invTot.q})</b></div>`:''}
        <div class="cl tot"><span>الإجمالي</span><b>${money(t.total)}</b></div>
        <div class="cl"><span>المدفوع (عربون)</span><b>${money(t.paid)}</b></div>
        <div class="cl rem"><span>الباقي عند الاستلام</span><b>${money(t.rem)}</b></div>
      </div>
      <div class="foot">شكراً لثقتكم في شوجر ستور 💕<br>الدفع: فودافون كاش · اتصالات كاش · انستاباي</div>
    </div>
    <div class="invbtns">
      <button class="btn" id="wa">📤 ابعت الفاتورة PDF للعميل</button>
      <div class="row">
        <button class="btn line" id="img">🖼 حفظ صورة PNG</button>
        <button class="btn line" id="pdf">📄 حفظ PDF</button>
      </div>
      ${INV_NOTE}
      <div class="muted" style="font-size:11.5px;text-align:center;line-height:1.6">زر «طباعة / PDF» بيفتح نافذة الطباعة — اختار «حفظ كـ PDF» وهتلاقي الملف في التنزيلات.<br>لو القطع كتير، الفاتورة بتنزل على صفحتين ورا بعض.</div>
      <a class="btn ghost" href="#/order/${o.id}" style="text-decoration:none;display:flex">رجوع للأوردر</a>
    </div>
  </div>`;
  document.querySelector('.wrap').classList.add('invpage');
  try{window.__invTitle='فاتورة-'+o.id+(o.customer_name?'-'+o.customer_name:'');document.title=window.__invTitle+' | شوجر ستور';}catch(e){}
  const makePNG=async()=>{
    await ssNeedPdf();
    const el=document.getElementById('inv');
    const canvas=await html2canvas(el,{scale:2,backgroundColor:'#ffffff',useCORS:true});
    return new Promise(res=>canvas.toBlob(res,'image/png'));
  };
  document.getElementById('wa').onclick=async()=>{
    const b=document.getElementById('wa');b.innerHTML='<span class="spin"></span>';b.disabled=true;
    try{
      const file=await pdfFromEl(document.getElementById('inv'),`فاتورة-${o.id}.pdf`);
      if(navigator.canShare&&navigator.canShare({files:[file]})){
        await navigator.share({files:[file],title:'فاتورة شوجر ستور'});
      }else{
        const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=`فاتورة-${o.id}.pdf`;a.click();
        const ph=normPhone(o.customer_phone);
        const txt=encodeURIComponent(`فاتورتك من شوجر ستور 💕\nالإجمالي: ${money(t.total)}\nالمدفوع: ${money(t.paid)}\nالباقي: ${money(t.rem)}\n(الصورة نزلت عندك في التنزيلات، أرفقيها هنا)`);
        window.open(ph?`https://wa.me/${ph}?text=${txt}`:`https://wa.me/?text=${txt}`,'_blank');
      }
    }catch(e){if(e.name!=='AbortError')toast('معرفتش أجهز الصورة');}
    b.innerHTML='📤 ابعتيها واتساب للعميل';b.disabled=false;
  };
  document.getElementById('img').onclick=async()=>{
    const blob=await makePNG();
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`فاتورة-${o.id}.png`;a.click();
  };
  document.getElementById('pdf').onclick=()=>window.print();
}

/* ===== bags (الباجات) ===== */
function bagTotals(b,orders){
  const bid=+b.id,bo=[];let auto=0,paid=0;
  (orders||[]).forEach(o=>{
    const its=o.ss_order_items||[];
    if(!its.length){if(+o.bag_id===bid){bo.push(o);const t0=orderTotals(o);auto+=t0.total;paid+=t0.paid;}return;}
    const mine=its.filter(i=>itemBagOf(o,i)===bid);
    if(!mine.length)return;
    bo.push(o);
    const t=orderTotals(o);
    if(mine.length===its.length){auto+=t.total;paid+=t.paid;return;}
    const iv=i=>(+i.price_egp||0)*(+i.qty||1);
    const tot=its.reduce((a,i)=>a+iv(i),0),myv=mine.reduce((a,i)=>a+iv(i),0);
    auto+=myv+(itemBagOf(o,its[0])===bid?(+o.delivery_fee||0):0);
    paid+=tot>0?Math.round(t.paid*myv/tot*100)/100:0;
  });
  const val=b.value_override!=null?+b.value_override:auto;
  const autoPaid=paid;
  const paidF=b.paid_override!=null?+b.paid_override:paid;
  const rem=Math.max(0,val-paidF), excess=Math.max(0,paidF-val);
  const state=excess>0?'over':(val>0&&rem===0?'done':'due');
  return {orders:bo,value:val,auto,paid:paidF,autoPaid,rem,excess,state,pct:val>0?Math.min(100,Math.round(paidF/val*100)):0,manual:b.value_override!=null,manualPaid:b.paid_override!=null};
}
/* ===== seller pricing per bag (سعر السيلر لكل منتج) ===== */
const bagSellerIdOf=bid=>{const bb=(typeof bagById==='function')?bagById(bid):null;return bb&&bb.seller_id?String(bb.seller_id):null;};
const ledgerMine=(rows,sid)=>{const want=sid?String(sid):'';return (rows||[]).filter(r=>{if(r.bag_id){const bb=bagById(r.bag_id);if(bb)return String(bb.seller_id||'')===want;}return String(r.seller_id||'')===want;});};
let BAGPRICES={};
async function loadBagPrices(){
  const rows=await dq('bagprices',async()=>{const {data,error}=await sb.from('ss_bag_prices').select('*');if(error)return [];return data||[];});
  const map={};
  (rows||[]).forEach(r=>{(map[r.bag_id]=map[r.bag_id]||{})[r.item_key]=r;});
  BAGPRICES=map;return map;
}
/* تطبيع عربي: تشكيل/تطويل/ة-ه/ى-ي/أ-ا/علامات ترقيم + مسافات */
const normAr=t=>String(t||'')
  .replace(/[\u0640]/g,'')
  .replace(/[\u064B-\u0652\u0670]/g,'')
  .replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/ؤ/g,'و').replace(/ئ/g,'ي')
  .replace(/[^\w\u0621-\u064A0-9\s]/g,' ')
  .replace(/\s+/g,' ').trim().toLowerCase();
const toksAr=t=>normAr(t).split(' ').filter(Boolean);
const tokHitAr=(a,b)=>!!a&&!!b&&(a===b||(a.length>=3&&b.length>=3&&(a.indexOf(b)===0||b.indexOf(a)===0)));
const ARNUM={واحد:'1',اول:'1',سنه:'1',سنتين:'2',اتنين:'2',تلات:'3',تلاته:'3',ثلاثه:'3',اربع:'4',اربعه:'4',خمس:'5',خمسه:'5',ست:'6',سته:'6',سبع:'7',سبعه:'7',تمان:'8',تمانيه:'8',تسع:'9',تسعه:'9',عشر:'10',عشره:'10'};
const numsIn=t=>{let x=normAr(t).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
  Object.keys(ARNUM).forEach(w=>{x=x.replace(new RegExp(w,'g'),' '+ARNUM[w]+' ');});
  return (x.match(/\d+/g)||[]).map(Number);};
const sizeClash=(a,b)=>{const x=numsIn(a),y=numsIn(b);return !!(x.length&&y.length&&!x.some(n=>y.indexOf(n)>=0));};
const itemKeyOf=it=>(normAr(it&&it.description)||'بدون اسم')+'|'+normAr(it&&it.size);
function bagProducts(bagId,orders,prices){
  const bb=bagById(bagId);
  const bagItems=(bb&&bb.items)||[];
  const g={};
  bagItems.forEach(it=>{
    const k=itemKeyOf({description:it.label,size:''});
    const r=g[k]||(g[k]={key:k,label:String(it.label||'').trim()||'منتج',size:'',qty:0,minSale:null,costHint:null,unit:null,ordQty:0,fromBag:true,sell:null});
    r.qty+=(it.qty!=null&&+it.qty>0?+it.qty:1);
    if(it.price!=null&&+it.price>0)r.unit=+it.price;
    if(it.photo)r.photo=it.photo;
    r.sell=(it.sell!=null?+it.sell:null);
  });
  (orders||[]).forEach(o=>(o.ss_order_items||[]).forEach(i=>{
    if(itemBagOf(o,i)!==+bagId)return;
    const k=itemKeyOf(i),q=+i.qty||1,sp=+i.price_egp||0,cp=+i.cost_egp||0;
    let r=g[k];
    if(!r){
      /* مطابقة ذكية مع منتجات الباج:
         ١) كل كلمات اسم القطعة موجودة في اسم منتج الباج (بعد تطبيع الحروف) — بشرط إن المطابقة واحدة بس
         ٢) وإلا: احتواء نصّي بعد التطبيع (نختار أطول اسم) */
      const want=normAr(i.description), wt=toksAr(i.description);
      let best=null;
      if(want){
        const cands=Object.keys(g).map(kk=>g[kk]).filter(r2=>r2&&r2.fromBag);
        const hits=cands.filter(r2=>{const lt=toksAr(r2.label);return wt.length>0&&wt.every(t=>lt.some(x=>tokHitAr(t,x)));});
        if(hits.length===1)best=hits[0];
        if(!best){
          let bestLen=-1;
          cands.forEach(r2=>{
            const lab=normAr(r2.label);
            if(!lab)return;
            if(lab.indexOf(want)<0&&want.indexOf(lab)<0)return;
            if(lab.length>bestLen){bestLen=lab.length;best=r2;}
          });
        }
      }
      if(best){
        r=best;
        /* مطابقة بالاسم بس — لو المقاسات بتقول حاجة تانية، ننبّه بدل ما نسكت */
        if(sizeClash((i.description||'')+' '+(i.size||''),r.label))r.clash=1;
      }
    }
    if(!r)r=g[k]={key:k,label:String(i.description||'').trim()||'قطعة',size:i.size||'',qty:0,minSale:null,costHint:null,unit:null,ordQty:0,fromBag:false,sell:null};
    r.ordQty+=q;
    if(sp>0&&(r.minSale===null||sp<r.minSale))r.minSale=sp;
    if(cp>0&&(r.costHint===null||cp<r.costHint))r.costHint=cp;
  }));
  const list=Object.values(g);
  list.forEach(r=>{
    if(r.ordQty>r.qty)r.qty=r.ordQty;
    if(r.unit==null&&r.costHint!=null)r.unit=r.costHint;
    const pr=((prices||{})[bagId]||{})[r.key];
    if(r.unit==null&&pr&&+pr.seller_price>0)r.unit=+pr.seller_price;
    r.explicit=!!pr||r.fromBag;
    r.line=r.unit!=null?r.unit*r.qty:null;
    r.bad=false;
  });
  return list;
}
function bagPricing(bagId,orders,prices,bagValue){
  const rows=bagProducts(bagId,orders,prices);
  const due=rows.reduce((a,r)=>a+(r.line||0),0);
  const unpriced=rows.filter(r=>r.unit==null).length;
  const badRows=rows.filter(r=>r.bad);
  const allPriced=rows.length>0&&unpriced===0;
  const value=+bagValue||0;
  return {rows,due,unpriced,badRows,allPriced,value,over:value>0&&due>value};
}
/* v165: تخصيص دفعات السيلر على الباجات (ربط مش فلوس — الأرصدة تفضل من الدفتر) */
const getSupAlloc=()=>dq('supAlloc',async()=>{
  try{const {data,error}=await sb.from('ss_supplier_allocations').select('*');if(error)return [];return data||[];}catch(e){return [];}
},20);
function bagAllocSum(bagId,allocs){
  return (allocs||[]).filter(a=>+a.bag_id===+bagId).reduce((t,a)=>t+(+a.amount_egp||0),0);
}
function payAllocSum(paymentId,allocs){
  return (allocs||[]).filter(a=>+a.payment_id===+paymentId).reduce((t,a)=>t+(+a.amount_egp||0),0);
}
/* قص التوزيع من أحدث باج لورا لو الدفعة اتعدلت لرقم أقل */
async function trimAllocs(paymentId,newAmount){
  const allocs=await getSupAlloc();
  const mine=allocs.filter(a=>+a.payment_id===+paymentId)
    .sort((a,c)=>{const ba=bagById(a.bag_id)||{},bc=bagById(c.bag_id)||{};const da=ba.confirm_date||'',dc=bc.confirm_date||'';return da!==dc?String(dc).localeCompare(String(da)):((+c.bag_id)-(+a.bag_id));});
  let over=payAllocSum(paymentId,allocs)-(+newAmount||0);
  for(const a of mine){
    if(over<=0.005)break;
    const cur=+a.amount_egp||0,take=Math.min(over,cur),left=Math.round((cur-take)*100)/100;
    if(left<=0.005)await sb.from('ss_supplier_allocations').delete().eq('id',a.id);
    else await sb.from('ss_supplier_allocations').update({amount_egp:left}).eq('id',a.id);
    over-=take;
  }
  delete DC['supAlloc'];
}
/* ترتيب الباجات: تاريخ الباج من الأقدم، وبعدين id؛ الملغي والمستحق صفر مايدخلوش */
function allocOrder(bags){
  return (bags||[]).filter(b=>b&&b.status!=='ملغية'&&(+b.owed||0)>0)
    .sort((a,c)=>{const da=a.confirm_date||'9999-12-31',dc=c.confirm_date||'9999-12-31';return da!==dc?String(da).localeCompare(String(dc)):((+a.id)-(+c.id));});
}
/* خطة التوزيع: كل باج ياخد الأقل من (باقي الدفعة، باقي الباج) */
function allocPlan(bags,amount,allocs){
  const list=allocOrder(bags);
  let left=+amount||0;const out=[];
  for(const x of list){
    if(left<=0.005)break;
    const linked=+x.linked||0, alloc=bagAllocSum(x.id,allocs);
    const rem=(+x.owed||0)-linked-alloc;
    if(rem<=0.005)continue;
    const take=Math.min(left,rem);
    out.push({bag_id:+x.id,name:x.name,take:Math.round(take*100)/100,remBefore:Math.round(rem*100)/100});
    left-=take;
  }
  return {dist:out,leftover:Math.round(Math.max(0,left)*100)/100};
}
/* المستحق على الباج المفتوح = مجموع سطور القطع (سعر الشراء × العدد) — بيتحسب من القطع نفسها، مش رقم محفوظ.
   الباج المقفول بيتجمّد على رقمه المحفوظ. */
function bagOwed(b,orders,prices){
  if(!b)return 0;
  if(bagFrozen(b))return +b.supplier_total||0;
  const oo=orders||[],pp=prices||{};
  const pc=bagPricing(b.id,oo,pp,bagTotals(b,oo).value);
  if(pc.rows.length)return pc.due;
  return +b.supplier_total||0;
}
/* نقل سطر المنتج مع القطعة لما تتنقل من باج لباج — القطعة تتنقل، مش تتشال من الاتنين */
async function moveBagItemLine(item,fromBagId,toBagId){
  try{
    const fb=+fromBagId||0,tb=+toBagId||0;
    if(!fb||!tb||fb===tb)return false;
    const from=bagById(fb),to=bagById(tb);
    if(!from||!to)return false;
    const fItems=Array.isArray(from.items)?from.items.slice():[];
    const key=itemKeyOf(item),nm=normAr(item&&item.description);
    let ix=fItems.findIndex(x=>itemKeyOf({description:x.label,size:''})===key);
    if(ix<0&&nm)ix=fItems.findIndex(x=>normAr(x.label)===nm);
    if(ix<0)return false;
    const line=fItems[ix];
    const qMove=Math.max(1,+item.qty||1),qLine=Math.max(1,+line.qty||1),rest=qLine-qMove;
    const tItems=Array.isArray(to.items)?to.items.slice():[];
    const tKey=itemKeyOf({description:line.label,size:''});
    let ti=tItems.findIndex(x=>itemKeyOf({description:x.label,size:''})===tKey);
    if(rest>0)fItems[ix]=Object.assign({},line,{qty:rest});else fItems.splice(ix,1);
    if(ti>=0)tItems[ti]=Object.assign({},tItems[ti],{qty:Math.max(1,+tItems[ti].qty||1)+qMove});
    else tItems.push(Object.assign({},line,{qty:qMove}));
    const r1=await sb.from('ss_bags').update({items:fItems}).eq('id',fb);
    if(r1.error)return false;
    const r2=await sb.from('ss_bags').update({items:tItems}).eq('id',tb);
    if(r2.error){await sb.from('ss_bags').update({items:from.items}).eq('id',fb);return false;}
    from.items=fItems;to.items=tItems;dqBust();
    return true;
  }catch(e){return false;}
}
async function syncBagSellerTotal(bagId){
  const orders=await getOrders();
  const prices=await loadBagPrices();
  const b=bagById(bagId);if(!b)return false;
  if(bagFrozen(b))return false;
  const pc=bagPricing(bagId,orders,prices,bagTotals(b,orders).value);
  if(!pc.rows.length)return false;
  if(Math.abs((+b.supplier_total||0)-pc.due)<0.01)return true;
  const {error}=await sb.from('ss_bags').update({supplier_total:pc.due}).eq('id',bagId);
  if(error)return false;
  b.supplier_total=pc.due;dqBust();
  return true;
}
function pmsg(card,msg){const el=card?card.querySelector('.pmsg'):null;if(!el)return;el.style.color='var(--red)';el.style.fontWeight='800';el.style.fontSize='12.5px';el.textContent=msg;}
let bagPick=new Set();
let bagTab='شغالة';
async function bagsScreen(){
  bagPick=new Set([...bagPick]);
  shell('الباجات','علّمي على الأوردرات واعملي باج',ssSkeleton(4),'orders');
  const [orders,supLedAll,,,PRICES,bagsAll]=await Promise.all([getOrders(),getSupLedger(),loadBags(),loadSellers(),loadBagPrices(),loadBagsAll(),loadCancels()]);
  const supLed=supLedAll.filter(r=>r.kind==='paid'&&r.bag_id!=null);
  const BALLOC_L=await getSupAlloc();
  const bagSupPaid={};
  (supLed||[]).forEach(r=>{bagSupPaid[r.bag_id]=(bagSupPaid[r.bag_id]||0)+(+r.amount_egp||0);});
  const all=orders||[];
  const bagAllById=id=>(bagsAll||[]).find(b=>+b.id===+id)||null;
  const liveBagId=id=>{const b=bagAllById(id);return !!b&&!isBagCancelled(b);};
  const itemsLeftOf=o=>(o.ss_order_items||[]).filter(i=>{const v=itemBagOf(o,i);return !(v&&liveBagId(v));});
  const pending=all.filter(o=>{
    if(['وصل','اتسلم','ملغي'].indexOf(o.status)>=0)return false;
    const left=itemsLeftOf(o);
    if(!left.length)return false;
    if(o.status!=='جديد'&&!orderBagIds(o).some(liveBagId))return false;
    return true;
  });
  const ordered=all.filter(o=>o.status!=='جديد');
  const photoMap={};
  {const m=await signedPhotoMap(pending.map(o=>({id:o.id,paths:(o.photos||[]).slice(0,1)})));Object.keys(m).forEach(k=>{photoMap[k]=(m[k]||[])[0]||null;});}
  document.querySelector('.wrap').innerHTML=`    <div class="mb mt"><b>🛍 الباجات (${BAGS.length})</b></div>
    <div class="tabbar2">${[['شغالة',BAGS.filter(b=>b.status!=='وصل').length],['وصل',BAGS.filter(b=>b.status==='وصل').length],['الأرشيف',bagsAll.filter(isBagClosed).length],['ملغية',bagsAll.filter(isBagCancelled).length]].map(([t,n])=>`<button class="tbtn ${bagTab===t?'on':''}" data-bt="${t}">${t} ${n}</button>`).join('')}</div>
    ${bagsAll.length?`<div class="baggrid">${bagsAll.filter(b=>bagTab==='ملغية'?isBagCancelled(b):bagTab==='الأرشيف'?isBagClosed(b):bagTab==='وصل'?b.status==='وصل'&&!bagOutOfBooks(b):b.status!=='وصل'&&!bagOutOfBooks(b)).map(b=>{
      if(isBagClosed(b)){return `<a class="bagtile closed" href="#/bags/${b.id}">
        <span class="bt-ic">✅</span>
        <b style="text-decoration:line-through">${esc(b.name)}</b>
        ${b.confirm_date?`<span class="muted">${fmtD(b.confirm_date)}</span>`:''}
        <span class="st">مقفول</span>
        <span class="muted">مش محسوب في أي حساب</span>
      </a>`;}
      if(isBagCancelled(b)){const ci=cancelBy('ss_bags',b.id);return `<a class="bagtile cancelled" href="#/bags/${b.id}">
        <span class="bt-ic">👜</span>
        <b>${esc(b.name)}</b>
        ${b.confirm_date?`<span class="muted">${fmtD(b.confirm_date)}</span>`:''}
        <span>${cxBadge(ci?ci.who:'',ci?ci.when:'')}</span>
        <span class="muted">مش محسوب في أي رصيد</span>
      </a>`;}
      const bo=ordered.filter(o=>inBag(o,b.id));
      const btt=bagTotals(b,ordered);
      const sp=(bagSupPaid[b.id]||0)+bagAllocSum(b.id,BALLOC_L), st=+b.supplier_total||0;
      return `<a class="bagtile" href="#/bags/${b.id}">
        <span class="bt-ic">👜</span>
        <b>${esc(b.name)}</b>
        ${b.confirm_date?`<span class="muted">${fmtD(b.confirm_date)}</span>`:''}
        <span class="st ${BAGSTC[b.status]||''}">${b.status}</span>
        <span class="muted">${bo.length} ${bo.length===1?'أوردر':'أوردرات'}</span>
        ${b.seller_id&&sellerById(b.seller_id)?`<span class="muted">💼 ${esc(sellerById(b.seller_id).name)}</span>`:`<span style="font-size:11.5px;color:var(--red);font-weight:700">⚠️ من غير سيلر</span>`}
        ${(()=>{const pc=bagPricing(b.id,ordered,PRICES,btt.value);return (pc.over&&isOwner())?`<span style="font-size:11.5px;color:#a05d12;font-weight:800">⚠️ فرق ${money(pc.due-pc.value)} — محتاج مراجعة</span>`:(pc.unpriced?`<span style="font-size:11.5px;color:var(--ink2)">💼 ${pc.unpriced} منتج مش مسعّر</span>`:'');})()}
        <span class="muted">قيمة الباج: ${money(btt.value)}</span>
        <div class="prog"><i style="width:${btt.pct}%"></i></div>
        ${btt.state==='over'?`<span style="font-size:11.5px;color:var(--violet);font-weight:700">⬆️ زيادة تحصيل: ${money(btt.excess)}</span>`:btt.state==='done'?`<span style="font-size:11.5px;color:var(--green)">✅ اتحصل بالكامل</span>`:`<span style="font-size:11.5px;color:var(--red)">متبقي تحصيل: ${money(btt.rem)} (${btt.pct}%)</span>`}
        ${(st>0.5||sp>0.5)?(st-sp>0.5?`<span style="font-size:11.5px;color:var(--red)">💸 للسيلر: ${money(st-sp)}</span>`:`<span style="font-size:11.5px;color:var(--green)">✅ اتدفع للسيلر</span>`):''}
      </a>`;}).join('')}</div>`:(bagTab==='الأرشيف'?'<div class="empty"><span class="ic">📦</span>الأرشيف فاضي — الباجات اللي هتقفلها هتتخزن هنا</div>':'<div class="empty"><span class="ic">👜</span>مفيش باجات لسه — علّمي على أوردرات فوق واعملي أول باج</div>')}
    ${(()=>{const ub=ordered.filter(o=>!orderBagIds(o).length);
      if(!ub.length)return '';
      return `<div class="muted mt mb" style="font-size:12.5px">🛍 اتطلبت من غير باج (${ub.length})</div>`+ub.map(o=>{const t=orderTotals(o);return `
      <a class="card ocard" href="#/order/${o.id}" style="text-decoration:none;color:inherit;display:block">
        <div class="h"><b>${esc(o.customer_name)}</b><span class="st ${STC[o.status]||''}">${o.status}</span></div>
        <div class="muted">${o.customer_phone?esc(o.customer_phone)+' · ':''}${money(t.total)}${t.rem>0?` · الباقي <b style="color:var(--red)">${money(t.rem)}</b>`:' · ✅ خالص'}</div>
      </a>`;}).join('');})()}
    <a class="btn ghost" href="#/orders" style="text-decoration:none;display:flex">رجوع للأوردرات</a>

    <div class="card noprint" style="border-color:var(--pink)">
      <div class="mb"><b>✅ اعملي باج بالمختار</b></div>
      <div class="row">
        <div class="field" style="margin:0"><input id="bName" placeholder="اسم الباج (مثال: باج ٧ أكتوبر)"></div>
        <div class="field" style="margin:0"><label style="font-size:11.5px">تاريخ التأكيد</label>${dtBox('bDate','','اختاري التاريخ')}</div>
      </div>
      <div class="field mt" style="margin-bottom:0"><label style="font-size:11.5px">السيلر اللي جبتي منه الباج</label><select id="bSeller"><option value="">اختاري السيلر...</option>${SELLERS.map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select></div>
      <button class="btn sm mt" id="bMake">📦 انقلي المختار للباج (<span id="bCount">0</span>)</button>
      <button class="btn line sm mt" id="bMakeEmpty">➕ اعملي باج فاضي (من غير أوردرات)</button>
    </div>
    <div class="mb mt"><b>📝 لسه مااتطلبش من شي إن (${pending.length})</b></div>
    ${pending.length?pending.map(o=>{const t=orderTotals(o);
      const left=itemsLeftOf(o),tot=(o.ss_order_items||[]).length,part=tot>left.length;
      const cancBag=orderBagIds(o).map(x=>bagAllById(x)).filter(b=>b&&isBagCancelled(b));
      const itms=left.map(i=>esc(i.description||'قطعة')+(+i.qty>1?' ×'+i.qty:'')).join('، ');
      return `
      <div class="card ocard pickrow" data-id="${o.id}" style="cursor:pointer">
        <div style="display:flex;align-items:flex-start;gap:10px">
          <input type="checkbox" class="pick" data-id="${o.id}" ${bagPick.has(o.id)?'checked':''} style="width:24px;height:24px;accent-color:#d6336c;flex:none;margin-top:2px">
          ${photoMap[o.id]?`<img src="${photoMap[o.id]}" loading="lazy" decoding="async" style="width:54px;height:54px;object-fit:cover;border-radius:12px;border:1px solid var(--line);flex:none">`:''}
          <div style="flex:1;min-width:0">
            <div class="h" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><b>${esc(o.customer_name)}</b>${part?`<span style="font-size:11px;color:#a05d12;font-weight:800">⏳ باقي ${left.length} من ${tot}</span>`:''}${cancBag.length?`<span style="font-size:11.5px;color:var(--red);font-weight:800">👜 ${esc(cancBag[0].name)} (ملغي)</span>`:''}</div>
            <div class="muted" style="font-size:12px;line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${itms||'—'}</div>
            <div class="muted" style="font-size:12px">${o.customer_phone?esc(o.customer_phone)+' · ':''}<span style="white-space:nowrap">${money(t.total)}</span></div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;margin-top:8px">
          <span style="font-size:11px;color:var(--ink2);font-weight:800;flex:none">الباج</span>
          <select class="bagrowpick" data-id="${o.id}" style="flex:1;min-width:0;font-size:12.5px;padding:7px 6px">
            <option value="">مش في باج</option>
            ${BAGS.map(b=>`<option value="${b.id}" ${+o.bag_id===b.id?'selected':''}>${esc(b.name)}</option>`).join('')}
          </select>
        </div>
      </div>`;}).join(''):'<div class="empty"><span class="ic">✅</span>كل الأوردرات اتطلبت — مفيش حاجة مستنية</div>'}
`;
  document.querySelectorAll('[data-bt]').forEach(x=>x.onclick=()=>{bagTab=x.dataset.bt;bagsScreen();});
  const updCount=()=>{document.getElementById('bCount').textContent=bagPick.size;};
  updCount();
  document.querySelectorAll('.pickrow').forEach(row=>{
    row.onclick=e=>{
      if(e.target.tagName==='A'||e.target.closest('select'))return;
      const id=+row.dataset.id;
      const cb=row.querySelector('.pick');
      if(e.target!==cb)cb.checked=!cb.checked;
      cb.checked?bagPick.add(id):bagPick.delete(id);
      updCount();
    };
  });
  document.querySelectorAll('.bagrowpick').forEach(sel=>{
    sel.onchange=async()=>{
      const oid=+sel.dataset.id,v=sel.value;
      const toId=v?+v:null;
      const ord=all.find(x=>+x.id===oid);
      const fromId=ord&&ord.bag_id?+ord.bag_id:null;
      if(fromId===toId){return;}
      const before={},after={};
      BAGS.forEach(b=>{before[b.id]=bagTotals(b,all);});
      const sim=all.map(x=>+x.id===oid?{...x,bag_id:toId}:x);
      BAGS.forEach(b=>{after[b.id]=bagTotals(b,sim);});
      const lines=[];
      BAGS.forEach(b=>{
        const a=before[b.id],c=after[b.id];
        const dv=Math.round((c.value-a.value)*100)/100,dp=Math.round((c.paid-a.paid)*100)/100;
        if(Math.abs(dv)>0.5||Math.abs(dp)>0.5)lines.push(`${b.name}: القيمة ${money(a.value)} ← ${money(c.value)} · المتحصل ${money(a.paid)} ← ${money(c.paid)}`);
      });
      if(lines.length){
        const t=ord?orderTotals(ord):{total:0,paid:0};
        const ok=confirm(`هتنقلي أوردر #${oid}${ord&&ord.customer_name?' ('+ord.customer_name+')':''} — الإجمالي ${money(t.total)} · المدفوع ${money(t.paid)}\n\n${lines.join('\n')}\n\nمستحق السيلر (إجمالي الباج) مش بيتغير من هنا. تمام؟`);
        if(!ok){sel.value=fromId?String(fromId):'';return;}
      }
      sel.disabled=true;
      await sb.from('ss_orders').update(v?{bag_id:+v,status:'اتطلب من شي إن'}:{bag_id:null}).eq('id',oid);
      dqBust();
      toast(v?'الأوردر اتحط في الباج ✅':'اتشال من الباج');
      bagsScreen();
    };
  });
  document.getElementById('bMakeEmpty').onclick=async()=>{
    const name=document.getElementById('bName').value.trim();
    if(!name){toast('اكتبي اسم الباج الأول');return;}
    const btn=document.getElementById('bMakeEmpty');btn.disabled=true;
    const dt=document.getElementById('bDate').value;
    const {error}=await sb.from('ss_bags').insert({name,confirm_date:dt||null,status:dt?'اتأكد':'مفتوح',seller_id:+document.getElementById('bSeller').value||null});
    dqBust();
    btn.disabled=false;
    if(error){toast('حصلت مشكلة، حاولي تاني');return;}
    toast('الباج اتعمل ✅');bagsScreen();
  };
  document.getElementById('bMake').onclick=async()=>{
    const name=document.getElementById('bName').value.trim();
    if(!name){toast('اكتبي اسم الباج الأول');return;}
    if(!bagPick.size){toast('علّمي على أوردر واحد على الأقل');return;}
    const btn=document.getElementById('bMake');btn.disabled=true;btn.innerHTML='<span class="spin"></span>';
    const dt=document.getElementById('bDate').value;
    const {data:nb,error}=await sb.from('ss_bags').insert({name,confirm_date:dt||null,status:dt?'اتأكد':'مفتوح',seller_id:+document.getElementById('bSeller').value||null}).select().single();
    dqBust();
    if(error){toast('حصلت مشكلة، حاولي تاني');btn.disabled=false;btn.innerHTML='📦 انقلي المختار للباج';return;}
    for(const oid of bagPick){
      await sb.from('ss_orders').update({bag_id:nb.id,status:'اتطلب من شي إن'}).eq('id',oid);
      dqBust();
    }
    bagPick=new Set();
    toast('الباج اتعمل والأوردرات اتنقلت ✅');
    location.hash='#/bags/'+nb.id;
  };
}

let BED={head:false,pay:null},BEDID=null;
async function bagDetail(id){
  if(BEDID!==+id){BED={head:false,pay:null};BEDID=+id;}
  shell('الباج','',ssSkeleton(4),'orders');
  const [,,ordersAll,supAll,PRICES,bagsAll]=await Promise.all([loadBags(),loadSellers(),getOrders(),getSupLedgerAll(),loadBagPrices(),loadBagsAll(),loadCancels()]);
  const b=(bagsAll||[]).find(x=>+x.id===+id);
  if(!b){document.querySelector('.wrap').innerHTML='<div class="empty">الباج مش موجود</div>';return;}
  if(isBagClosed(b)){
    const cl=(ordersAll||[]).filter(o=>inBag(o,id));
    document.querySelector('.wrap').innerHTML=`
      <div class="card" style="border-color:var(--green)">
        <div class="h"><b style="text-decoration:line-through">${esc(b.name)}</b><span class="st">مقفول</span></div>
        <div class="muted">✅ الباج ده مقفول — مش محسوب في حساب السيلر ولا في أي إجمالي، ومفيش عليه أي تحذير.</div>
        <div class="muted">${cl.length} ${cl.length===1?'أوردر':'أوردرات'}${b.confirm_date?' · تأكيد '+fmtD(b.confirm_date):''}</div>
      </div>
      <button class="btn ghost" id="bagReopen">↩️ رجّع الباج للشغل</button>
      <a class="btn ghost" href="#/bags" style="text-decoration:none;display:flex">رجوع للباجات</a>`;
    document.getElementById('bagReopen').onclick=async()=>{
      if(!confirm('هترجّع الباج «'+b.name+'» للشغل تاني؟ هيرجع يتحسب في حساب السيلر والإجماليات.'))return;
      const {error}=await sb.from('ss_bags').update({status:'مفتوح'}).eq('id',id);
      if(error){toast('مش عارف أرجّع الباج');return;}
      dqBust();toast('الباج رجع للشغل');bagDetail(id);
    };
    return;
  }
  const list=ordersAll.filter(o=>inBag(o,id)).sort((a,c)=>String(a.created_at).localeCompare(String(c.created_at)));
  let tTotal=0,tPaid=0,supSuggest=0;
  list.forEach(o=>{const t=orderTotals(o);supSuggest+=t.cost;});
  const supRows=supAll.filter(r=>+r.bag_id===+id&&r.kind==='paid').sort((a,c)=>String(c.created_at).localeCompare(String(a.created_at)));
  const btt=bagTotals(b,ordersAll);
  tTotal=btt.auto;tPaid=btt.paid;
  const pc=bagPricing(id,ordersAll,PRICES,btt.value);
  const dueB=bagOwed(b,ordersAll,PRICES);
  const supPaid=supRows.filter(r=>!isCancelled(r)).reduce((a,r)=>a+(+r.amount_egp||0),0);
  const BALLOC=await getSupAlloc();
  const supAlloc=bagAllocSum(id,BALLOC);
  const photoMap={};
  {const m=await signedPhotoMap(list.map(o=>({id:o.id,paths:o.photos||[]})));Object.keys(m).forEach(k=>{photoMap[k]=m[k];});}
  document.querySelector('.wrap').innerHTML=`
    <div class="card">
      <div class="h"><b>👜 ${esc(b.name)}</b><span class="st ${BAGSTC[b.status]||''}">${b.status}</span></div>
      ${isBagCancelled(b)?`<div class="mt">${cxBadge((cancelBy('ss_bags',id)||{}).who||'',(cancelBy('ss_bags',id)||{}).when||'')}<div class="muted" style="font-size:12px">الباج ده مش محسوب في أي رصيد ولا تقرير، وصفّه محفوظ في الداتا.</div></div>`:''}
      <div class="muted">${b.confirm_date?'تاريخ الباج: '+fmtD(b.confirm_date):'لسه ماتحددش تاريخ'} · ${list.length} ${list.length===1?'أوردر':'أوردرات'}${b.seller_id&&sellerById(b.seller_id)?' · 💼 '+esc(sellerById(b.seller_id).name):''}</div>
    </div>
    <div class="noprint" style="margin:-4px 0 10px;display:flex;gap:8px"><button class="chip" id="bag-edit">✏️ تعديل اسم الباج وتاريخه</button>${isBagCancelled(b)?'':`<button class="chip" id="bag-del">⛔ إلغاء الباج</button>`}</div>
    ${BED.head?`<div class="edcard">
      <div class="field"><label>اسم الباج</label><input id="be-n" value="${esc(b.name||'')}"></div>
      <div class="field"><label>تاريخ الباج (اتركيه فاضي لو لسه)</label>${dtBox('be-d',b.confirm_date?String(b.confirm_date).slice(0,10):'','من غير تاريخ')}</div>
      <div class="row"><button class="btn green sm" id="be-save">حفظ</button><button class="btn ghost sm" id="be-x" style="flex:none;width:auto">إلغاء</button></div>
    </div>`:''}
    ${(pc.over&&isOwner()&&((+b.supplier_total||0)-(supPaid+supAlloc)>0.5))?`<div class="card" style="border:1.5px solid #f0a92b;background:#fff7e6">
      <div style="font-weight:800;color:#a05d12;font-size:14px">⚠️ فيه فرق ${money(pc.due-pc.value)} بين سطور الباج والمتفق عليه — محتاج مراجعة</div>
      <div class="mt" style="font-size:12.5px;color:#8a6a1f">مجموع سطور الباج: <b>${money(pc.due)}</b> · المتفق عليه مع السيلر: <b>${money(pc.value)}</b> · الفرق: <b>${money(pc.due-pc.value)}</b></div>
    </div>`:''}
    ${!pc.over&&pc.unpriced?`<div class="card" style="border-color:var(--pink)">
      <div style="font-weight:700">💼 ${pc.unpriced} منتج لسه مش مسعّر عند السيلر — المستحق محتاج تسعير</div>
      <a class="btn sm line mt" href="#/bags/${id}/seller" style="text-decoration:none;display:flex">اكتبي أسعار السيلر</a>
    </div>`:''}
    <div class="stats">
      <div class="stat"><b>${money(tTotal)}</b><span>إجمالي أوردرات العملاء</span></div>
      <div class="stat"><b style="color:var(--green)">${money(tPaid)}</b><span>عربون العملاء</span></div>
      ${tTotal-tPaid<0?`<div class="stat"><b style="color:var(--violet)">${money(tPaid-tTotal)}</b><span>زيادة عن المطلوب</span></div>`:`<div class="stat"><b style="color:${tTotal-tPaid>0?'var(--red)':'var(--green)'}">${money(tTotal-tPaid)}</b><span>الباقي على العملاء</span></div>`}
    </div>
    <div class="row noprint">
      <a class="btn ghost sm" style="text-decoration:none;flex:1" href="#/bags/${id}/photos">📸 ورقة الصور</a>
      <a class="btn ghost sm" style="text-decoration:none;flex:1" href="#/bags/${id}/labels">🏷️ ملصقات</a>
      <a class="btn ghost sm" style="text-decoration:none;flex:1" href="#/bags/${id}/seller-statement">📤 كشف حساب السيلر</a>
    </div>
    <a class="btn sm noprint" href="#/bags/${id}/seller" style="text-decoration:none;color:#fff;display:flex;margin-bottom:12px">💼 الباج عند السيلر (تسعير + فاتورة)</a>
    <div class="card">
      <div class="mb"><b>💰 تحصيل الباج</b></div>
      <div class="stats">
        <div class="stat"><b>${money(btt.value)}</b><span>قيمة الباج</span></div>
        <div class="stat"><b style="color:var(--green)">${money(btt.paid)}</b><span>اتحصل</span></div>
        <div class="stat"><b style="color:${btt.rem>0?'var(--red)':'var(--green)'}">${money(btt.rem)}</b><span>لسه متحصلش</span></div>
      </div>
      <div class="prog mt"><i style="width:${btt.pct}%;background:${btt.state==='over'?'var(--violet)':btt.state==='done'?'var(--green)':'var(--pink)'}"></i></div>
      <div class="muted mt" style="font-size:12px">${btt.pct}% اتحصل${btt.manual?' · القيمة متعدلة يدويًا (الإجمالي التلقائي '+money(btt.auto)+')':' · محسوبة من إجمالي أوردرات الباج ('+btt.orders.length+' أوردر)'}${btt.manualPaid?' · المتحصل متسجل يدويًا (دفعات العملاء '+money(btt.autoPaid)+')':''}</div>
      ${isBagCancelled(b)?`<div class="muted mt" style="font-size:12.5px">الباج ملغي — الأرقام دي تاريخية بس ومش داخلة في أي حساب ولا تقرير.</div>`:(btt.state==='over'?`<div class="mt" style="color:var(--violet);font-weight:700;font-size:13px">⬆️ المحصل زاد عن قيمة الباج بـ ${money(btt.excess)} — راجعي الدفعات أو عدّلي قيمة الباج</div>`:btt.state==='done'?`<div class="mt" style="color:var(--green);font-weight:700;font-size:13px">✅ الباج اتحصل بالكامل</div>`:`<div class="mt" style="color:${b.status!=='مفتوح'?'var(--red)':'var(--ink2)'};font-weight:700;font-size:13px">${b.status!=='مفتوح'?'⚠️ الباج '+esc(b.status)+' وفيه باقي متحصلش: '+money(btt.rem):'⏳ الباج لسه مش متحصل بالكامل — الباقي '+money(btt.rem)}</div>`)}
      ${isBagCancelled(b)?'':`<div class="field mt"><label style="font-size:11.5px">قيمة الباج يدويًا (اتركيه فاضي = تتحسب أوتوماتيك)</label><input id="bagVal" inputmode="decimal" placeholder="${btt.auto?fmt(btt.auto):'إجمالي أوردرات الباج'}" value="${b.value_override!=null?b.value_override:''}"></div>
      <div class="field"><label style="font-size:11.5px">المتحصل يدويًا (اتركيه فاضي = يتحسب من دفعات العملاء)</label><input id="bagPaid" inputmode="decimal" placeholder="${btt.autoPaid?fmt(btt.autoPaid):'0'}" value="${b.paid_override!=null?b.paid_override:''}"></div>`}
    </div>
    <div class="card">
      <div class="mb"><b>💸 حسابي مع السيلر للباج ده</b></div>
      <div class="row">
        <div class="field" style="margin:0;flex:1"><select id="bagSeller"><option value="">اختاري السيلر...</option>${SELLERS.map(x=>`<option value="${x.id}" ${+b.seller_id===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></div>
      </div>
      ${isBagCancelled(b)?'':`<div class="muted" style="font-size:12.5px">💼 المستحق للسيلر بيتحسب أوتوماتيك من سطور القطع — بيتغير لوحده مع أي إضافة أو تعديل أو حذف.</div>`}
      ${pc.rows.length?`<div class="muted mt" style="font-size:12.5px">من سطور القطع: <b style="color:${pc.over?'var(--red)':'var(--ink)'}">${money(pc.due)}</b>${pc.unpriced?` · <a href="#/bags/${id}/seller" style="color:var(--pink)">${pc.unpriced} منتج لسه مش مسعّر</a>`:' ✅'}</div>`:''}
      ${!b.seller_id?`<div class="muted mt" style="color:var(--red)">⚠️ السيلر مش متسجل للباج ده — الحساب والدفعات بيتسجلوا على الباج، لكن مش هيظهروا في كشف حساب سيلر. ${SELLERS.length?'اختاري السيلر من فوق.':'ضيفي السيلر الأول من حسابات ← السيلرز.'}</div>`:''}
      <div class="stats mt">
        <div class="stat"><b>${money(dueB)}</b><span>المستحق للسيلر</span></div>
        <div class="stat"><b style="color:var(--green)">${money(supPaid+supAlloc)}</b><span>دفعتي للسيلر</span></div>
        ${(()=>{const remS=Math.round((dueB-(supPaid+supAlloc))*100)/100;return remS>=0?`<div class="stat"><b style="color:${remS>0?'var(--red)':'var(--green)'}">${money(remS)}</b><span>الباقي عليا للسيلر</span></div>`:`<div class="stat"><b style="color:var(--green)">${money(-remS)}</b><span>رصيد ليا عند السيلر</span></div>`;})()}
      </div>
      ${isBagCancelled(b)?'':`<div class="row noprint">
        <div class="field" style="margin:0"><input id="supPayAmt" inputmode="decimal" placeholder="دفعة بالجنيه"></div>
        <div class="field" style="margin:0;flex:1"><select id="supPayMethod">${methodOpts('فودافون كاش')}</select></div>
        <div class="field" style="margin:0"><input id="supPayNote" placeholder="ملاحظة (اختياري)"></div>
      </div>
      <button class="btn green sm mt noprint" id="supPayAdd">💵 سجّلي دفعة للسيلر</button>`}
      <div class="mt">
        ${supRows.length?supRows.map(r=>BED.pay===r.id?`<div class="edcard">
          <div class="mb"><b>تعديل دفعة السيلر</b></div>
          <div class="row"><div class="field" style="flex:1"><label>المبلغ</label><input id="bp-a" inputmode="decimal" value="${+r.amount_egp||0}"></div>
          <div class="field" style="flex:1"><label>الطريقة</label><select id="bp-m">${methodOpts(r.method)}${PAYMETHODS.includes(r.method)||!r.method?'':`<option selected>${esc(r.method)}</option>`}</select></div></div>
          <div class="field"><label>ملاحظة</label><input id="bp-n" value="${esc(r.note||'')}"></div>
          <div class="field"><label>تاريخ الدفعة</label>${dtBox('bp-d',String(r.entry_date||r.created_at||'').slice(0,10))}</div>
          <div class="row"><button class="btn green sm" data-bpsave="${r.id}">حفظ</button><button class="btn ghost sm" id="bp-x" style="flex:none;width:auto">رجوع</button><button class="btn line sm" data-bpdel="${r.id}" style="flex:none;width:auto">⛔ إلغاء الدفعة</button></div>
        </div>`:isCancelled(r)?`<div class="led cancelled"><span class="a">${money(r.amount_egp)}</span><span style="flex:1">${cancelBadge(r)}${(cancelInfo(r)||{}).note?' <span class="muted" style="font-size:12px">· '+esc((cancelInfo(r)||{}).note)+'</span>':''}</span><span class="muted">${fmtD(r.entry_date||r.created_at)}</span></div>`:`<div class="led"><span class="a in">+${money(r.amount_egp)}</span><span style="flex:1">دفعتي للسيلر${r.method?' · '+esc(r.method):''}${r.note?' · '+esc(r.note):''}</span><span class="muted">${fmtD(r.entry_date||r.created_at)}</span><button class="chip noprint" data-bpedit="${r.id}">✏️ تعديل</button></div>`).join(''):'<div class="muted">مفيش دفعات للسيلر لسه</div>'}
      </div>
    </div>
    <div class="card noprint">
      <div class="mb"><b>حالة الباج</b></div>
      ${isBagCancelled(b)?'<div class="muted">الباج ملغي — حالته مش بتتغير. لو رجع للشغل اعمل باج جديد.</div>':`<div class="seg" id="bSeg">
        ${BAGST.map(st=>`<button data-s="${st}" class="${b.status===st?'on':''}">${st==='مفتوح'?'📝 مفتوح':st==='اتأكد'?'✅ اتأكد':'📦 وصل'}</button>`).join('')}
      </div>
      <button class="btn green mt" id="bagClose">✅ خلصت — إقفال الباج</button>
      <div class="muted" style="font-size:12px">لما تقفل الباج بيتشطب من الشغل، ومش بيتحسب في حساب السيلر ولا أي إجمالي، وبيفضل محفوظ في «مقفولة» وترجّعه وقت ما تحب.</div>`}
    </div>
    ${list.length?list.map(o=>{const t=orderTotals(o);const ph=photoMap[o.id]||[];return `
      <div class="card">
        <a href="#/order/${o.id}" style="text-decoration:none;color:inherit">
          <div class="h"><b>${esc(o.customer_name)}</b><span class="st ${STC[o.status]||''}">${o.status}</span></div>
          <div class="muted">${o.customer_phone?esc(o.customer_phone)+' · ':''}أوردر #${o.id}</div>
        </a>
        ${ph.length?`<div class="photos mt">${ph.map(u=>`<a href="${u}" target="_blank" rel="noopener noreferrer"><img src="${u}" loading="lazy" decoding="async"></a>`).join('')}</div>`:''}
        <div class="mt">${(o.ss_order_items||[]).filter(i=>itemBagOf(o,i)===+id).map(i=>`<div class="itm"><div class="d"><b>${esc(i.description||'قطعة')}</b><span class="muted">${i.size?esc(i.size)+' · ':''}${i.qty} × ${money(i.price_egp)}</span></div>${(()=>{const sid2=itemSellerOf(o,i);const nm=sid2?(sellerById(sid2)||{}).name:'';const cost=(+i.cost_egp||0)*(+i.qty||1);return (nm&&+sid2!==+b.seller_id?`<span class="muted" style="font-size:11.5px">💼 ${esc(nm)}</span>`:'')+(cost>0?`<span class="muted" style="font-size:11.5px">شراء ${money(cost)}</span>`:'');})()}</div><div class="pr">${money((+i.price_egp||0)*(+i.qty||1))}</div><button class="chip noprint" data-bitem="${o.id}:${i.id}">✏️ تعديل</button></div>`).join('')}</div>
        ${(()=>{const other=(o.ss_order_items||[]).filter(i=>itemBagOf(o,i)!==+id).length;return other?`<div class="muted" style="font-size:11.5px">🧩 باقي ${other} قطعة من الأوردر ده في باج تاني</div>`:'';})()}
        <div class="noprint" style="margin-top:6px"><button class="chip" data-baddi="${o.id}">➕ قطعة في الأوردر ده</button></div>
        <div class="nums mt"><span>الإجمالي <b>${money(t.total)}</b></span><span>العربون <b style="color:var(--green)">${money(t.paid)}</b></span>${t.rem>0?`<span>الباقي <b style="color:var(--red)">${money(t.rem)}</b></span>`:'<span style="color:var(--green)">✅ خالص</span>'}</div>
        ${o.customer_phone?`<div class="row mt noprint">
          <a class="btn ghost sm" style="text-decoration:none;flex:1" target="_blank" rel="noopener noreferrer" href="${waLink(o.customer_phone,`أهلًا ${o.customer_name} 🌸\nطلبك من شوجر ستور وصل 🎉\nهنكلمك للتسليم قريب 💕`)}">📦 الأوردر وصل</a>
          ${t.rem>0?`<a class="btn ghost sm" style="text-decoration:none;flex:1" target="_blank" rel="noopener noreferrer" href="${waLink(o.customer_phone,`أهلًا ${o.customer_name} يا قمر 🌸\nمعاكي شوجر ستور 💕\nفاكراكي بالباقي على طلبك رقم #${o.id}: ${money(t.rem)}\nوشكرًا ليكي دايمًا`)}">💰 الباقي (${money(t.rem)})</a>`:''}
        </div>`:''}
      </div>`;}).join(''):'<div class="empty"><span class="ic">📭</span>مفيش أوردرات في الباج ده لسه — ضيفيها من الأوردر نفسه</div>'}
    <a class="btn ghost" href="#/bags" style="text-decoration:none;display:flex">رجوع للباجات</a>`;
  document.querySelectorAll('[data-bitem]').forEach(x=>x.onclick=()=>{const [oid,iid]=x.dataset.bitem.split(':').map(Number);ED={item:iid,ship:false,info:false,pay:null,paid:false};EDID=oid;location.hash='#/order/'+oid;});
  document.querySelectorAll('[data-baddi]').forEach(x=>x.onclick=()=>{const oid=+x.dataset.baddi;ED={item:'new',ship:false,info:false,pay:null,paid:false};EDID=oid;location.hash='#/order/'+oid;});
  document.getElementById('bag-edit')?.addEventListener('click',()=>{BED.head=!BED.head;bagDetail(id);});
  document.getElementById('be-x')?.addEventListener('click',()=>{BED.head=false;bagDetail(id);});
  document.getElementById('be-save')?.addEventListener('click',async()=>{
    const n=document.getElementById('be-n').value.trim();
    if(!n){toast('اكتبي اسم الباج');return;}
    const d=document.getElementById('be-d').value||null;
    const oldD=b.confirm_date?String(b.confirm_date).slice(0,10):null;
    const propagate=!!(d&&d!==oldD);
    let ords=[],nItems=0;
    if(propagate){
      ords=ordersAll.filter(o=>inBag(o,id));
      nItems=ords.reduce((a,o)=>a+(o.ss_order_items||[]).filter(i=>itemBagOf(o,i)===+id).length,0);
      if(!confirm('تاريخ الباج هيبقى '+fmtD(d+'T12:00:00')+'.\nهيتغير معاه تاريخ '+ords.length+' أوردر و'+nItems+' قطعة جوه الباج لنفس التاريخ. تمام؟'))return;
    }
    const {error}=await sb.from('ss_bags').update({name:n,confirm_date:d}).eq('id',id);
    if(error){toast('مش عارف أحفظ: '+error.message);return;}
    if(propagate){
      let done=0;
      for(const o of ords){
        const r=await sb.from('ss_orders').update({created_at:shiftToDate(o.created_at,d)}).eq('id',o.id);
        if(r.error){toast('اتوقف عند أوردر #'+o.id+': '+r.error.message);break;}
        for(const i of (o.ss_order_items||[]).filter(i=>itemBagOf(o,i)===+id)){
          const ri=await sb.from('ss_order_items').update({created_at:shiftToDate(i.created_at,d)}).eq('id',i.id);
          if(ri.error){toast('اتوقف عند قطعة في أوردر #'+o.id+': '+ri.error.message);break;}
        }
        done++;
      }
      toast('تاريخ الباج اتغير، ومعاه '+done+' أوردر و'+nItems+' قطعة ✅');
    } else toast('الباج اتعدل ✅');
    dqBust();BED.head=false;bagDetail(id);
  });
  document.getElementById('bag-del')?.addEventListener('click',async()=>{
    if(supRows.filter(r=>!isCancelled(r)).length){toast('الباج عليه دفعات للسيلر — الغي الدفعات الأول وبعدين الغي الباج');return;}
    if(!confirm('هتلغي الباج ده؟ صفّه هيفضل في الداتا بشارة «ملغية»، مش هيتحسب في أي رصيد ولا تقرير، والأوردرات اللي فيه مش هتتغير.'))return;
    const r=await sb.from('ss_bags').update({status:'ملغية'}).eq('id',id);
    if(r.error){toast('مش عارف ألغي: '+r.error.message);return;}
    await chCancel('ss_bags',id,'إلغاء باج «'+(b.name||'')+'»',b);
    dqBust();toast('الباج اتلغى');bagDetail(id);
  });
  document.querySelectorAll('[data-bpedit]').forEach(x=>x.onclick=()=>{BED.pay=+x.dataset.bpedit;bagDetail(id);});
  document.getElementById('bp-x')?.addEventListener('click',()=>{BED.pay=null;bagDetail(id);});
  document.querySelectorAll('[data-bpsave]').forEach(x=>x.onclick=async()=>{
    const a=numIn(document.getElementById('bp-a').value);
    if(!(a>0)){toast('اكتبي المبلغ');return;}
    const bpD=document.getElementById('bp-d');
    const bpRow={amount_egp:a,method:document.getElementById('bp-m').value,note:document.getElementById('bp-n').value.trim()};
    if(bpD&&bpD.value)bpRow.entry_date=bpD.value;
    const {error}=await sb.from('supplier_ledger').update(bpRow).eq('id',+x.dataset.bpsave);
    if(error){toast('مش عارف أحفظ: '+error.message);return;}
    dqBust();BED.pay=null;toast('الدفعة اتعدلت ✅');bagDetail(id);
  });
  document.querySelectorAll('[data-bpdel]').forEach(x=>x.onclick=async()=>{
    const row=supRows.find(r=>r.id===+x.dataset.bpdel);
    if(!row){return;}
    if(isCancelled(row)){toast('الدفعة دي ملغية أصلاً');return;}
    if(!confirm('هتلغي دفعة السيلر دي ('+money(row.amount_egp)+')؟ الصف هيفضل بشارة «ملغية» ومش هيتحسب في الحساب.'))return;
    const {error}=await sb.from('supplier_ledger').update({note:cancelStamp()+(row.note?' · '+row.note:'')}).eq('id',row.id);
    if(error){toast('مش عارف ألغي: '+error.message);return;}
    await chCancel('supplier_ledger',row.id,'إلغاء دفعة سيلر '+money(+row.amount_egp||0)+(row.bag_id?' — باج #'+row.bag_id:''),row);
    dqBust();BED.pay=null;toast('الدفعة اتلغت');bagDetail(id);
  });
  const bcEl=document.getElementById('bagClose');
  if(bcEl)bcEl.onclick=async()=>{
    if(!confirm('تقفل الباج «'+b.name+'»؟\nهيتشطب من قائمة الشغل ومش هيتحسب في حساب السيلر ولا أي إجمالي، وبيفضل محفوظ في «مقفولة» وتقدر ترجّعه في أي وقت.'))return;
    const {error}=await sb.from('ss_bags').update({status:BAG_CLOSED}).eq('id',id);
    if(error){toast('مش عارف أقفل الباج');return;}
    dqBust();toast('✅ الباج اتقفل');location.hash='#/bags';
  };
  document.querySelectorAll('#bSeg button').forEach(x=>x.onclick=async()=>{
    await sb.from('ss_bags').update({status:x.dataset.s}).eq('id',id);
    dqBust();
    toast('حالة الباج اتغيرت ✅');bagDetail(id);
  });
  document.getElementById('bagSeller').onchange=async()=>{
    const v=document.getElementById('bagSeller').value;
    await sb.from('ss_bags').update({seller_id:+v||null}).eq('id',id);
    try{await sb.from('supplier_ledger').update({seller_id:+v||null}).eq('bag_id',id);}catch(e){}
    dqBust();
    toast(v?'السيلر اتسجل ✅':'اتشال السيلر');bagDetail(id);
  };
  const saveBagVal=async(showToast)=>{
    const el=document.getElementById('bagVal');if(!el)return;
    const v=el.value.trim();
    if(v===(b.value_override!=null?String(b.value_override):''))return;
    const {error}=await sb.from('ss_bags').update({value_override:v===''?null:+v}).eq('id',id);
    dqBust();
    if(error){toast('القيمة محصلتش حفظ، جرب تاني');return;}
    b.value_override=v===''?null:+v;
    if(showToast){toast('قيمة الباج اتحفظت ✅');bagDetail(id);}
  };
  const bagValEl=document.getElementById('bagVal');
  if(bagValEl){
    bagValEl.onchange=()=>saveBagVal(true);
    let bvT=null;
    bagValEl.oninput=()=>{clearTimeout(bvT);bvT=setTimeout(()=>saveBagVal(false),900);};
  }
  const saveBagPaid=async(showToast)=>{
    const el=document.getElementById('bagPaid');if(!el)return;
    const v=el.value.trim();
    if(v===(b.paid_override!=null?String(b.paid_override):''))return;
    const {error}=await sb.from('ss_bags').update({paid_override:v===''?null:+v}).eq('id',id);
    dqBust();
    if(error){toast('المتحصل محصلش حفظ، جرب تاني');return;}
    b.paid_override=v===''?null:+v;
    if(showToast){toast('المتحصل اتحفظ ✅');bagDetail(id);}
  };
  const bagPaidEl=document.getElementById('bagPaid');
  if(bagPaidEl){
    bagPaidEl.onchange=()=>saveBagPaid(true);
    let bpT=null;
    bagPaidEl.oninput=()=>{clearTimeout(bpT);bpT=setTimeout(()=>saveBagPaid(false),900);};
  }
  document.getElementById('supPayAdd').onclick=async()=>{
    const a=+document.getElementById('supPayAmt').value||0;
    if(a<=0){toast('اكتبي المبلغ الأول');return;}
    await sb.from('supplier_ledger').insert({kind:'paid',amount_egp:a,note:document.getElementById('supPayNote').value.trim(),method:document.getElementById('supPayMethod').value,bag_id:id,seller_id:b.seller_id||null,entry_date:cairoDay(new Date())});
    dqBust();
    toast('الدفعة اتسجلت ✅');bagDetail(id);
  };
}

/* ===== money ===== */
async function moneyScreen(){
  shell('الفلوس','مين لسه عليه فلوس',ssSkeleton(4),'money');
  const orders=await getOrders();
  const owing=(orders||[]).map(o=>({o,t:orderTotals(o)})).filter(x=>x.t.rem>0);
  const totRem=owing.reduce((a,x)=>a+x.t.rem,0);
  const totPaid=(orders||[]).reduce((a,o)=>a+orderTotals(o).paid,0);
  document.querySelector('.wrap').innerHTML=`
    <div class="stats">
      <div class="stat"><b style="color:var(--red)">${money(totRem)}</b><span>فلوس لسه بره</span></div>
      <div class="stat"><b style="color:var(--green)">${money(totPaid)}</b><span>إجمالي اللي دخل</span></div>
      <div class="stat"><b>${owing.length}</b><span>عميل عليه باقي</span></div>
    </div>
    ${owing.length?owing.map(({o,t})=>`
      <div class="card ocard tint-red">
        <a href="#/order/${o.id}" style="text-decoration:none;color:inherit;display:block">
          <div class="h"><b>${esc(o.customer_name)}</b><span class="st ${STC[o.status]||''}">${o.status}</span></div>
          <div class="muted">${esc(o.customer_phone||'')}</div>
          <div class="nums"><span>الإجمالي <b>${money(t.total)}</b></span><span>المدفوع <b>${money(t.paid)}</b></span><span>الباقي <b style="color:var(--red)">${money(t.rem)}</b></span></div>
        </a>
        ${o.customer_phone?`<a class="btn sm mt" style="text-decoration:none" target="_blank" rel="noopener noreferrer" href="${waLink(o.customer_phone,`أهلًا ${o.customer_name} يا قمر 🌸\nمعاكي شوجر ستور 💕\nفاكراكي بالباقي على طلبك رقم #${o.id}: ${money(t.rem)}\nوشكرًا ليكي دايمًا`)}">📨 فاكريها بالباقي</a>`:''}
      </div>`).join(''):'<div class="empty"><span class="ic">🎉</span>كل العملا خلصانين</div>'}`;
}

/* ===== supplier ===== */
let sellerTab='الكل';
async function sellersScreen(){
  shell('حسابات السيلر','كل سيلر وباقي عليه',ssSkeleton(4),'accounts');
  const [,,rows,ordersAll,PRICES]=await Promise.all([loadBags(),loadSellers(),getSupLedger(),getOrders(),loadBagPrices()]);
  const CPSET=await closedPaidSet();
  const totFor=sid=>{
    const owed=(rows||[]).filter(r=>r.kind==='owed'&&String(r.seller_id)===String(sid)).reduce((a,r)=>a+(+r.amount_egp||0),0)
      +BAGS.filter(b=>String(b.seller_id)===String(sid)).reduce((a,b)=>a+bagOwed(b,ordersAll,PRICES),0);
    const paid=(rows||[]).filter(r=>r.kind==='paid'&&String(r.seller_id)===String(sid)&&!paidOutOfAccount(r,CPSET)).reduce((a,r)=>a+(+r.amount_egp||0),0);
    return {owed,paid};
  };
  const all0=totFor(null);let tO=0,tP=0;
  SELLERS.forEach(x=>{const t=totFor(x.id);tO+=t.owed;tP+=t.paid;});
  tO+=all0.owed;tP+=all0.paid;
  const hasNone=BAGS.some(b=>!b.seller_id&&bagOwed(b,ordersAll,PRICES)>0)||(rows||[]).some(r=>!r.seller_id&&!paidOutOfAccount(r,CPSET));
  setTimeout(()=>{document.querySelectorAll('[data-st]').forEach(x=>x.onclick=()=>{sellerTab=x.dataset.st;sellersScreen();});},0);
  document.querySelector('.wrap').innerHTML=`
    <div class="stats">
      <div class="stat"><b>${money(tO)}</b><span>إجمالي المستحق للسيلر</span></div>
      <div class="stat"><b style="color:var(--green)">${money(tP)}</b><span>اللي دفعناه</span></div>
      <div class="stat"><b style="color:${tO-tP>0?'var(--red)':'var(--green)'}">${money(tO-tP)}</b><span>الباقي للسيلر</span></div>
    </div>
    <div class="tabbar2">${[['الكل',SELLERS.length],['عليه فلوس',SELLERS.filter(x=>{const t=totFor(x.id);return t.owed-t.paid>0.5;}).length]].map(([t,n])=>`<button class="tbtn ${sellerTab===t?'on':''}" data-st="${t}">${t} ${n}</button>`).join('')}</div>
    <div id="sellersList" class="grid2">${SELLERS.filter(x=>{if(sellerTab==='الكل')return true;const t=totFor(x.id);return t.owed-t.paid>0.5;}).map(x=>{const t=totFor(x.id);return `
      <a class="card ocard ${t.owed-t.paid>0.5?'tint-red':'tint-green'}" href="#/sellers/${x.id}" style="text-decoration:none;color:inherit;display:block">
        <div class="h"><b>💼 ${esc(x.name)}</b></div>
        <div class="nums"><span>مستحق <b>${money(t.owed)}</b></span><span>مدفوع <b style="color:var(--green)">${money(t.paid)}</b></span><span>الباقي <b style="color:${t.owed-t.paid>0?'var(--red)':'var(--green)'}">${money(t.owed-t.paid)}</b></span></div>
      </a>`;}).join('')}</div>
    ${hasNone?`<a class="card ocard ${all0.owed-all0.paid>0.5?'tint-red':'tint-green'}" href="#/sellers/0" style="text-decoration:none;color:inherit;display:block;border-style:dashed">
        <div class="h"><b>💼 من غير سيلر محدد</b></div>
        <div class="nums"><span>مستحق <b>${money(all0.owed)}</b></span><span>مدفوع <b style="color:var(--green)">${money(all0.paid)}</b></span><span>الباقي <b style="color:${all0.owed-all0.paid>0?'var(--red)':'var(--green)'}">${money(all0.owed-all0.paid)}</b></span></div>
      </a>`:''}
    ${!SELLERS.length?'<div class="empty"><span class="ic">💼</span>مفيش سيلرز لسه — ضيفي أول سيلر تحت</div>':''}
    <div class="card noprint">
      <div class="mb"><b>➕ سيلر جديد</b></div>
      <div class="row">
        <div class="field" style="margin:0;flex:1"><input id="sName" placeholder="اسم السيلر (مثال: سيلر أ)"></div>
      </div>
      <div class="row">
        <div class="field" style="margin:0;flex:1"><input id="sPhone" inputmode="tel" placeholder="رقم واتساب السيلر (اختياري)"></div>
        <button class="btn sm" id="sAdd" style="flex:none;width:auto">سجّلي</button>
      </div>
    </div>
    <a class="btn ghost" href="#/accounts" style="text-decoration:none;display:flex">رجوع للحسابات</a>`;
  document.getElementById('sAdd').onclick=async()=>{
    const name=document.getElementById('sName').value.trim();
    if(!name){toast('اكتبي اسم السيلر الأول');return;}
    const addBtn=document.getElementById('sAdd');
    if(addBtn.dataset.busy==='1')return;
    addBtn.dataset.busy='1';addBtn.disabled=true;
    const phone=document.getElementById('sPhone').value.trim()||null;
    const nk=s=>normAr(s||'').replace(/\s+/g,' ').trim();
    const dup=(SELLERS||[]).find(x=>nk(x.name)===nk(name)&&(!phone||!x.phone||x.phone===phone));
    if(dup){
      if(phone&&!dup.phone){await sb.from('ss_sellers').update({phone}).eq('id',dup.id);dqBust();}
      addBtn.dataset.busy='';addBtn.disabled=false;
      toast('السيلر «'+dup.name+'» متسجل قبل كده ✅');sellersScreen();return;
    }
    const {error}=await sb.from('ss_sellers').insert({name,phone});
    addBtn.dataset.busy='';addBtn.disabled=false;
    if(error){toast('حصلت مشكلة، جربي تاني');return;}
    dqBust();
    toast('السيلر اتسجل ✅');sellersScreen();
  };
}

let SED={row:null,plan:null},SEDID=null;
async function sellerDetail(sid){
  if(SEDID!==String(sid)){SED={row:null,plan:null};SEDID=String(sid);}
  shell('حساب السيلر','الفلوس بالجنيه المصري',ssSkeleton(4),'accounts');
  const [,,rowsAll,ordersAll,PRICES]=await Promise.all([loadBags(),loadSellers(),getSupLedgerAll(),getOrders(),loadBagPrices()]);
  const rows=rowsAll.filter(r=>!isCancelled(r));
  const seller=sid?sellerById(sid):null;
  if(sid&&!seller){document.querySelector('.wrap').innerHTML='<div class="empty">السيلر مش موجود</div>';return;}
  const mineAll=ledgerMine(rowsAll,sid);
  const mine=mineAll.filter(r=>!isCancelled(r));
  const myBags=BAGS.filter(b=>sid?String(b.seller_id)===String(sid):!b.seller_id);
  const ALLOCS=await getSupAlloc();
  const bagLinked=bid=>mine.filter(r=>r.kind==='paid'&&+r.bag_id===+bid).reduce((a,r)=>a+(+r.amount_egp||0),0);
  const bagPaid=bid=>bagLinked(bid)+bagAllocSum(bid,ALLOCS);
  const owed=mine.filter(r=>r.kind==='owed').reduce((a,r)=>a+(+r.amount_egp||0),0)+myBags.reduce((a,b)=>a+bagOwed(b,ordersAll,PRICES),0);
  const CPSET=await closedPaidSet();
  const paid=mine.filter(r=>r.kind==='paid'&&!paidOutOfAccount(r,CPSET)).reduce((a,r)=>a+(+r.amount_egp||0),0);
  const bagName=id=>{const b=bagById(id);return b?b.name:'';};
  /* v177: قايمة الباجات في شاشة تسجيل الدفعة — الدفعة تتسجل على الباج والسيلر بييجي منه */
  const bagRemain=bid=>bagOwed(bagById(bid),ordersAll,PRICES)-bagPaid(bid);
  const bagOptHtml=b=>{const bs=b.seller_id?sellerById(b.seller_id):null;return `<option value="${b.id}"${(SED.plan&&SED.plan.mode==='bag'&&+SED.plan.bagId===+b.id)?' selected':''}>${esc(b.name)}${b.confirm_date?' · '+fmtD(b.confirm_date):''} · ${bs?esc(bs.name):'من غير سيلر'} · باقي ${money(bagRemain(b.id))}</option>`;};
  const liveBags=BAGS.filter(b=>b.status!=='ملغية');
  const myBagOpts=liveBags.filter(b=>String(b.seller_id||'')===(sid?String(sid):''));
  const otherBagOpts=liveBags.filter(b=>myBagOpts.indexOf(b)<0);
  const bagSelOpts=`<option value="">بدون باج — توزيع أوتوماتيك على باجات السيلر</option>`
    +(myBagOpts.length?`<optgroup label="باجات ${esc(seller?seller.name:'من غير سيلر')}">${myBagOpts.map(bagOptHtml).join('')}</optgroup>`:'')
    +(otherBagOpts.length?`<optgroup label="باجات سيلرز تانية">${otherBagOpts.map(bagOptHtml).join('')}</optgroup>`:'');
  const myItems=[];
  if(sid)(ordersAll||[]).forEach(o=>(o.ss_order_items||[]).forEach(i=>{if(itemSellerOf(o,i)===+sid)myItems.push({o,i});}));
  const miSale=myItems.reduce((a,x)=>a+(+x.i.price_egp||0)*(+x.i.qty||1),0);
  const miCost=myItems.reduce((a,x)=>a+(+x.i.cost_egp||0)*(+x.i.qty||1),0);
  document.querySelector('.wrap').innerHTML=`
    <div class="card noprint">
      <div class="row">
        <div class="field" style="margin:0;flex:1"><input id="sName" placeholder="اسم السيلر" value="${seller?esc(seller.name):'من غير سيلر محدد'}" ${seller?'':'disabled'}></div>
      </div>
      ${seller?`<div class="row">
        <div class="field" style="margin:0;flex:1"><input id="sPhone" inputmode="tel" placeholder="رقم واتساب السيلر (اختياري)" value="${esc(seller.phone||'')}"></div>
        <button class="btn sm" id="sRen" style="flex:none;width:auto">حفظ</button>
      </div>`:''}
    </div>
    <div class="stats">
      <div class="stat"><b>${money(owed)}</b><span>المستحق للسيلر</span></div>
      <div class="stat"><b style="color:var(--green)">${money(paid)}</b><span>اللي دفعناه</span></div>
      <div class="stat"><b style="color:${owed-paid>0?'var(--red)':'var(--green)'}">${money(owed-paid)}</b><span>الباقي للسيلر</span></div>
    </div>
    <a class="btn" href="#/sellers/${sid}/statement" style="text-decoration:none;color:#fff">📤 كشف حساب يتبعت للسيلر</a>
    ${myBags.length?`<div class="card">
      <div class="mb"><b>👜 باجات السيلر ده</b></div>
      ${myBags.map(b=>{const bp=bagPaid(b.id);const pc=bagPricing(b.id,ordersAll,PRICES,bagTotals(b,ordersAll).value);return `<a class="led" href="#/bags/${b.id}/seller" style="text-decoration:none;color:inherit">
        <span style="flex:1">👜 ${esc(b.name)}${(pc.over&&isOwner()&&(bagOwed(b,ordersAll,PRICES)-bp>0.5))?' <span style="color:#8a6a1f;font-weight:700;font-size:12px">ℹ️ فرق في التسعير</span>':''}</span>
        <span class="muted">مستحق ${money(bagOwed(b,ordersAll,PRICES))} · مدفوع ${money(bp)} · <b style="color:${bagOwed(b,ordersAll,PRICES)-bp>0?'var(--red)':'var(--green)'}">باقي ${money(bagOwed(b,ordersAll,PRICES)-bp)}</b></span>
      </a>`;}).join('')}
    </div>`:''}
    ${sid?`<div class="card">
      <div class="mb"><b>📦 قطع الأوردرات الموكّلة للسيلر ده (${myItems.length})</b></div>
      ${myItems.length?myItems.map(({o,i})=>`<div class="itm">
        <div class="d"><b>${esc(i.description||'قطعة')}</b><span class="muted">${i.size?esc(i.size)+' · ':''}${i.qty} × ${money(i.price_egp)} · أوردر #${o.id}${o.customer_name?' · '+esc(o.customer_name):''}${i.bag_id?' · 👜 '+esc(bagName(i.bag_id)):''}</span></div>
        <div class="pr">${money((+i.price_egp||0)*(+i.qty||1))}${+i.cost_egp>0?`<div class="muted" style="font-size:11px">شراء ${money((+i.cost_egp||0)*(+i.qty||1))}</div>`:''}</div>
      </div>`).join(''):'<div class="muted">مفيش قطع موكّلة للسيلر ده — يتحدد من شاشة الأوردر لكل قطعة</div>'}
      ${myItems.length?`<div class="tbox mt"><div class="l"><span>إجمالي البيع</span><b>${money(miSale)}</b></div><div class="l"><span>إجمالي الشراء</span><b>${money(miCost)}</b></div></div>`:''}
    </div>`:''}
    <div class="card noprint">
      <div class="seg" id="kSeg">
        <button data-k="paid" class="on">💵 دفعنا للسيلر</button>
        <button data-k="owed">🧾 تكلفة يدوية</button>
      </div>
      <div class="muted mt" style="font-size:12px">تكلفة الباجات بتتسجل من شاشة الباج نفسها — هنا للحاجات اللي بره الباجات بس عشان متحسبش مرتين</div>
      <div class="row mt">
        <div class="field" style="margin:0"><input id="lAmt" inputmode="decimal" placeholder="المبلغ بالجنيه"></div>
        <div class="field" style="margin:0;flex:1" id="lMethodW"><select id="lMethod">${methodOpts('فودافون كاش')}</select></div>
        <div class="field" style="margin:0"><input id="lNote" placeholder="ملاحظة"></div>
      </div>
      <div class="field mt" id="lBagW">
        <label style="font-size:11.5px">👜 الدفعة على حساب أنهي باج؟</label>
        <select id="lBag">${bagSelOpts}</select>
        <div class="muted" id="lBagHint" style="font-size:11.5px;margin-top:4px">اختاري الباج — اسم السيلر بييجي منه أوتوماتيك.</div>
      </div>
      <button class="btn sm mt" id="lAdd">${SED.plan?'↻ احسبي من جديد':'سجّلي'}</button>
    </div>
    ${SED.plan?`<div class="card" style="border:1.5px solid var(--pink)">
      ${SED.plan.mode==='bag'?`
      <div class="mb"><b>🔎 معاينة تسجيل دفعة ${money(SED.plan.amount)}</b></div>
      <div class="led"><span style="flex:1">👜 ${esc(SED.plan.bagName)}</span><b style="color:var(--green)">${money(SED.plan.amount)}</b></div>
      <div class="cl"><span>السيلر (من الباج)</span><b>${SED.plan.sellerName?esc(SED.plan.sellerName):'من غير سيلر'}</b></div>
      <div class="cl"><span>باقي الباج قبل الدفعة</span><b>${money(SED.plan.remBefore)}</b></div>
      <div class="cl"><span>باقي الباج بعد الدفعة</span><b style="color:${SED.plan.remAfter<-0.005?'var(--red)':'var(--green)'}">${money(SED.plan.remAfter)}</b></div>
      ${SED.plan.remAfter<-0.005?`<div class="mt" style="color:#8a6a1f;font-weight:700;font-size:12.5px">الدفعة أكبر من باقي الباج بـ ${money(-SED.plan.remAfter)} — هتتسجل زي ما هي، راجعها.</div>`:''}
      <div class="muted mt" style="font-size:12px">هتتسجل على الباج ده وعلى حساب السيلر اللي مسجل في الباج.</div>
      `:`
      <div class="mb"><b>🔎 معاينة توزيع دفعة ${money(SED.plan.amount)}</b></div>
      <div class="muted" style="font-size:12px">التوزيع على باجات السيلر من الأقدم للأحدث. الأرصدة نفسها مش بتتغير — ده بيقول الدفعة غطّت كام من كل باج.</div>
      ${SED.plan.dist.length?SED.plan.dist.map(d=>`<div class="led"><span style="flex:1">👜 ${esc(d.name)}</span><span class="muted" style="font-size:11.5px">باقي قبل ${money(d.remBefore)}</span><b style="color:var(--green)">${money(d.take)}</b></div>`).join(''):'<div class="muted mt">مفيش باج محتاج دفع دلوقتي</div>'}
      ${SED.plan.leftover>0.005?`<div class="mt" style="color:var(--violet);font-weight:700;font-size:13px">${money(SED.plan.leftover)} هتفضل رصيد مقدم عند السيلر (مش هتتوزع على أي باج)</div>`:''}
      ${SED.plan.skipped.length?`<div class="muted mt" style="font-size:12px">مش داخل التوزيع — لسه من غير مستحق: ${SED.plan.skipped.map(esc).join(' · ')}</div>`:''}
      `}
      <div class="row mt"><button class="btn green sm" id="planOk">✅ أكدي التسجيل</button><button class="btn ghost sm" id="planX" style="flex:none;width:auto">إلغاء</button></div>
    </div>`:''}
    <div class="card">
      <div class="mb"><b>الحركات</b></div>
      ${mineAll.map(r=>SED.row===r.id?`<div class="edcard">
          <div class="mb"><b>تعديل ${r.kind==='paid'?'دفعة للسيلر':'تكلفة'}</b></div>
          <div class="row"><div class="field" style="flex:1"><label>المبلغ</label><input id="sl-a" inputmode="decimal" value="${+r.amount_egp||0}"></div>
          ${r.kind==='paid'?`<div class="field" style="flex:1"><label>الطريقة</label><select id="sl-m">${methodOpts(r.method)}${PAYMETHODS.includes(r.method)||!r.method?'':`<option selected>${esc(r.method)}</option>`}</select></div>`:''}</div>
          <div class="field"><label>ملاحظة</label><input id="sl-n" value="${esc(r.note||'')}"></div>
          <div class="field"><label>التاريخ</label>${dtBox('sl-d',String(r.entry_date||r.created_at||'').slice(0,10))}</div>
          <div class="row"><button class="btn green sm" data-slsave="${r.id}">حفظ</button><button class="btn ghost sm" id="sl-x" style="flex:none;width:auto">رجوع</button><button class="btn line sm" data-sldel="${r.id}" style="flex:none;width:auto">⛔ إلغاء الحركة</button></div>
        </div>`:isCancelled(r)?`<div class="led cancelled">
          <span class="a">${money(r.amount_egp)}</span>
          <span style="flex:1">${cancelBadge(r)}${(cancelInfo(r)||{}).note?' <span class="muted" style="font-size:12px">· '+esc((cancelInfo(r)||{}).note)+'</span>':''}</span>
          <span class="muted">${fmtD(r.entry_date||r.created_at)}</span>
        </div>`:`
        <div class="led">
          <span class="a ${r.kind==='paid'?'in':'out'}">${r.kind==='paid'?'+':'−'}${money(r.amount_egp)}</span>
          <span style="flex:1">${r.kind==='paid'?'دفعة للسيلر':'تكلفة'}${r.method?' · '+esc(r.method):''}${r.bag_id?' · 👜 '+esc(bagName(r.bag_id)):''}${r.note?' · '+esc(r.note):''}</span>
          <span class="muted">${fmtD(r.entry_date||r.created_at)}</span>
          <button class="chip noprint" data-sledit="${r.id}">✏️ تعديل</button>
        </div>`).join('')||'<div class="muted">مفيش حركات لسه</div>'}
    </div>
    ${seller?`<button class="btn line noprint" id="sDel" style="margin-bottom:8px">🗑 حذف السيلر</button>`:''}
    <a class="btn ghost" href="#/sellers" style="text-decoration:none;display:flex">رجوع للسيلرز</a>`;
  document.getElementById('sDel')?.addEventListener('click',async()=>{
    if(mine.length||myBags.length){toast('السيلر عليه حركات أو باجات، امسحيهم أو انقليهم الأول');return;}
    if(!confirm('هتمسحي السيلر ده؟'))return;
    const {error}=await sb.from('ss_sellers').delete().eq('id',sid);
    if(error){toast('مش عارف أمسح: '+error.message);return;}
    dqBust();toast('السيلر اتمسح');location.hash='#/sellers';
  });
  document.querySelectorAll('[data-sledit]').forEach(x=>x.onclick=()=>{SED.row=+x.dataset.sledit;sellerDetail(sid);});
  document.getElementById('sl-x')?.addEventListener('click',()=>{SED.row=null;sellerDetail(sid);});
  document.querySelectorAll('[data-slsave]').forEach(x=>x.onclick=async()=>{
    const a=numIn(document.getElementById('sl-a').value);
    if(!(a>0)){toast('اكتبي المبلغ');return;}
    const row={amount_egp:a,note:document.getElementById('sl-n').value.trim()};
    const m=document.getElementById('sl-m');if(m)row.method=m.value;
    const slD=document.getElementById('sl-d');if(slD&&slD.value)row.entry_date=slD.value;
    const {error}=await sb.from('supplier_ledger').update(row).eq('id',+x.dataset.slsave);
    if(!error){try{await trimAllocs(+x.dataset.slsave,a);}catch(e){}}
    if(error){toast('مش عارف أحفظ: '+error.message);return;}
    dqBust();SED.row=null;toast('اتعدلت ✅');sellerDetail(sid);
  });
  document.querySelectorAll('[data-sldel]').forEach(x=>x.onclick=async()=>{
    const row=mineAll.find(r=>r.id===+x.dataset.sldel);
    if(!row)return;
    if(isCancelled(row)){toast('الحركة دي ملغية أصلاً');return;}
    if(!confirm('هتلغي الحركة دي ('+money(row.amount_egp)+')؟ الصف هيفضل بشارة «ملغية» ومش هيتحسب في الحساب.'))return;
    const {error}=await sb.from('supplier_ledger').update({note:cancelStamp()+(row.note?' · '+row.note:'')}).eq('id',row.id);
    if(error){toast('مش عارف ألغي: '+error.message);return;}
    await chCancel('supplier_ledger',row.id,'إلغاء حركة سيلر '+money(+row.amount_egp||0),row);
    try{await sb.from('ss_supplier_allocations').delete().eq('payment_id',row.id);delete DC['supAlloc'];}catch(e){}
    dqBust();SED.row=null;toast('اتلغت');sellerDetail(sid);
  });
  if(seller)document.getElementById('sRen').onclick=async()=>{
    const name=document.getElementById('sName').value.trim();
    if(!name){toast('اكتبي الاسم الأول');return;}
    await sb.from('ss_sellers').update({name,phone:document.getElementById('sPhone').value.trim()||null}).eq('id',sid);
    dqBust();
    toast('اتحفظ ✅');sellerDetail(sid);
  };
  let kind='paid';
  document.querySelectorAll('#kSeg button').forEach(b=>b.onclick=()=>{
    kind=b.dataset.k;document.querySelectorAll('#kSeg button').forEach(x=>x.classList.toggle('on',x===b));
    document.getElementById('lMethodW').style.display=kind==='paid'?'':'none';
    const bw=document.getElementById('lBagW');if(bw)bw.style.display=kind==='paid'?'':'none';
  });
  const lBagEl=document.getElementById('lBag');
  if(lBagEl)lBagEl.onchange=()=>{
    const v=+lBagEl.value||0;const bb=v?bagById(v):null;
    const bs=bb&&bb.seller_id?sellerById(bb.seller_id):null;
    const hint=document.getElementById('lBagHint');
    if(hint)hint.innerHTML=bb?`💼 هتتسجل على حساب: <b>${bs?esc(bs.name):'من غير سيلر'}</b> · باقي الباج ${money(bagRemain(bb.id))}`:'اختاري الباج — اسم السيلر بييجي منه أوتوماتيك.';
  };
  document.getElementById('lAdd').onclick=async()=>{
    const a=+document.getElementById('lAmt').value||0;
    if(a<=0){toast('اكتبي المبلغ الأول');return;}
    if(kind==='paid'){
      const lBagSel=document.getElementById('lBag');
      const chosenBagId=lBagSel?(+lBagSel.value||0):0;
      if(chosenBagId){
        /* v177: دفعة على باج محدد — السيلر بييجي من الباج */
        const bb=bagById(chosenBagId);
        if(!bb){toast('الباج مش موجود');return;}
        const bs=bb.seller_id?sellerById(bb.seller_id):null;
        const remBefore=bagRemain(bb.id);
        SED.plan={mode:'bag',amount:a,note:document.getElementById('lNote').value.trim(),
          method:document.getElementById('lMethod')?document.getElementById('lMethod').value:null,
          bagId:bb.id,bagName:bb.name,sellerId:bb.seller_id||null,
          sellerName:bs?bs.name:null,remBefore:remBefore,remAfter:remBefore-a};
        sellerDetail(sid);
        return;
      }
      /* خطوة ١: معاينة التوزيع قبل أي حفظ */
      const bagsForAlloc=myBags.map(b=>({id:b.id,name:b.name,owed:bagOwed(b,ordersAll,PRICES),linked:bagLinked(b.id),confirm_date:b.confirm_date,status:b.status}));
      const plan=allocPlan(bagsForAlloc,a,ALLOCS);
      plan.amount=a;
      plan.note=document.getElementById('lNote').value.trim();
      plan.method=document.getElementById('lMethod')?document.getElementById('lMethod').value:null;
      plan.skipped=myBags.filter(b=>b.status!=='ملغية'&&!(+bagOwed(b,ordersAll,PRICES)>0)).map(b=>b.name);
      SED.plan=plan;
      sellerDetail(sid);
      return;
    }
    await sb.from('supplier_ledger').insert({kind,amount_egp:a,note:document.getElementById('lNote').value.trim(),method:null,seller_id:sid||null,entry_date:cairoDay(new Date())});
    dqBust();
    toast('اتسجلت ✅');sellerDetail(sid);
  };
  document.getElementById('planX')?.addEventListener('click',()=>{SED.plan=null;sellerDetail(sid);});
  document.getElementById('planOk')?.addEventListener('click',async()=>{
    const pl=SED.plan;if(!pl)return;
    const btn=document.getElementById('planOk');btn.disabled=true;btn.innerHTML='<span class="spin"></span>';
    if(pl.mode==='bag'){
      const {data:bi,error:be}=await sb.from('supplier_ledger').insert({kind:'paid',amount_egp:pl.amount,note:pl.note,method:pl.method,bag_id:pl.bagId,seller_id:pl.sellerId,entry_date:cairoDay(new Date())}).select().single();
      if(be||!bi){toast('مش عارف أسجل، جربي تاني');btn.disabled=false;btn.textContent='✅ أكدي التسجيل';return;}
      try{chWrite({action:'create',entity:'supplier_ledger',entity_id:String(bi.id),label:'دفعة على باج '+pl.bagName+' '+money(pl.amount),after:{amount_egp:pl.amount,method:pl.method,note:pl.note,bag_id:pl.bagId,seller_id:pl.sellerId}});}catch(e){}
      SED.plan=null;dqBust();
      toast('اتسجلت على باج '+pl.bagName+(pl.sellerName?' — حساب '+pl.sellerName:'')+' ✅');
      if(String(pl.sellerId||'')!==String(sid||'')){location.hash='#/sellers/'+(pl.sellerId||0);return;}
      sellerDetail(sid);
      return;
    }
    const {data:ins,error}=await sb.from('supplier_ledger').insert({kind:'paid',amount_egp:pl.amount,note:pl.note,method:pl.method,seller_id:sid||null,entry_date:cairoDay(new Date())}).select().single();
    if(error||!ins){toast('مش عارف أسجل، جربي تاني');btn.disabled=false;btn.textContent='✅ أكدي التسجيل';return;}
    if(pl.dist.length){
      const rows=pl.dist.map(d=>({payment_id:ins.id,bag_id:d.bag_id,amount_egp:d.take,created_by:(me&&me.name)||null}));
      const {error:e2}=await sb.from('ss_supplier_allocations').insert(rows);
      if(e2){toast('الدفعة اتسجلت بس التوزيع مش اتحفظ — قولي لمحمد');}
    }
    try{chWrite({action:'create',entity:'supplier_ledger',entity_id:String(ins.id),label:'دفعة للسيلر '+money(pl.amount),after:{amount_egp:pl.amount,method:pl.method,note:pl.note}});}catch(e){}
    SED.plan=null;delete DC['supAlloc'];dqBust();
    toast(pl.dist.length?'اتسجلت واتوزعت ✅':'اتسجلت ✅');sellerDetail(sid);
  });
}

async function sellerStatementScreen(sid){
  shell('كشف حساب سيلر','جاهز يتبعت',ssSkeleton(4),'accounts');
  const [,,rows,ordersAll,PRICES,ALLOCS]=await Promise.all([loadBags(),loadSellers(),getSupLedger(),getOrders(),loadBagPrices(),getSupAlloc()]);
  const seller=sid?sellerById(sid):null;
  if(sid&&!seller){document.querySelector('.wrap').innerHTML='<div class="empty">السيلر مش موجود</div>';return;}
  const mine=ledgerMine(rows,sid);
  const myBags=BAGS.filter(b=>sid?String(b.seller_id)===String(sid):!b.seller_id);
  const bagLinked=bid=>mine.filter(r=>r.kind==='paid'&&+r.bag_id===+bid).reduce((a,r)=>a+(+r.amount_egp||0),0);
  const bagPaid=bid=>bagLinked(bid)+bagAllocSum(bid,ALLOCS);
  const allocTotal=(ALLOCS||[]).reduce((a,x)=>a+(+x.amount_egp||0),0);
  const manOwed=mine.filter(r=>r.kind==='owed').reduce((a,r)=>a+(+r.amount_egp||0),0);
  const manPaid=0; /* الدفعات العامة بتتحسب في توزيع الباجات وسطر «غير موزّع» — مش هنا عشان مايتحسبوش مرتين */
  const tOwed=manOwed+myBags.reduce((a,b)=>a+bagOwed(b,ordersAll,PRICES),0);
  const CPSET=await closedPaidSet();
  const tPaid=mine.filter(r=>r.kind==='paid'&&!paidOutOfAccount(r,CPSET)).reduce((a,r)=>a+(+r.amount_egp||0),0);
  const bagName=id=>{const bb=bagById(id);return bb?bb.name:'';};
  document.querySelector('.wrap').innerHTML=`
  <div class="invwrap">
    <div class="inv" id="inv">
      <div class="head">
        <img src="logo.jpg">
        <div class="t"><b>شوجر ستور</b><span>كشف حساب سيلر</span></div>
        <div class="no">${fmtD(new Date())}</div>
      </div>
      <div class="cl"><span>السيلر</span><b>${seller?esc(seller.name):'من غير سيلر محدد'}</b></div>
      ${invPhoneRow('الموبايل',seller?seller.phone:'')}
      <table>
        <tr><th>الباج</th><th>التاريخ</th><th>المستحق</th><th>المدفوع</th><th>الباقي</th></tr>
        ${myBags.map(b=>{const bp=bagPaid(b.id),od=bagOwed(b,ordersAll,PRICES);return `<tr><td>${esc(b.name)}</td><td>${b.confirm_date?fmtD(b.confirm_date):'-'}</td><td>${fmt(od)}</td><td>${fmt(bp)}</td><td>${fmt(Math.round((od-bp)*100)/100)}</td></tr>`;}).join('')||'<tr><td colspan="5">مفيش باجات</td></tr>'}
        ${manOwed?`<tr><td>حركات يدوية</td><td>-</td><td>${fmt(manOwed)}</td><td>0</td><td>${fmt(manOwed)}</td></tr>`:''}
      </table>
      ${(()=>{const pays=mine.filter(r=>r.kind==='paid'&&!paidOutOfAccount(r,CPSET)).sort((a,b2)=>String(a.entry_date||a.created_at).localeCompare(String(b2.entry_date||b2.created_at)));
        if(!pays.length)return '';
        return `<div class="cl" style="margin-top:10px"><span><b>الدفعات</b></span></div>
      <table>
        <tr><th>التاريخ</th><th>الباج</th><th>موزّعة على</th><th>الطريقة</th><th>المبلغ</th></tr>
        ${pays.map(r=>{const al=(ALLOCS||[]).filter(x=>+x.payment_id===+r.id).map(x=>esc(bagName(x.bag_id)||('باج '+x.bag_id))+' '+fmt(x.amount_egp)).join(' · ');return `<tr><td>${fmtD(r.entry_date||r.created_at)}</td><td>${r.bag_id?esc(bagName(r.bag_id)):'-'}</td><td>${al||(r.bag_id?'—':'غير موزّعة')}</td><td>${esc(r.method||'-')}</td><td>${fmt(r.amount_egp)}</td></tr>`;}).join('')}
      </table>`;})()}
      <div class="sums">
        <div class="cl"><span>إجمالي المستحق</span><b>${money(tOwed)}</b></div>
        <div class="cl"><span>إجمالي المدفوع</span><b>${money(tPaid)}</b></div>
        ${(()=>{const linked=(mine||[]).filter(r=>r.kind==='paid'&&r.bag_id).reduce((a,r)=>a+(+r.amount_egp||0),0);const un=tPaid-linked-allocTotal;return un>0.005?`<div class="cl"><span>من المدفوع لسه غير موزّع</span><b style="color:#8a6a1f">${money(un)}</b></div>`:'';})()}
        <div class="cl tot rem"><span>الباقي للسيلر</span><b>${money(tOwed-tPaid)}</b></div>
      </div>
      <div class="foot">شكراً لتعاملكم مع شوجر ستور 💕</div>
    </div>
    <div class="invbtns">
      <button class="btn" id="wa">📤 ابعت الكشف PDF واتساب</button>
      <div class="row">
        <button class="btn line" id="img">🖼 حفظ صورة</button>
        <button class="btn line" id="pdf">🖨 طباعة / PDF</button>
      </div>
      ${INV_NOTE}
      <a class="btn ghost" href="#/sellers/${sid}" style="text-decoration:none;display:flex">رجوع لحساب السيلر</a>
    </div>
  </div>`;
  invShare('inv',`كشف-سيلر-${seller?esc(seller.name):sid}`,null,`كشف حساب من شوجر ستور 💕\nالسيلر: ${seller?seller.name:'من غير سيلر'}\nإجمالي المستحق: ${money(tOwed)}\nالمدفوع: ${money(tPaid)}\nالباقي: ${money(tOwed-tPaid)}\n(الصورة نزلت عندك في التنزيلات، أرفقيها هنا)`);
}

/* ===== v235: تصحيح سعر قطعة في باج (للمالك بس) — بيظبط سعر السطر وإجمالي السيلر مع بعض ===== */
async function bagPriceFixScreen(bagId){
  if(!isOwner()){shell('تصحيح سعر','للمالك بس',`<div class="empty">الشاشة دي للمالك بس</div>`,'orders');return;}
  shell('تصحيح سعر قطعة','بيظبط سعر السطر وإجمالي السيلر',ssSkeleton(4),'orders');
  const [,bagsAllPF]=await Promise.all([loadBags(),loadBagsAll()]);
  const b=(bagsAllPF||[]).find(x=>+x.id===+bagId);
  if(!b){document.querySelector('.wrap').innerHTML='<div class="empty">الباج مش موجود</div>';return;}
  const its=(b.items||[]).map(x=>Object.assign({},x));
  const sum=a=>a.reduce((t,x)=>t+(+x.price||0)*(+x.qty||1),0);
  const oldTotal=sum(its);
  document.querySelector('.wrap').innerHTML=`
    <div class="card">
      <div class="h"><b>${esc(b.name)}</b><span class="muted">${esc(b.status||'')}</span></div>
      <div class="muted" style="font-size:12px">إجمالي السطور الحالي: <b>${money(oldTotal)}</b> · إجمالي السيلر المحفوظ: <b>${money(+b.supplier_total||0)}</b></div>
    </div>
    <div class="card">
      <div class="mb"><b>✏️ عدّلي السعر اللي محتاج تصحيح</b></div>
      ${its.map((it,ix)=>`<div class="row" style="align-items:center;gap:8px;border-bottom:1px solid var(--line);padding:6px 0">
        <span class="muted" style="flex:none;width:22px;font-size:12px">${ix+1}</span>
        <span style="flex:1;min-width:0;font-size:12.5px;line-height:1.4">${esc(it.label||'')}<span class="muted"> · ${it.qty!=null?+it.qty:1} قطعة</span></span>
        <input class="pfx" data-ix="${ix}" inputmode="decimal" value="${+it.price||0}" style="width:92px;flex:none;text-align:center;border:1.5px solid var(--line);border-radius:10px;padding:7px;font:inherit">
      </div>`).join('')}
      <div class="row mt"><b style="flex:1">الإجمالي الجديد</b><b id="pfNew">${money(oldTotal)}</b></div>
      <button class="btn" id="pfSave" style="margin-top:10px">راجعي واحفظي التصحيح</button>
    </div>
    <a class="btn ghost" href="#/bags/${bagId}" style="text-decoration:none;display:flex">رجوع للباج</a>`;
  const read=()=>[...document.querySelectorAll('.pfx')].map(el=>+el.value||0);
  const recalc=()=>{const ps=read();const t=its.reduce((a,it,ix)=>a+ps[ix]*(+it.qty||1),0);document.getElementById('pfNew').textContent=money(t);return t;};
  document.querySelectorAll('.pfx').forEach(el=>el.oninput=recalc);
  document.getElementById('pfSave').onclick=async()=>{
    const ps=read();
    const changed=its.map((it,ix)=>ix).filter(ix=>Math.abs(ps[ix]-(+its[ix].price||0))>0.0001);
    if(!changed.length){toast('مفيش أي سعر اتغير');return;}
    const newIts=its.map((it,ix)=>Object.assign({},it,{price:ps[ix]}));
    const newTotal=sum(newIts);
    const oldSup=+b.supplier_total||0;
    const diff=newTotal-oldTotal;
    const ok=await ssDialog({title:'تأكيد تصحيح السعر',
      bodyHTML:`<div style="font-size:12.5px;line-height:1.9;color:#5a4a50">
        ${changed.map(ix=>`• ${esc(its[ix].label||'')}: من <b>${money(+its[ix].price||0)}</b> لـ<b>${money(ps[ix])}</b>`).join('<br>')}
        <div style="margin-top:8px;border-top:1px solid #f3dbe4;padding-top:8px">
        إجمالي الباج: <b>${money(oldTotal)}</b> ← <b>${money(newTotal)}</b><br>
        إجمالي السيلر المحفوظ: <b>${money(oldSup)}</b> ← <b>${money(newTotal)}</b><br>
        الفرق: <b style="color:${diff<0?'#c92a2a':'#2f9e44'}">${money(diff)}</b></div>
        <div style="margin-top:6px;color:#8a6f79;font-size:11.5px">مش هيتلمس أي دفعة ولا أي سطر تاني.</div></div>`,
      okText:'أيوه، احفظي التصحيح'});
    if(!ok)return;
    const btn=document.getElementById('pfSave');btn.disabled=true;btn.innerHTML='<span class="spin"></span>';
    const {error}=await sb.from('ss_bags').update({items:newIts,supplier_total:newTotal}).eq('id',bagId);
    if(error){toast('ماحصلش حفظ، جربي تاني');btn.disabled=false;btn.textContent='راجعي واحفظي التصحيح';return;}
    try{chWrite({action:'update',entity:'ss_bags',entity_id:String(bagId),
      label:'تصحيح سعر في '+b.name+' — '+money(diff),
      before:{items:its,supplier_total:oldSup},after:{items:newIts,supplier_total:newTotal}});}catch(e){}
    dqBust();
    toast('اتحفظ التصحيح ✅');
    location.hash='#/bags/'+bagId;
  };
}

/* ===== traders (تجار الجملة) ===== *//* ===== traders (تجار الجملة) ===== */
/* v226: قائمة التجار تفتح بمحتواها المحفوظ فورًا وبعدين تتحدث في الخلفية */
function tradersBody(trs,rows){
  /* v203: الباقي على البضاعة اللي وصلت بس — نفس رقم صفحة حساب التاجر والفواتير */
  const agg={};
  (rows||[]).forEach(r=>{
    agg[r.trader_id]=agg[r.trader_id]||{took:0,paid:0};
    if(r.kind!=='sale')agg[r.trader_id].paid+=+r.amount_egp||0;
  });
  trdFlatItems(rows||[]).forEach(x=>{if(trdItemDelivered(x.it))agg[x.row.trader_id].took+=trdLine(x.it);});
  return `
    ${viewToggle('traders')}
    <div id="tradersList" class="${getView('traders')==='grid'?'grid2':''}">
    ${(trs||[]).map(p=>{
      const a=agg[p.id]||{took:0,paid:0};
      return `<a class="card ocard ${a.took-a.paid>0.5?'tint-red':'tint-green'}" href="#/traders/${p.id}" style="text-decoration:none;color:inherit;display:block">
        <div class="h"><b>${esc(p.name)}</b>${p.phone?`<span class="muted" style="direction:ltr">${esc(p.phone)}</span>${waBtn(p.phone)}`:''}</div>
        <div class="nums"><span>وصل <b>${money(a.took)}</b></span><span>اتدفع <b style="color:var(--green)">${money(a.paid)}</b></span><span>الباقي عليه <b style="color:${a.took-a.paid>0?'var(--red)':'var(--green)'}">${money(a.took-a.paid)}</b></span></div>
      </a>`;}).join('')||'<div class="empty"><span class="ic">🧑‍🤝‍🧑</span>مفيش تجار لسه — ضيفي أول تاجر تحت</div>'}
    </div>
    <div class="muted" style="font-size:11.5px;margin:2px 2px 8px">الأرقام على البضاعة اللي اتعلّمت «وصل» بس. أي بضاعة لسه موصلش بتظهر في قسمها جوه حساب التاجر ومش مدموجة في الباقي.</div>
    <div class="card noprint">
      <div class="mb"><b>➕ تاجر جديد</b></div>
      <div class="row">
        <div class="field" style="margin:0"><input id="sName" placeholder="اسم التاجر"></div>
        <div class="field" style="margin:0"><input id="sPhone" inputmode="tel" placeholder="موبايله (اختياري)"></div>
      </div>
      <button class="btn sm mt" id="sAdd">سجّلي التاجر</button>
    </div>
    <a class="btn ghost" href="#/accounts" style="text-decoration:none;display:flex">رجوع للحسابات</a>`;
}
function tradersMount(){
  bindViewToggle('traders',tradersScreen);
  const b=document.getElementById('sAdd');
  if(!b)return;
  b.onclick=async()=>{
    const name=document.getElementById('sName').value.trim();
    if(!name){toast('اكتبي اسم التاجر الأول');return;}
    await sb.from('ss_traders').insert({name,phone:document.getElementById('sPhone').value.trim()||null});
    dqBust();ssForget('traders');
    toast('اتسجل ✅');tradersScreen();
  };
}
async function tradersScreen(){
  const TKEY='traders';
  const c=ssC(TKEY);
  const hasC=!!(c&&Array.isArray(c.trs));
  if(hasC){shell('تجار الجملة','حسابات التجار اللي بياخدوا مننا',tradersBody(c.trs,c.rows),'accounts');tradersMount();}
  else shell('تجار الجملة','حسابات التجار اللي بياخدوا مننا',ssSkeleton(4),'accounts');
  let trs,rows;
  try{[trs,rows]=await Promise.all([getTraders(),getTraderLedger()]);}
  catch(e){
    if(!hasC){const w=document.querySelector('.wrap');if(w)w.innerHTML='<div class="empty">مش عارف أحمّل التجار دلوقتي — جرّبي تاني</div>';}
    return;
  }
  ssPut(TKEY,{trs:trs||[],rows:rows||[]});
  const w=document.querySelector('.wrap');
  if(!w)return;
  w.innerHTML=tradersBody(trs,rows);
  tradersMount();
}

let TED={row:null,head:false,items:[]},TEDID=null;
async function traderDetail(id){
  if(TEDID!==+id){TED={row:null,head:false,items:[]};TEDID=+id;}
  shell('حساب التاجر','الفلوس بالجنيه المصري',ssSkeleton(4),'accounts');
  /* v222: تحميل بيانات التاجر وحركاته وسجلات القفل مع بعض بدل واحد ورا التاني */
  const [_trs,_tled,trdLockRecs]=await Promise.all([getTraders(),getTraderLedgerAll(),trdInvRecs(id)]);
  const p=(_trs||[]).find(x=>+x.id===+id);
  if(!p){document.querySelector('.wrap').innerHTML='<div class="empty">التاجر مش موجود</div>';return;}
  const rowsAll=(_tled||[]).filter(r=>+r.trader_id===+id).sort((a,c)=>String(c.created_at).localeCompare(String(a.created_at)));
  const rows=rowsAll.filter(r=>!isCancelled(r));
  /* v215: أصناف الفواتير المقفولة مقفولة على التعديل والإلغاء */
  const trdLockMap={};
  trdLockRecs.filter(v=>!v.unlocked_at).forEach(v=>(v.keys||[]).forEach(k=>{trdLockMap[String(k)]={no:+v.no,at:v.at};}));
  const trdLockedKey=k=>!!trdLockMap[String(k)];
  const trdLockNotice=m=>ssAlert('🔒 الفاتورة مقفولة','<div style="font-size:12.5px;color:#9a7f88;line-height:1.8">فاتورة #'+((m&&m.no)||'')+' مقفولة بتاريخ '+fmtD((m&&m.at)||'')+'.<br>أرقامها متثبتة، وتعديل أو إلغاء الأصناف اللي جواها متوقف مؤقتًا لحد ما نتفق على طريقة التصحيح.</div>');
  const paid=(rows||[]).filter(r=>r.kind==='payment').reduce((a,r)=>a+(+r.amount_egp||0),0);
  /* v195: الأرقام فوق للبضاعة اللي وصلت بس — «موصلش» ليها قسم لوحدها ومش داخلة في أي إجمالي */
  const _trdFlat=trdFlatItems(rows);
  const _trdUnd=_trdFlat.filter(x=>!trdItemDelivered(x.it));
  const undSum=_trdUnd.reduce((a,x)=>a+trdLine(x.it),0);
  const took=_trdFlat.filter(x=>trdItemDelivered(x.it)).reduce((a,x)=>a+trdLine(x.it),0);
  const PHU={};
  {const m=await signedPhotoMap((rows||[]).filter(r=>r.photos&&r.photos.length).map(r=>({id:r.id,paths:r.photos})));Object.keys(m).forEach(k=>{PHU[k]=m[k];});}
  /* صور الأصناف في كارت حالة الوصول (نفس صورة المنتج المستخدمة في الكشف) */
  try{await loadBags();}catch(e){}
  const trdItemsAll=trdFlatItems(rows);
  trdItemsAll.forEach(x=>{
    let ph=null;
    try{if(x.it.bag&&typeof window.bagItemMatch==='function'){const m=window.bagItemMatch(x.it.bag,x.it.desc);if(m&&m.item&&m.item.photo)ph=m.item.photo;}}catch(e){}
    if(!ph&&Array.isArray(x.row.photos)&&x.row.photos[x.ix])ph=x.row.photos[x.ix];
    x.ph=ph||null;
  });
  const trdPhUniq=[...new Set(trdItemsAll.map(x=>x.ph).filter(Boolean))];
  let trdPhUrls=[];
  try{trdPhUrls=trdPhUniq.length?await signedPhotos(trdPhUniq):[];}catch(e){trdPhUrls=[];}
  const trdUrlOf=ph=>{const i=trdPhUniq.indexOf(ph);return i>=0?(trdPhUrls[i]||''):'';};
  const trdPhByKey={};trdItemsAll.forEach(x=>{trdPhByKey[x.row.id+':'+x.ix]=x.ph||null;});
  document.querySelector('.wrap').innerHTML=`
    <div class="card">
      <div class="h"><b>${esc(p.name)}</b>${p.phone?`<a href="${esc(telHref(p.phone))}" style="text-decoration:none">📞 <span style="direction:ltr;unicode-bidi:embed">${esc(p.phone)}</span></a>${waBtn(p.phone)}`:''}</div>
      <div class="noprint" style="margin-top:8px;display:flex;gap:8px"><button class="chip" id="th-edit">✏️ تعديل الاسم والموبايل</button><button class="chip" id="th-del">🗑 حذف التاجر</button></div>
      ${TED.head?`<div class="edcard">
        <div class="field"><label>اسم التاجر</label><input id="th-n" value="${esc(p.name||'')}"></div>
        <div class="field"><label>الموبايل</label><input id="th-p" inputmode="tel" value="${esc(p.phone||'')}"></div>
        <div class="row"><button class="btn green sm" id="th-save">حفظ</button><button class="btn ghost sm" id="th-x" style="flex:none;width:auto">إلغاء</button></div>
      </div>`:''}
    </div>
    <div class="stats">
      <div class="stat"><b>${money(took)}</b><span>بضاعة وصلت</span></div>
      <div class="stat"><b style="color:var(--green)">${money(paid)}</b><span>اللي دفعه</span></div>
      <div class="stat"><b style="color:${took-paid>0?'var(--red)':'var(--green)'}">${money(took-paid)}</b><span>الباقي عليه</span></div>
    </div>
    ${undSum>0?`<div class="muted" style="font-size:12px;margin:6px 2px 0">⏳ فيه ${money(undSum)} بضاعة لسه موصلتش (${_trdUnd.length} صنف) — مش داخلة في الأرقام اللي فوق ولا في أي فاتورة، وليها قسم لوحدها تحت.</div>`:''}
    <a class="btn" href="#/traders/${id}/invoices" style="text-decoration:none;color:#fff;margin-bottom:8px">🧾 الفواتير (مفتوحة ومقفولة)</a>
    <a class="btn line" href="#/traders/${id}/statement" style="text-decoration:none;display:flex">📄 كشف حساب التاجر (منتجات وصور)</a>
    <div class="card">
      <div class="mb"><b>📦 حالة وصول البضاعة</b> <span class="muted" style="font-size:12px">(اللي وصل انتقل لأرشيف «الفواتير» فوق)</span></div>
      ${trdStatusRows(rows,trdPhByKey,trdUrlOf)}
      <div class="row mt">
        <button class="btn ghost sm" id="trdAll" style="flex:none;width:auto">علّمي الكل وصل</button>
      </div>
    </div>
    <div class="card noprint">
      <div class="seg" id="kSeg">
        <button data-k="sale" class="on">🧾 بضاعة اتاخدت</button>
        <button data-k="payment">💵 دفعة منه</button>
      </div>
      <div id="itBox" class="mt">
        <div class="mb"><b>القطع اللي خدها</b> <span class="muted" style="font-size:12px">(اختياري — لو اتدخلت الفاتورة تطلع مفصلة)</span></div>
        <div id="itRows"></div>
        <button class="btn sm line" id="itAdd" type="button">＋ قطعة تانية</button>
        <div style="display:flex;justify-content:space-between;margin-top:8px;font-size:14px"><span class="muted">إجمالي البضاعة</span><b id="itTot">0 ج.م</b></div>
      </div>
      <div id="phWrap" class="mt">
        <div class="field" style="margin:0"><label style="font-size:11.5px">صور البضاعة (اختياري — بتظهر في فاتورته)</label>
          <button type="button" class="btn sm line" id="tPick" style="width:auto">📷 اختار صور</button>
          <input type="file" id="tPhotos" accept="image/*" multiple class="srfile">
          <div id="tPhotosList" class="muted" style="font-size:11.5px;margin-top:6px">مفيش صور مختارة</div>
        </div>
      </div>
      <div class="row mt">
        <div class="field" style="margin:0"><input id="lAmt" inputmode="decimal" placeholder="المبلغ بالجنيه"></div>
        <div class="field" style="margin:0"><input id="lNote" placeholder="ملاحظة"></div>
      </div>
      <div class="row mt">
        <div class="field" style="margin:0;flex:1"><label style="font-size:11.5px">التاريخ</label>
          <div style="position:relative;border:1.5px solid #e7d8dd;border-radius:12px;background:#fff;padding:11px 12px;font-size:14px;text-align:center">
            <span id="tDateTxt">${fmtD(cairoDay(new Date()))}</span>
            <input id="tDate" type="date" value="${cairoDay(new Date())}" style="position:absolute;inset:0;width:100%;height:100%;opacity:0;border:0;margin:0;padding:0">
          </div>
        </div>
      </div>
      <button class="btn sm mt" id="lAdd">سجّلي</button>
    </div>
    <div class="card">
      <div class="mb"><b>الحركات</b></div>
      ${(rowsAll||[]).map(r=>TED.row===r.id?`<div class="edcard">
          <div class="mb"><b>تعديل ${r.kind==='payment'?'الدفعة':'البضاعة'}</b></div>
          ${r.kind==='sale'?`<div id="te-its">${TED.items.map((i,ix)=>i.locked?`<div class="row mt" style="background:#fffaf0;border:1px solid #f3ddb8;border-radius:10px;padding:7px 9px"><span style="flex:1;font-size:13px">🔒 <b>${esc(i.desc||'قطعة')}</b> · ${i.qty||1} × ${fmt(+i.price||0)}</span><span class="muted" style="font-size:11px">في فاتورة مقفولة</span></div>`:`<div class="row mt"><div class="field" style="margin:0;flex:2"><input data-tix="${ix}" data-f="desc" placeholder="وصف القطعة" value="${esc(i.desc||'')}"></div><div class="field" style="margin:0;width:60px;flex:none"><input data-tix="${ix}" data-f="qty" inputmode="numeric" value="${i.qty||1}"></div><div class="field" style="margin:0;width:90px;flex:none"><input data-tix="${ix}" data-f="price" inputmode="decimal" value="${i.price??''}"></div><button class="chip" data-tidel="${ix}">🗑</button></div>`).join('')}</div>
          <button class="btn sm line mt" id="te-add" type="button">＋ قطعة</button>`:''}
          <div class="field mt"><label>${r.kind==='sale'?'المبلغ (لو مفيش قطع)':'المبلغ'}</label><input id="te-a" inputmode="decimal" value="${+r.amount_egp||0}"></div>
          <div class="field"><label>ملاحظة</label><input id="te-n" value="${esc(r.note||'')}"></div>
          <div class="field"><label>التاريخ</label>
            <div style="position:relative;border:1.5px solid #e7d8dd;border-radius:12px;background:#fff;padding:11px 12px;font-size:14px;text-align:center">
              <span id="te-dTxt">${fmtD(String(r.entry_date||r.created_at||'').slice(0,10))}</span>
              <input id="te-d" type="date" value="${esc(String(r.entry_date||r.created_at||'').slice(0,10))}" style="position:absolute;inset:0;width:100%;height:100%;opacity:0;border:0;margin:0;padding:0">
            </div>
          </div>
          <div class="row"><button class="btn green sm" data-tesave="${r.id}">حفظ</button><button class="btn ghost sm" id="te-x" style="flex:none;width:auto">رجوع</button><button class="btn line sm" data-tedel="${r.id}" style="flex:none;width:auto">⛔ إلغاء الحركة</button></div>
        </div>`:isCancelled(r)?`<div class="led cancelled">
          <span class="a">${money(r.amount_egp)}</span>
          <span style="flex:1">${cancelBadge(r)}${(cancelInfo(r)||{}).note?' <span class="muted" style="font-size:12px">· '+esc((cancelInfo(r)||{}).note)+'</span>':''}</span>
          <span class="muted">${fmtD(r.entry_date||r.created_at)}</span>
        </div>`:`
        <div class="led">
          <button class="chip noprint" data-teedit="${r.id}">✏️ تعديل</button>
          <span class="a ${r.kind==='payment'?'in':'out'}">${r.kind==='payment'?'+':'−'}${money(r.amount_egp)}</span>
          ${(PHU[r.id]&&PHU[r.id].length)?`<a class="lph" href="${PHU[r.id][0]}" data-lph="${r.id}" title="صورة الحركة"><img class="lthumb" src="${PHU[r.id][0]}" alt="صورة" loading="lazy" decoding="async">${PHU[r.id].length>1?`<span class="n">+${PHU[r.id].length-1}</span>`:''}</a>`:''}
          <span style="flex:1">${r.kind==='payment'?'دفعة':'بضاعة'}${r.kind==='sale'&&Array.isArray(r.items)&&r.items.length?` (${r.items.length} صنف)`:''}${r.note?' · '+esc(r.note):''}${r.kind==='sale'?(trdRowItems(r).some(it=>trdItemDelivered(it))?` · <a href="#/traders/${id}/invoices" style="color:var(--pink,#d6336c)">🧾 في الفاتورة</a>`:' · <span class="muted" style="font-size:11.5px">⏳ موصلش</span>'):''}</span>
          <span class="muted">${fmtD(r.entry_date||r.created_at)}</span>
        </div>`).join('')||'<div class="muted">مفيش حركات لسه</div>'}
    </div>
    <a class="btn ghost" href="#/traders" style="text-decoration:none;display:flex">رجوع للتجار</a>`;
  /* تحديث في المكان: مفيش إعادة تحميل للصفحة ولا رجوع لأول القايمة — الـ scroll والفلاتر والبحث بيفضلوا زي ما هما */
  const trdChipEl=key=>document.querySelector('[data-trdl="'+key+'"]');
  const trdPaintChip=(key,dl)=>{
    const b=trdChipEl(key);if(!b)return;
    b.classList.toggle('on',!!dl);
    b.textContent=dl?'✓ وصل':'⏳ موصلش';
  };
  const trdRefreshBtn=()=>{
    const btn=document.getElementById('trdInv');if(!btn)return;
    const q=trdFlatItems(rows).filter(x=>trdPicked(x.it)&&!TRD_BATCH_KEY(x.it));
    btn.disabled=!q.length;
    btn.textContent=q.length?('🧾 اعمل فاتورة بالمختار ('+q.length+' صنف · '+money(q.reduce((a,x)=>a+trdLine(x.it),0))+')'):'🧾 اعمل فاتورة بالمختار';
  };
  const trdMeta=()=>{
    const left=trdFlatItems(rows).filter(x=>!trdItemDelivered(x.it));
    const t=document.getElementById('trdUndTitle');
    if(t)t.innerHTML='<b>⏳ لسه موصلش ('+left.length+' صنف · '+money(left.reduce((a,x)=>a+trdLine(x.it),0))+')</b>';
    const l=document.getElementById('trdList');
    if(l&&!left.length)l.innerHTML='<div class="empty" style="padding:18px 8px"><span class="ic">✅</span>كل البضاعة وصلت — مفيش حاجة مستنية</div>';
  };
  const trdPick=async(key,el)=>{
    const parts=String(key).split(':');const rid=+parts[0],ix=+parts[1];
    const row=rows.find(r=>+r.id===rid);
    if(!row||!Array.isArray(row.items)||!row.items[ix])return;
    const was=trdPicked(row.items[ix]);
    row.items[ix]=Object.assign({},row.items[ix],{pick:!was});
    trdRefreshBtn();
    const {error}=await sb.from('ss_trader_ledger').update({items:row.items}).eq('id',rid);
    if(error){
      row.items[ix]=Object.assign({},row.items[ix],{pick:was});
      if(el)el.checked=was;
      trdRefreshBtn();toast('مش عارف أحفظ: '+error.message);return;
    }
    chWrite({action:'update',entity:'ss_trader_ledger',entity_id:String(rid),label:'اختيار الفاتورة «'+String(row.items[ix].desc||'قطعة')+'»: '+(was?'اتشال':'اتحط'),before:{pick:was},after:{pick:!was}});
    dqBust();
  };
  document.querySelectorAll('[data-trdp]').forEach(b=>b.onchange=()=>trdPick(b.dataset.trdp,b));
  const trdToggle=async(key)=>{
    const parts=String(key).split(':');const rid=+parts[0],ix=+parts[1];
    const row=rows.find(r=>+r.id===rid);
    if(!row||!Array.isArray(row.items)||!row.items[ix])return;
    const was=trdItemDelivered(row.items[ix]);
    row.items[ix]=Object.assign({},row.items[ix],{delivered:!was});
    trdPaintChip(key,!was);trdRefreshBtn();
    const {error}=await sb.from('ss_trader_ledger').update({items:row.items}).eq('id',rid);
    if(error){
      row.items[ix]=Object.assign({},row.items[ix],{delivered:was});
      trdPaintChip(key,was);trdRefreshBtn();
      toast('مش عارف أحفظ: '+error.message);return;
    }
    chWrite({action:'update',entity:'ss_trader_ledger',entity_id:String(rid),label:'حالة وصول «'+String(row.items[ix].desc||'قطعة')+'»: '+(was?'موصلش':'وصل'),before:{delivered:was},after:{delivered:!was}});
    dqBust();
    if(!was){
      const el=document.querySelector('[data-trdl="'+key+'"]');
      const rowEl=el?el.closest('.led'):null;
      if(rowEl)rowEl.remove();
      trdMeta();
    }else{traderDetail(id);return;}
  };
  document.querySelectorAll('[data-trdl]').forEach(b=>b.onclick=()=>trdToggle(b.dataset.trdl));
  const trdAllBtn=document.getElementById('trdAll');
  if(trdAllBtn)trdAllBtn.onclick=async()=>{
    const changed=[];
    rows.filter(x=>x.kind==='sale'&&Array.isArray(x.items)).forEach(r=>{
      if(!r.items.some(it=>!trdItemDelivered(it)))return;
      r.items=r.items.map((it,k)=>{
        if(trdItemDelivered(it))return it;
        trdPaintChip(r.id+':'+k,true);
        return Object.assign({},it,{delivered:true});
      });
      changed.push(r);
    });
    if(!changed.length){toast('كل البضاعة متعلّمة وصل خلاص');return;}
    trdRefreshBtn();
    const touched=[];
    for(const r of changed){
      const {error}=await sb.from('ss_trader_ledger').update({items:r.items}).eq('id',r.id);
      if(!error)touched.push(r.id);
    }
    if(!touched.length){toast('مش عارف أحفظ التعديل — جربي تاني');return;}
    chWrite({action:'update',entity:'ss_trader_ledger',entity_id:String(touched[0]),label:'تعليم كل بضاعة التاجر كوصل ('+touched.length+' حركة)'});
    dqBust();toast('كل البضاعة اتعلّمت وصل ✅');traderDetail(id);
  };
  const trdInvBtn=document.getElementById('trdInv');
  if(trdInvBtn)trdInvBtn.onclick=async()=>{
    const q=trdFlatItems(rows).filter(x=>trdPicked(x.it)&&!TRD_BATCH_KEY(x.it));
    if(!q.length){toast('مفيش أصناف مختارة للفاتورة');return;}
    const batch=new Date().toISOString();
    const byRow={};
    q.forEach(x=>{(byRow[x.row.id]=byRow[x.row.id]||[]).push(x.ix);});
    trdInvBtn.disabled=true;trdInvBtn.innerHTML='<span class="spin"></span>';
    for(const rid of Object.keys(byRow)){
      const row=rows.find(r=>+r.id===+rid);
      const items=row.items.map((it,k)=>byRow[rid].indexOf(k)>=0?Object.assign({},it,{inv:batch}):it);
      const {error}=await sb.from('ss_trader_ledger').update({items}).eq('id',+rid);
      if(error){toast('مش عارف أحفظ الفاتورة: '+error.message);trdInvBtn.disabled=false;trdInvBtn.textContent='🧾 اعمل فاتورة باللي وصل';return;}
    }
    chWrite({action:'update',entity:'ss_trader_ledger',entity_id:String(q[0].row.id),label:'فاتورة جملة جديدة ('+q.length+' صنف · '+money(q.reduce((a,x)=>a+trdLine(x.it),0))+')'});
    dqBust();location.hash='#/traders/'+id+'/invb/'+encodeURIComponent(batch);
  };
  const photoCtxFor=(rid)=>{
    const row=rowsAll.find(x=>+x.id===rid)||{};
    const paths=Array.isArray(row.photos)?row.photos.slice():[];
    return {
      onReplace:(k)=>{
        const inp=document.createElement('input');inp.type='file';inp.accept='image/*';
        inp.onchange=async()=>{
          const f=inp.files&&inp.files[0];if(!f)return;
          try{
            toast('بترفع الصورة...');
            const blob=await withTimeout(compressPhoto(f),30000,'compress');
            const ext=(blob===f)?((f.name.split('.').pop()||'jpg').toLowerCase()):'jpg';
            const path='ss/'+Date.now()+'-'+Math.random().toString(36).slice(2,8)+'.'+ext;
            await uploadPhoto(path,blob,blob.type||'image/jpeg');
            const cur=paths.slice();cur[k]=path;
            const {error}=await sb.from('ss_trader_ledger').update({photos:cur}).eq('id',rid);
            if(error){toast('الصورة اترفعت بس مش اتحفظت: '+error.message);return;}
            chWrite({action:'update',entity:'ss_trader_ledger',entity_id:String(rid),
              label:'تغيير صورة في حركة تاجر',before:{photos_count:paths.length},after:{photos_count:cur.length}});
            dqBust();toast('الصورة اتغيرت — الحركة والمبلغ زي ما هما ✅');traderDetail(id);
          }catch(e){toast('مش عارف أرفع الصورة: '+((e&&e.message)||e));}
        };
        inp.click();
      },
      onDelete:async(k)=>{
        if(!confirm('تمسحي الصورة دي من الحركة؟\nالمبلغ والحركة مش هيتغيروا — الصورة بس اللي هتتشال.'))return;
        const cur=paths.slice();cur.splice(k,1);
        const {error}=await sb.from('ss_trader_ledger').update({photos:cur}).eq('id',rid);
        if(error){toast('مش عارف أمسح: '+error.message);return;}
        chWrite({action:'update',entity:'ss_trader_ledger',entity_id:String(rid),
          label:'مسح صورة من حركة تاجر',before:{photos_count:paths.length},after:{photos_count:cur.length}});
        dqBust();toast('الصورة اتشالت — الحركة والمبلغ زي ما هما ✅');traderDetail(id);
      }
    };
  };
  document.querySelectorAll('[data-lph]').forEach(a=>a.onclick=e=>{e.preventDefault();const rid=+a.dataset.lph;openPhotoBox(PHU[rid]||[],0,photoCtxFor(rid));});
  const tHeadReload=()=>traderDetail(id);
  document.getElementById('th-edit')?.addEventListener('click',()=>{TED.head=!TED.head;tHeadReload();});
  document.getElementById('th-x')?.addEventListener('click',()=>{TED.head=false;tHeadReload();});
  document.getElementById('th-save')?.addEventListener('click',async()=>{
    const n=document.getElementById('th-n').value.trim();
    if(!n){toast('اكتبي اسم التاجر');return;}
    const {error}=await sb.from('ss_traders').update({name:n,phone:document.getElementById('th-p').value.trim()||null}).eq('id',id);
    if(error){toast('مش عارف أحفظ: '+error.message);return;}
    dqBust();TED.head=false;toast('اتعدل ✅');tHeadReload();
  });
  document.getElementById('th-del')?.addEventListener('click',async()=>{
    if(rows.length){toast('التاجر عليه حركات، امسحيها الأول');return;}
    if(!confirm('هتمسحي التاجر ده؟'))return;
    const {error}=await sb.from('ss_traders').delete().eq('id',id);
    if(error){toast('مش عارف أمسح: '+error.message);return;}
    dqBust();toast('التاجر اتمسح');location.hash='#/traders';
  });
  const readTIts=()=>{document.querySelectorAll('[data-tix]').forEach(inp=>{const i=TED.items[+inp.dataset.tix];if(!i)return;const f=inp.dataset.f;i[f]=f==='desc'?inp.value:inp.value;});};
  document.querySelectorAll('[data-teedit]').forEach(x=>x.onclick=()=>{
    const r=rows.find(y=>y.id===+x.dataset.teedit);
    if(!r)return;
    const its=Array.isArray(r.items)?r.items:[];
    const lk=its.map((i,ix)=>trdLockedKey(r.id+':'+ix));
    if(its.length&&lk.every(Boolean)){trdLockNotice(trdLockMap[r.id+':0']);return;}
    TED.row=r.id;
    TED.items=its.map((i,ix)=>({desc:i.desc||'',qty:i.qty||1,price:i.price??'',delivered:i.delivered!==false,k:r.id+':'+ix,locked:lk[ix]}));
    tHeadReload();
  });
  document.getElementById('te-x')?.addEventListener('click',()=>{TED.row=null;tHeadReload();});
  document.getElementById('te-add')?.addEventListener('click',()=>{readTIts();TED.items.push({desc:'',qty:1,price:'',delivered:false});tHeadReload();});
  document.querySelectorAll('[data-tidel]').forEach(x=>x.onclick=()=>{readTIts();TED.items.splice(+x.dataset.tidel,1);tHeadReload();});
  document.querySelectorAll('[data-tesave]').forEach(x=>x.onclick=async()=>{
    const r=rows.find(y=>y.id===+x.dataset.tesave);if(!r)return;
    readTIts();
    const row={note:document.getElementById('te-n').value.trim(),entry_date:document.getElementById('te-d').value||r.entry_date};
    if(r.kind==='sale'){
      const _origIts=Array.isArray(r.items)?r.items:[];
      const its=TED.items.map(i=>{
        if(i.locked){const oi=_origIts[+(String(i.k||'').split(':')[1])];return oi?Object.assign({},oi):null;}
        return {desc:String(i.desc||'').trim(),qty:Math.max(1,Math.round(numIn(i.qty))||1),price:numIn(i.price)||0,delivered:i.delivered!==false};
      }).filter(i=>i&&(i.desc||i.price>0));
      if(its.length){row.items=its;row.amount_egp=its.reduce((t,i)=>t+i.qty*i.price,0);}
      else{const a=numIn(document.getElementById('te-a').value);if(!(a>0)){toast('دخّلي القطع أو المبلغ');return;}row.items=null;row.amount_egp=a;}
    }else{
      const a=numIn(document.getElementById('te-a').value);if(!(a>0)){toast('اكتبي المبلغ');return;}row.amount_egp=a;
    }
    const {error}=await sb.from('ss_trader_ledger').update(row).eq('id',r.id);
    if(error){toast('مش عارف أحفظ: '+error.message);return;}
    dqBust();TED.row=null;toast('اتعدلت ✅');tHeadReload();
  });
  document.querySelectorAll('[data-tedel]').forEach(x=>x.onclick=async()=>{
    const row=rowsAll.find(r=>r.id===+x.dataset.tedel);
    if(!row)return;
    if(isCancelled(row)){toast('الحركة دي ملغية أصلاً');return;}
    const _lkIdx=(Array.isArray(row.items)?row.items:[]).findIndex((i,ix)=>trdLockedKey(row.id+':'+ix));
    if(_lkIdx>=0){trdLockNotice(trdLockMap[row.id+':'+_lkIdx]);return;}
    if(!confirm('هتلغي الحركة دي ('+money(row.amount_egp)+')؟ الصف هيفضل بشارة «ملغية» ومش هيتحسب في الحساب.'))return;
    const {error}=await sb.from('ss_trader_ledger').update({note:cancelStamp()+(row.note?' · '+row.note:'')}).eq('id',row.id);
    if(error){toast('مش عارف ألغي: '+error.message);return;}
    await chCancel('ss_trader_ledger',row.id,'إلغاء حركة تاجر '+money(+row.amount_egp||0),row);
    dqBust();TED.row=null;toast('اتلغت');tHeadReload();
  });
  let kind='sale';
  const itRows=document.getElementById('itRows');
  const updItTot=()=>{let t=0;itRows.querySelectorAll('.itr').forEach(r=>{const ins=r.querySelectorAll('input');t+=(+ins[1].value||1)*(+ins[2].value||0);});document.getElementById('itTot').textContent=money(t);};
  const addItRow=()=>{
    const d=document.createElement('div');d.className='row mt itr';
    d.innerHTML=`<div class="field" style="margin:0;flex:2"><input placeholder="وصف القطعة"></div>
      <div class="field" style="margin:0;width:64px;flex:none"><input inputmode="numeric" placeholder="العدد"></div>
      <div class="field" style="margin:0;width:96px;flex:none"><input inputmode="decimal" placeholder="السعر"></div>`;
    d.querySelectorAll('input').forEach(i=>i.oninput=updItTot);
    itRows.appendChild(d);
  };
  addItRow();
  document.getElementById('itAdd').onclick=addItRow;
  /* v207: زرار صور بالعربي + عدّاد + حذف صورة قبل الحفظ */
  const tPhInput=document.getElementById('tPhotos');
  const tPhList=document.getElementById('tPhotosList');
  const tPhPaint=()=>{
    const fs=[...(tPhInput.files||[])];
    if(!fs.length){tPhList.innerHTML='مفيش صور مختارة';return;}
    tPhList.innerHTML=fs.map((f,i)=>`<span style="display:inline-flex;align-items:center;gap:6px;background:#fbeef3;border-radius:10px;padding:3px 8px;margin:3px 3px 0 0">🖼 صورة ${i+1}<button type="button" data-phx="${i}" style="border:0;background:none;font-size:14px;color:#b02a37;cursor:pointer">✕</button></span>`).join('')
      +`<div style="margin-top:4px">${fs.length} صورة مختارة (${fs.length>8?'هيترفع أول ٨ بس':'كلهم هيرفعوا'})</div>`;
    tPhList.querySelectorAll('[data-phx]').forEach(b=>b.onclick=()=>{
      const dt=new DataTransfer();
      fs.forEach((f,i)=>{if(i!==+b.dataset.phx)dt.items.add(f);});
      tPhInput.files=dt.files;tPhPaint();
    });
  };
  const tPick=document.getElementById('tPick');
  if(tPick)tPick.onclick=()=>tPhInput.click();
  if(tPhInput)tPhInput.onchange=tPhPaint;
  const tDateIn=document.getElementById('tDate'),tDateTxt=document.getElementById('tDateTxt');
  if(tDateIn)tDateIn.onchange=()=>{if(tDateTxt&&tDateIn.value)tDateTxt.textContent=fmtD(tDateIn.value);};
  const teDateIn=document.getElementById('te-d'),teDateTxt=document.getElementById('te-dTxt');
  if(teDateIn)teDateIn.onchange=()=>{if(teDateTxt&&teDateIn.value)teDateTxt.textContent=fmtD(teDateIn.value);};
  const syncKind=()=>{document.getElementById('itBox').style.display=kind==='sale'?'':'none';document.getElementById('phWrap').style.display=kind==='sale'?'':'none';};
  document.querySelectorAll('#kSeg button').forEach(b=>b.onclick=()=>{
    kind=b.dataset.k;document.querySelectorAll('#kSeg button').forEach(x=>x.classList.toggle('on',x===b));syncKind();
  });
  document.getElementById('lAdd').onclick=async()=>{
    const btn=document.getElementById('lAdd');
    let a=+document.getElementById('lAmt').value||0,items=null,photos=[];
    if(kind==='sale'){
      items=[...itRows.querySelectorAll('.itr')].map(r=>{const ins=r.querySelectorAll('input');return {desc:ins[0].value.trim(),qty:+ins[1].value||1,price:+ins[2].value||0,delivered:false};}).filter(i=>i.desc||i.price>0);
      if(items.length){a=items.reduce((t,i)=>t+i.qty*i.price,0);}else items=null;
    }
    if(a<=0){toast(kind==='sale'?'دخّلي القطع أو المبلغ الأول':'اكتبي المبلغ الأول');return;}
    btn.disabled=true;
    try{
      const files=[...(document.getElementById('tPhotos')?.files||[])].slice(0,8);
      if(kind==='sale'&&files.length){
        let i=0;
        for(const f of files){
          i++;btn.innerHTML=`<span class="spin"></span> بترفع الصور (${i}/${files.length})...`;
          const blob=await withTimeout(compressPhoto(f),30000,'compress');
          const ext=blob===f?((f.name.split('.').pop()||'jpg').toLowerCase()):'jpg';
          const path=`ss/tr-${Date.now()}-${Math.random().toString(36).slice(2,8)}.${ext}`;
          await uploadPhoto(path,blob,blob.type||'image/jpeg');
          photos.push(path);
        }
      }
      btn.innerHTML='<span class="spin"></span> بيتحفظ...';
      const {error}=await sb.from('ss_trader_ledger').insert({trader_id:id,kind,amount_egp:a,note:document.getElementById('lNote').value.trim(),items,photos,entry_date:document.getElementById('tDate').value||cairoDay(new Date())});
      dqBust();
      if(error){toast('ماحصلش حفظ، جربي تاني');btn.disabled=false;btn.innerHTML='سجّلي';return;}
      toast('اتسجلت ✅');traderDetail(id);
    }catch(e){
      console.warn(e);toast('في مشكلة في الصور، جربي تاني');
      btn.disabled=false;btn.innerHTML='سجّلي';
    }
  };
}

/* ===== trader invoice & statement ===== */
function invShare(invId,fileBase,phone,txt,opts){
  const makePNG=async()=>{
    await ssNeedPdf();
    const el=document.getElementById(invId);
    const canvas=await html2canvas(el,{scale:2,backgroundColor:'#ffffff',useCORS:true});
    return new Promise(res=>canvas.toBlob(res,'image/png'));
  };
  document.getElementById('wa').onclick=async()=>{
    const b=document.getElementById('wa');const lbl=b.innerHTML;b.innerHTML='<span class="spin"></span>';b.disabled=true;
    try{
      const file=await pdfFromEl(document.getElementById('inv'),`${fileBase}.pdf`,opts);
      if(navigator.canShare&&navigator.canShare({files:[file]})){
        await navigator.share({files:[file],title:'شوجر ستور'});
      }else{
        const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=`${fileBase}.pdf`;a.click();
        const ph=normPhone(phone);
        window.open(ph?`https://wa.me/${ph}?text=${encodeURIComponent(txt)}`:`https://wa.me/?text=${encodeURIComponent(txt)}`,'_blank');
      }
    }catch(e){if(e.name!=='AbortError')toast('معرفتش أجهز الصورة');}
    b.innerHTML=lbl;b.disabled=false;
  };
  document.getElementById('img').onclick=async()=>{
    const blob=await makePNG();
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`${fileBase}.png`;a.click();
  };
  document.getElementById('pdf').onclick=()=>window.print();
}


/* ===== v167: حالة وصول بضاعة التاجر + فواتير الدفعات ===== */
const TRD_BATCH_KEY=it=>String((it&&it.inv)||'');
const trdItemDelivered=it=>!!it&&it.delivered!==false;
/* اختيار الفاتورة — مستقل تمامًا عن علامة الوصول */
const trdPicked=it=>!!it&&it.pick===true;
function trdBatches(rows){
  const set=new Set();
  (rows||[]).forEach(r=>{if(r.kind!=='sale'||!Array.isArray(r.items))return;r.items.forEach(it=>{const b=TRD_BATCH_KEY(it);if(b)set.add(b);});});
  return [...set].sort();
}
function trdBatchNo(rows,b){const bs=trdBatches(rows);const i=bs.indexOf(String(b));return i<0?null:i+1;}

/* ===== v205: الفاتورة = يوم تسليم واحد (كل اللي وصل في نفس اليوم = فاتورة واحدة) ===== */
const trdRowItems=r=>(Array.isArray(r.items)&&r.items.length)?r.items:[{desc:r.note||'بضاعة',qty:1,price:+r.amount_egp||0}];
const trdDayKey=r=>String(r.entry_date||r.created_at||'').slice(0,10);
function trdInvDays(rows){
  const set=new Set();
  (rows||[]).filter(r=>r.kind==='sale'&&!isCancelled(r)).forEach(r=>{
    if(trdRowItems(r).some(it=>trdItemDelivered(it)))set.add(trdDayKey(r));
  });
  return [...set].filter(Boolean).sort();
}
function trdDayEnd(d){const t=new Date(String(d)+'T23:59:59').getTime();return isNaN(t)?0:t;}
function trdInvAlloc(rows){
  const days=trdInvDays(rows);
  const flat=trdFlatItems(rows);
  const pays=(rows||[]).filter(r=>r.kind==='payment').map(r=>({a:+r.amount_egp||0,t:new Date(r.created_at||r.entry_date||0).getTime()||0}));
  const map={};let alloc=0,invUpTo=0,no=0;
  days.forEach(d=>{
    const items=flat.filter(x=>trdDayKey(x.row)===d&&trdItemDelivered(x.it));
    const invThis=items.reduce((a,x)=>a+trdLine(x.it),0);
    no++;invUpTo+=invThis;
    const to=trdDayEnd(d);
    const avail=pays.filter(p=>p.t<=to).reduce((a,p)=>a+p.a,0);
    const paidThis=Math.max(0,Math.min(invThis,avail-alloc));
    alloc+=paidThis;
    map[d]={no,day:d,items,invThis,paidThis,due:invThis-paidThis,invUpTo,paidUpTo:alloc};
  });
  return {days,map,totalInvoiced:invUpTo,totalPaidAll:pays.reduce((a,p)=>a+p.a,0)};
}
function trdInvNo(rows,day){const d=trdInvDays(rows);const i=d.indexOf(String(day));return i<0?null:i+1;}

function trdFlatItems(rows){
  const out=[];
  (rows||[]).filter(r=>r.kind==='sale').forEach(r=>{
    const its=(Array.isArray(r.items)&&r.items.length)?r.items:[{desc:r.note||'بضاعة',qty:1,price:+r.amount_egp||0}];
    its.forEach((it,ix)=>out.push({row:r,it,ix}));
  });
  return out;
}
const trdLine=it=>(+it.price||0)*(+it.qty||1);
function trdStatusRows(rows,phByKey,urlOf){
  /* v204: القايمة هنا للبضاعة اللي لسه موصلش بس — اللي وصل انتقل لأرشيف «الفواتير» */
  const und=[];let undSum=0;
  trdFlatItems(rows).sort((a,c)=>String(c.row.entry_date||c.row.created_at).localeCompare(String(a.row.entry_date||a.row.created_at))||(+c.row.id-+a.row.id)).forEach(x=>{
    const it=x.it;
    if(trdItemDelivered(it))return;
    undSum+=trdLine(it);
    const ph=phByKey?phByKey[x.row.id+':'+x.ix]:null;
    const u=(ph&&urlOf)?urlOf(ph):'';
    und.push(`<div class="led" style="align-items:center;gap:8px">
      ${u?`<img src="${u}" loading="lazy" decoding="async" alt="" style="width:44px;height:44px;object-fit:cover;border-radius:10px;flex:none">`:'<div class="invph" style="width:44px;height:44px;flex:none" title="مفيش صورة">👜</div>'}
      <span style="flex:1;min-width:0"><b style="font-size:13.5px">${esc(it.desc||'قطعة')}</b>${+it.qty>1?` ×${it.qty}`:''} <span class="muted">· ${money(trdLine(it))}</span>
        <br><span class="muted" style="font-size:11.5px">لسه موصلش — مش في أي فاتورة</span></span>
      <button class="chip" data-trdl="${x.row.id}:${x.ix}" style="flex:none">⏳ موصلش</button>
    </div>`);
  });
  return `<div class="mb" id="trdUndTitle"><b>⏳ لسه موصلش (${und.length} صنف · ${money(undSum)})</b></div>
    <div class="muted" style="font-size:12px;margin-bottom:6px">البضاعة اللي وصلت بقت في أرشيف «الفواتير» فوق. هنا بس اللي لسه موصلش — علّمي «وصل» وهيختفي من القايمة دي ويدخل فاتورته.</div>
    <div id="trdList">${und.join('')||'<div class="empty" style="padding:18px 8px"><span class="ic">✅</span>كل البضاعة وصلت — مفيش حاجة مستنية</div>'}</div>`;
}

async function traderBatchInvoiceScreen(tid,batch){
  shell('فاتورة جملة','جاهزة تتبعت للتاجر',ssSkeleton(4),'accounts');
  const p=(await getTraders()).find(x=>+x.id===+tid);
  const all=(await getTraderLedgerAll()).filter(r=>+r.trader_id===+tid&&!isCancelled(r));
  if(!p){document.querySelector('.wrap').innerHTML='<div class="empty">التاجر مش موجود</div>';return;}
  batch=decodeURIComponent(batch);
  const flat=trdFlatItems(all);
  /* v195: الفاتورة بتحسب اللي وصل بس */
  const batchAll=flat.filter(x=>TRD_BATCH_KEY(x.it)===batch);
  const inB=batchAll.filter(x=>trdItemDelivered(x.it));
  if(!inB.length){document.querySelector('.wrap').innerHTML='<div class="empty">الفاتورة دي مش موجودة</div>';return;}
  const older=flat.filter(x=>{const b=TRD_BATCH_KEY(x.it);return b&&b<batch&&trdItemDelivered(x.it);});
  const pending=flat.filter(x=>!trdItemDelivered(x.it));
  const readyNotInv=flat.filter(x=>!TRD_BATCH_KEY(x.it)&&trdItemDelivered(x.it));
  const no=trdBatchNo(all,batch);
  const sum=arr=>arr.reduce((a,x)=>a+trdLine(x.it),0);
  const ts=v=>{const t=new Date(v||0).getTime();return isNaN(t)?0:t;};
  const batches=trdBatches(all),myIdx=batches.indexOf(batch),prevB=myIdx>0?batches[myIdx-1]:null;
  const pFrom=prevB?ts(prevB):-Infinity,pTo=ts(batch);
  const pays=all.filter(r=>r.kind==='payment').map(r=>({a:+r.amount_egp||0,t:ts(r.created_at||r.entry_date)}));
  const paidBefore=pays.filter(x=>x.t<pFrom).reduce((a,x)=>a+x.a,0);
  const paidThis=pays.filter(x=>x.t>=pFrom&&x.t<=pTo).reduce((a,x)=>a+x.a,0);
  const paidAfter=pays.filter(x=>x.t>pTo).reduce((a,x)=>a+x.a,0);
  const took=sum(flat),invThis=sum(inB),invPrev=sum(older),pendSum=sum(pending);
  const invoiced=invThis+invPrev;
  const wasDue=invPrev-paidBefore;
  const due=invThis-paidThis;
  const rowHtml=x=>`<tr><td>${esc(x.it.desc||'قطعة')}</td><td>${x.it.qty||1}</td><td>${fmt(+x.it.price||0)}</td><td>${fmt(trdLine(x.it))}</td></tr>`;
  const oldHtml=x=>`<tr class="trd-old"><td style="text-decoration:line-through">${esc(x.it.desc||'قطعة')}</td><td style="text-decoration:line-through">${x.it.qty||1}</td><td style="text-decoration:line-through">${fmt(+x.it.price||0)}</td><td style="text-decoration:line-through">${fmt(trdLine(x.it))}</td><td class="muted" style="font-size:10px;white-space:nowrap">فاتورة #${trdBatchNo(all,TRD_BATCH_KEY(x.it))||'—'}</td></tr>`;
  const pendHtml=x=>`<tr class="trd-pend"><td>${esc(x.it.desc||'قطعة')}</td><td>${x.it.qty||1}</td><td>${fmt(+x.it.price||0)}</td><td>${fmt(trdLine(x.it))}</td><td class="muted" style="font-size:10px;white-space:nowrap">لسه موصلش</td></tr>`;
  document.querySelector('.wrap').innerHTML=`
  <div class="invwrap">
    <div class="inv" id="inv">
      <div class="head">
        <img src="logo.jpg">
        <div class="t"><b>شوجر ستور</b><span>فاتورة جملة</span></div>
        <div class="no">#${no||'—'}<br>${fmtD(batch)}</div>
      </div>
      <div class="cl"><span>التاجر</span><b>${esc(p.name)}</b></div>
      ${invPhoneRow('الموبايل',p.phone)}
      <table>
        <thead><tr><th>القطعة</th><th>العدد</th><th>سعر القطعة</th><th>الإجمالي</th><th></th></tr></thead>
        <tbody>
          ${inB.map(rowHtml).join('')}
          ${older.length?`<tr><td colspan="5" style="background:#fff;border:0;padding:8px 4px 2px"><b style="font-size:11px;color:#8a6b76">اتحسبت في فواتير قبل كده (وصلت واتدفعت)</b></td></tr>${older.map(oldHtml).join('')}`:''}
          ${pending.length?`<tr><td colspan="5" style="background:#fff;border:0;padding:8px 4px 2px"><b style="font-size:11px;color:#8a6b76">لسه موصلش — هيتحسب في فاتورة لما يوصل</b></td></tr>${pending.map(pendHtml).join('')}`:''}
        </tbody>
      </table>
      <div class="sums">
        ${invPrev>0?`<div class="cl"><span>كان عليه قبل الفاتورة دي</span><b>${money(wasDue)}</b></div>`:''}
        <div class="cl tot"><span>مستحق عليه في الفاتورة دي</span><b>${money(invThis)}</b></div>
        <div class="cl"><span>دفع مع الفاتورة دي</span><b style="color:#2e7d32">${money(paidThis)}</b></div>
        <div class="cl rem"><span>الباقي الخاص بالفاتورة دي</span><b>${money(due)}</b></div>
        ${paidAfter>0?`<div class="cl"><span class="muted" style="font-size:10.5px">دفعات بعد الفاتورة دي (تظهر في الفاتورة الجاية)</span><b class="muted" style="font-size:10.5px">${money(paidAfter)}</b></div>`:''}
        ${pendSum>0?`<div class="cl"><span class="muted" style="font-size:10.5px">بضاعة لسه موصلش (خارج كل الفواتير) — مش داخلة في المطلوب</span><b class="muted" style="font-size:10.5px">${money(pendSum)}</b></div>`:''}
      </div>
      <div class="foot">شكراً لتعاملكم مع شوجر ستور 💕<br>الدفع: فودافون كاش · اتصالات كاش · انستاباي</div>
    </div>
    <div class="card noprint" style="border:1.5px solid #f3d9e2">
      <div class="mb"><b>✂️ استبعاد صنف من الفاتورة</b></div>
      <div class="muted" style="font-size:12px;margin-bottom:6px">لو صنف اتحسب هنا وهو لسه موصلش، شيله من الفاتورة — مش هيتحذف من سجل التاجر، هيرجع قسم «موصلش» أو «وصل ومش في فاتورة».</div>
      ${batchAll.map(x=>`<div class="led"><span style="flex:1"><b style="font-size:13px">${esc(x.it.desc||'قطعة')}</b>${+x.it.qty>1?' ×'+x.it.qty:''} <span class="muted">· ${money(trdLine(x.it))}</span>${trdItemDelivered(x.it)?'':' <span class="muted" style="font-size:11px">· موصلش</span>'}</span><button class="chip" data-uninv="${x.row.id}:${x.ix}">استبعاد</button></div>`).join('')}
    </div>
    <div class="invbtns">
      <button class="btn" id="wa">📤 ابعت الملف PDF واتساب</button>
      <div class="row">
        <button class="btn line" id="img">🖼 حفظ صورة</button>
        <button class="btn line" id="pdf">🖨 طباعة / PDF</button>
      </div>
      ${INV_NOTE}
      <a class="btn ghost" href="#/traders/${tid}" style="text-decoration:none;display:flex">رجوع لحساب التاجر</a>
    </div>
  </div>`;
  invShare('inv',`فاتورة-جملة-${no||''}`,p.phone,`فاتورة جملة من شوجر ستور 💕\nرقم: #${no||''}\nمستحق عليه في الفاتورة دي: ${money(invThis)}\nدفع مع الفاتورة دي: ${money(paidThis)}\nالباقي عليه: ${money(due)}\n(الصورة نزلت عندك في التنزيلات، أرفقيها هنا)`);
  document.querySelectorAll('[data-uninv]').forEach(b=>b.onclick=async(ev)=>{
    ev.preventDefault();
    const parts=String(b.dataset.uninv).split(':'),rid=+parts[0],ix=+parts[1];
    const row=all.find(r=>+r.id===rid);
    if(!row||!Array.isArray(row.items)||!row.items[ix])return;
    const nm=String(row.items[ix].desc||'قطعة');
    if(!confirm('هتشيل «'+nm+'» من الفاتورة دي؟ مش هتتحذف من سجل التاجر، هترجع قسم «موصلش» أو «وصل ومش في فاتورة».'))return;
    const items=row.items.map((it,k)=>k===ix?Object.assign({},it,{inv:null}):it);
    const {error}=await sb.from('ss_trader_ledger').update({items}).eq('id',rid);
    if(error){toast('مش عارف أحفظ: '+error.message);return;}
    chWrite({action:'update',entity:'ss_trader_ledger',entity_id:String(rid),label:'استبعاد «'+nm+'» من فاتورة #'+(no||''),before:{inv:batch},after:{inv:null}});
    dqBust();toast('اتشال من الفاتورة ✅');traderBatchInvoiceScreen(tid,batch);
  });
}

/* ===== v205: فاتورة يوم التسليم — كل أصناف اليوم في فاتورة واحدة ===== */
async function traderDayInvoiceScreen(tid,day){
  shell('فاتورة جملة','فاتورة يوم واحد',ssSkeleton(4),'accounts');
  const p=(await getTraders()).find(x=>+x.id===+tid);
  const all=(await getTraderLedgerAll()).filter(r=>+r.trader_id===+tid&&!isCancelled(r));
  if(!p){document.querySelector('.wrap').innerHTML='<div class="empty">التاجر مش موجود</div>';return;}
  day=String(day||'').slice(0,10);
  const A=trdInvAlloc(all);
  const c=A.map[day]||null;
  if(!c||!c.items.length){
    document.querySelector('.wrap').innerHTML=`<div class="invwrap">
      <div class="card" style="border:1.5px solid #f0c36d;background:#fffdf5">
        <div class="mb"><b>⏳ اليوم ده لسه موصلش</b></div>
        <div class="muted" style="font-size:12.5px">مفيش بضاعة متعلّمة «وصل» في ${fmtD(day)}. أول ما تعلّمي «وصل» هتتجمّع في فاتورة اليوم ده.</div>
      </div>
      <div class="invbtns"><a class="btn" href="#/traders/${tid}" style="text-decoration:none;display:flex">رجوع لحساب التاجر</a>
      <a class="btn ghost" href="#/traders/${tid}/invoices" style="text-decoration:none;display:flex">رجوع لكل الفواتير</a></div>
    </div>`;
    return;
  }
  const flat=trdFlatItems(all).filter(x=>trdDayKey(x.row)===day);
  const pend=flat.filter(x=>!trdItemDelivered(x.it));
  const pendSum=pend.reduce((a,x)=>a+trdLine(x.it),0);
  const rowHtml=x=>`<tr><td>${esc(x.it.desc||'قطعة')}</td><td>${x.it.qty||1}</td><td>${fmt(+x.it.price||0)}</td><td>${fmt(trdLine(x.it))}</td></tr>`;
  const pendHtml=x=>`<tr class="trd-pend"><td>${esc(x.it.desc||'قطعة')}</td><td>${x.it.qty||1}</td><td>${fmt(+x.it.price||0)}</td><td>${fmt(trdLine(x.it))}</td></tr>`;
  document.querySelector('.wrap').innerHTML=`
  <div class="invwrap">
    <div class="inv" id="inv">
      <div class="head">
        <img src="logo.jpg">
        <div class="t"><b>شوجر ستور</b><span>فاتورة جملة</span></div>
        <div class="no">#${c.no}<br>${fmtD(day)}</div>
      </div>
      <div class="cl"><span>التاجر</span><b>${esc(p.name)}</b></div>
      ${invPhoneRow('الموبايل',p.phone)}
      <table>
        <thead><tr><th>القطعة</th><th>العدد</th><th>سعر القطعة</th><th>الإجمالي</th></tr></thead>
        <tbody>
          ${c.items.map(rowHtml).join('')}
          ${pend.length?`<tr><td colspan="4" style="background:#fff;border:0;padding:8px 4px 2px"><b style="font-size:11px;color:#8a6b76">نفس اليوم — لسه موصلش (مش داخل الفاتورة دي)</b></td></tr>${pend.map(pendHtml).join('')}`:''}
        </tbody>
      </table>
      <div class="sums">
        <div class="cl tot"><span>مستحق عليه في الفاتورة دي</span><b>${money(c.invThis)}</b></div>
        <div class="cl"><span>دفع مع الفاتورة دي</span><b style="color:#2e7d32">${money(c.paidThis)}</b></div>
        <div class="cl rem"><span>الباقي الخاص بالفاتورة دي</span><b>${money(c.due)}</b></div>
        ${pendSum>0?`<div class="cl"><span class="muted" style="font-size:10.5px">بضاعة نفس اليوم لسه موصلش (بره الفاتورة)</span><b class="muted" style="font-size:10.5px">${money(pendSum)}</b></div>`:''}
        <div class="cl"><span class="muted" style="font-size:10.5px">الباقي عليه كله لحد الفاتورة دي</span><b class="muted" style="font-size:10.5px">${money(c.invUpTo-c.paidUpTo)}</b></div>
      </div>
      <div class="foot">شكراً لتعاملكم مع شوجر ستور 💕<br>الدفع: فودافون كاش · اتصالات كاش · انستاباي</div>
    </div>
    <div class="card noprint" style="border:1.5px solid #f3d9e2">
      <div class="mb"><b>✂️ صنف مش داخل الفاتورة؟</b></div>
      <div class="muted" style="font-size:12px;margin-bottom:6px">الفاتورة بتتكوّن من اللي متعلّم «وصل». لو صنف اتحسب وهو لسه موصلش، شيل علامة «وصل» بتاعته — مش هيتحذف من سجل التاجر، هيرجع قسم «موصلش» وبره الفاتورة.</div>
      ${c.items.map(x=>`<div class="led"><span style="flex:1"><b style="font-size:13px">${esc(x.it.desc||'قطعة')}</b>${+x.it.qty>1?' ×'+x.it.qty:''} <span class="muted">· ${money(trdLine(x.it))}</span></span><button class="chip" data-uninv="${x.row.id}:${x.ix}">مش وصل</button></div>`).join('')||'<div class="muted">مفيش أصناف في الفاتورة دي</div>'}
    </div>
    <div class="invbtns">
      <button class="btn" id="wa">📤 ابعت الملف PDF واتساب</button>
      <div class="row">
        <button class="btn line" id="img">🖼 حفظ صورة</button>
        <button class="btn line" id="pdf">🖨 طباعة / PDF</button>
      </div>
      ${INV_NOTE}
      <a class="btn ghost" href="#/traders/${tid}/invoices" style="text-decoration:none;display:flex">رجوع لكل الفواتير</a>
      <a class="btn ghost" href="#/traders/${tid}" style="text-decoration:none;display:flex">رجوع لحساب التاجر</a>
    </div>
  </div>`;
  invShare('inv',`فاتورة-جملة-${c.no}`,p.phone,`فاتورة جملة من شوجر ستور 💕\nرقم: #${c.no} · ${fmtD(day)}\nمستحق عليه في الفاتورة دي: ${money(c.invThis)}\nدفع مع الفاتورة دي: ${money(c.paidThis)}\nالباقي عليه: ${money(c.due)}\n(الصورة نزلت عندك في التنزيلات، أرفقيها هنا)`);
  document.querySelectorAll('[data-uninv]').forEach(b=>b.onclick=async(ev)=>{
    ev.preventDefault();
    const parts=String(b.dataset.uninv).split(':'),rid=+parts[0],ix=+parts[1];
    const row=all.find(x=>+x.id===rid);
    if(!row||!Array.isArray(row.items)||!row.items[ix])return;
    const nm=String(row.items[ix].desc||'قطعة');
    if(!confirm('هتشيل «'+nm+'» من الفاتورة؟\nمش هتتحذف من سجل التاجر — هترجع «موصلش» وبره الفاتورة، وترجع تتحسب لما تعلّميها «وصل» تاني.'))return;
    const items=row.items.map((it,k)=>k===ix?Object.assign({},it,{delivered:false}):it);
    const {error}=await sb.from('ss_trader_ledger').update({items}).eq('id',rid);
    if(error){toast('مش عارف أحفظ: '+error.message);return;}
    chWrite({action:'update',entity:'ss_trader_ledger',entity_id:String(rid),label:'استبعاد «'+nm+'» من فاتورة #'+c.no,before:{delivered:true},after:{delivered:false}});
    dqBust();toast('اتشال من الفاتورة ✅');traderDayInvoiceScreen(tid,day);
  });
}

async function traderStatementScreen(tid){
  shell('كشف حساب','جاهز يتبعت للتاجر',ssSkeleton(4),'accounts');
  const p=(await getTraders()).find(x=>+x.id===+tid);
  if(!p){document.querySelector('.wrap').innerHTML='<div class="empty">التاجر مش موجود</div>';return;}
  const byDate=(a,c)=>String(a.entry_date||a.created_at).localeCompare(String(c.entry_date||c.created_at))||((+a.id)-(+c.id));
  const rows=(await getTraderLedger()).filter(r=>+r.trader_id===+tid).sort(byDate);
  /* v211: الفواتير المقفولة كأقسام في الكشف (الموك أب الرابع) */
  const recsSt=SS_F_STMT_INV?await trdInvRecs(tid):[];
  const locksSt=recsSt.filter(v=>!v.unlocked_at).sort((a,c)=>a.no-c.no);
  /* v203: الكشف على البضاعة اللي وصلت بس */
  const _flat=trdFlatItems(rows||[]);
  const took=_flat.filter(x=>trdItemDelivered(x.it)).reduce((a,x)=>a+trdLine(x.it),0);
  const undSum=_flat.filter(x=>!trdItemDelivered(x.it)).reduce((a,x)=>a+trdLine(x.it),0);
  const paid=(rows||[]).filter(r=>r.kind==='payment').reduce((a,r)=>a+(+r.amount_egp||0),0);
  let bal=0;
  const sales=rows.filter(r=>r.kind==='sale');
  const pays=rows.filter(r=>r.kind==='payment');
  /* v162: صف لكل منتج — صورة + وصف + عدد + سعر */
  const prodRows=[];
  sales.forEach(r=>{
    const its=(Array.isArray(r.items)&&r.items.length)?r.items:[{desc:r.note||'بضاعة',qty:1,price:+r.amount_egp||0}];
    its.forEach((it,j)=>{
      if(!trdItemDelivered(it))return;
      let ph=null;
      try{if(it.bag&&typeof window.bagItemMatch==='function'){const m=window.bagItemMatch(it.bag,it.desc);if(m&&m.item&&m.item.photo)ph=m.item.photo;}}catch(e){}
      if(!ph&&Array.isArray(r.photos)&&r.photos[j])ph=r.photos[j];
      prodRows.push({desc:it.desc||'قطعة',qty:+it.qty||1,price:+it.price||0,photo:ph});
    });
  });
  const phPaths=[...new Set(prodRows.map(x=>x.photo).filter(Boolean))];
  const phUrls=await signedPhotos(phPaths);
  const urlOf=ph=>{const i=phPaths.indexOf(ph);return i>=0?(phUrls[i]||''):'';};
  document.querySelector('.wrap').innerHTML=`
  <div class="invwrap">
    <div class="inv stmt" id="inv">
      <div class="head">
        <img src="logo.jpg">
        <div class="t"><b>شوجر ستور</b><span>فاتورة تاجر جملة</span></div>
        <div class="no">${fmtD(new Date())}</div>
      </div>
      <div class="cl"><span>التاجر</span><b>${esc(p.name)}</b></div>
      ${invPhoneRow('الموبايل',p.phone)}
      ${prodRows.length?`<div class="cl" style="margin-top:6px"><span><b>المنتجات</b></span></div>
      <table class="ptable"><tr><th>الصورة</th><th>المنتج</th><th>العدد</th><th>السعر</th></tr>
      ${prodRows.map(x=>{const u=urlOf(x.photo);return `<tr><td style="width:52px">${u?`<img src="${u}" crossorigin="anonymous" style="width:44px;height:44px;object-fit:cover;border-radius:8px;display:block">`:`<div class="invph" title="مفيش صورة">👜</div>`}</td><td>${esc(x.desc)}</td><td>${x.qty}</td><td>${fmt(x.price)}</td></tr>`;}).join('')}</table>`:''}
      ${(SS_F_STMT_INV&&locksSt.length)?`<div class="cl" style="margin-top:8px"><span><b>الفواتير</b></span></div>
      ${locksSt.map(v=>`<div style="border:1px solid #f3ddb8;border-radius:12px;padding:8px 10px;margin:6px 0;background:#fffdf7">
        <div style="display:flex;justify-content:space-between;align-items:center"><b>فاتورة #${v.no}</b><span style="font-size:10.5px;color:#a05a00;font-weight:700">🔒 مقفولة · ${fmtD(v.at)}</span></div>
        <table style="width:100%;margin-top:4px;border-collapse:collapse"><tr><th style="text-align:right;font-size:10.5px;padding:2px 4px">القطعة</th><th style="text-align:center;font-size:10.5px;padding:2px 4px">العدد</th><th style="text-align:center;font-size:10.5px;padding:2px 4px">السعر</th><th style="text-align:left;font-size:10.5px;padding:2px 4px">الإجمالي</th></tr>
        ${(v.items||[]).map(it=>`<tr><td style="font-size:11.5px;padding:2px 4px">${esc(it.desc)}</td><td style="text-align:center;font-size:11.5px;padding:2px 4px">${it.qty}</td><td style="text-align:center;font-size:11.5px;padding:2px 4px">${fmt(it.price)}</td><td style="font-size:11.5px;padding:2px 4px">${fmt(it.line)}</td></tr>`).join('')}
        </table>
        <div style="display:flex;justify-content:space-between;font-size:11px;margin-top:5px;border-top:1px dashed #f0e2e7;padding-top:5px"><span>إجمالي <b>${money(v.took)}</b></span><span>مدفوع <b style="color:#2e7d32">${money(v.paid)}</b></span><span>باقي <b>${money(v.due)}</b></span></div>
        <div style="font-size:9.5px;color:#9a7f88;margin-top:3px">الأرقام دي متثبتة ومش بتتغير تاني</div>
      </div>`).join('')}`:''}
      <div class="sums">
        <div class="cl"><span>إجمالي البضاعة اللي اتاخدت</span><b>${money(took)}</b></div>
        <div class="cl"><span>اللي دفعه</span><b style="color:#2e7d32">${money(paid)}</b></div>
        <div class="cl rem"><span>الباقي عليه</span><b>${money(took-paid)}</b></div>
        ${undSum>0?`<div class="cl"><span class="muted" style="font-size:10.5px">بضاعة لسه موصلش (مش داخلة في الكشف)</span><b class="muted" style="font-size:10.5px">${money(undSum)}</b></div>`:''}
      </div>
      <div class="foot">شكراً لتعاملكم مع شوجر ستور 💕</div>
    </div>
    <div class="invbtns">
      <button class="btn" id="wa">📤 ابعت الكشف PDF واتساب</button>
      <div class="row">
        <button class="btn line" id="img">🖼 حفظ صورة</button>
        <button class="btn line" id="pdf">🖨 طباعة / PDF</button>
      </div>
      ${INV_NOTE}
      <a class="btn ghost" href="#/traders/${tid}" style="text-decoration:none;display:flex">رجوع لحساب التاجر</a>
    </div>
  </div>`;
  invShare('inv',`كشف-حساب-${p.id}`,p.phone,`كشف حسابك من شوجر ستور 💕\nإجمالي البضاعة: ${money(took)}\nالمدفوع: ${money(paid)}\nالباقي النهائي: ${money(took-paid)}\n(الصورة نزلت عندك في التنزيلات، أرفقيها هنا)`,{rowSafe:true});
}

/* ===== accounts hub ===== */
function accountsScreen(){
  shell('الحسابات','السيلر وتجار الجملة',`
    <a class="card ocard" href="#/sellers" style="text-decoration:none;color:inherit;display:block">
      <div class="h"><b>💼 حسابات السيلر</b></div>
      <div class="muted">كل سيلر: المستحق ليه والمدفوع والباقي عليه</div>
    </a>
    <a class="card ocard" href="#/traders" style="text-decoration:none;color:inherit;display:block">
      <div class="h"><b>🧑‍🤝‍🧑 تجار الجملة</b></div>
      <div class="muted">كل تاجر: اتاخد كام، اتدفع كام، والباقي عليه</div>
    </a>`,'accounts');
}

/* ===== bag photo sheet ===== */
async function photoSheetScreen(id){
  shell('ورقة الصور','ترتيب القطع لما توصل',ssSkeleton(4),'orders');
  const [,,ordersUn]=await Promise.all([loadBags(),loadSellers(),getOrders()]);
  const bagsAllP=await loadBagsAll();
  const b=(bagsAllP||[]).find(x=>+x.id===+id);
  if(!b){document.querySelector('.wrap').innerHTML='<div class="empty">الباج مش موجود</div>';return;}
  const bo=[...ordersUn].sort((a,c)=>String(a.customer_name||'').localeCompare(String(c.customer_name||''),'ar')).filter(o=>inBag(o,id));
  const _pm=await signedPhotoMap(bo.map(o=>({id:o.id,paths:o.photos||[]})));
  const urlsArr=bo.map(o=>_pm[o.id]||[]);
  const cards=[];
  bo.forEach((o,oi)=>{
    const itemsTxt=(o.ss_order_items||[]).filter(i=>itemBagOf(o,i)===+id).map(i=>(+i.qty>1?i.qty+'× ':'')+(i.description||'قطعة')).join('، ');
    urlsArr[oi].forEach((u,i)=>{
      cards.push(`<div class="phcard"><img src="${u}" loading="lazy"><div class="phcap"><b>${esc(o.customer_name)}</b>${i?' ('+(i+1)+')':''}<br><span>${esc(itemsTxt)}</span></div></div>`);
    });
  });
  const seller=b.seller_id?sellerById(b.seller_id):null;
  const invId='photobag'+id;
  document.querySelector('.wrap').innerHTML=`
    <div class="row noprint">
      <button class="btn ghost sm back" style="flex:none;width:auto">←</button>
      <span class="grow"></span>
      <button class="btn sm" id="phPrint">🖨 طباعة</button>
      <button class="btn sm" id="phPdf">📄 PDF</button>
      <button class="btn sm" id="phWa">📤 واتساب</button>
    </div>
    <div class="inv" id="${invId}">
      <div class="invhead"><b>📸 ورقة صور باج ${esc(b.name)}</b>${b.confirm_date?`<span>الاستلام: ${fmtD(b.confirm_date)}</span>`:''}</div>
      ${seller?`<div class="muted mb">السيلر: ${esc(seller.name)}</div>`:''}
      <div class="photogrid">${cards.join('')||'<div class="empty">مفيش صور في أوردرات الباج ده</div>'}</div>
      <div class="invfoot">${bo.length} ${bo.length===1?'أوردر':'أوردرات'} • ${cards.length} صورة</div>
    </div>`;
  const bsWaBtn=document.getElementById('bsWa');
  if(bsWaBtn){
    const sp=seller&&seller.phone?String(seller.phone):'';
    if(!sp){bsWaBtn.disabled=true;bsWaBtn.style.opacity=.5;bsWaBtn.title='مفيش رقم تليفون للسيلر';}
    bsWaBtn.onclick=()=>{
      if(!sp){toast('ضيفي رقم تليفون السيلر الأول');return;}
      const txt=`كشف حساب باج ${b.name} 🧾\n${seller?'السيلر: '+seller.name+'\n':''}إجمالي المستحق: ${money(tot)}\nاتدفع: ${money(paid)}\nالباقي: ${money(rem)}\n\n— شوجر ستور`;
      window.open(waLink(sp,txt),'_blank');
    };
  }
  document.querySelector('.back').onclick=()=>bagDetail(id);
  document.getElementById('phPrint').onclick=()=>window.print();
  document.getElementById('phPdf').onclick=()=>invShare(invId,'ورقة-صور-'+b.name,null,null);
  document.getElementById('phWa').onclick=()=>{
    const ph=bo.map(o=>o.phone).find(p=>p);
    window.open(waLink(ph,'ورقة صور باج '+b.name+' 📸'),'_blank');
    invShare(invId,'ورقة-صور-'+b.name,ph,'ورقة صور باج '+b.name);
  };
}

/* ===== bag seller statement ===== */
async function bagSellerStatementScreen(id){
  shell('كشف حساب السيلر','حساب الباج ده',ssSkeleton(4),'orders');
  const [,,ledAll,bagsAllS]=await Promise.all([loadBags(),loadSellers(),getSupLedger(),loadBagsAll()]);
  const b=(bagsAllS||[]).find(x=>+x.id===+id);
  if(!b){document.querySelector('.wrap').innerHTML='<div class="empty">الباج مش موجود</div>';return;}
  const seller=b.seller_id?sellerById(b.seller_id):null;
  const led=ledAll.filter(r=>+r.bag_id===+id&&r.kind==='paid').sort((a,c)=>String(a.entry_date||a.created_at).localeCompare(String(c.entry_date||c.created_at)));
  const hasTot=b.supplier_total!=null;
  const tot=+b.supplier_total||0;
  const paid=(led||[]).reduce((a,r)=>a+(+r.amount_egp||0),0);
  const rem=tot-paid;
  const invId='bagsup'+id;
  const rows=(led||[]).map(r=>`<div class="irow"><span>${fmtD(r.entry_date)}${r.method?' · '+esc(r.method):''}${r.note?' — '+esc(r.note):''}</span><b style="color:var(--green)">${money(r.amount_egp)}</b></div>`).join('');
  document.querySelector('.wrap').innerHTML=`
    <div class="row noprint">
      <button class="btn ghost sm back" style="flex:none;width:auto">←</button>
      <span class="grow"></span>
      <button class="btn sm" id="bsPrint">🖨 طباعة</button>
      <button class="btn sm" id="bsPdf">📄 PDF</button>
      <button class="btn sm" id="bsWa">📤 واتساب</button>
    </div>
    ${INV_NOTE}
    <div class="inv" id="${invId}">
      <div class="invhead"><b>📤 كشف حساب — باج ${esc(b.name)}</b><span>${seller?'السيلر: '+esc(seller.name):'من غير سيلر محدد'}</span></div>
      <div class="irow"><span>موبايل السيلر</span><b style="direction:ltr">${seller&&seller.phone?esc(seller.phone)+waBtn(seller.phone):'<span style="color:#c92a2a;font-weight:700">مفيش رقم محفوظ</span>'}</b></div>
      <div class="irow"><span>إجمالي مستحق للسيلر</span><b>${hasTot?money(tot):'— (لسه متكتبش)'}</b></div>
      <div class="mb mt"><b>الدفعات</b></div>
      ${rows||'<div class="muted mb">لسه مفيش دفعات</div>'}
      <div class="irow tot"><span>اتدفع</span><b style="color:var(--green)">${money(paid)}</b></div>
      <div class="irow tot"><span>الباقي</span><b style="color:${!hasTot?'var(--ink2)':rem>0?'var(--red)':'var(--green)'}">${hasTot?money(rem):'—'}</b></div>
      <div class="invfoot">كشف حساب باج ${esc(b.name)}${seller?' — '+esc(seller.name):''}</div>
    </div>`;
  document.querySelector('.back').onclick=()=>bagDetail(id);
  document.getElementById('bsPrint').onclick=()=>window.print();
  const base='كشف-سيلر-باج-'+b.name;
  const txt='كشف حساب باج '+b.name+' — مستحق '+money(tot)+'، مدفوع '+money(paid)+'، الباقي '+money(rem);
  document.getElementById('bsPdf').onclick=()=>invShare(invId,base,null,null);
  document.getElementById('bsWa').onclick=()=>{
    const ph=seller?seller.phone:null;
    window.open(waLink(ph,txt),'_blank');
    invShare(invId,base,ph,txt);
  };
}

/* ===== bag at the seller: pricing + invoice (من غير أي بيانات عملاء) ===== */
async function sellerBagScreen(bagId){
  shell('الباج عند السيلر','منتجات وصور وفاتورة السيلر بس',`<div class="center" style="padding:40px"><span class="spin"></span></div>`,'orders');
  const [,,ordersAll,PRICES,ledAll,bagsAllV]=await Promise.all([loadBags(),loadSellers(),getOrders(),loadBagPrices(),getSupLedger(),loadBagsAll()]);
  const b=(bagsAllV||[]).find(x=>+x.id===+bagId);
  if(!b){document.querySelector('.wrap').innerHTML='<div class="empty">الباج مش موجود</div>';return;}
  const seller=b.seller_id?sellerById(b.seller_id):null;
  const btt=bagTotals(b,ordersAll);
  const pc=bagPricing(bagId,ordersAll,PRICES,btt.value);
  const paid=(ledAll||[]).filter(r=>+r.bag_id===+bagId&&r.kind==='paid').reduce((a,r)=>a+(+r.amount_egp||0),0);
  const rem=pc.due-paid;
  /* v216: صور منتجات الباج في شاشة التسعير */
  let bagPhotoUrls={};
  try{
    const paths=[...new Set([...(b.items||[]).map(x=>x.photo),...(pc.rows||[]).map(x=>x.photo)].filter(Boolean))];
    const us=await signedPhotos(paths);
    paths.forEach((ph,i)=>{bagPhotoUrls[ph]=us[i]||'';});
  }catch(e){}
  document.querySelector('.wrap').innerHTML=`
    <div class="card" style="border-color:var(--pink)">
      <div class="h"><b>💼 ${seller?esc(seller.name):'من غير سيلر محدد'}</b><span class="st ${BAGSTC[b.status]||''}">${b.status}</span></div>
      <div class="muted">👜 ${esc(b.name)}${b.confirm_date?' · '+fmtD(b.confirm_date):''} · ${pc.rows.length} منتج</div>
      ${!seller?`<div class="mt" style="color:var(--red);font-weight:700;font-size:12.5px">⚠️ الباج مش متسجل على سيلر — اختاري السيلر من صفحة الباج عشان الحساب يظهر في كشفه.</div>`:''}
    </div>
    ${pc.over?`<div class="card" style="border:1.5px solid #f0a92b;background:#fff7e6">
      <div style="font-weight:800;color:#a05d12;font-size:14px">⚠️ المستحق من سطور الباج أكبر من إجمالي الباج</div>
      <div class="mt" style="font-size:13.5px">المستحق من السطور: <b>${money(pc.due)}</b><br>إجمالي الباج: <b>${money(pc.value)}</b><br>الفرق: <b style="color:#a05d12">${money(pc.due-pc.value)}</b></div>
      <div class="muted mt" style="font-size:12.5px">راجعي أسعار الشراء في منتجات الباج، أو المتفق عليه مع السيلر في «إجمالي السيلر».</div>
    </div>`:''}
    <div class="card">
      <div class="mb"><b>🧾 منتجات الباج</b> <span class="muted" style="font-size:12px">سعر الشراء = اللي بتدفعيه للسيلر للقطعة (من منتجات الباج)</span></div>
      ${pc.rows.length?pc.rows.map(r=>`
        <div class="pcard" data-key="${esc(r.key)}" style="border:1.5px solid ${r.bad?'var(--red)':'var(--line)'};border-radius:14px;padding:10px;margin-bottom:10px">
          <div class="h" style="display:flex;align-items:center;gap:9px">
            ${r.photo&&bagPhotoUrls[r.photo]?`<img src="${bagPhotoUrls[r.photo]}" alt="" loading="lazy" style="width:46px;height:46px;object-fit:cover;border-radius:10px;border:1px solid var(--line);flex:none;display:block">`:`<div style="width:46px;height:46px;border-radius:10px;border:1px dashed var(--line);flex:none;display:flex;align-items:center;justify-content:center;font-size:15px;color:#c9b7bf">🖼</div>`}
            <b style="flex:1;min-width:0;line-height:1.5">${esc(r.label)}</b>
            <span class="muted" style="flex:none;font-size:12px">${r.size?esc(r.size)+' · ':''}${r.qty} قطعة</span>
          </div>
          ${r.ordQty?`<div class="muted" style="font-size:11.5px">العدد جاي من الأوردر — تعديله من الأوردرات</div>`:''}
          <div class="row mt">
            <div class="field" style="margin:0;flex:1"><label style="font-size:11.5px">سعر الشراء للقطعة</label><div class="pinro">${r.unit!=null?money(r.unit):'مش مسجّل'}</div></div>
            <div style="flex:none;text-align:left"><div class="muted" style="font-size:11.5px">إجمالي السطر</div><b>${r.line!=null?money(r.line):'—'}</b></div>
          </div>
          ${r.clash?`<div class="muted" style="font-size:11.5px;color:var(--violet)">⚠️ اتطابقت بالاسم، بس المقاس في الأوردر مختلف — راجعيها</div>`:''}
          ${r.fromBag?'':`<div class="muted" style="font-size:11.5px">القطعة دي لسه مش مسجّلة في منتجات الباج — اربطيها بمنتج موجود، أو ضيفيها كمنتج جديد.</div>
            <select class="linkbag noprint" data-key="${esc(r.key)}" style="margin-top:6px;font-size:12.5px"><option value="">🔗 اربطيها بمنتج في الباج...</option>${pc.rows.filter(x=>x.fromBag).map(x=>`<option value="${esc(x.key)}">${esc(x.label)}${x.unit!=null?' · '+money(x.unit):''}</option>`).join('')}</select>
            <button class="chip noprint addbagitem" data-key="${esc(r.key)}" style="margin-top:6px">➕ ضيفيها كمنتج جديد في الباج</button>`}
          <div class="pmsg"></div>
        </div>`).join(''):'<div class="muted">الباج مفيهوش منتجات لسه</div>'}
    </div>
    <div class="card">
      <div class="mb"><b>💸 فاتورة السيلر</b></div>
      <div class="stats">
        <div class="stat"><b style="color:${pc.over?'var(--red)':'var(--ink)'}">${money(pc.due)}</b><span>المستحق للسيلر</span></div>
        <div class="stat"><b style="color:var(--green)">${money(paid)}</b><span>مدفوع</span></div>
        <div class="stat"><b style="color:${rem>0?'var(--red)':'var(--green)'}">${money(rem)}</b><span>الباقي</span></div>
      </div>
      ${pc.unpriced?`<div class="mt" style="color:var(--red);font-weight:700;font-size:12.5px">⚠️ ${pc.unpriced} منتج لسه مش مسعّر — الحساب ناقص</div>`:''}
      <div class="row noprint mt">
        <a class="btn ghost sm" href="#/bags/${bagId}/seller-view" style="text-decoration:none;flex:1">👁 نسخة تتبعت للسيلر</a>
        <a class="btn ghost sm" href="#/bags/${bagId}" style="text-decoration:none;flex:1">👜 صفحة الباج</a>
      </div>
    </div>
    <a class="btn ghost" href="#/sellers/${seller?seller.id:0}" style="text-decoration:none;display:flex">رجوع لحساب السيلر</a>`;
  document.querySelectorAll('.addbagitem').forEach(btn=>{
    btn.onclick=async()=>{
      const key=btn.dataset.key,row=pc.rows.find(x=>x.key===key);
      if(!row)return;
      if(!confirm('هضيف "'+row.label+'" لمنتجات الباج كمنتج جديد.\nبعد كده تحطي سعر الشراء بتاعه من شاشة منتجات الباج. تمام؟'))return;
      const bag=BAGS.find(x=>+x.id===+bagId);
      if(!bag)return;
      const its=Array.isArray(bag.items)?bag.items.slice():[];
      if(its.some(x=>itemKeyOf({description:x.label,size:''})===itemKeyOf({description:row.label,size:''}))){toast('المنتج موجود بالفعل في الباج');return;}
      its.push({label:row.label,price:(row.costHint!=null?+row.costHint:0),qty:+row.ordQty||1,sell:null});
      const {error}=await sb.from('ss_bags').update({items:its}).eq('id',bagId);
      if(error){toast('مش عارف أضيف المنتج، جربي تاني');return;}
      dqBust();
      toast('المنتج اتضاف لمنتجات الباج ✅');
      sellerBagScreen(bagId);
    };
  });
  document.querySelectorAll('.linkbag').forEach(sel=>{
    sel.onchange=async()=>{
      const key=sel.dataset.key,target=sel.value;
      if(!target)return;
      const row=pc.rows.find(x=>x.key===target);
      if(!row){sel.value='';return;}
      if(!confirm('هربط القطعة دي بمنتج الباج: "'+row.label+'".\nهيتغير اسم القطعة في أوردر العميلة لنفس الاسم عشان يتطابقوا. تمام؟')){sel.value='';return;}
      const its=[];
      (ordersAll||[]).forEach(o=>(o.ss_order_items||[]).forEach(i=>{if(itemBagOf(o,i)===+bagId&&itemKeyOf(i)===key)its.push(i);}));
      if(!its.length){toast('مش لاقي القطعة في الأوردرات');sel.value='';return;}
      for(const it of its){
        const {error}=await sb.from('ss_order_items').update({description:row.label,size:row.size||null}).eq('id',it.id);
        if(error){toast('الربط محصلش، جربي تاني');return;}
      }
      dqBust();
      toast('القطعة اتربطت بمنتج الباج ✅');
      sellerBagScreen(bagId);
    };
  });
  document.querySelectorAll('.pin').forEach(inp=>{
    inp.onchange=async()=>{
      const key=inp.dataset.key,card=inp.closest('.pcard');
      const row=pc.rows.find(x=>x.key===key);if(!row)return;
      const raw=inp.value.trim();
      const revert=()=>{inp.value=row.explicit?row.unit:'';};
      if(raw===''){
        const {error}=await sb.from('ss_bag_prices').delete().eq('bag_id',bagId).eq('item_key',key);
        if(error){pmsg(card,'السعر محصلش حفظ، جربي تاني');return;}
        dqBust();await syncBagSellerTotal(bagId);
        toast('اتشال سعر المنتج');sellerBagScreen(bagId);return;
      }
      const v=+raw;
      if(!isFinite(v)||v<=0){pmsg(card,'اكتبي سعر أكبر من صفر');revert();return;}
      const newDue=pc.rows.reduce((a,x)=>a+(x.key===key?v*x.qty:(x.line||0)),0);
      if(pc.value>0&&newDue>pc.value){pmsg(card,'⛔ كده المستحق ('+money(newDue)+') هيعدي إجمالي الباج ('+money(pc.value)+')');revert();return;}
      const {error}=await sb.from('ss_bag_prices').upsert({bag_id:bagId,item_key:key,label:row.label,size:row.size||null,seller_price:v,updated_at:new Date().toISOString()},{onConflict:'bag_id,item_key'});
      if(error){pmsg(card,'السعر محصلش حفظ، جربي تاني');return;}
      dqBust();
      const synced=await syncBagSellerTotal(bagId);
      toast(synced?'السعر اتحفظ والمستحق اتحدّث ✅':'السعر اتحفظ ✅');
      sellerBagScreen(bagId);
    };
  });
}

async function sellerBagViewScreen(bagId){
  shell('الباج عند السيلر','منتجات وصور وفاتورة بس — من غير أي بيانات عملاء',`<div class="center" style="padding:40px"><span class="spin"></span></div>`,'orders');
  const [,,ordersAll,PRICES,ledAll,bagsAllV]=await Promise.all([loadBags(),loadSellers(),getOrders(),loadBagPrices(),getSupLedger(),loadBagsAll()]);
  const b=(bagsAllV||[]).find(x=>+x.id===+bagId);
  if(!b){document.querySelector('.wrap').innerHTML='<div class="empty">الباج مش موجود</div>';return;}
  const seller=b.seller_id?sellerById(b.seller_id):null;
  const btt=bagTotals(b,ordersAll);
  const pc=bagPricing(bagId,ordersAll,PRICES,btt.value);
  const pays=(ledAll||[]).filter(r=>+r.bag_id===+bagId&&r.kind==='paid').sort((a,c)=>String(a.entry_date||a.created_at).localeCompare(String(c.entry_date||c.created_at)));
  const paid=pays.reduce((a,r)=>a+(+r.amount_egp||0),0);
  /* صور منتجات الباج للفاتورة */
  let bagPhotoUrls={};
  try{
    const paths=[...new Set((b.items||[]).map(x=>x.photo).filter(Boolean))];
    const us=await signedPhotos(paths);
    paths.forEach((p,i)=>{bagPhotoUrls[p]=us[i]||'';});
  }catch(e){}
  const bagOrders=ordersAll.filter(o=>inBag(o,bagId));
  const paths=[...new Set(bagOrders.flatMap(o=>o.photos||[]))];
  const urls=await signedPhotos(paths);
  document.querySelector('.wrap').innerHTML=`
  <div class="invwrap">
    <div class="inv" id="svinv">
      <div class="head">
        <img src="logo.jpg">
        <div class="t"><b>شوجر ستور</b><span>باج السيلر</span></div>
        <div class="no">${fmtD(b.confirm_date||b.created_at)}</div>
      </div>
      <div class="cl"><span>السيلر</span><b>${seller?esc(seller.name):'—'}</b></div>
      ${invPhoneRow('الموبايل',seller?seller.phone:'')}
      <div class="cl"><span>الباج</span><b>${esc(b.name)}</b></div>
      <table>
        <tr><th></th><th>المنتج</th><th>العدد</th><th>سعر القطعة</th><th>الإجمالي</th></tr>
        ${pc.rows.map(r=>`<tr><td style="width:54px">${r.photo&&bagPhotoUrls[r.photo]?`<img src="${bagPhotoUrls[r.photo]}" crossorigin="anonymous" style="width:46px;height:46px;object-fit:cover;border-radius:8px;display:block">`:''}</td><td>${esc(r.label)}${r.size?' ('+esc(r.size)+')':''}</td><td>${r.qty}</td><td>${r.unit!=null?fmt(r.unit):'—'}</td><td>${r.line!=null?fmt(r.line):'—'}</td></tr>`).join('')||'<tr><td colspan="5">مفيش منتجات</td></tr>'}
      </table>
      <div class="sums">
        <div class="cl"><span>إجمالي الباج</span><b>${money(pc.due)}</b></div>
        <div class="cl"><span>اتدفع</span><b>${money(paid)}</b></div>
        <div class="cl tot rem"><span>الباقي</span><b>${money(pc.due-paid)}</b></div>
      </div>
      ${pays.length?`<div class="cl" style="margin-top:10px"><span><b>الدفعات</b></span></div>
      <table><tr><th>التاريخ</th><th>الطريقة</th><th>المبلغ</th></tr>
      ${pays.map(r=>`<tr><td>${fmtD(r.entry_date||r.created_at)}</td><td>${esc(r.method||'-')}</td><td>${fmt(r.amount_egp)}</td></tr>`).join('')}</table>`:''}
      <div class="foot">شكراً لتعاملكم مع شوجر ستور 💕</div>
    </div>
    ${urls.length?`<div class="card noprint"><div class="mb"><b>📸 صور المنتجات (${urls.length})</b></div><div class="photos" style="flex-wrap:wrap">${urls.map(u=>`<a href="${u}" target="_blank" rel="noopener noreferrer"><img src="${u}" style="width:104px;height:104px"></a>`).join('')}</div></div>`:''}
    <div class="invbtns">
      <button class="btn" id="wa">📤 ابعت الفاتورة PDF للسيلر</button>
      <div class="row">
        <button class="btn line" id="img">🖼 حفظ صورة</button>
        <button class="btn line" id="pdf">🖨 طباعة / PDF</button>
      </div>
      ${INV_NOTE}
      <a class="btn ghost" href="#/bags/${bagId}/seller" style="text-decoration:none;display:flex">رجوع للتسعير</a>
    </div>
  </div>`;
  const txt=`باج ${b.name} 🌸\n`+pc.rows.map(r=>`• ${r.label}${r.size?' ('+r.size+')':''} × ${r.qty} — ${money(r.line||0)}`).join('\n')+`\n\nإجمالي الباج: ${money(pc.due)}\nاتدفع: ${money(paid)}\nالباقي: ${money(pc.due-paid)}\nشوجر ستور 💕`;
  invShare('svinv','باج-سيلر-'+b.name,seller?seller.phone:null,txt);
}

/* ===== order label ===== */
function labelHtml(o,bag){
  const items=(o.ss_order_items||[]).map(i=>(+i.qty>1?i.qty+'× ':'')+(i.description||'قطعة')+(i.size?' ('+i.size+')':'')).join('، ');
  return `<div class="label">
    <div class="lb-head"><b>شوجر ستور</b><span>#${o.id}</span></div>
    <div class="lb-name">${esc(o.customer_name||'بدون اسم')}</div>
    ${o.customer_phone?`<div class="lb-ph">${esc(o.customer_phone)}</div>`:''}
    ${bag?`<div class="lb-bag">👜 ${esc(bag.name)}</div>`:''}
    <div class="lb-items">${esc(items||'—')}</div>
    <div class="lb-date">${fmtD(o.created_at)} · ${esc(o.status||'')}</div>
  </div>`;
}
async function labelScreen(id){
  shell('ملصق الأوردر','اطبعيه أو صوريه',`<div class="center" style="padding:40px"><span class="spin"></span></div>`,'orders');
  const [oList,bagsL]=await Promise.all([getOrdersAll(),loadBags()]);
  const o=oList.find(x=>+x.id===+id);
  if(!o){document.querySelector('.wrap').innerHTML='<div class="empty">الأوردر مش موجود</div>';return;}
  const bag=o.bag_id?bagById(o.bag_id):null;
  document.querySelector('.wrap').innerHTML=`
    <div class="row noprint">
      <button class="btn ghost sm back" style="flex:none;width:auto">←</button>
      <span class="grow"></span>
      <button class="btn sm" id="lbPrint">🖨 طباعة</button>
    </div>
    ${labelHtml(o,bag)}
    <div class="muted noprint mt" style="font-size:12px">اطبعيها أو خديها سكرين شوت وحطيها على الشنطة.</div>
    <a class="btn ghost noprint" href="#/order/${o.id}" style="text-decoration:none;display:flex">رجوع للأوردر</a>`;
  document.querySelector('.back').onclick=()=>detailScreen(id);
  document.getElementById('lbPrint').onclick=()=>window.print();
}
async function bagLabelsScreen(id){
  shell('ملصقات الباج','كل أوردرات الباج',`<div class="center" style="padding:40px"><span class="spin"></span></div>`,'orders');
  const [ordersAll,bagsL,bagsAllL]=await Promise.all([getOrders(),loadBags(),loadBagsAll()]);
  const b=(bagsAllL||[]).find(x=>+x.id===+id);
  if(!b){document.querySelector('.wrap').innerHTML='<div class="empty">الباج مش موجود</div>';return;}
  const list=ordersAll.filter(o=>inBag(o,id)).sort((a,c)=>String(a.customer_name||'').localeCompare(String(c.customer_name||''),'ar'));
  document.querySelector('.wrap').innerHTML=`
    <div class="row noprint">
      <button class="btn ghost sm back" style="flex:none;width:auto">←</button>
      <span class="grow"></span>
      <button class="btn sm" id="lbsPrint">🖨 طباعة الكل</button>
    </div>
    ${list.length?list.map(o=>labelHtml(o,b)).join(''):'<div class="empty">مفيش أوردرات في الباج</div>'}`;
  document.querySelector('.back').onclick=()=>bagDetail(id);
  const pb=document.getElementById('lbsPrint');if(pb)pb.onclick=()=>window.print();
}

/* ===== customer record ===== */
function custKey(o){return o.customer_phone?('p'+String(o.customer_phone).replace(/\D/g,'')):('n'+normAr(o.customer_name));}
async function customerScreen(key){
  shell('سجل العميلة','كل أوردراتها وحسابها',ssSkeleton(4),'orders');
  const orders=await getOrdersAll();
  const mine=orders.filter(o=>custKey(o)===key).sort((a,c)=>String(c.created_at).localeCompare(String(a.created_at)));
  if(!mine.length){document.querySelector('.wrap').innerHTML='<div class="empty">مفيش أوردرات للعميلة دي</div>';return;}
  const name=mine[0].customer_name||'بدون اسم', phone=mine[0].customer_phone||'';
  const tot=mine.reduce((a,o)=>{const t=orderTotals(o);a.total+=t.total;a.paid+=t.paid;a.rem+=Math.max(0,t.rem);a.items+=(o.ss_order_items||[]).length;return a;},{total:0,paid:0,rem:0,items:0});
  const last=mine[0].created_at;
  const isDone=o=>{const sp=orderSplit(o);return sp.q>0&&sp.rem===0;};
  const pend=mine.filter(o=>!isDone(o));
  const archN=mine.length-pend.length;
  document.querySelector('.wrap').innerHTML=`
    <div class="card ${tot.rem>0?'tint-red':'tint-green'}">
      <div class="h"><b class="big">${esc(name)}</b></div>
      ${phone?`<div class="muted" style="direction:ltr;text-align:right">${esc(phone)}</div>`:''}
      <div class="muted">آخر أوردر: ${fmtD(last)} · ${mine.length} أوردر</div>
      ${phone?`<div class="row mt noprint">
        <a class="btn ghost sm" style="text-decoration:none;flex:1" target="_blank" rel="noopener noreferrer" href="${waLink(phone,`أهلًا ${name} يا قمر 🌸\nمعاكي شوجر ستور 💕`)}">💬 واتساب</a>
        <a class="btn ghost sm" style="text-decoration:none;flex:1" target="_blank" rel="noopener noreferrer" href="${esc(telHref(phone))}">📞 اتصال</a>
      </div>`:''}
    </div>
    <div class="stats">
      <div class="stat"><b>${money(tot.total)}</b><span>إجمالي مشترياتها</span></div>
      <div class="stat"><b style="color:var(--green)">${money(tot.paid)}</b><span>اتحصل</span></div>
      <div class="stat"><b style="color:${tot.rem>0?'var(--red)':'var(--green)'}">${money(tot.rem)}</b><span>الباقي عليها</span></div>
    </div>
    ${splitStrip(mine.reduce((a,o)=>{const sp=orderSplit(o);a.q+=sp.q;a.arr+=sp.arr;a.rem+=sp.rem;return a;},{q:0,arr:0,rem:0}),'منتجاتها')}
    <a class="btn" href="#/customer/${encodeURIComponent(key)}/invoices" style="text-decoration:none;color:#fff">🧾 الفواتير (${mine.length})</a>
    <div class="card">
      <div class="mb"><b>📦 أوردراتها (${pend.length})</b>${archN?` <span class="muted" style="font-size:12px">· ${archN} أوردر متأرشف جوه «الفواتير»</span>`:''}</div>
      ${pend.length?'':`<div class="muted" style="font-size:12.5px">كل أوردراتها خلصت واتأرشفت جوه «الفواتير» — افتحيها من الزرار اللي فوق</div>`}
      ${pend.map(o=>{const t=orderTotals(o);const its=(o.ss_order_items||[]).map(i=>(+i.qty>1?i.qty+'× ':'')+(i.description||'قطعة')).join('، ');return `
        <a href="#/order/${o.id}" style="text-decoration:none;color:inherit"><div class="led" style="align-items:flex-start">
          <span style="flex:1"><b>#${o.id}</b> <span class="muted">${fmtD(o.created_at)}</span><br><span class="muted" style="font-size:12.5px">${esc(its||'')}</span></span>
          <span class="st ${STC[o.status]||''}">${esc(o.status)}</span>
          <span style="text-align:left;flex:none"><b>${money(t.total)}</b>${t.rem>0?`<br><span class="muted" style="color:var(--red);font-size:12px">باقي ${money(t.rem)}</span>`:''}</span>
        </div></a>`;}).join('')}
    </div>
    <a class="btn ghost" href="#/orders" style="text-decoration:none;display:flex">رجوع للأوردرات</a>`;
}

/* ===== quick search ===== */
async function searchScreen(){
  shell('بحث سريع','بالاسم أو التليفون أو رقم الأوردر',`
    <div class="field"><input id="sq" placeholder="اكتب اسم العميلة أو رقم التليفون أو رقم الأوردر..." autocomplete="off"></div>
    <div id="sres"></div>`,'home');
  const [orders,trs,bagsL,sellersL]=await Promise.all([getOrdersAll(),getTraders(),loadBags(),loadSellers()]);
  const box=document.getElementById('sres');
  const q0=document.getElementById('sq');
  const draw=()=>{
    const q=normAr(q0.value);
    if(!q){box.innerHTML='<div class="empty"><span class="ic">🔍</span>اكتب حاجة وهتلاقيها على طول</div>';return;}
    const digits=q.replace(/\D/g,'');
    const oHits=orders.filter(o=>normAr(o.customer_name).includes(q)||(digits&&String(o.customer_phone||'').replace(/\D/g,'').includes(digits))||String(o.id)===q||normAr((o.ss_order_items||[]).map(i=>i.description).join(' ')).includes(q));
    const bHits=bagsL.filter(b=>normAr(b.name).includes(q));
    const tHits=trs.filter(t=>normAr(t.name).includes(q)||(digits&&String(t.phone||'').replace(/\D/g,'').includes(digits)));
    const sHits=sellersL.filter(x=>normAr(x.name).includes(q)||(digits&&String(x.phone||'').replace(/\D/g,'').includes(digits)));
    let html='';
    if(oHits.length)html+=`<div class="card"><div class="mb"><b>📦 أوردرات (${oHits.length})</b></div>${oHits.slice(0,20).map(o=>{const t=orderTotals(o);return `<a href="#/order/${o.id}" style="text-decoration:none;color:inherit"><div class="led"><span style="flex:1"><b>${esc(o.customer_name||'بدون اسم')}</b> <span class="muted">#${o.id}${o.customer_phone?' · '+esc(o.customer_phone):''}</span></span><span class="st">${esc(o.status)}</span>${t.rem>0?`<span class="muted" style="color:var(--red)">${money(t.rem)}</span>`:''}</div></a>`;}).join('')}</div>`;
    if(bHits.length)html+=`<div class="card"><div class="mb"><b>👜 باجات (${bHits.length})</b></div>${bHits.map(b=>`<a href="#/bags/${b.id}" style="text-decoration:none;color:inherit"><div class="led"><span style="flex:1">${esc(b.name)}</span><span class="st">${esc(b.status)}</span></div></a>`).join('')}</div>`;
    if(tHits.length)html+=`<div class="card"><div class="mb"><b>🏪 تجار الجملة (${tHits.length})</b></div>${tHits.map(t=>`<a href="#/traders/${t.id}" style="text-decoration:none;color:inherit"><div class="led"><span style="flex:1">${esc(t.name)}</span><span class="muted">${esc(t.phone||'')}</span></div></a>`).join('')}</div>`;
    if(sHits.length)html+=`<div class="card"><div class="mb"><b>💼 سيلرز (${sHits.length})</b></div>${sHits.map(x=>`<a href="#/sellers/${x.id}" style="text-decoration:none;color:inherit"><div class="led"><span style="flex:1">${esc(x.name)}</span><span class="muted">${esc(x.phone||'')}</span></div></a>`).join('')}</div>`;
    box.innerHTML=html||'<div class="empty"><span class="ic">🤷‍♀️</span>مفيش نتايج للبحث ده</div>';
  };
  q0.oninput=()=>{clearTimeout(q0._t);q0._t=setTimeout(draw,180);};
  draw();
  q0.focus();
}

/* ===== price calculator ===== */
function calcScreen(){
  const saved=JSON.parse(localStorage.getItem('ss_calc')||'{}');
  shell('حاسبة السعر','من الريال للمصري بضغطة',`
    <div class="card">
      <div class="mb"><b>🧮 حاسبة سعر القطعة</b></div>
      <div class="row">
        <div class="field" style="margin:0"><label style="font-size:11.5px">سعر شي إن (ريال)</label><input id="cPrice" inputmode="decimal" placeholder="مثال: 45" value="${saved.p??''}"></div>
        <div class="field" style="margin:0"><label style="font-size:11.5px">سعر الصرف</label><input id="cRate" inputmode="decimal" placeholder="مثال: 12.90" value="${saved.r??''}"></div>
      </div>
      <div class="row">
        <div class="field" style="margin:0;flex:1"><label style="font-size:11.5px">المكسب %</label><input id="cMargin" inputmode="decimal" placeholder="مثال: 35" value="${saved.m??''}"></div>
      </div>
    </div>
    <div class="stats" id="cOut" style="display:none">
      <div class="stat"><b id="cCost">—</b><span>تكلفة القطعة بالمصري</span></div>
      <div class="stat"><b style="color:var(--pink)" id="cSell">—</b><span>سعر البيع المقترح</span></div>
      <div class="stat"><b style="color:var(--green)" id="cGain">—</b><span>مكسبك من القطعة</span></div>
    </div>
    <div class="card">
      <div class="muted" style="font-size:12.5px" id="cNote">تكلفة القطعة بالمصري = سعر شي إن × سعر الصرف، قبل المكسب. الشحن بيتحدد وقت الاستلام على حسب اتفاقك مع العميلة، فمش داخل في الحسبة هنا.</div>
    </div>
    <a class="btn ghost" href="#/orders" style="text-decoration:none;display:flex">رجوع للأوردرات</a>`,'orders');
  const upd=()=>{
    const p=+document.getElementById('cPrice').value||0;
    const r=+document.getElementById('cRate').value||0;
    const m=+document.getElementById('cMargin').value||0;
    localStorage.setItem('ss_calc',JSON.stringify({p:p||'',r:r||'',m:m||''}));
    const out=document.getElementById('cOut');
    if(!(p>0&&r>0)){out.style.display='none';return;}
    const cost=p*r, sell=cost*(1+m/100), gain=sell-cost;
    out.style.display='';
    document.getElementById('cCost').textContent=money(cost);
    document.getElementById('cSell').textContent=money(sell);
    document.getElementById('cGain').textContent=money(gain);
    document.getElementById('cNote').textContent=`${fmt(p)} ريال × ${fmt(r)} = ${money(cost)} تكلفة القطعة بالمصري، وعليها مكسب ${fmt(m)}٪ يبقى البيع ${money(sell)} ومكسبك ${money(gain)}.`;
  };
  ['cPrice','cRate','cMargin'].forEach(i=>document.getElementById(i).addEventListener('input',upd));
  upd();
}

/* ===== home / dashboard ===== */
const HVG={
 orders:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M3.5 8.5 12 4l8.5 4.5v7L12 20l-8.5-4.5z"/><path d="M3.5 8.5 12 13l8.5-4.5M12 13v7"/></svg>',
 bags:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
 sellers:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="8" r="3.5"/><path d="M4.8 20c1.4-3.3 4-4.9 7.2-4.9s5.8 1.6 7.2 4.9"/></svg>',
 money:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="2.6" y="6" width="18.8" height="12.5" rx="3"/><path d="M2.6 10.4h18.8"/><circle cx="17" cy="14.8" r="1.25" fill="currentColor" stroke="none"/></svg>',
 reports:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 19V5M4 19h16"/><path d="M8 15v-4M12.5 15V7M17 15v-6"/></svg>',
 flag:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 21V4.5"/><path d="M6 5.2c3.6-1.7 6.4 1.6 12 0v8.6c-5.6 1.6-8.4-1.7-12 0"/></svg>',
 go:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 6l6 6-6 6"/></svg>'
};
function homeAlerts(d){
  const {orders,bagsL,sellersL,led,notesAll,PRICES}=d;
  const all=orders||[];const alerts=[];
  const notesDue=(notesAll||[]).filter(noteDue);
  const owing=all.filter(o=>orderTotals(o).rem>0);
  const unbagged=all.filter(o=>['وصل','اتسلم','ملغي'].indexOf(o.status)<0&&!orderBagIds(o).some(id=>(bagsL||[]).some(b=>+b.id===+id)));
  const bagStatsAll=(bagsL||[]).map(b=>{const x=bagTotals(b,all);return {b,...x};});
  const bagAlerts=bagStatsAll.filter(x=>x.state==='due');
  const overBags=bagStatsAll.filter(x=>x.state==='over');
  const badPricing=(bagsL||[]).map(b=>bagPricing(b.id,all,PRICES,bagTotals(b,all).value)).filter(x=>x.over);
  const lateBags=bagAlerts.filter(x=>x.b.status!=='مفتوح');
  if(lateBags.length)alerts.push({k:'latebags',ic:'🚨',c:'r',txt:`${lateBags.length} باج ${lateBags[0].b.status} وفيه باقي متحصلش (${money(lateBags.reduce((a,x)=>a+x.rem,0))})`,href:'#/bags'});
  const openUnpaid=bagAlerts.filter(x=>x.b.status==='مفتوح');
  if(openUnpaid.length)alerts.push({k:'openbags',ic:'⏳',c:'',txt:`${openUnpaid.length} باج لسه متحصلش بالكامل (${money(openUnpaid.reduce((a,x)=>a+x.rem,0))})`,href:'#/bags'});
  if(overBags.length)alerts.push({k:'overbags',ic:'⬆️',c:'',txt:`${overBags.length} باج المحصل فيه زاد عن قيمته بـ ${money(overBags.reduce((a,x)=>a+x.excess,0))}`,href:'#/bags'});
  if(badPricing.length&&isOwner())alerts.push({k:'bagdiff',ic:'⚠️',c:'',txt:`${badPricing.length} باج فيها فرق بين سطور الباج والمتفق عليه — محتاج مراجعة`,href:'#/bags'});
  if(unbagged.length)alerts.push({k:'unbagged',ic:'📦',c:'a',txt:`${unbagged.length} أوردر مش في باج`,href:'#/bags'});
  if(owing.length)alerts.push({k:'owing',ic:'💰',c:'r',txt:`${owing.length} عميلة عليها باقي (${money(owing.reduce((a,o)=>a+orderTotals(o).rem,0))})`,href:'#/dues'});
  const odCust={};owing.forEach(o=>{const k=custKey(o);if(!odCust[k]||String(o.created_at)<String(odCust[k]))odCust[k]=o.created_at;});
  const overdue=Object.values(odCust).filter(dd=>daysSince(dd)>=(settings.dueDays||7));
  if(overdue.length)alerts.push({k:'overdue',ic:'⏰',c:'r',txt:`${overdue.length} عميلة متأخرة أكتر من ${settings.dueDays||7} أيام`,href:'#/dues'});
  const qToday=cairoDay(new Date());
  const etaDueItems=[];
  (bagsL||[]).forEach(bb=>((bb.items)||[]).forEach(it=>{const st=it.st?it.st:(bb.status==='وصل'?'ok':'in');if(st!=='ok'&&it.stEta&&String(it.stEta)<=qToday)etaDueItems.push({bag:bb,item:it});}));
  if(etaDueItems.length)alerts.unshift({k:'etadue',ic:'⏰',c:'r',txt:`${etaDueItems.length} منتج متوقع يوصل النهاردة أو فات معاده — ${String((etaDueItems[0].item||{}).label||'').slice(0,24)}`,href:'#/bags/'+etaDueItems[0].bag.id});
  if(notesDue.length)alerts.unshift({k:'notesdue',ic:'📝',c:'r',txt:`${notesDue.length} ملاحظة مستنية تتفكر (${notesDue[0].body.slice(0,36)}${notesDue[0].entity_label?' — '+notesDue[0].entity_label:''})`,href:'#/notes'});
  const sellerBal=(sellersL||[]).map(x=>{
    const o=(bagsL||[]).filter(b=>+b.seller_id===+x.id).reduce((a,b)=>a+bagOwed(b,all,PRICES),0);
    const p=(led||[]).filter(r=>r.kind==='paid'&&!paidOutOfAccount(r,d.cpSet)&&ledgerMine([r],x.id).length).reduce((a,r)=>a+(+r.amount_egp||0),0);
    return {name:x.name,bal:o-p};
  }).filter(x=>x.bal>0.5);
  if(sellerBal.length)alerts.push({k:'sellerbal',ic:'💸',c:'r',txt:`${sellerBal.length} سيلر ليه فلوس (${money(sellerBal.reduce((a,x)=>a+x.bal,0))})`,href:'#/sellers'});
  if(!(bagsL||[]).length)alerts.push({k:'nobags',ic:'👜',c:'',txt:'لسه مفيش باجات — اعملي أول باج',href:'#/bags'});
  return alerts;
}
/* ===== تنبيهات: كل مشكلة جديدة تتنبّه مرة واحدة بس (v164) ===== */
async function getAlertState(){
  return dq('alertstate',async()=>{
    try{const {data,error}=await sb.from('ss_alert_state').select('*');if(error)return [];return data||[];}catch(e){return [];}
  },20);
}
function alertStateOf(astate,k){
  const x=(astate||[]).find(y=>y.key===k);
  if(!x)return 'new';
  if(x.status==='closed')return 'new';
  return x.status;
}
async function syncAlertState(alerts){
  try{
    const st=await getAlertState();
    const map={};st.forEach(x=>{map[x.key]=x;});
    const nowIso=new Date().toISOString();
    for(const a of alerts){
      const cur=map[a.k];
      if(!cur){
        await sb.from('ss_alert_state').insert({key:a.k,label:String(a.txt||'').slice(0,180),status:'new',first_at:nowIso});
      }else if(cur.status==='closed'){
        await sb.from('ss_alert_state').update({status:'new',first_at:nowIso,ack_at:null,closed_at:null}).eq('key',a.k);
      }
    }
    const live=new Set(alerts.map(a=>a.k));
    for(const x of st){
      if(!live.has(x.key)&&x.status!=='closed'){
        await sb.from('ss_alert_state').update({status:'closed',closed_at:nowIso}).eq('key',x.key);
      }
    }
    delete DC['alertstate'];
  }catch(e){}
}
async function ackAlert(k){
  try{await sb.from('ss_alert_state').update({status:'ack',ack_at:new Date().toISOString()}).eq('key',k);delete DC['alertstate'];}catch(e){}
}

async function homeScreen(){
  shell('النهاردة',fmtD(new Date()),`<div class="center" style="padding:40px"><span class="spin"></span></div>`,'home');
  const [orders,led,bagsL,sellersL,PRICES,CPS]=await Promise.all([getOrders(),getSupLedger(),loadBags(),loadSellers(),loadBagPrices(),closedPaidSet()]);
  const all=orders||[];
  const m0=cairoDay(new Date()).slice(0,7);
  const mOrders=all.filter(o=>String(cairoDay(new Date(o.created_at))).slice(0,7)===m0);
  const paidM=mOrders.reduce((a,o)=>a+(+orderTotals(o).paid||0),0);
  const custRem=all.reduce((a,o)=>a+Math.max(0,orderTotals(o).rem),0);
  const owingKeys=Object.keys(all.filter(o=>orderTotals(o).rem>0).reduce((m,o)=>{m[custKey(o)]=1;return m;},{}));
  const sellerRows=(sellersL||[]).map(x=>{
    const owed=(bagsL||[]).filter(b=>+b.seller_id===+x.id).reduce((a,b)=>a+bagOwed(b,all,PRICES),0);
    const paid=(led||[]).filter(r=>r.kind==='paid'&&!paidOutOfAccount(r,CPS)&&ledgerMine([r],x.id).length).reduce((a,r)=>a+(+r.amount_egp||0),0);
    return {id:x.id,name:x.name,rem:owed-paid};
  }).filter(x=>x.rem>0.5).sort((a,b)=>b.rem-a.rem);
  const sellerRem=sellerRows.reduce((a,x)=>a+x.rem,0);
  const bagRows=(bagsL||[]).map(b=>({b,...bagTotals(b,all)})).filter(x=>x.rem>0.5).sort((a,b)=>b.rem-a.rem);
  const bagRem=bagRows.reduce((a,x)=>a+x.rem,0);
  const diffBags=(bagsL||[]).map(b=>bagPricing(b.id,all,PRICES,bagTotals(b,all).value)).filter(x=>x.over).length;
  const odCust={};
  all.filter(o=>orderTotals(o).rem>0).forEach(o=>{const k=custKey(o);if(!odCust[k]||String(o.created_at)<String(odCust[k]))odCust[k]=o.created_at;});
  const overdue=Object.values(odCust).filter(dd=>daysSince(dd)>=(settings.dueDays||7)).length;
  const tasks=[];
  if(overdue)tasks.push({c:'r',t:`${overdue} عميلة متأخرة عن ${settings.dueDays||7} يوم`,s:'محتاجين تذكير بالباقي',a:'شوفي',h:'#/dues'});
  if(diffBags)tasks.push({c:'',t:`${diffBags} باج فيهم فرق بين السطور`,s:'محتاجين مراجعة',a:'راجعي',h:'#/bags'});
  if(bagRows[0])tasks.push({c:'',t:`${bagRows[0].b.name} لسه مفتوح`,s:'محتاج متابعة',a:'افتحي',h:'#/bags/'+bagRows[0].b.id});
  if(sellerRows[0])tasks.push({c:'',t:`${sellerRows[0].name} لسه لها فلوس`,s:money(sellerRows[0].rem)+' لسه',a:'سجّلي',h:'#/sellers/'+sellerRows[0].id});
  const shown=tasks.slice(0,3);
  document.querySelector('.wrap').innerHTML=`
  <div class="sx-bar">
    <div><span>اتحصل الشهر ده</span><b class="p">${money(paidM)}</b></div>
    <div><span>لسه عند العميلات</span><b class="${custRem>0?'r':''}">${money(custRem)}</b></div>
    <div><span>لسه للسيلرات</span><b>${money(Math.round(Math.max(0,sellerRem)))}</b></div>
  </div>
  ${shown.length?`<div class="sx-h"><b>محتاج تصرف</b><span class="n">${shown.length}</span></div>
  <div class="sx-card">${shown.map(x=>`<a class="sx-task" href="${x.h}"><span class="d ${x.c}"></span><div class="t"><b>${esc(x.t)}</b><span>${esc(x.s)}</span></div><span class="a">${x.a}</span></a>`).join('')}</div>`
  :`<div class="sx-card" style="padding:14px 16px;font-size:12.5px;color:var(--ink2)">✅ مفيش حاجة مستنية منك دلوقتي</div>`}
  <div class="sx-tiles">
    <a class="sx-tile" href="#/orders"><span>الأوردرات</span><b>${all.length}</b><i>${mOrders.length} الشهر ده</i></a>
    <a class="sx-tile" href="#/bags"><span>الباجات</span><b>${(bagsL||[]).length}</b><i>${(bagsL||[]).length?'مفتوح دلوقتي':'مفيش مفتوح'}</i></a>
    <a class="sx-tile ${owingKeys.length?'warn':''}" href="#/dues"><span>عليها باقي</span><b>${owingKeys.length}</b><i>${money(custRem)}</i></a>
    <a class="sx-tile" href="#/sellers"><span>السيلرات</span><b>${sellerRows.length}</b><i>${sellerRem>0?'لسه '+money(Math.round(sellerRem)):'كله متسدد'}</i></a>
  </div>
  <a class="sx-cta" href="#/new">+ أوردر جديد</a>`;
}
async function home2Screen(){
  shell('الرئيسية','كل حاجة في نظرة واحدة',`<div class="center" style="padding:40px"><span class="spin"></span></div>`,'home');
  const [orders,led,bagsL,sellersL,notesAll,PRICES,trs,tled,qk]=await Promise.all([getOrders(),getSupLedger(),loadBags(),loadSellers(),getNotes(),loadBagPrices(),getTraders(),getTraderLedger(),getQuickItems()]);
  const all=orders||[];
  const m0=cairoDay(new Date()).slice(0,7);
  const mOrders=all.filter(o=>String(cairoDay(new Date(o.created_at))).slice(0,7)===m0);
  const tot=mOrders.reduce((a,o)=>{const t=orderTotals(o);a.total+=t.total;a.paid+=t.paid;a.rem+=Math.max(0,t.rem);return a;},{total:0,paid:0,rem:0});
  const allTot=all.reduce((a,o)=>{const t=orderTotals(o);a.total+=t.total;a.paid+=t.paid;return a;},{total:0,paid:0});
  const alerts=homeAlerts({orders:all,bagsL,sellersL,led,notesAll,PRICES});
  const astate2=await getAlertState();
  const newAlerts=alerts.filter(a=>alertStateOf(astate2,a.k)==='new');
  /* باجات */
  const bagStats=(bagsL||[]).map(b=>({b,...bagTotals(b,all)}));
  const bagValue=bagStats.reduce((a,x)=>a+(+x.value||0),0);
  const bagRem=bagStats.reduce((a,x)=>a+Math.max(0,+x.rem||0),0);
  const openBags=bagStats.filter(x=>x.b.status!=='وصل').sort((a,c)=>String(c.b.created_at||'').localeCompare(String(a.b.created_at||'')));
  const bagList=[...bagStats].sort((a,c)=>{const oa=a.b.status==='وصل'?1:0,oc=c.b.status==='وصل'?1:0;if(oa!==oc)return oa-oc;return String(c.b.created_at||'').localeCompare(String(a.b.created_at||''));});
  /* سيلرات */
  const CPSET2=await closedPaidSet();
  const sellerRows=(sellersL||[]).map(x=>{
    const owed=(bagsL||[]).filter(b=>+b.seller_id===+x.id).reduce((a,b)=>a+bagOwed(b,all,PRICES),0);
    const paid=(led||[]).filter(r=>r.kind==='paid'&&!paidOutOfAccount(r,CPSET2)&&ledgerMine([r],x.id).length).reduce((a,r)=>a+(+r.amount_egp||0),0);
    return {id:x.id,name:x.name,owed,paid,rem:owed-paid};
  }).sort((a,b)=>b.rem-a.rem);
  const sellerOwe=sellerRows.filter(x=>x.rem>0.5);
  const sellerRem=sellerRows.reduce((a,x)=>a+Math.max(0,x.rem),0);
  /* تجار الجملة */
  const trAgg={};(tled||[]).forEach(r=>{const k=r.trader_id;trAgg[k]=trAgg[k]||{took:0,paid:0};if(r.kind!=='sale')trAgg[k].paid+=+r.amount_egp||0;});
  trdFlatItems(tled||[]).forEach(x=>{if(trdItemDelivered(x.it))trAgg[x.row.trader_id].took+=trdLine(x.it);});
  const traderRows=(trs||[]).map(t=>{const a=trAgg[t.id]||{took:0,paid:0};return {id:t.id,name:t.name,took:a.took,paid:a.paid,rem:a.took-a.paid};}).sort((a,b)=>b.rem-a.rem);
  const traderRem=traderRows.reduce((a,x)=>a+Math.max(0,x.rem),0);
  const traderOwe=traderRows.filter(x=>x.rem>0.5);
  /* عملاء */
  const byCust={};
  all.filter(o=>orderTotals(o).rem>0).forEach(o=>{const k=custKey(o),t=orderTotals(o);if(!byCust[k])byCust[k]={k,name:o.customer_name||'بدون اسم',phone:o.customer_phone||'',rem:0,n:0};byCust[k].rem+=t.rem;byCust[k].n++;});
  const custRows=Object.values(byCust).sort((a,b)=>b.rem-a.rem);
  const custTotal=custRows.reduce((a,x)=>a+x.rem,0);
  /* منتجات فوري */
  const qkRows=qk||[];
  const qkAvail=qkRows.filter(x=>x.status!=='اتباع'&&x.status!=='اتحجز').length;
  const qkHold=qkRows.filter(x=>x.status==='اتحجز').length;
  const qkSold=qkRows.filter(x=>x.status==='اتباع').length;
  const acc=(ic,cls,title,sub,badge,body,open)=>`<div class="acc${open?' on':''}">
      <div class="acc-h" data-toggle="1">
        <div class="aic ${cls}">${ic}</div>
        <div class="at"><b>${title}</b><span>${sub}</span></div>
        ${badge!=null?`<span class="an">${badge}</span>`:''}
        <span class="ar">▾</span>
      </div>
      <div class="acc-b">${body}</div>
    </div>`;
  const row=(href,name,sub,val,cls)=>`<a class="rowc" href="${href}"><div class="rt"><b>${esc(name)}</b><span>${esc(sub)}</span></div><div class="rv ${cls||''}">${val}</div></a>`;
  document.querySelector('.wrap').innerHTML=`
  <div class="h2">
    <div class="hstrip">
      <div class="s p"><span class="lbl">مبيعات الشهر</span><b>${money(tot.total)}</b></div>
      <div class="s g"><span class="lbl">اتحصل</span><b>${money(tot.paid)}</b></div>
      <div class="s r"><span class="lbl">الباقي على العميلات</span><b>${money(tot.rem)}</b></div>
    </div>
    <div class="hsub">إجمالي كل الأوردرات: ${money(allTot.total)}</div>
    <a class="halert" href="#/alerts">
      <div class="h"><div class="ic">${HVG.flag}</div><div class="t"><b>محتاج تصرف</b><span>${newAlerts.length?newAlerts.length+' جديد مستني قرارك':'كله تمام'}</span></div></div>
      ${newAlerts.length?`<div class="pills">${newAlerts.slice(0,2).map(a=>`<span class="hpill ${a.c||''}">${esc(a.ic+' '+a.txt).slice(0,40)}</span>`).join('')}</div>`:''}
    </a>
    <div class="accs">
    ${acc('👜','p','الباجات',`${openBags.length} شغالة · ${bagStats.length-openBags.length} خلصت · متبقي تحصيل ${money(bagRem)}`,bagStats.length,
      `<div class="mini">
        <div class="m"><span>قيمة الباجات</span><b>${money(bagValue)}</b></div>
        <div class="m r"><span>متبقي تحصيل</span><b>${money(bagRem)}</b></div>
        <div class="m"><span>شغالة</span><b>${openBags.length}</b></div>
      </div>
      ${bagList.slice(0,4).map(x=>row('#/bags/'+x.b.id,x.b.name,(x.b.status||'')+' · قيمة '+money(x.value),x.rem>0.5?money(x.rem):'✅',x.rem>0.5?'r':'g')).join('')}
      <a class="more" href="#/bags">كل الباجات ‹</a>`,true)}
    ${acc('💼','a','حسابات السيلرات',sellerOwe.length?`${sellerOwe.length} سيلر ليهم فلوس`:'كله متسدد',sellerOwe.length||null,
      `<div class="mini">
        <div class="m"><span>مستحق السيلرات</span><b>${money(sellerRows.reduce((a,x)=>a+x.owed,0))}</b></div>
        <div class="m"><span>اتدفع</span><b>${money(sellerRows.reduce((a,x)=>a+x.paid,0))}</b></div>
        <div class="m r"><span>الباقي</span><b>${money(sellerRem)}</b></div>
      </div>
      ${(sellerOwe.length?sellerOwe:sellerRows).slice(0,4).map(x=>row('#/sellers/'+x.id,x.name,'مستحق '+money(x.owed)+' · اتدفع '+money(x.paid),money(x.rem),x.rem>0.5?'r':'g')).join('')||'<div class="muted" style="padding:8px 2px;font-size:12px">مفيش سيلرات لسه</div>'}
      <a class="more" href="#/sellers">كل السيلرات ‹</a>`,false)}
    ${acc('🏬','v','تجار الجملة',traderOwe.length?`${traderOwe.length} تاجر عليه باقي`:'مفيش باقي عند التجار',traderRows.length||null,
      `<div class="mini">
        <div class="m"><span>وصل</span><b>${money(traderRows.reduce((a,x)=>a+x.took,0))}</b></div>
        <div class="m g"><span>اتدفع</span><b>${money(traderRows.reduce((a,x)=>a+x.paid,0))}</b></div>
        <div class="m r"><span>الباقي عندهم</span><b>${money(traderRem)}</b></div>
      </div>
      ${(traderOwe.length?traderOwe:traderRows).slice(0,4).map(x=>row('#/traders/'+x.id,x.name,'وصل '+money(x.took)+' · اتدفع '+money(x.paid),money(x.rem),x.rem>0.5?'r':'g')).join('')||'<div class="muted" style="padding:8px 2px;font-size:12px">مفيش تجار لسه</div>'}
      <a class="more" href="#/traders">كل التجار ‹</a>`,false)}
    ${acc('🛍','v','منتجات فوري',qkRows.length?(qkAvail+' متاح · '+qkHold+' محجوز · '+qkSold+' اتباع'):'بضاعة قديمة معروضة على الجروب',qkRows.length||null,
      `<div class="mini">
        <div class="m"><span>متاح</span><b>${qkAvail}</b></div>
        <div class="m"><span>محجوز</span><b>${qkHold}</b></div>
        <div class="m g"><span>اتباع</span><b>${qkSold}</b></div>
      </div>
      ${qkRows.slice(0,4).map(x=>row('#/quick',x.name||'منتج',(x.buyer_name?x.buyer_name+(x.buyer_phone?' · '+x.buyer_phone:''):'مفيش حد لسه')+(x.price_egp?' · '+money(x.price_egp):''),x.status||'',x.status==='اتباع'?'g':'r')).join('')||'<div class="muted" style="padding:8px 2px;font-size:12px">مفيش منتجات لسه</div>'}
      <a class="more" href="#/quick">كل منتجات فوري ‹</a>`,false)}
    ${acc('👥','g','العملاء','مين عليها باقي ومين متأخر',custRows.length||null,
      `<div class="mini">
        <div class="m"><span>عليها باقي</span><b>${custRows.length}</b></div>
        <div class="m r"><span>إجمالي المتأخرات</span><b>${money(custTotal)}</b></div>
      </div>
      ${custRows.slice(0,4).map(x=>row('#/customer/'+encodeURIComponent(x.k),x.name,(x.phone?x.phone+' · ':'')+x.n+' أوردر',money(x.rem),'r')).join('')||'<div class="muted" style="padding:8px 2px;font-size:12px">مفيش حد عليه باقي ✅</div>'}
      <a class="more" href="#/dues">كل المتأخرات ‹</a>`,false)}
    </div>
    <div class="hquick">
      <a class="btn" href="#/new">➕ أوردر جديد</a>
      <a class="btn ghost" href="#/bags">👜 باج جديد</a>
    </div>
  </div>`;
  document.querySelectorAll('.acc-h[data-toggle]').forEach(h=>{h.onclick=()=>{const a=h.parentElement;a.classList.toggle('on');};});
}

async function alertsScreen(){
  shell('محتاج تصرف','كل اللي مستني منك',ssSkeleton(4),'home');
  const [orders,led,bagsL,sellersL,notesAll,PRICES]=await Promise.all([getOrders(),getSupLedger(),loadBags(),loadSellers(),getNotes(),loadBagPrices()]);
  const alerts=homeAlerts({orders,bagsL,sellersL,led,notesAll,PRICES});
  await syncAlertState(alerts);
  const astate=await getAlertState();
  const fresh=alerts.filter(a=>alertStateOf(astate,a.k)==='new');
  const seen=alerts.filter(a=>alertStateOf(astate,a.k)==='ack');
  const row=(a,isNew)=>`<div class="halert" style="background:var(--card);display:block">
      <a class="h" href="${a.href}" style="text-decoration:none;color:inherit;display:flex;align-items:center;gap:8px">
        <div class="ic" style="background:var(--calm-slate-t);color:var(--calm-slate)">${esc(a.ic)}</div>
        <div class="t" style="flex:1;min-width:0"><b style="font-size:13.5px">${esc(a.txt)}</b><span class="muted" style="font-size:11.5px;display:block">${isNew?'جديد — محتاج قرار منك':'شوفتيه قبل كده — لسه مفتوح'}</span></div>
        <div class="go" style="position:static;color:var(--calm-ink3)">${HVG.go}</div>
      </a>
      ${isNew?`<button class="btn ghost sm noprint" data-qack="${esc(a.k)}" style="margin-top:8px">✅ شوفتها — مش محتاج تنبيه تاني</button>`:''}
    </div>`;
  document.querySelector('.wrap').innerHTML=`
  <div class="h2">
    <div class="card" style="border-color:var(--pink)">
      <div class="mb"><b>🔔 جديد (${fresh.length})</b></div>
      <div class="muted" style="font-size:12.5px">كل مشكلة بتظهر هنا مرة واحدة. أول ما تدوسي «شوفتها» مش هتتنبّه تاني، ولو المشكلة اتظبطت بتتقفل لوحدها ومش بترجع تنبّه.</div>
    </div>
    ${fresh.length?fresh.map(a=>row(a,true)).join(''):'<div class="empty"><span class="ic">✅</span>مفيش جديد — كله تمام</div>'}
    ${seen.length?`<div class="mb mt"><b>👁 شوفتيها ولسه مفتوحة (${seen.length})</b></div>${seen.map(a=>row(a,false)).join('')}`:''}
  </div>`;
  document.querySelectorAll('[data-qack]').forEach(b=>b.onclick=async()=>{
    b.disabled=true;
    await ackAlert(b.dataset.qack);
    toast('تمام — مش هتتنبّه تاني');
    alertsScreen();
  });
}

/* ===== summary ===== */
async function summaryScreen(){
  shell('الملخص','الشغل بالأرقام',ssSkeleton(4),'summary');
  const [orders,pays,led,,tled,PRICESSum]=await Promise.all([getOrders(),getPayments(),getSupLedger(),loadBags(),getTraderLedger(),loadBagPrices()]);
  const sbags=BAGS;
  const today=cairoDay(new Date());
  const modes=[
    {k:'day',t:'النهاردة',start:today},
    {k:'week',t:'آخر ٧ أيام',start:cairoDay(new Date(Date.now()-6*864e5))},
    {k:'month',t:'الشهر ده',start:today.slice(0,7)+'-01'}
  ];
  const totRem=(orders||[]).reduce((a,o)=>a+Math.max(orderTotals(o).rem,0),0);
  const bagTotSum=(sbags||[]).reduce((a,b)=>a+bagOwed(b,orders,PRICESSum),0);
  const owedMan=(led||[]).filter(r=>r.kind==='owed').reduce((a,r)=>a+(+r.amount_egp||0),0);
  const CPSUM=await closedPaidSet();
  const paidAll=(led||[]).filter(r=>r.kind==='paid'&&!paidOutOfAccount(r,CPSUM)).reduce((a,r)=>a+(+r.amount_egp||0),0);
  const toSup=owedMan+bagTotSum-paidAll;
  const trRem=(tled||[]).reduce((a,r)=>a+(r.kind==='sale'?1:-1)*(+r.amount_egp||0),0);
  const render=mode=>{
    const inO=(orders||[]).filter(o=>cairoDay(new Date(o.created_at))>=mode.start);
    const inP=(pays||[]).filter(p=>!isCancelled(p)&&cairoDay(new Date(p.created_at))>=mode.start);
    const inT=(tled||[]).filter(r=>cairoDay(new Date(r.created_at))>=mode.start);
    const collected=inP.reduce((a,p)=>a+(+p.amount||0),0);
    const profit=inO.reduce((a,o)=>a+orderTotals(o).profit,0);
    const sales=inO.reduce((a,o)=>a+orderTotals(o).items,0);
    const tSales=inT.filter(r=>r.kind==='sale').reduce((a,r)=>a+(+r.amount_egp||0),0);
    const tPaid=inT.filter(r=>r.kind==='payment').reduce((a,r)=>a+(+r.amount_egp||0),0);
    document.getElementById('sumBody').innerHTML=`
      <div class="mb mt"><b>🛍 القطاعي (العملاء)</b></div>
      <div class="stats">
        <div class="stat"><b>${inO.length}</b><span>أوردرات دخلت</span></div>
        <div class="stat"><b>${money(sales)}</b><span>قيمة القطع</span></div>
        <div class="stat"><b style="color:var(--green)">${money(collected)}</b><span>فلوس اتحصلت</span></div>
      </div>
      <div class="stats">
        <div class="stat"><b style="color:${profit>=0?'var(--green)':'var(--red)'}">${money(profit)}</b><span>ربح الفترة</span></div>
        <div class="stat"><b style="color:var(--red)">${money(totRem)}</b><span>لسه بره عند العملا</span></div>
      </div>
      <div class="mb mt"><b>🧑‍🤝‍🧑 الجملة (التجار)</b></div>
      <div class="stats">
        <div class="stat"><b>${money(tSales)}</b><span>بضاعة اتاخدت</span></div>
        <div class="stat"><b style="color:var(--green)">${money(tPaid)}</b><span>اتحصل منهم</span></div>
        <div class="stat"><b style="color:${trRem>0?'var(--red)':'var(--green)'}">${money(trRem)}</b><span>لسه عليهم</span></div>
      </div>
      <div class="mb mt"><b>💼 السيلر</b></div>
      <div class="stats">
        <div class="stat"><b style="color:${toSup>0?'var(--red)':'var(--green)'}">${money(toSup)}</b><span>الباقي للسيلر</span></div>
      </div>`;
  };
  document.querySelector('.wrap').innerHTML=`
    <div class="seg" id="mSeg">${modes.map((m,i)=>`<button data-i="${i}" class="${i===0?'on':''}">${m.t}</button>`).join('')}</div>
    <div id="sumBody" class="mt"></div>`;
  render(modes[0]);
  document.querySelectorAll('#mSeg button').forEach(b=>b.onclick=()=>{
    document.querySelectorAll('#mSeg button').forEach(x=>x.classList.toggle('on',x===b));
    render(modes[+b.dataset.i]);
  });
}

/* ===== dues (المتأخرات) ===== */
async function duesScreen(){
  shell('المتأخرات','مين عليها باقي',ssSkeleton(4),'home');
  const orders=await getOrders();
  const owing=orders.filter(o=>orderTotals(o).rem>0);
  const byCust={};
  owing.forEach(o=>{
    const k=custKey(o),t=orderTotals(o);
    if(!byCust[k])byCust[k]={name:o.customer_name||'بدون اسم',phone:o.customer_phone||'',rem:0,orders:[],oldest:o.created_at};
    byCust[k].rem+=t.rem;byCust[k].orders.push(o);
    if(String(o.created_at)<String(byCust[k].oldest))byCust[k].oldest=o.created_at;
  });
  const list=Object.entries(byCust).map(([k,v])=>({k,...v})).sort((a,b)=>b.rem-a.rem);
  const total=list.reduce((a,x)=>a+x.rem,0);
  document.querySelector('.wrap').innerHTML=`
    <div class="stats">
      <div class="stat"><b>${list.length}</b><span>عميلة عليها باقي</span></div>
      <div class="stat"><b style="color:var(--red)">${money(total)}</b><span>إجمالي المتأخرات</span></div>
    </div>
    ${viewToggle('customers')}
    <div id="duesList" class="${getView('customers')==='grid'?'grid2':''}">
    ${list.length?list.map(x=>`
      <div class="card tint-red">
        <div class="h"><a href="#/customer/${encodeURIComponent(x.k)}" style="flex:1;text-decoration:none;color:inherit"><b>${esc(x.name)}</b></a><b style="color:var(--red)">${money(x.rem)}</b></div>
        <div class="muted">${x.phone?'<span style="white-space:nowrap">'+esc(x.phone)+waBtn(x.phone)+'</span> · ':''}${x.orders.length} أوردر · أقدم أوردر ${fmtD(x.oldest)}</div>
        ${daysSince(x.oldest)>=(settings.dueDays||7)?`<div class="mt"><span style="background:var(--red-soft);color:var(--red);font-weight:800;font-size:12px;padding:3px 10px;border-radius:99px">⏰ متأخر ${daysSince(x.oldest)} يوم</span></div>`:''}
        <div class="muted mt">${x.orders.map(o=>`#${o.id} (${money(orderTotals(o).rem)})`).join(' · ')}</div>
        ${x.phone?`<a class="btn sm mt" style="text-decoration:none;color:#fff" target="_blank" rel="noopener noreferrer" href="${waLink(x.phone,`أهلًا ${x.name} يا قمر 🌸\nمعاكي شوجر ستور 💕\nفاكرة طلباتك: الباقي عليكي ${money(x.rem)}\nلو تحبي تسددي دلوقتي أنا موجودة، وشكرًا ليكي 🌷`)}">💬 فاكريها بالباقي على واتساب</a>`:''}
      </div>`).join(''):'<div class="empty"><span class="ic">✅</span>مفيش متأخرات — كله متحصل</div>'}
    </div>`;
  bindViewToggle('customers',duesScreen);
}

/* ===== export / backup ===== */
function dlFile(name,content,type){
  const blob=new Blob([content],{type});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download=name;
  document.body.appendChild(a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1500);
}
function ordersCsv(orders){
  const head=['رقم الأوردر','التاريخ','اسم العميلة','التليفون','الحالة','القطع','الشحن','الإجمالي','العربون','الباقي','الباج','ملاحظات'];
  const rows=orders.map(o=>{
    const t=orderTotals(o);
    const its=(o.ss_order_items||[]).map(i=>(+i.qty>1?i.qty+'× ':'')+(i.description||'قطعة')).join(' + ');
    const b=o.bag_id&&bagById(o.bag_id)?bagById(o.bag_id).name:'';
    return [o.id,fmtD(o.created_at),o.customer_name||'',o.customer_phone||'',o.status||'',its,(+o.delivery_fee||0),t.total,t.paid,Math.max(0,t.rem),b,o.notes||''];
  });
  const q=v=>{let x=String(v==null?'':v);if(/^[=+\-@\t\r]/.test(x))x="'"+x;return '"'+x.replace(/"/g,'""')+'"';};
  return '\ufeff'+[head,...rows].map(r=>r.map(q).join(',')).join('\r\n');
}
async function exportOrders(){
  const orders=await getOrdersAll();
  dlFile(`sugar-orders-${cairoDay(new Date())}.csv`,ordersCsv(orders),'text/csv;charset=utf-8');
  toast('ملف الإكسل اتنزل ✅');
}
async function exportBackup(){
  const [ordersAll,pays,led,bagsL,sellersL,trs,tled]=await Promise.all([getOrdersAll(),getPayments(),getSupLedgerAll(),loadBagsAll(),loadSellers(),getTraders(),getTraderLedgerAll()]);
  const data={exported_at:new Date().toISOString(),orders:ordersAll,payments:pays,bags:bagsL,sellers:sellersL,supplier_ledger:led,traders:trs,trader_ledger:tled};
  dlFile(`sugar-backup-${cairoDay(new Date())}.json`,JSON.stringify(data,null,1),'application/json');
  toast('النسخة الاحتياطية اتنزلت ✅');
}

/* ===== notes ===== */
async function getNotes(){
  const {data,error}=await sb.from('ss_notes').select('*').order('done',{ascending:true}).order('created_at',{ascending:false});
  if(error)return [];
  return data||[];
}
const noteDue=n=>!n.done&&n.remind_at&&new Date(n.remind_at).getTime()<=Date.now();
const noteSoon=n=>!n.done&&n.remind_at&&new Date(n.remind_at).getTime()>Date.now();
function fmtRemind(x){
  if(!x)return '';
  const d=new Date(x);
  return d.toLocaleString('ar-EG',{day:'numeric',month:'long',hour:'numeric',minute:'2-digit'});
}
function fmtAgo(x){
  if(!x)return '';
  const m=Math.floor((Date.now()-new Date(x).getTime())/60000);
  if(m<1)return 'دلوقتي';
  if(m<60)return 'من '+m+' دقيقة';
  const h=Math.floor(m/60);
  if(h<24)return 'من '+h+' ساعة';
  return 'من '+Math.floor(h/24)+' يوم';
}
function notesFor(list,kind,key){return (list||[]).filter(n=>(n.entity_kind||'general')===kind&&String(n.entity_key||'')===String(key));}
function notesCardMarkup(kind,key,label,notes){
  const mine=notesFor(notes,kind,key);
  const open=mine.filter(n=>!n.done), closed=mine.filter(n=>n.done);
  return `<div class="card noprint" id="ntCard">
    <div class="mb"><b>📝 ملاحظات${label?' عن '+esc(label):''}</b></div>
    <div class="field"><textarea id="ntBody" rows="2" placeholder="اكتب ملاحظة..."></textarea></div>
    <div class="row">
      <div class="field" style="margin:0"><label style="font-size:11.5px">تذكير في يوم</label>${dtBox('ntDate','','من غير تذكير')}</div>
      <div class="field" style="margin:0"><label style="font-size:11.5px">الساعة</label><input type="time" id="ntTime"></div>
    </div>
    <button class="btn mt" id="ntAdd">➕ احفظي الملاحظة</button>
    ${open.length?open.map(n=>`<div class="led" style="align-items:flex-start"><span style="flex:1;font-weight:700">${esc(n.body)}${n.remind_at?`<br><span class="muted" style="font-size:12px;font-weight:400">${noteDue(n)?'⏰ كان المفروض '+fmtAgo(n.remind_at):'🕒 '+fmtRemind(n.remind_at)}</span>`:''}</span><button class="btn green sm" data-ndone="${n.id}" style="flex:none;width:auto">✅</button><button class="btn ghost sm" data-ndel="${n.id}" style="flex:none;width:auto">🗑</button></div>`).join(''):'<div class="muted mt">مفيش ملاحظات</div>'}
    ${closed.length?`<div class="muted mt" style="font-size:12px">خلصت: ${closed.map(n=>esc(n.body)).join(' · ')}</div>`:''}
  </div>`;
}
async function mountNotes(kind,key,label,reload){
  const wrap=document.querySelector('.wrap');
  if(!wrap||!key)return;
  const notes=await getNotes();
  wrap.insertAdjacentHTML('beforeend',notesCardMarkup(kind,key,label,notes));
  const add=document.getElementById('ntAdd');
  if(!add)return;
  add.onclick=async()=>{
    const txt=(document.getElementById('ntBody').value||'').trim();
    if(!txt){toast('اكتبي الملاحظة الأول');return;}
    const d=document.getElementById('ntDate').value,t=document.getElementById('ntTime').value||'09:00';
    const remind=d?new Date(d+'T'+t+':00').toISOString():null;
    add.disabled=true;add.innerHTML='<span class="spin"></span>';
    const {error}=await sb.from('ss_notes').insert({body:txt,remind_at:remind,entity_kind:kind,entity_key:String(key),entity_label:label||null,created_by:me?me.name:null});
    if(error){toast('حصلت مشكلة، حاولي تاني');add.disabled=false;add.textContent='➕ احفظي الملاحظة';return;}
    dqBust();toast('اتحفظت ✅');reload();
  };
  document.querySelectorAll('[data-ndone]').forEach(b=>b.onclick=async()=>{
    b.disabled=true;
    await sb.from('ss_notes').update({done:true,done_at:new Date().toISOString()}).eq('id',+b.dataset.ndone);
    dqBust();reload();
  });
  document.querySelectorAll('[data-ndel]').forEach(b=>b.onclick=async()=>{
    if(!confirm('تتشال الملاحظة؟'))return;
    b.disabled=true;
    await sb.from('ss_notes').delete().eq('id',+b.dataset.ndel);
    dqBust();reload();
  });
}
async function mountNotesForRoute(){
  const h=location.hash||'';
  const cu=h.match(/^#\/customer\/(.+)$/);
  if(cu){
    const key=decodeURIComponent(cu[1]);
    const orders=await getOrdersAll();
    const one=orders.find(o=>custKey(o)===key);
    return mountNotes('customer',key,one?(one.customer_name||'بدون اسم'):'العميلة',()=>{route();});
  }
  const sl=h.match(/^#\/sellers\/(\d+)$/);
  if(sl){const s=sellerById(+sl[1]);return mountNotes('seller',sl[1],s?s.name:'السيلر',()=>{route();});}
  const tr=h.match(/^#\/traders\/(\d+)$/);
  if(tr){const p=(await getTraders()).find(x=>+x.id===+tr[1]);return mountNotes('trader',tr[1],p?p.name:'التاجر',()=>{route();});}
}

async function notesScreen(){
  shell('الملاحظات','أي حاجة عايز تفتكرها',ssSkeleton(4),'notes');
  const notes=await getNotes();
  const gen=notes.filter(n=>(n.entity_kind||'general')==='general');
  const due=notes.filter(noteDue).sort((a,b)=>new Date(a.remind_at)-new Date(b.remind_at));
  const soon=gen.filter(noteSoon).sort((a,b)=>new Date(a.remind_at)-new Date(b.remind_at));
  const plain=gen.filter(n=>!n.done&&!n.remind_at);
  const doneL=notes.filter(n=>n.done);
  const item=(n,kind)=>`
    <div class="card" style="${kind==='due'?'border:2px solid var(--red)':''}">
      <div class="h" style="align-items:flex-start">
        <div style="flex:1;font-size:15px;font-weight:800;line-height:1.6;white-space:pre-wrap">${esc(n.body)}</div>
      </div>
      ${n.entity_label?`<div class="muted" style="font-size:12.5px;margin-top:4px">👤 ${esc(n.entity_label)}</div>`:''}
      ${n.remind_at?`<div class="muted" style="font-size:12.5px;margin-top:6px">${kind==='due'?'⏰ كان المفروض '+fmtAgo(n.remind_at):'🕒 '+fmtRemind(n.remind_at)}</div>`:''}
      <div class="row mt">
        <button class="btn green sm" data-done="${n.id}" style="flex:1">✅ خلصت</button>
        <button class="btn ghost sm" data-del="${n.id}" style="flex:none;width:auto">🗑</button>
      </div>
    </div>`;
  document.querySelector('.wrap').innerHTML=`
    <div class="card">
      <div class="mb"><b>📝 ملاحظة جديدة</b></div>
      <div class="field"><textarea id="nBody" rows="2" placeholder="اكتب أي حاجة عايز تفكرني بيها..."></textarea></div>
      <div class="row">
        <div class="field" style="margin:0"><label style="font-size:11.5px">تذكير في يوم</label>${dtBox('nDate','','من غير تذكير')}</div>
        <div class="field" style="margin:0"><label style="font-size:11.5px">الساعة</label><input type="time" id="nTime" value=""></div>
      </div>
      <div class="muted" style="font-size:12px;margin-top:6px">سيب التاريخ فاضي لو مش عايز تذكير بوقت.</div>
      <button class="btn mt" id="nAdd">➕ احفظي الملاحظة</button>
    </div>
    ${due.length?`<div class="mb mt" style="color:var(--red)"><b>⏰ مستنية منك (${due.length})</b></div>${due.map(n=>item(n,'due')).join('')}`:''}
    ${soon.length?`<div class="mb mt"><b>🕒 جاية بعدين (${soon.length})</b></div>${soon.map(n=>item(n,'soon')).join('')}`:''}
    ${plain.length?`<div class="mb mt"><b>📌 من غير معاد (${plain.length})</b></div>${plain.map(n=>item(n,'plain')).join('')}`:''}
    ${doneL.length?`<div class="mb mt"><b>✅ خلصت (${doneL.length})</b></div>${doneL.map(n=>`<div class="card"><div class="h"><div style="flex:1" class="muted">${esc(n.body)}</div><button class="btn ghost sm" data-del="${n.id}" style="flex:none;width:auto">🗑</button></div></div>`).join('')}`:''}
    ${(!due.length&&!soon.length&&!plain.length&&!doneL.length)?'<div class="empty"><span class="ic">📝</span>مفيش ملاحظات لسه</div>':''}`;
  const bodyEl=document.getElementById('nBody');
  document.getElementById('nAdd').onclick=async()=>{
    const txt=(bodyEl.value||'').trim();
    if(!txt){toast('اكتبي الملاحظة الأول');bodyEl.focus();return;}
    const d=document.getElementById('nDate').value,t=document.getElementById('nTime').value||'09:00';
    let remind=null;
    if(d)remind=new Date(d+'T'+t+':00').toISOString();
    const btn=document.getElementById('nAdd');
    btn.disabled=true;btn.innerHTML='<span class="spin"></span>';
    const {error}=await sb.from('ss_notes').insert({body:txt,remind_at:remind,entity_kind:'general',created_by:me?me.name:null});
    if(error){toast('حصلت مشكلة، حاولي تاني');btn.disabled=false;btn.textContent='➕ احفظي الملاحظة';return;}
    dqBust();toast('اتحفظت ✅');notesScreen();
  };
  document.querySelectorAll('[data-done]').forEach(b=>b.onclick=async()=>{
    b.disabled=true;
    await sb.from('ss_notes').update({done:true,done_at:new Date().toISOString()}).eq('id',+b.dataset.done);
    dqBust();toast('تمام ✅');notesScreen();
  });
  document.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{
    if(!confirm('تتشال الملاحظة؟'))return;
    b.disabled=true;
    await sb.from('ss_notes').delete().eq('id',+b.dataset.del);
    dqBust();toast('اتشالت');notesScreen();
  });
}

/* ===== settings ===== */
function settingsScreen(){
  shell('الإعدادات','التفضيلات',`
    <div class="card">
      <div class="field"><label>تنبيه التأخير بعد كام يوم؟</label><input id="sDue" inputmode="numeric" value="${settings.dueDays||7}"></div>
      <button class="btn" id="sSave">💾 احفظي الإعدادات</button>
    </div>
    <div class="card">
      <div class="mb"><b>المظهر</b></div>
      <button class="btn ghost" id="th2">${getTheme()==='dark'?'☀️ وش فاتح':'🌙 وش غامق'}</button>
    </div>
    <div class="card">
      <div class="mb"><b>📤 تصدير ونسخة احتياطية</b></div>
      <button class="btn ghost" id="expCsv">📊 نزّلي الأوردرات إكسل (CSV)</button>
      <button class="btn ghost mt" id="expJson">💾 نسخة احتياطية كاملة (JSON)</button>
      <div class="muted mt" style="font-size:12px">ملف الإكسل بيفتح على الكمبيوتر والموبايل، والنسخة الاحتياطية بتشيل كل البيانات (أوردرات، دفعات، باجات، سيلرز، تجار).</div>
    </div>
    <div class="card">
      <div class="muted mb">مسجلة دخول كـ <b>${esc(me.name)}</b></div>
      <div class="muted" style="font-size:11px;text-align:center;margin-bottom:8px">الإصدار v${APP_VER}</div>
      <button class="btn line" id="out">🚪 خروج</button>
    </div>`,'settings');
  document.getElementById('th2').onclick=toggleTheme;
  document.getElementById('expCsv').onclick=exportOrders;
  document.getElementById('expJson').onclick=exportBackup;
  document.getElementById('sSave').onclick=async()=>{
    const due=+document.getElementById('sDue').value||7;
    const {data:ex}=await sb.from('settings').select('key').eq('key','due_days');
    if(ex&&ex.length)await sb.from('settings').update({value:String(due)}).eq('key','due_days');
    else await sb.from('settings').insert({key:'due_days',value:String(due),note:'بعد كام يوم يتحسب الأوردر متأخر'});
    dqBust();
    settings={...settings,dueDays:due};
    toast('الإعدادات اتحفظت ✅');
  };
  document.getElementById('out').onclick=async()=>{await sb.auth.signOut();me=null;location.hash='';route();};
}

/* ===== منتجات فوري (v152) ===== */
async function getQuickItems(){
  return dq('quick',async()=>{
    const {data,error}=await sb.from('ss_quick_items').select('*').order('created_at',{ascending:false});
    if(error)return [];
    return data||[];
  },20);
}
let QKED=null,QKNEWPHOTOS=[],QKPH=null,QKCONF=null;
function qkPhotosOf(r){
  const arr=Array.isArray(r&&r.photos)?r.photos.filter(Boolean):[];
  const one=r&&r.photo?[r.photo]:[];
  return [...new Set([...one,...arr])];
}
function qkPrimaryOf(r){const a=qkPhotosOf(r);return (r&&r.photo&&a.indexOf(r.photo)>=0)?r.photo:(a[0]||null);}
function quickScreen(){
  shell('منتجات فوري','بضاعة قديمة معروضة على الجروب',ssSkeleton(4),'home');
  let rows=[];
  getQuickItems().then(async(list)=>{
    rows=list||[];
    const urls={};
    try{
      const all=[];rows.forEach(r=>qkPhotosOf(r).forEach(x=>all.push(x)));QKNEWPHOTOS.forEach(x=>all.push(x));
      const paths=[...new Set(all)];
      if(paths.length){const u2=await signedPhotos(paths);paths.forEach((p,i)=>{urls[p]=u2[i]||'';});}
    }catch(e){}
    const u=ph=>urls[ph]||'';
    const availN=rows.filter(r=>r.status!=='اتباع'&&r.status!=='اتحجز').length;
    const holdN=rows.filter(r=>r.status==='اتحجز').length;
    const soldN=rows.filter(r=>r.status==='اتباع').length;
    const chip=r=>r.status==='اتباع'?'<span class="qkchip sold">✅ اتباع</span>':r.status==='اتحجز'?'<span class="qkchip hold">⏳ محجوز</span>':'<span class="qkchip ok">متاح</span>';
    const gal=r=>{
      const phs=qkPhotosOf(r),prim=qkPrimaryOf(r);
      return `<div class="qkgal">
        <div class="qkgalt">🖼 صور المنتج (${phs.length}) — اللي عليها ⭐ هي اللي بتظهر في الكارت</div>
        <div class="qkgs">
          ${phs.map(ph=>`<div class="qkgi ${ph===prim?'on':''}">
            ${u(ph)?`<img src="${u(ph)}" alt="" loading="lazy">`:'<div class="qkno">🛍</div>'}
            <div class="qkgb">
              ${ph===prim?'<span class="qkstar">⭐ الأساسية</span>':`<button class="chip noprint" data-qksetp="${r.id}" data-p="${esc(ph)}">خليها أساسية</button>`}
              <button class="chip noprint" data-qkdelp="${r.id}" data-p="${esc(ph)}">🗑 امسحيها</button>
            </div>
          </div>`).join('')||'<div class="muted">مفيش صور لسه</div>'}
        </div>
        <input type="file" class="qkaddfile" data-qkadd="${r.id}" accept="image/*" multiple hidden>
        <button class="btn ghost sm mt noprint" data-qkaddbtn="${r.id}">➕ ضيف صور</button>
      </div>`;
    };
    const card=r=>{
      const phs=qkPhotosOf(r),prim=qkPrimaryOf(r);
      return `<div class="qkcard">
      <div class="qkrow">
        <div class="qkph">
          ${u(prim)?`<img src="${u(prim)}" alt="${esc(r.name||'')}" loading="lazy">`:`<div class="qkno">🛍</div>`}
          ${phs.length>1?`<span class="qkcount">${phs.length} صور</span>`:''}
          <button type="button" class="qkphbtn noprint" data-qkph="${r.id}" title="صور المنتج">🖼</button>
        </div>
        <div class="qkinfo">
          <b class="qkname">${esc(r.name||'منتج')}</b>
          <div class="qkprice">${r.price_egp!=null?money(r.price_egp):'<span class="muted">مفيش سعر</span>'}</div>
          ${(r.buyer_name||r.buyer_phone)?`<div class="qkbuy">👤 ${esc(r.buyer_name||'')}${r.buyer_phone?` · <a href="${esc(telHref(r.buyer_phone))}" class="qkphone">${esc(r.buyer_phone)}</a>${waBtn(r.buyer_phone)}`:''}</div>`:'<div class="qkbuy muted">مفيش حد لسه</div>'}
          ${r.note?`<div class="qknote">📝 ${esc(r.note)}</div>`:''}
          ${(QKCONF===+r.id&&r.status!=='اتباع')?`<div class="qkacts" style="gap:6px">
            <span class="muted" style="flex:1;font-size:12.5px">متأكد إنه اتباع؟</span>
            <button class="chip on noprint" data-qkyes="${r.id}">✅ أيوه اتباع</button>
            <button class="chip noprint" data-qkno="${r.id}">إلغاء</button>
          </div>`:`<div class="qkacts">${chip(r)}<button class="chip noprint" data-qkst="${r.id}">${r.status==='اتباع'?'↩️ رجّعه متاح':'✅ اتباع'}</button><button class="chip noprint" data-qkph="${r.id}">🖼 الصور (${phs.length})</button><button class="chip noprint" data-qke="${r.id}">✏️ تعديل</button><button class="chip noprint" data-qkdel="${r.id}">🗑</button></div>`}
        </div>
      </div>
      ${QKPH===+r.id?gal(r):''}
      ${QKED===+r.id?`<div class="qkedit">
        <div class="field"><label>اسم المنتج</label><input id="qe-n" value="${esc(r.name||'')}"></div>
        <div class="row"><div class="field" style="flex:1"><label>سعر البيع</label><input id="qe-p" inputmode="decimal" value="${r.price_egp!=null?+r.price_egp:''}"></div>
        <div class="field" style="flex:1"><label>الحالة</label><select id="qe-s"><option ${r.status==='متاح'?'selected':''}>متاح</option><option ${r.status==='اتحجز'?'selected':''}>اتحجز</option><option ${r.status==='اتباع'?'selected':''}>اتباع</option></select></div></div>
        <div class="row"><div class="field" style="flex:1"><label>اللي هياخده</label><input id="qe-bn" value="${esc(r.buyer_name||'')}"></div>
        <div class="field" style="flex:1"><label>الموبايل</label><input id="qe-bp" inputmode="tel" value="${esc(r.buyer_phone||'')}"></div></div>
        <div class="field"><label>ملاحظات</label><input id="qe-nt" value="${esc(r.note||'')}"></div>
        <div class="row"><button class="btn green sm" data-qkesave="${r.id}">حفظ</button><button class="btn ghost sm" data-qkex="${r.id}" style="flex:none;width:auto">إلغاء</button></div>
      </div>`:''}
    </div>`;
    };
    const newThumbs=QKNEWPHOTOS.map((ph,i)=>`<div class="qkgi ${i===0?'on':''}">
        ${u(ph)?`<img src="${u(ph)}" alt="" loading="lazy">`:'<div class="qkno">📷</div>'}
        <div class="qkgb">
          ${i===0?'<span class="qkstar">⭐ الأساسية</span>':`<button class="chip noprint" data-qknewsetp="${i}">خليها أساسية</button>`}
          <button class="chip noprint" data-qknewdel="${i}">🗑</button>
        </div>
      </div>`).join('');
    document.querySelector('.wrap').innerHTML=`
      <div class="card">
        <div class="mb"><b>🛍 منتجات فوري (${rows.length})</b></div>
        <div class="muted" style="font-size:12.5px">بضاعة قديمة موجودة عندنا — صور للمنتج، سعر بيع واحد، واسم اللي هياخدها.</div>
        <div class="bstat"><span class="ok">متاح ${availN}</span><span class="pend">محجوز ${holdN}</span><span class="due">اتباع ${soldN}</span></div>
      </div>
      <div class="card">
        <div class="mb"><b>➕ ضيف منتج</b></div>
        <div class="row" style="gap:9px;align-items:flex-start">
          <div class="qknewph">
            ${QKNEWPHOTOS.length&&u(QKNEWPHOTOS[0])?`<img src="${u(QKNEWPHOTOS[0])}" alt="صورة المنتج">`:'<div class="qkno">📷</div>'}
            <input type="file" id="qkNewFile" accept="image/*" multiple hidden>
            <button type="button" class="chip" id="qkNewPick">📷 ضيف صور</button>
          </div>
          <div style="flex:1;min-width:0">
            <div class="field" style="margin-bottom:6px"><label>اسم المنتج</label><input id="qkNewName" placeholder="مثال: بلوزة سودة"></div>
            <div class="field" style="margin:0"><label>سعر البيع</label><input id="qkNewPrice" inputmode="decimal" placeholder="0"></div>
          </div>
        </div>
        ${QKNEWPHOTOS.length>1?`<div class="qkgs mt">${newThumbs}</div>`:''}
        ${QKNEWPHOTOS.length===1?`<div class="qkgalt mt">صورة واحدة — ضيفي أكتر لو عايزة، واللي عليها ⭐ هي الأساسية في الكارت</div>`:''}
        <div class="row"><div class="field" style="flex:1"><label>اسم اللي هياخده (اختياري)</label><input id="qkNewBuyer" placeholder="اسم"></div>
        <div class="field" style="flex:1"><label>الموبايل (اختياري)</label><input id="qkNewPhone" inputmode="tel" placeholder="01xxxxxxxxx"></div></div>
        <div class="field"><label>ملاحظات (اختياري)</label><input id="qkNewNote" placeholder="مثال: مقاس M"></div>
        <button class="btn green mt" id="qkNewSave">➕ ضيف المنتج</button>
      </div>
      ${rows.length?`<div class="mb mt"><b>المنتجات</b></div>${rows.map(card).join('')}`:'<div class="empty"><span class="ic">🛍</span>مفيش منتجات لسه — ضيف أول واحد من فوق</div>'}
    `;
    const upPhoto=async(file)=>{
      if(!file)return null;
      toast('بترفع الصورة...');
      try{
        const blob=await compressPhoto(file);
        const path='ss/quick-'+Date.now()+'-'+Math.random().toString(36).slice(2,7)+'.jpg';
        await uploadPhoto(path,blob,'image/jpeg');
        return path;
      }catch(e){console.warn(e);toast('مش عارف أرفع الصورة، جربي تاني');return null;}
    };
    const pickNew=document.getElementById('qkNewPick'),newFile=document.getElementById('qkNewFile');
    if(pickNew&&newFile){
      pickNew.onclick=()=>newFile.click();
      newFile.onchange=async()=>{
        const fs=[...(newFile.files||[])];
        if(!fs.length)return;
        for(const f of fs){const pth=await upPhoto(f);if(pth)QKNEWPHOTOS.push(pth);}
        quickScreen();
      };
    }
    document.querySelectorAll('[data-qknewdel]').forEach(b=>b.onclick=()=>{QKNEWPHOTOS.splice(+b.dataset.qknewdel,1);quickScreen();});
    document.querySelectorAll('[data-qknewsetp]').forEach(b=>b.onclick=()=>{const i=+b.dataset.qknewsetp;const x=QKNEWPHOTOS.splice(i,1)[0];QKNEWPHOTOS.unshift(x);quickScreen();});
    const saveNew=document.getElementById('qkNewSave');
    if(saveNew)saveNew.onclick=async()=>{
      const nm=String((document.getElementById('qkNewName').value||'')).trim();
      if(!nm){toast('اكتب اسم المنتج');return;}
      const pr=parseFloat(String(document.getElementById('qkNewPrice').value||'').replace(/[^\d.]/g,''));
      const bn=String((document.getElementById('qkNewBuyer').value||'')).trim();
      const bp=String((document.getElementById('qkNewPhone').value||'')).trim();
      const nt=String((document.getElementById('qkNewNote').value||'')).trim();
      saveNew.disabled=true;saveNew.innerHTML='<span class="spin"></span>';
      const row={name:nm,price_egp:isFinite(pr)?pr:null,buyer_name:bn||null,buyer_phone:bp||null,note:nt||null,status:(bn||bp)?'اتحجز':'متاح',photo:QKNEWPHOTOS[0]||null,photos:QKNEWPHOTOS.slice(),created_by:(me&&me.name)||null};
      const {error}=await sb.from('ss_quick_items').insert(row);
      if(error){toast('مش عارف أحفظ، جربي تاني');saveNew.disabled=false;saveNew.textContent='➕ ضيف المنتج';return;}
      try{chWrite({action:'create',entity:'ss_quick_items',entity_id:'new',label:'منتج فوري «'+nm+'»'+(row.price_egp?' بـ '+money(row.price_egp):''),after:row});}catch(e){}
      QKNEWPHOTOS=[];dqBust();toast('اتضاف ✅');quickScreen();
    };
    document.querySelectorAll('[data-qkph]').forEach(b=>b.onclick=()=>{const id=+b.dataset.qkph;QKPH=(QKPH===id?null:id);quickScreen();});
    document.querySelectorAll('[data-qkaddbtn]').forEach(b=>b.onclick=()=>{const inp=document.querySelector('input[data-qkadd="'+b.dataset.qkaddbtn+'"]');if(inp)inp.click();});
    document.querySelectorAll('input[data-qkadd]').forEach(inp=>{
      inp.onchange=async()=>{
        const fs=[...(inp.files||[])];if(!fs.length)return;
        const id=+inp.dataset.qkadd;const r=rows.find(x=>+x.id===id);if(!r)return;
        const cur=qkPhotosOf(r);const added=[];
        for(const f of fs){const pth=await upPhoto(f);if(pth)added.push(pth);}
        if(!added.length)return;
        const list=[...cur,...added];
        const {error}=await sb.from('ss_quick_items').update({photo:qkPrimaryOf(r)||list[0],photos:list}).eq('id',id);
        if(error){toast('الصور اترفعت بس مش اتحفظت');return;}
        QKPH=id;dqBust();toast('الصور اتضافت ✅');quickScreen();
      };
    });
    document.querySelectorAll('[data-qksetp]').forEach(b=>b.onclick=async()=>{
      const id=+b.dataset.qksetp,ph=b.dataset.p;const r=rows.find(x=>+x.id===id);if(!r)return;
      const list=qkPhotosOf(r);
      b.disabled=true;
      const {error}=await sb.from('ss_quick_items').update({photo:ph,photos:list}).eq('id',id);
      if(error){toast('مش عارف أحفظ');b.disabled=false;return;}
      dqBust();toast('بقت الأساسية ✅');quickScreen();
    });
    document.querySelectorAll('[data-qkdelp]').forEach(b=>b.onclick=async()=>{
      const id=+b.dataset.qkdelp,ph=b.dataset.p;const r=rows.find(x=>+x.id===id);if(!r)return;
      if(!confirm('تمسحي الصورة دي من المنتج؟'))return;
      const list=qkPhotosOf(r).filter(x=>x!==ph);
      const prim=(qkPrimaryOf(r)===ph)?(list[0]||null):qkPrimaryOf(r);
      b.disabled=true;
      const {error}=await sb.from('ss_quick_items').update({photo:prim,photos:list}).eq('id',id);
      if(error){toast('مش عارف أحفظ');b.disabled=false;return;}
      dqBust();toast('اتمسحت');quickScreen();
    });
    document.querySelectorAll('[data-qkst]').forEach(b=>b.onclick=async()=>{
      const id=+b.dataset.qkst;const r=rows.find(x=>+x.id===id);if(!r)return;
      const to=(r.status==='اتباع')?'متاح':'اتباع';
      if(to==='اتباع'){QKCONF=id;quickScreen();return;}
      b.disabled=true;
      const {error}=await sb.from('ss_quick_items').update({status:to,sold_at:null}).eq('id',id);
      if(error){toast('مش عارف أحفظ');b.disabled=false;return;}
      try{chWrite({action:'update',entity:'ss_quick_items',entity_id:String(id),label:'منتج فوري «'+(r.name||'')+'»: '+r.status+' ← '+to,before:{status:r.status},after:{status:to}});}catch(e){}
      dqBust();toast('اتحفظ ✅');quickScreen();
    });
    document.querySelectorAll('[data-qkno]').forEach(b=>b.onclick=()=>{QKCONF=null;quickScreen();});
    document.querySelectorAll('[data-qkyes]').forEach(b=>b.onclick=async()=>{
      const id=+b.dataset.qkyes;const r=rows.find(x=>+x.id===id);if(!r)return;
      b.disabled=true;
      const {error}=await sb.from('ss_quick_items').update({status:'اتباع',sold_at:new Date().toISOString()}).eq('id',id);
      if(error){toast('مش عارف أحفظ');b.disabled=false;return;}
      try{chWrite({action:'update',entity:'ss_quick_items',entity_id:String(id),label:'منتج فوري «'+(r.name||'')+'»: '+r.status+' ← اتباع',before:{status:r.status},after:{status:'اتباع'}});}catch(e){}
      QKCONF=null;dqBust();toast('اتسجل اتباع ✅');quickScreen();
    });
    document.querySelectorAll('[data-qke]').forEach(b=>b.onclick=()=>{QKED=+b.dataset.qke;quickScreen();});
    document.querySelectorAll('[data-qkex]').forEach(b=>b.onclick=()=>{QKED=null;quickScreen();});
    document.querySelectorAll('[data-qkesave]').forEach(b=>b.onclick=async()=>{
      const id=+b.dataset.qkesave;
      const nm=String((document.getElementById('qe-n').value||'')).trim();
      if(!nm){toast('اكتب اسم المنتج');return;}
      const pr=parseFloat(String(document.getElementById('qe-p').value||'').replace(/[^\d.]/g,''));
      const st=document.getElementById('qe-s').value;
      const row={name:nm,price_egp:isFinite(pr)?pr:null,status:st,buyer_name:String((document.getElementById('qe-bn').value||'')).trim()||null,buyer_phone:String((document.getElementById('qe-bp').value||'')).trim()||null,note:String((document.getElementById('qe-nt').value||'')).trim()||null};
      b.disabled=true;
      const {error}=await sb.from('ss_quick_items').update(row).eq('id',id);
      if(error){toast('مش عارف أحفظ');b.disabled=false;return;}
      QKED=null;dqBust();toast('اتحفظ ✅');quickScreen();
    });
    document.querySelectorAll('[data-qkdel]').forEach(b=>b.onclick=async()=>{
      const id=+b.dataset.qkdel;const r=rows.find(x=>+x.id===id);
      if(!confirm('أمسح «'+((r&&r.name)||'المنتج')+'» من منتجات فوري؟'))return;
      b.disabled=true;
      const {error}=await sb.from('ss_quick_items').delete().eq('id',id);
      if(error){toast('مش عارف أمسح');b.disabled=false;return;}
      try{chWrite({action:'delete',entity:'ss_quick_items',entity_id:String(id),label:'مسح منتج فوري «'+((r&&r.name)||'')+'»',before:r});}catch(e){}
      dqBust();toast('اتمسح');quickScreen();
    });
  }).catch(()=>{
    const w=document.querySelector('.wrap');
    if(w)w.innerHTML='<div class="empty"><span class="ic">🛍</span>مش عارف أحمّل منتجات فوري، جربي تحديث الصفحة</div>';
  });
}

/* ===== router ===== */
let ASG={un:true};
async function assignScreen(){
  shell('تعيين المنتجات','لكل قطعة: الباج والسيلر',ssSkeleton(4),'orders');
  const orders=await getOrdersAll();
  await Promise.all([loadBags(),loadSellers()]);
  const rows=[];
  (orders||[]).forEach(o=>{if(o.status==='ملغي')return;(o.ss_order_items||[]).forEach(i=>{rows.push({o,i,bag:itemBagOf(o,i),sel:itemSellerOf(o,i)});});});
  rows.sort((a,c)=>(a.bag?1:0)-(c.bag?1:0)||(+c.o.id)-(+a.o.id));
  const unN=rows.filter(r=>!r.bag).length;
  const list=ASG.un?rows.filter(r=>!r.bag):rows;
  const sels=new Set(rows.map(r=>r.sel).filter(Boolean));
  const wrap=document.querySelector('.wrap');
  wrap.innerHTML=`
    <div class="stats">
      <div class="stat"><b>${rows.length}</b><span>كل القطع</span></div>
      <div class="stat"><b style="color:${unN?'var(--red)':'var(--green)'}">${unN}</b><span>من غير باج</span></div>
      <div class="stat"><b>${sels.size}</b><span>سيلرات متعيّنة</span></div>
    </div>
    <div class="chips"><button class="chip ${ASG.un?'on':''}" data-asgf="un">اللي من غير باج (${unN})</button><button class="chip ${ASG.un?'':'on'}" data-asgf="all">كل القطع (${rows.length})</button></div>
    <div class="card">
      ${list.length?list.map(r=>`<div class="itm">
        <div class="d"><b>${esc(r.i.description||'قطعة')}</b>
          <span class="muted">${r.i.size?esc(r.i.size)+' · ':''}${r.i.qty} × ${money(r.i.price_egp)} · أوردر #${r.o.id}${r.o.customer_name?' · '+esc(r.o.customer_name):''}</span>
          <div class="ibagrow noprint"><span>👜</span><select data-asg-bag="${r.i.id}" aria-label="باج القطعة"><option value="" ${r.bag?'':'selected'}>من غير باج</option>${BAGS.filter(b=>b.status!=='وصل').map(b=>`<option value="${b.id}" ${+r.bag===b.id?'selected':''}>${esc(b.name)}</option>`).join('')}</select></div>
          <div class="ibagrow noprint"><span>💼</span><select data-asg-sel="${r.i.id}" aria-label="سيلر القطعة"><option value="" ${r.i.seller_id==null?'selected':''}>زي باج القطعة</option>${SELLERS.map(x=>`<option value="${x.id}" ${(r.i.seller_id!=null&&+r.i.seller_id===x.id)?'selected':''}>${esc(x.name)}</option>`).join('')}</select></div>
        </div>
        <div class="pr">${money((+r.i.price_egp||0)*(+r.i.qty||1))}${+r.i.cost_egp>0?`<div class="muted" style="font-size:11px">شراء ${money((+r.i.cost_egp||0)*(+r.i.qty||1))}</div>`:''}</div>
      </div>`).join(''):'<div class="muted">كل القطع متعيّنة على باجات ✅</div>'}
    </div>
    <a class="btn ghost" href="#/bags" style="text-decoration:none;display:flex">👜 الباجات</a>`;
  wrap.querySelectorAll('[data-asgf]').forEach(b=>b.onclick=()=>{ASG.un=b.dataset.asgf==='un';assignScreen();});
  wrap.querySelectorAll('[data-asg-bag]').forEach(sel=>sel.onchange=async()=>{
    const iid=+sel.dataset.asgBag,v=sel.value?+sel.value:null;
    const rr=rows.find(r=>+r.i.id===iid);
    const fromBag=rr?itemBagOf(rr.o,rr.i):null;
    const before=rows.filter(r=>+r.i.id===iid&&r.bag).map(r=>r.bag);
    const {error}=await sb.from('ss_order_items').update({bag_id:v}).eq('id',iid);
    if(error){toast('مش اتحفظ، جربي تاني');return;}
    dqBust();
    if(rr&&fromBag&&v&&+fromBag!==+v){try{await moveBagItemLine(rr.i,fromBag,v);}catch(e){}}
    for(const bid of before.concat(v?[v]:[])){if(bid)await syncBagSellerTotal(bid);}
    toast(v?'القطعة اتحولت للباج ✅':'القطعة اتفكت من الباج');
    assignScreen();
  });
  wrap.querySelectorAll('[data-asg-sel]').forEach(sel=>sel.onchange=async()=>{
    const iid=+sel.dataset.asgSel,v=sel.value?+sel.value:null;
    const {error}=await sb.from('ss_order_items').update({seller_id:v}).eq('id',iid);
    if(error){toast('مش اتحفظ، جربي تاني');return;}
    dqBust();toast('سيلر القطعة اتحفظ ✅');assignScreen();
  });
}
/* ===== v206: فاتورة واحدة لكل تاجر — كل اللي وصل كسطور، ومعه المدفوع والباقي ===== */
/* ===== v209: قفل الفواتير (المرحلة ١) — سجل القفل محفوظ في ss_changelog تحت entity «ss_trader_invoices» ===== */
const trdInvKey=x=>String(x.row.id)+':'+x.ix;
/* v213: مفاتيح تشغيل — التسويات التلقائية وأقسام الفواتير في الكشف متوقفة لحد موافقة محمد.
   الكود كله موجود، وأول ما المفتاح يتحول true بيرجع يشتغل زي ما هو. */
const SS_F_SETTLE=false;      /* تسوية تلقائية لتعديل/إلغاء صنف في فاتورة مقفولة */
const SS_F_STMT_INV=false;    /* الفواتير المقفولة كأقسام جوه كشف الحساب */
/* فك القفل: مقفول خالص على النسخة اللايف — الزر مش بيظهر لأي حد والهاندلر بيرفض.
   بيتفتح بس بتغيير المفتاح ده يدويًا في الكود (بيئة اختبار). */
const SS_F_UNLOCK=false;
const trdIsOwner=()=>!!(me&&me.name==='محمد');
function ssDialog(o){
  return new Promise(res=>{
    const ov=document.createElement('div');
    ov.id='ssDlg';
    ov.style.cssText='position:fixed;inset:0;background:rgba(60,30,40,.45);display:flex;align-items:center;justify-content:center;padding:16px;z-index:9999;direction:rtl';
    ov.innerHTML='<div style="background:#fff;border-radius:18px;padding:16px;border:2px solid #f0c8d6;box-shadow:0 12px 30px rgba(120,40,70,.18);width:100%;max-width:360px">'
      +'<div style="margin:0 0 8px;font-size:15px;font-weight:700">'+esc(o.title||'')+'</div>'
      +(o.bodyHTML||'')
      +'<button id="ssDlgOk" style="display:block;width:100%;border:0;border-radius:14px;background:#3b2a31;color:#fff;font-size:15px;font-weight:700;padding:13px;margin:12px 0 8px;font-family:inherit">'+esc(o.okText||'أيوه')+'</button>'
      +(o.single?'':'<button id="ssDlgNo" style="display:block;width:100%;border:1.5px solid #f0c8d6;border-radius:14px;background:#fff;color:#d6336c;font-size:15px;font-weight:700;padding:13px;font-family:inherit">'+esc(o.cancelText||'لسه، رجوع')+'</button>')
      +'</div>';
    document.body.appendChild(ov);
    const done=v=>{try{ov.remove();}catch(e){}res(v);};
    ov.querySelector('#ssDlgOk').onclick=()=>done(true);
    const nb=ov.querySelector('#ssDlgNo');if(nb)nb.onclick=()=>done(false);
    ov.onclick=e=>{if(e.target===ov)done(false);};
  });
}
async function trdInvRecs(tid){
  try{
    const {data}=await sb.from('ss_changelog').select('*').eq('entity','ss_trader_invoices').eq('entity_id',String(tid)).order('at',{ascending:true});
    const rows=data||[],invs=[];
    rows.forEach(r=>{
      const a=r.after||{};
      if(r.action==='insert'&&a.no!=null){
        invs.push({no:+a.no,at:a.locked_at||r.at,by:a.locked_by||r.actor_name||'',took:+a.took||0,paid:+a.paid||0,due:+a.due||0,items:(a.items||[]),keys:(a.keys||[]),unlocked_at:null,unlocked_by:null});
      }else if(r.action==='update'&&a.no!=null){
        const v=invs.filter(x=>+x.no===+a.no&&!x.unlocked_at).pop();
        if(v){v.unlocked_at=a.unlocked_at||r.at;v.unlocked_by=a.unlocked_by||r.actor_name||'';}
      }
    });
    return invs;
  }catch(e){return[];}
}
async function trdLockInvoice(tid,no,lines,took,paid,due,settles){
  const items=lines.map(x=>({k:trdInvKey(x),desc:String(x.it.desc||'قطعة'),qty:+x.it.qty||1,price:+x.it.price||0,line:trdLine(x.it),day:trdDayKey(x.row)}));
  const payload={no:+no,trader_id:+tid,locked_at:new Date().toISOString(),locked_by:(me&&me.name)||'',took:+took,paid:+paid,due:+due,keys:items.map(v=>v.k),items:items,settles:(settles||[]).map(x=>({no:+x.no,delta:+x.rem}))};
  const {error}=await chFrom('ss_changelog').insert(Object.assign({at:new Date().toISOString()},chWho(),{action:'insert',entity:'ss_trader_invoices',entity_id:String(tid),label:'قفل فاتورة #'+no+' · '+money(took),before:null,after:payload}));
  return error||null;
}
async function trdUnlockInvoice(tid,no){
  const {error}=await chFrom('ss_changelog').insert(Object.assign({at:new Date().toISOString()},chWho(),{action:'update',entity:'ss_trader_invoices',entity_id:String(tid),label:'فتح قفل فاتورة #'+no,before:{no:+no,locked:true},after:{no:+no,trader_id:+tid,unlocked_at:new Date().toISOString(),unlocked_by:(me&&me.name)||''}}));
  return error||null;
}
function ssAlert(title,bodyHTML,okText){return ssDialog({title:title,bodyHTML:bodyHTML,okText:okText||'تمام',single:true});}
async function traderInvoicesScreen(tid){
  shell('فواتير التاجر','كل اللي وصل — فاتورة مفتوحة وفواتير مقفولة',ssSkeleton(4),'accounts');
  const p=(await getTraders()).find(x=>+x.id===+tid);
  const allRaw=(await getTraderLedgerAll()).filter(r=>+r.trader_id===+tid);
  const all=allRaw.filter(r=>!isCancelled(r));
  if(!p){document.querySelector('.wrap').innerHTML='<div class="empty">التاجر مش موجود</div>';return;}
  try{await loadBags();}catch(e){}
  const recs=await trdInvRecs(tid);
  const lockedKeys=new Set();recs.forEach(v=>{if(!v.unlocked_at)(v.keys||[]).forEach(k=>lockedKeys.add(String(k)));});
  const flat=trdFlatItems(all).slice().sort((a,c)=>trdDayKey(a.row).localeCompare(trdDayKey(c.row))||((+a.row.id)-(+c.row.id))||(a.ix-c.ix));
  const delivered=flat.filter(x=>trdItemDelivered(x.it));
  const inThis=delivered.filter(x=>!lockedKeys.has(trdInvKey(x)));
  const lockedLines=delivered.filter(x=>lockedKeys.has(trdInvKey(x)));
  const pend=flat.filter(x=>!trdItemDelivered(x.it));
  const sum=arr=>arr.reduce((a,x)=>a+trdLine(x.it),0);
  const invThis=sum(inThis),pendSum=sum(pend),lockedSum=sum(lockedLines);
  const paidTotal=(all||[]).filter(r=>r.kind==='payment').reduce((a,r)=>a+(+r.amount_egp||0),0);
  const lockedPaid=recs.filter(v=>!v.unlocked_at).reduce((a,v)=>a+(+v.paid||0),0);
  const openPaid=Math.max(0,paidTotal-lockedPaid);
  /* v211: تسويات الفواتير المقفولة — فرق أي تعديل/إلغاء صنف في فاتورة مقفولة بيتحسب في الفاتورة المفتوحة */
  const rowById={};allRaw.forEach(r=>{rowById[r.id]=r;});
  const settledAlready={};
  recs.forEach(v=>{(v.settles||[]).forEach(x=>{settledAlready[+x.no]=(settledAlready[+x.no]||0)+(+x.delta||0);});});
  const settles=[];
  recs.filter(v=>!v.unlocked_at).forEach(v=>{
    let delta=0;const lines=[];
    (v.items||[]).forEach(it=>{
      const pr=String(it.k).split(':'),rr=rowById[+pr[0]],ix=+pr[1];
      let cur=0;
      if(rr&&!isCancelled(rr)&&Array.isArray(rr.items)&&rr.items[ix]&&trdItemDelivered(rr.items[ix]))cur=trdLine(rr.items[ix]);
      const was=+it.line||0;
      if(cur!==was){delta+=cur-was;lines.push({desc:String(it.desc||'قطعة'),was:was,cur:cur});}
    });
    const rem=delta-(settledAlready[+v.no]||0);
    if(rem!==0)settles.push({no:+v.no,rem:rem,lines:lines});
  });
  if(!SS_F_SETTLE)settles.length=0;
  const settleSum=settles.reduce((a,x)=>a+x.rem,0);
  const invTotal=invThis+settleSum;
  /* v212: الدفعة بتتحسب على الفاتورة المفتوحة لحد إجماليها، والزيادة «دفعة على الحساب» */
  const paidOnInv=Math.max(0,Math.min(openPaid,invTotal));
  const credit=Math.max(0,openPaid-paidOnInv);
  const due=invTotal-paidOnInv;
  const lockedDue=recs.filter(v=>!v.unlocked_at).reduce((a,v)=>a+(+v.due||0),0);
  const lockedTook=recs.filter(v=>!v.unlocked_at).reduce((a,v)=>a+(+v.took||0),0);
  const allDue=lockedDue+due-credit;
  /* v211: توزيع الدفعات — الأقدم بيتحسب على الفواتير المقفولة، اللي بعده على الفاتورة المفتوحة، والزيادة «دفعة على الحساب» */
  const paysAll=all.filter(r=>r.kind==='payment').slice().sort((a,c)=>String(a.entry_date||a.created_at).localeCompare(String(c.entry_date||c.created_at))||((+a.id)-(+c.id)));
  let poolLocked=lockedPaid,poolOpen=paidOnInv;
  const paysView=paysAll.map(r=>{
    const amt=+r.amount_egp||0;
    const toLocked=Math.min(poolLocked,amt);poolLocked-=toLocked;
    const toOpen=Math.min(poolOpen,amt-toLocked);poolOpen-=toOpen;
    return {r:r,amt:amt,toLocked:toLocked,toOpen:toOpen,credit:amt-toLocked-toOpen};
  });
  const openNo=(()=>{const un=recs.filter(v=>v.unlocked_at).map(v=>+v.no);const mx=recs.reduce((a,v)=>Math.max(a,+v.no||0),0);return un.length?Math.min.apply(null,un):mx+1;})();
  const days=[...new Set(inThis.map(x=>trdDayKey(x.row)))].filter(Boolean).sort();
  const groups=[];
  days.forEach(d=>{
    const its=inThis.filter(x=>trdDayKey(x.row)===d);
    groups.push(`<tr><td colspan="4" style="background:#fff;border:0;padding:9px 4px 2px"><b style="font-size:11px;color:#8a6b76">${fmtD(d)}</b></td></tr>`);
    its.forEach(x=>{groups.push(`<tr><td>${esc(x.it.desc||'قطعة')}</td><td>${x.it.qty||1}</td><td>${fmt(+x.it.price||0)}</td><td>${fmt(trdLine(x.it))}</td></tr>`);});
  });
  const lockedCards=recs.filter(v=>!v.unlocked_at).sort((a,c)=>c.no-a.no).map(v=>`
    <div class="card" style="border-color:#f3ddb8">
      <a href="#/traders/${tid}/inv/${v.no}" style="text-decoration:none;color:inherit;display:block">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <b>فاتورة #${v.no}</b><span class="badge" style="background:#fff4e6;color:#a05a00;border:1px solid #f3ddb8;border-radius:999px;padding:3px 9px;font-size:11px;font-weight:700">🔒 مقفولة · ${fmtDT(v.at)}</span></div>
        <div class="muted" style="font-size:12.5px">إجمالي ${money(v.took)} · مدفوع ${money(v.paid)} · باقي ${money(v.due)}</div>
      </a>
      ${(SS_F_UNLOCK&&trdIsOwner())?`<div style="margin-top:8px"><button class="chip" data-unlock="${v.no}">🔓 افتح القفل</button></div>`:''}
    </div>`).join('');
  document.querySelector('.wrap').innerHTML=`
  <div class="card noprint" style="background:#fdf3f6;border-color:#f5cede">
    <div class="muted" style="font-size:12px">الفاتورة المفتوحة بتتحسب لحظيًا من البضاعة اللي وصلت. أول ما تقفلها بتتثبت أرقامها، وأي بضاعة توصل بعد كده تدخل فاتورة جديدة لوحدها.</div>
  </div>
  ${lockedCards?`<div class="mb" style="margin:2px 2px 6px"><b>🔒 فواتير مقفولة (${recs.filter(v=>!v.unlocked_at).length})</b></div>${lockedCards}
  <div class="stats" style="margin:8px 0 10px">
    <div class="stat"><b>${money(lockedTook)}</b><span>مقفول في الفواتير</span></div>
    <div class="stat"><b style="color:#d6336c">${money(invTotal)}</b><span>مفتوح في #${openNo}</span></div>
    <div class="stat"><b style="color:${allDue>0?'#c62828':'#2e7d32'}">${money(allDue)}</b><span>الباقي عليه (الكل)</span></div>
  </div>`:''}
  <div class="invwrap">
    <div class="inv" id="inv">
      <div class="head">
        <img src="logo.jpg">
        <div class="t"><b>شوجر ستور</b><span>فاتورة جملة</span></div>
        <div class="no">#${openNo}<br>${fmtD(new Date())}</div>
      </div>
      <div class="cl"><span>التاجر</span><b>${esc(p.name)}</b></div>
      ${invPhoneRow('الموبايل',p.phone)}
      <table>
        <thead><tr><th>القطعة</th><th>العدد</th><th>سعر القطعة</th><th>الإجمالي</th></tr></thead>
        <tbody>${groups.join('')||'<tr><td colspan="4" style="text-align:center;padding:14px">مفيش بضاعة وصلت لسه في الفاتورة دي</td></tr>'}</tbody>
      </table>
      ${settles.length?`<div style="margin-top:8px;border-top:1px dashed #f0e2e7;padding-top:6px">
        ${settles.map(s=>s.lines.map(l=>`<div style="display:flex;justify-content:space-between;font-size:11.5px;color:#a05a00;padding:2px 0"><span>تسوية فاتورة #${s.no} · ${esc(l.desc)}</span><b>${(l.cur-l.was)>0?'+':''}${money(l.cur-l.was)}</b></div>`).join('')).join('')}
        <div style="font-size:10px;color:#9a7f88;margin-top:2px">ده فرق تعديل أو إلغاء صنف في فاتورة مقفولة — بيتحسب في الفاتورة الجديدة دي.</div>
      </div>`:''}
      <div class="sums">
        <div class="cl tot"><span>إجمالي الفاتورة</span><b>${money(invTotal)}</b></div>
        <div class="cl"><span>اللي اتدفع</span><b style="color:#2e7d32">${money(paidOnInv)}</b></div>
        <div class="cl rem"><span>الباقي عليه</span><b>${money(due)}</b></div>
        ${settleSum!==0?`<div class="cl"><span class="muted" style="font-size:10.5px">منها تسويات فواتير مقفولة</span><b class="muted" style="font-size:10.5px">${money(settleSum)}</b></div>`:''}
        ${credit>0?`<div class="cl"><span class="muted" style="font-size:10.5px">دفعة على الحساب (رصيد ليه)</span><b class="muted" style="font-size:10.5px">${money(credit)}</b></div>`:''}
        ${pendSum>0?`<div class="cl"><span class="muted" style="font-size:10.5px">بضاعة لسه موصلش (بره الفاتورة)</span><b class="muted" style="font-size:10.5px">${money(pendSum)}</b></div>`:''}
        ${lockedSum>0?`<div class="cl"><span class="muted" style="font-size:10.5px">بضاعة في فواتير مقفولة</span><b class="muted" style="font-size:10.5px">${money(lockedSum)}</b></div>`:''}
      </div>
      <div class="foot">شكراً لتعاملكم مع شوجر ستور 💕<br>الدفع: فودافون كاش · اتصالات كاش · انستاباي</div>
    </div>
    <div class="card noprint" style="border:1.5px solid #f3d9e2">
      <div class="mb"><b>✂️ صنف مش داخل الفاتورة؟</b></div>
      <div class="muted" style="font-size:12px;margin-bottom:6px">الفاتورة فيها كل صنف متعلّم «وصل». لو صنف اتحسب وهو لسه موصلش، شيل علامة «وصل» بتاعته — مش هيتحذف من سجل التاجر، هيرجع قسم «موصلش» وبره الفاتورة.</div>
      ${inThis.map(x=>`<div class="led"><span style="flex:1"><b style="font-size:13px">${esc(x.it.desc||'قطعة')}</b>${+x.it.qty>1?' ×'+x.it.qty:''} <span class="muted">· ${money(trdLine(x.it))}</span></span><button class="chip" data-uninv="${x.row.id}:${x.ix}">مش وصل</button></div>`).join('')||'<div class="muted">مفيش أصناف في الفاتورة</div>'}
    </div>
    <div class="card noprint" style="border:1.5px solid #f3d9e2">
      <div class="mb"><b>💵 الدفعات — بتتحسب على أقدم فاتورة مفتوحة</b></div>
      ${paysView.length?paysView.map(pp=>`<div class="led"><span class="a in">+${money(pp.amt)}</span><span style="flex:1">${fmtD(pp.r.entry_date||pp.r.created_at)}${pp.r.note?' · '+esc(pp.r.note):''}</span><span class="muted" style="font-size:11.5px">${pp.credit>0?'دفعة على الحساب':(pp.toOpen>0?'على الفاتورة دي':'على فاتورة مقفولة')}</span></div>`).join(''):'<div class="muted">مفيش دفعات لسه</div>'}
      <div class="muted" style="font-size:11.5px;margin-top:6px">لو مفيش فاتورة مفتوحة عليها بضاعة، الدفعة بتتحفظ «دفعة على الحساب» وتتحسب أول ما تفتح فاتورة جديدة.</div>
    </div>
    <div class="invbtns">
      <button class="btn" id="wa">📤 ابعت الملف PDF واتساب</button>
      <div class="row">
        <button class="btn line" id="img">🖼 حفظ صورة</button>
        <button class="btn line" id="pdf">🖨 طباعة / PDF</button>
      </div>
      ${inThis.length?`<button class="btn" id="lockInv" style="background:#3b2a31;margin-top:10px">🔒 اقفل الفاتورة #${openNo}</button>
      <div class="muted noprint" style="font-size:11.5px;text-align:center;margin-top:6px">القفل بيثبّت أرقام الفاتورة دي، وأي بضاعة توصل بعد كده بتفتح فاتورة #${openNo+1} لوحدها</div>`:`<div class="muted noprint" style="font-size:12px;text-align:center;margin-top:6px">مفيش أصناف في الفاتورة دي — مفيش حاجة تتقفل</div>`}
      ${INV_NOTE}
      <a class="btn ghost" href="#/traders/${tid}" style="text-decoration:none;display:flex">رجوع لحساب التاجر</a>
    </div>
  </div>`;
  invShare('inv',`فاتورة-جملة-${p.id}`,p.phone,`فاتورة جملة من شوجر ستور 💕\nرقم الفاتورة: #${openNo}\nإجمالي الفاتورة: ${money(invTotal)}\nاللي اتدفع: ${money(paidOnInv)}\nالباقي عليه: ${money(due)}\n(الصورة نزلت عندك في التنزيلات، أرفقيها هنا)`);
  const lockBtn=document.getElementById('lockInv');
  if(lockBtn)lockBtn.onclick=async()=>{
    const dlgBody=`<div style="font-size:11.5px;color:#9a7f88;line-height:1.7;margin-bottom:6px">هتتثبت الأرقام دي ومش هتتغير تاني:</div>
      <div style="display:flex;justify-content:space-between;padding:6px 0;font-size:13px"><span>إجمالي الفاتورة</span><b>${money(invTotal)}</b></div>
      <div style="display:flex;justify-content:space-between;padding:6px 0;font-size:13px"><span>اللي اتدفع عليها</span><b style="color:#2e7d32">${money(paidOnInv)}</b></div>
      <div style="display:flex;justify-content:space-between;padding:6px 0;font-size:13px"><span>الباقي عليه</span><b>${money(due)}</b></div>
      <div style="font-size:11.5px;color:#9a7f88;line-height:1.7;background:#fdf3f6;border-radius:10px;padding:9px;margin:10px 0 0">أي بضاعة توصل بعد كده هتدخل <b>فاتورة #${openNo+1}</b> لوحدها. الفاتورة دي هتفضل زي ما هي في الكشف.</div>`;
    const okLock=await ssDialog({title:'🔒 تقفل فاتورة #'+openNo+'؟',bodyHTML:dlgBody,okText:'أيوه، اقفلها'});
    if(!okLock)return;
    lockBtn.disabled=true;lockBtn.innerHTML='<span class="spin"></span> بيتقفل...';
    const err=await trdLockInvoice(tid,openNo,inThis,invTotal,paidOnInv,due,settles);
    if(err){lockBtn.disabled=false;lockBtn.innerHTML='🔒 اقفل الفاتورة #'+openNo;toast('مش عارف أقفل: '+(err.message||''));return;}
    dqBust();toast('الفاتورة #'+openNo+' اتقفلت ✅');traderInvoicesScreen(tid);
  };
  document.querySelectorAll('[data-unlock]').forEach(b=>b.onclick=async()=>{
    if(!(SS_F_UNLOCK&&trdIsOwner())){toast('فك القفل مش متاح في النسخة دي');return;}
    const no=+b.dataset.unlock;
    const merged=invThis+lockedSum;
    const body='<div style="font-size:12.5px;color:#9a7f88;line-height:1.7">لو فتحت القفل: بضاعة فاتورة #'+no+' هترجع تتحسب مع البضاعة المفتوحة، وكل حاجة هتتجمع في فاتورة واحدة مفتوحة بإجمالي <b>'+money(merged)+'</b>. يعني اللي متقفل دلوقتي ('+money(lockedSum)+') واللي مفتوح ('+money(invThis)+') هيبقوا رقم واحد، وأرقام الفاتورة المقفولة تفضل محفوظة في سجل التغييرات بس.</div><div style="font-size:11.5px;color:#a05a00;background:#fff4e6;border:1px solid #f3ddb8;border-radius:10px;padding:8px;margin-top:8px">⚠️ فك القفل لسه مش متعتمد — للاستخدام في التجربة بس.</div>';
    const ok=await ssDialog({title:'🔓 تفتح قفل فاتورة #'+no+'؟',bodyHTML:body,okText:'أيوه، افتحها'});
    if(!ok)return;
    b.disabled=true;
    const err=await trdUnlockInvoice(tid,no);
    if(err){b.disabled=false;toast('مش عارف أفتح القفل: '+(err.message||''));return;}
    dqBust();toast('قفل الفاتورة #'+no+' اتفتح ✅');traderInvoicesScreen(tid);
  });
  document.querySelectorAll('[data-uninv]').forEach(b=>b.onclick=async(ev)=>{
    ev.preventDefault();
    const parts=String(b.dataset.uninv).split(':'),rid=+parts[0],ix=+parts[1];
    const row=all.find(x=>+x.id===rid);
    if(!row||!Array.isArray(row.items)||!row.items[ix])return;
    const nm=String(row.items[ix].desc||'قطعة');
    if(!confirm('هتشيل «'+nm+'» من الفاتورة؟\nمش هتتحذف من سجل التاجر — هترجع «موصلش» وبره الفاتورة، وترجع تتحسب لما تعلّميها «وصل» تاني.'))return;
    const items=row.items.map((it,k)=>k===ix?Object.assign({},it,{delivered:false}):it);
    const {error}=await sb.from('ss_trader_ledger').update({items}).eq('id',rid);
    if(error){toast('مش عارف أحفظ: '+error.message);return;}
    chWrite({action:'update',entity:'ss_trader_ledger',entity_id:String(rid),label:'استبعاد «'+nm+'» من فاتورة التاجر',before:{delivered:true},after:{delivered:false}});
    dqBust();toast('اتشال من الفاتورة ✅');traderInvoicesScreen(tid);
  });
}
async function traderLockedInvoiceScreen(tid,no){
  shell('فاتورة مقفولة','أرقامها متثبتة ومش بتتغير',ssSkeleton(4),'accounts');
  const p=(await getTraders()).find(x=>+x.id===+tid);
  const recs=await trdInvRecs(tid);
  const rec=recs.filter(v=>+v.no===+no).pop();
  const wrap=document.querySelector('.wrap');
  if(!p){wrap.innerHTML='<div class="empty">التاجر مش موجود</div>';return;}
  if(!rec){wrap.innerHTML='<div class="empty">الفاتورة دي مش موجودة</div><a class="btn ghost" href="#/traders/'+tid+'/invoices" style="text-decoration:none;display:flex">رجوع للفواتير</a>';return;}
  if(rec.unlocked_at){
    wrap.innerHTML=`<div class="card"><div class="mb"><b>فاتورة #${rec.no} اتفتح قفلها</b></div>
      <div class="muted">اتفتحت ${fmtDT(rec.unlocked_at)}${rec.unlocked_by?' بواسطة '+esc(rec.unlocked_by):''} — أرقامها بقت بتتحسب لحظيًا في الفاتورة المفتوحة.</div></div>
      <a class="btn" href="#/traders/${tid}/invoices" style="text-decoration:none;display:flex;color:#fff">افتح الفواتير</a>`;
    return;
  }
  const days=[...new Set((rec.items||[]).map(x=>String(x.day||'').slice(0,10)))].filter(Boolean).sort();
  const rows=[];
  days.forEach(d=>{
    rows.push(`<tr><td colspan="4" style="background:#fff;border:0;padding:9px 4px 2px"><b style="font-size:11px;color:#8a6b76">${fmtD(d)}</b></td></tr>`);
    (rec.items||[]).filter(x=>String(x.day||'').slice(0,10)===d).forEach(x=>{
      rows.push(`<tr><td>${esc(x.desc||'قطعة')}</td><td>${x.qty||1}</td><td>${fmt(+x.price||0)}</td><td>${fmt(+x.line||0)}</td></tr>`);
    });
  });
  wrap.innerHTML=`
  <div class="invwrap">
    <div class="inv" id="inv">
      <div class="head">
        <img src="logo.jpg">
        <div class="t"><b>شوجر ستور</b><span>فاتورة جملة</span></div>
        <div class="no">#${rec.no}<br>${fmtD(rec.at)}</div>
      </div>
      <div class="cl"><span>التاجر</span><b>${esc(p.name)}</b></div>
      ${invPhoneRow('الموبايل',p.phone)}
      <table>
        <thead><tr><th>القطعة</th><th>العدد</th><th>سعر القطعة</th><th>الإجمالي</th></tr></thead>
        <tbody>${rows.join('')||'<tr><td colspan="4" style="text-align:center;padding:14px">مفيش أصناف</td></tr>'}</tbody>
      </table>
      <div class="sums">
        <div class="cl tot"><span>إجمالي الفاتورة</span><b>${money(rec.took)}</b></div>
        <div class="cl"><span>اللي اتدفع</span><b style="color:#2e7d32">${money(rec.paid)}</b></div>
        <div class="cl rem"><span>الباقي عليه</span><b>${money(rec.due)}</b></div>
      </div>
      <div class="foot">شكراً لتعاملكم مع شوجر ستور 💕<br>الدفع: فودافون كاش · اتصالات كاش · انستاباي</div>
    </div>
    <div class="card noprint" style="border-color:#f3ddb8;background:#fffdf8">
      <div style="text-align:center"><span class="badge" style="background:#fff4e6;color:#a05a00;border:1px solid #f3ddb8;border-radius:999px;padding:4px 10px;font-size:12px;font-weight:700">🔒 مقفولة · ${fmtDT(rec.at)}${rec.by?' · '+esc(rec.by):''}</span></div>
      <div class="muted" style="text-align:center;margin-top:8px;font-size:12px">الأرقام دي متثبتة ومش بتتغير. أي بضاعة توصل بعد القفل بتدخل فاتورة جديدة.</div>
    </div>
    <div class="invbtns">
      <button class="btn" id="wa">📤 ابعت الملف PDF واتساب</button>
      <div class="row">
        <button class="btn line" id="img">🖼 حفظ صورة</button>
        <button class="btn line" id="pdf">🖨 طباعة / PDF</button>
      </div>
      ${(SS_F_UNLOCK&&trdIsOwner())?`<button class="btn line" id="unlockInv" style="margin-top:10px">🔓 افتح القفل</button>`:`<div class="muted noprint" style="font-size:11.5px;text-align:center;margin-top:8px">فك القفل مش متاح في النسخة دي</div>`}
      <a class="btn ghost" href="#/traders/${tid}/invoices" style="text-decoration:none;display:flex">رجوع لكل الفواتير</a>
    </div>
  </div>`;
  invShare('inv',`فاتورة-جملة-${p.id}-${rec.no}`,p.phone,`فاتورة جملة من شوجر ستور 💕\nرقم الفاتورة: #${rec.no}\nإجمالي الفاتورة: ${money(rec.took)}\nاللي اتدفع: ${money(rec.paid)}\nالباقي عليه: ${money(rec.due)}\n(الصورة نزلت عندك في التنزيلات، أرفقيها هنا)`);
  const ub=document.getElementById('unlockInv');
  if(ub)ub.onclick=async()=>{
    if(!(SS_F_UNLOCK&&trdIsOwner())){toast('فك القفل مش متاح في النسخة دي');return;}
    const okU=await ssDialog({title:'🔓 تفتح قفل فاتورة #'+rec.no+'؟',bodyHTML:'<div style="font-size:12.5px;color:#9a7f88;line-height:1.7">لو فتحت القفل: بضاعة الفاتورة دي هترجع تتحسب مع البضاعة المفتوحة، وكل حاجة هتتجمع في فاتورة واحدة مفتوحة. أرقام الفاتورة المقفولة ('+money(rec.took)+') تفضل محفوظة في سجل التغييرات بس.</div><div style="font-size:11.5px;color:#a05a00;background:#fff4e6;border:1px solid #f3ddb8;border-radius:10px;padding:8px;margin-top:8px">⚠️ فك القفل لسه مش متعتمد — للاستخدام في التجربة بس.</div>',okText:'أيوه، افتحها'});
    if(!okU)return;
    ub.disabled=true;ub.innerHTML='<span class="spin"></span> بيفتح...';
    const err=await trdUnlockInvoice(tid,rec.no);
    if(err){ub.disabled=false;ub.innerHTML='🔓 افتح القفل';toast('مش عارف أفتح: '+(err.message||''));return;}
    dqBust();toast('القفل اتفتح ✅');traderInvoicesScreen(tid);
  };
}

/* ===== v191: أرشيف الفواتير — العميلة ===== */
async function customerInvoicesScreen(key){
  shell('الفواتير','كل فواتير العميلة في مكان واحد',ssSkeleton(4),'orders');
  const orders=await getOrdersAll();
  const mine=orders.filter(o=>custKey(o)===key).sort((a,c)=>String(a.created_at).localeCompare(String(c.created_at)));
  if(!mine.length){document.querySelector('.wrap').innerHTML='<div class="empty">مفيش أوردرات للعميلة دي</div>';return;}
  try{await loadBags();}catch(e){}
  const bagsInv=(typeof BAGS!=='undefined'&&BAGS)?BAGS:[];
  const photoOf=(o,it,idx)=>{
    const op=(o.photos&&o.photos[idx])?o.photos[idx]:null;
    if(op)return op;
    let bid=0;try{bid=(typeof itemBagOf==='function')?+itemBagOf(o,it):0;}catch(e){bid=0;}
    if(!bid)bid=(it&&it.bag_id!=null)?+it.bag_id:((o.bag_id!=null)?+o.bag_id:0);
    if(!bid)return null;
    const bag=bagsInv.find(x=>+x.id===+bid);
    if(!bag||!Array.isArray(bag.items))return null;
    const nm=String(it.description||'').trim();
    const hit=nm?bag.items.find(x=>String(x.label||'').trim()===nm):null;
    return (hit&&hit.photo)?hit.photo:null;
  };
  const allPaths=[];
  mine.forEach(o=>(o.ss_order_items||[]).forEach((it,idx)=>{const pp=photoOf(o,it,idx);if(pp)allPaths.push(pp);}));
  const uniq=[...new Set(allPaths)];
  let urls=[];try{urls=uniq.length?await signedPhotos(uniq):[];}catch(e){urls=[];}
  const urlOf=pp=>{const i=uniq.indexOf(pp);return i>=0?(urls[i]||''):'';};
  const name=mine[0].customer_name||'بدون اسم', phone=mine[0].customer_phone||'';
  const tot=mine.reduce((a,o)=>{const t=orderTotals(o);a.total+=t.total;a.paid+=t.paid;a.rem+=Math.max(0,t.rem);a.items+=(o.ss_order_items||[]).length;return a;},{total:0,paid:0,rem:0,items:0});
  const cards=mine.map(o=>{
    const t=orderTotals(o);
    const sp=orderSplit(o);
    const items=o.ss_order_items||[];
    const thumbs=items.map((it,idx)=>photoOf(o,it,idx)).filter(Boolean).slice(0,5);
    return `<a href="#/order/${o.id}/invoice" style="text-decoration:none;color:inherit">
      <div class="card">
        <div class="h"><b>🧾 فاتورة #${o.id}</b><span class="muted">${fmtD(o.created_at)}</span></div>
        <div class="muted" style="font-size:12px">${items.length} منتج · ${sp.q} قطعة · وصل ${sp.arr} · باقي ${sp.rem}</div>
        ${thumbs.length?`<div class="photos mt">${thumbs.map(pp=>{const u=urlOf(pp);return u?`<img src="${u}" loading="lazy" decoding="async">`:'';}).join('')}</div>`:''}
        <div class="stats" style="margin-top:8px">
          <div class="stat"><b>${money(t.total)}</b><span>إجمالي الفاتورة</span></div>
          <div class="stat"><b style="color:var(--green)">${money(t.paid)}</b><span>المدفوع</span></div>
          <div class="stat"><b style="color:${t.rem>0.5?'var(--red)':'var(--green)'}">${money(Math.max(0,t.rem))}</b><span>المستحق</span></div>
        </div>
      </div></a>`;
  }).reverse().join('');
  document.querySelector('.wrap').innerHTML=`
    <div class="card"><div class="h"><b class="big">${esc(name)}</b><a class="chip" href="#/customer/${encodeURIComponent(key)}" style="text-decoration:none">رجوع للسجل</a></div>
      ${phone?`<div class="muted" style="direction:ltr;text-align:right">${esc(phone)}</div>`:''}
      <div class="muted" style="font-size:12px">${mine.length===1?'فاتورة واحدة':mine.length===2?'فاتورتين':mine.length+' فواتير'} · ${tot.items} منتج</div></div>
    <div class="stats">
      <div class="stat"><b>${money(tot.total)}</b><span>إجمالي مشترياتها</span></div>
      <div class="stat"><b style="color:var(--green)">${money(tot.paid)}</b><span>اتحصل</span></div>
      <div class="stat"><b style="color:${tot.rem>0?'var(--red)':'var(--green)'}">${money(tot.rem)}</b><span>الباقي عليها</span></div>
    </div>
    ${cards}`;
}

/* v225: لو حصل خطأ في الرسم ما نسيبهاش صفحة بيضاء */
function ssSafeFallback(msg){
  try{
    const r=document.getElementById('root');
    if(!r)return;
    const hasContent=document.querySelector('#root .wrap .card, #root .wrap .led, #root .wrap .ocard, #root .sx-bar, #root .empty');
    if(hasContent)return;
    r.innerHTML=`<div class="wrap"><div class="card" style="border:1.5px solid var(--red);text-align:center;padding:22px">
      <div style="font-size:34px">😥</div>
      <div style="font-weight:800;margin:6px 0">حصلت مشكلة في فتح الشاشة</div>
      <div class="muted" style="font-size:12.5px;line-height:1.7">اضغطي «تحديث» وجرّبي تاني. لو المشكلة كملت ابعتيلنا الرسالة اللي تحت.</div>
      <div class="muted" style="font-size:11px;direction:ltr;margin:10px 0;word-break:break-word">${esc(String(msg||'').slice(0,220))}</div>
      <button class="btn" onclick="location.reload()">🔄 تحديث</button>
    </div></div>`;
  }catch(e){}
}
window.addEventListener('error',e=>{ssSafeFallback(e&&e.message);});
window.addEventListener('unhandledrejection',e=>{const m=(e&&e.reason&&(e.reason.message||e.reason))||'';ssSafeFallback(m);});
async function routeSafe(){
  try{await route();try{if(!window.__ssRouteAt)window.__ssRouteAt=Math.round(performance.now());}catch(e){}warmSoon();}
  catch(e){console.warn('route error',e);ssSafeFallback(e&&e.message);}
}
async function route(){
  if(await handleRecovery())return;
  const {data:{session}}=await sb.auth.getSession();
  if(!session){loginScreen();return;}
  if(!SUGAR_EMAILS.includes((session.user.email||'').toLowerCase())){notAllowedScreen(session.user.email);return;}
  /* v226: إعدادات محفوظة تفتح الشاشة فورًا — والتحديث بيجي في الخلفية */
  if(!me){const em=session.user.email;me=USERS.find(u=>u.email===String(em||'').toLowerCase())||{email:em,name:'شوجر ستور'};const _cs=ssC('settings');if(_cs&&_cs.dueDays)settings.dueDays=_cs.dueDays;loadSettings().catch(()=>{});}
  const h=location.hash||'#/home';
  navPush(h);
  const m=h.match(/^#\/order\/(\d+)(\/invoice|\/label)?$/);
  if(m){m[2]==='/invoice'?invoiceScreen(m[1]):m[2]==='/label'?labelScreen(m[1]):detailScreen(m[1]);return;}
  if(h==='#/new')return newScreen();
  const bg=h.match(/^#\/bags(?:\/(\d+))?$/);
  if(bg)return bg[1]?bagDetail(+bg[1]):bagsScreen();
  if(h==='#/assign')return assignScreen();
  if(h==='#/money')return moneyScreen();
  if(h==='#/calc')return calcScreen();
  if(h==='#/quick')return quickScreen();
  if(h==='#/search')return searchScreen();
  if(h==='#/notes')return notesScreen();
  const cuI=h.match(/^#\/customer\/(.+)\/invoices$/);
  if(cuI)return customerInvoicesScreen(decodeURIComponent(cuI[1]));
  const cu=h.match(/^#\/customer\/(.+)$/);
  if(cu){await customerScreen(decodeURIComponent(cu[1]));await mountNotesForRoute();return;}
  if(h==='#/home2')return home2Screen();
  if(h==='#/home'||h==='#/'||h==='')return homeScreen();
  if(h==='#/alerts')return alertsScreen();
  if(h==='#/supplier'||h==='#/sellers')return sellersScreen();
  const slS=h.match(/^#\/sellers\/(\d+)\/statement$/);
  if(slS)return sellerStatementScreen(+slS[1]);
  const sl=h.match(/^#\/sellers\/(\d+)$/);
  if(sl){await sellerDetail(+sl[1]);await mountNotesForRoute();return;}
  const bgSV=h.match(/^#\/bags\/(\d+)\/seller-view$/);
  if(bgSV)return sellerBagViewScreen(+bgSV[1]);
  const bgSE=h.match(/^#\/bags\/(\d+)\/seller$/);
  if(bgSE)return sellerBagScreen(+bgSE[1]);
  const bgL=h.match(/^#\/bags\/(\d+)\/labels$/);
  if(bgL)return bagLabelsScreen(+bgL[1]);
  const bgP=h.match(/^#\/bags\/(\d+)\/photos$/);
  if(bgP)return photoSheetScreen(+bgP[1]);
  const bgSS=h.match(/^#\/bags\/(\d+)\/seller-statement$/);
  if(bgSS)return bagSellerStatementScreen(+bgSS[1]);
  const bgPF=h.match(/^#\/bags\/(\d+)\/pricefix$/);
  if(bgPF)return bagPriceFixScreen(+bgPF[1]);
  const trB=h.match(/^#\/traders\/(\d+)\/invb\/(.+)$/);
  if(trB)return traderInvoicesScreen(+trB[1]);
  const trD=h.match(/^#\/traders\/(\d+)\/invd\/(\d{4}-\d{2}-\d{2})$/);
  if(trD)return traderInvoicesScreen(+trD[1]);
  const trI=h.match(/^#\/traders\/(\d+)\/inv\/(\d+)$/);
  if(trI)return traderLockedInvoiceScreen(+trI[1],+trI[2]);
  const trS=h.match(/^#\/traders\/(\d+)\/statement$/);
  if(trS)return traderStatementScreen(+trS[1]);
  const trInv=h.match(/^#\/traders\/(\d+)\/invoices$/);
  if(trInv)return traderInvoicesScreen(+trInv[1]);
  const tr=h.match(/^#\/traders(?:\/(\d+))?$/);
  if(tr){if(!tr[1])return tradersScreen();await traderDetail(+tr[1]);await mountNotesForRoute();return;}
  if(h==='#/reviews')return reviewsAdminScreen();
  if(h==='#/log')return changelogScreen();
  if(h==='#/accounts')return accountsScreen();
  if(h==='#/summary')return summaryScreen();
  if(h==='#/dues')return duesScreen();
  if(h==='#/settings')return settingsScreen();
  if(h==='#/import')return importScreen();
  return ordersScreen();
}
window.addEventListener('hashchange',routeSafe);
// v219: تسخين الكاش في الخلفية بعد ما الشاشة تخلص — من غير أي صور
let __warmed=0;
function warmCaches(){
  if(__warmed)return;__warmed=1;
  Promise.allSettled([getOrdersAll(),getFormNew(),getPayments(),getSupLedger(),getTraderLedger(),loadBags(),loadSellers()]).catch(()=>{});
}
/* v226: تسخين الكاش بعد ما أول شاشة تخلص — مش قبلها عشان مايزاحمش طلباتها */
function warmSoon(){if(__warmed)return;setTimeout(()=>{try{warmCaches();}catch(e){}},2500);}

/* ===== تقييمات العملاء (مراجعة) ===== */
function rvStars(n){n=Math.max(0,Math.min(5,Math.round(+n||0)));let h='';for(let i=1;i<=5;i++)h+=`<span style="${i<=n?'':'color:#e3d8cb'}">★</span>`;return h;}
async function reviewsAdminScreen(){
  shell('تقييمات العملاء','اعتمدي أو أخفي أو امسحي',ssSkeleton(4),'home');
  let rows=[];
  try{const r=await sb.from('ss_reviews').select('*').order('created_at',{ascending:false}).limit(200);rows=(r&&r.data)||[];}catch(e){}
  const pend=rows.filter(r=>r.status==='pending');
  const appr=rows.filter(r=>r.status==='approved');
  const hid=rows.filter(r=>r.status==='hidden');
  const card=r=>`<div class="card" style="padding:12px">
    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
      <b style="flex:1">${esc(r.name||'بدون اسم')}</b>
      <span style="font-size:15px;color:#c2708a;letter-spacing:1px">${rvStars(r.stars)}</span>
    </div>
    <div class="muted" style="font-size:12px;margin:2px 0 6px">${esc(fmtDT(r.created_at))}</div>
    <div style="font-size:14px;white-space:pre-wrap;word-break:break-word">${esc(r.body||'')}</div>
    <div class="row mt" style="gap:6px;flex-wrap:wrap">
      ${r.status!=='approved'?`<button class="btn green sm" data-rvok="${r.id}" style="flex:1">✅ اعتماد</button>`:''}
      ${r.status!=='hidden'?`<button class="btn line sm" data-rvno="${r.id}" style="flex:1">🙈 إخفاء</button>`:''}
      <button class="btn ghost sm" data-rvdel="${r.id}" style="flex:none;width:auto">🗑</button>
    </div>
  </div>`;
  const sec=(t,list,note)=>`<div class="mb mt"><b>${t} (${list.length})</b>${note?`<div class="muted" style="font-size:12px">${note}</div>`:''}</div>`+(list.length?list.map(card).join(''):`<div class="card"><div class="muted">مفيش حاجة هنا.</div></div>`);
  shell('تقييمات العملاء','اعتمدي أو أخفي أو امسحي',`
    ${sec('⏳ في انتظار المراجعة',pend,'دي اللي العملاء بعتوها ولسه مش ظاهرة على الصفحة.')}
    ${sec('✅ منشورة',appr,'ظاهرة على صفحة اللينكات.')}
    ${sec('🙈 مخفية',hid,'اتشالت من الصفحة بس لسه محفوظة.')}
  `,'home');
  const setStatus=async(id,st)=>{
    try{
      const row={status:st,approved_at:st==='approved'?new Date().toISOString():null,approved_by:st==='approved'?((me&&me.name)||''):null};
      const {error}=await sb.from('ss_reviews').update(row).eq('id',id);
      if(error){toast('مش عارف أحفظ');return;}
      dqBust();toast(st==='approved'?'اتعتمدت ✅':st==='hidden'?'اتخفت 🙈':'اتحفظت');
      reviewsAdminScreen();
    }catch(e){toast('مش عارف أحفظ');}
  };
  document.querySelectorAll('[data-rvok]').forEach(x=>x.onclick=()=>setStatus(+x.dataset.rvok,'approved'));
  document.querySelectorAll('[data-rvno]').forEach(x=>x.onclick=()=>setStatus(+x.dataset.rvno,'hidden'));
  document.querySelectorAll('[data-rvdel]').forEach(x=>x.onclick=async()=>{
    if(!confirm('متأكدة إنك عايزة تمسحي التقييم ده خالص؟'))return;
    try{const {error}=await sb.from('ss_reviews').delete().eq('id',+x.dataset.rvdel);if(error){toast('مش عارف أمسح');return;}dqBust();toast('اتمسح');reviewsAdminScreen();}catch(e){toast('مش عارف أمسح');}
  });
}

sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT'){me=null;route();}});
routeSafe().then(ensureBack);
new MutationObserver(()=>ensureBack()).observe(root,{childList:true,subtree:true});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{});
/* v163: التطبيق يلقط النسخة الجديدة لوحده بدل ما يفضل شغال على كود قديم */
function __vnum(x){return parseInt(String(x).replace(/\D/g,''),10)||0;}
let __updAt=0,__updBusy=false;
async function checkAppUpdate(){
  if(__updBusy)return;
  const now=Date.now();
  if(now-__updAt<4*60*1000)return;
  __updAt=now;__updBusy=true;
  try{
    const r=await fetch('index.html?ts='+now,{cache:'no-store'});
    if(!r.ok)return;
    const t=await r.text();
    const m=t.match(/app\.js\?v=(\d+)/);
    if(!m||__vnum(m[1])<=__vnum(APP_VER))return;
    const ae=document.activeElement;
    if(ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName))return;
    if(document.querySelector('.sheet,.modal,.overlay,.ovl'))return;
    const last=+sessionStorage.getItem('ss_reload_at')||0;
    if(Date.now()-last<15000)return;
    sessionStorage.setItem('ss_reload_at',String(Date.now()));
    location.reload();
  }catch(e){}
  finally{__updBusy=false;}
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkAppUpdate();});
setTimeout(checkAppUpdate,4000);
