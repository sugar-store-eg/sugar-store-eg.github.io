/* منتجات الباج — صور وأسعار لكل باج
   بتتخزن في ss_bags.items (JSON): [{label, price, photo}]
   الصور في storage bucket order-photos تحت bagitems/<bagId>/
*/
(function(){
  if(window.__bagItemsLoaded)return;
  window.__bagItemsLoaded=1;

  const st=document.createElement('style');
  st.textContent=`
  .bitems{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}
  .bitem{position:relative;border:1px solid var(--line);border-radius:14px;overflow:hidden;background:var(--card);display:flex;flex-direction:column}
  .bitem .bimg{width:100%;aspect-ratio:1/1;object-fit:cover;display:block;background:var(--soft)}
  .bitem .bc{padding:7px 9px 9px;display:flex;flex-direction:column;gap:3px}
  .bitem .bn{font-size:12.5px;font-weight:700;line-height:1.4;min-height:35px}
  .bitem .bp{font-size:13.5px;font-weight:800;color:var(--pink)}
  .bitem .bdel{position:absolute;top:6px;left:6px;background:rgba(255,255,255,.92);border:1px solid var(--line);border-radius:50%;width:28px;height:28px;font-size:13px;display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer}
  .bitem .bassign{font-size:12px;font-weight:800;border:1px solid var(--line);background:var(--soft);border-radius:10px;padding:5px 8px;cursor:pointer;color:var(--ink);margin-top:2px}
  .bimgwrap{position:relative;display:block}
  .bband{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(90deg,#1f9d63,#38b978);color:#fff;font-size:11px;font-weight:800;padding:5px 7px;display:flex;align-items:center;justify-content:space-between;gap:5px;line-height:1.35;box-shadow:0 -2px 6px rgba(0,0,0,.18)}
  .bband span:last-child{opacity:.92;font-size:10px;white-space:nowrap}
  .bitem .bavail{font-size:11.5px;font-weight:800;color:var(--green);background:rgba(56,185,120,.1);border-radius:9px;padding:4px 6px;text-align:center}
  .bitem .bassign.undo{color:var(--red);border-color:rgba(214,51,108,.35)}
  .bitem .bassign.tr{color:var(--violet);border-color:rgba(112,72,232,.4);background:rgba(112,72,232,.07)}
  .binote{font-size:12.5px;font-weight:700;color:var(--violet);background:rgba(112,72,232,.09);border:1px solid rgba(112,72,232,.25);border-radius:12px;padding:7px 10px;margin-bottom:8px;text-align:center}
  .bitem .bimg.empty{border:0;width:100%;padding:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;cursor:pointer;font:inherit;background:repeating-linear-gradient(45deg,#fbf6f9,#fbf6f9 9px,#f5ebf1 9px,#f5ebf1 18px);color:#9c8590}
  .bitem .bimg.empty .bic{font-size:27px;line-height:1}
  .bitem .bimg.empty b{font-size:12px;font-weight:800;color:#8a5a72}
  .bitem .bimg.empty i{font-size:10.5px;font-style:normal}
  .bitem .bph{position:absolute;top:6px;right:6px;display:flex;gap:6px}
  .bitem .bph button{background:rgba(255,255,255,.95);border:1px solid var(--line);border-radius:12px;height:25px;font-family:inherit;font-weight:800;font-size:11px;display:flex;align-items:center;justify-content:center;padding:0 8px;cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,.12);white-space:nowrap}
  .phcard .phno{width:100%;aspect-ratio:1/1;display:flex;align-items:center;justify-content:center;font-size:11.5px;font-weight:700;color:#9c8590;background:repeating-linear-gradient(45deg,#fbf6f9,#fbf6f9 9px,#f5ebf1 9px,#f5ebf1 18px);border-radius:10px}
  `;
  document.head.appendChild(st);

  const AR='٠١٢٣٤٥٦٧٨٩';
  function normDigits(s){
    return String(s==null?'':s)
      .replace(/[٠-٩]/g,d=>String(AR.indexOf(d)))
      .replace(/[۰-۹]/g,d=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
  }
  let EDQ=-1; /* المنتج المفتوح لتعديل العدد */
  let ASG=-1; /* المنتج المفتوح لتسجيله على عميل */
  let TASG=-1; /* المنتج المفتوح لتسجيله على تاجر جملة */
  const NEWQ_FROM='2026-12-08';
  function itemsOf(b){return (b&&Array.isArray(b.items))?b.items:[];}
  function sumPrice(items){return items.reduce((a,i)=>a+((+i.price||0)*(+i.qty||1)),0);}

  function parseList(txt){
    return normDigits(txt).split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{
      const parts=l.split(/[|｜]/);
      let label='',price='';
      if(parts.length>=2){label=parts[0].trim();price=parts[1].trim();}
      else{
        const m=l.match(/^(.*?)[\s\-–—:]+([\d.,]+)\s*(?:ج\.?م?|جنيه|EGP)?$/i);
        if(m){label=m[1].trim();price=m[2];}
        else{label=l;price='';}
      }
      const q3=parts[2]!=null?parseInt(String(parts[2]).replace(/[^\d]/g,''),10):1;
      return {label:label, price:Number(String(price).replace(/[^\d.]/g,''))||0, qty:(q3>0?q3:1)};
    }).filter(r=>r.label);
  }

  async function urlMapOf(items){
    const map={};
    const paths=[...new Set(items.map(i=>i.photo).filter(Boolean))];
    await Promise.all(paths.map(async p=>{
      try{const u=await signedPhotos([p]);map[p]=u[0]||'';}catch(e){map[p]='';}
    }));
    return map;
  }

  function cardHtml(items,urls,ordQ,isNewBag,edq,asg,tasg,assigned,assignedT){
    ordQ=ordQ||[];assigned=assigned||[];assignedT=assignedT||[];
    return `<div class="bitems">${items.map((i,idx)=>`
      <div class="bitem">
        <div class="bimgwrap">
          <input type="file" class="bup" data-bup="${idx}" accept="image/*" hidden>
          ${urls[i.photo]?`<a href="${urls[i.photo]}" target="_blank" rel="noopener noreferrer"><img class="bimg" src="${urls[i.photo]}" loading="lazy" alt="${esc(i.label||'')}"></a>
            <div class="bph noprint"><button type="button" data-bphoto="${idx}" title="تغيير الصورة">📷 غيّر</button><button type="button" data-brmphoto="${idx}" title="مسح الصورة من غير ما يتمسح المنتج">✕ امسح</button></div>`
          :`<button type="button" class="bimg empty noprint" data-bphoto="${idx}"><span class="bic">📷</span><b>مفيش صورة</b><i>اضغطي تضيفي صورة</i></button>`}
          ${(assigned[idx]||[]).length?`<div class="bband"><span>👤 راح لـ ${esc((assigned[idx]||[]).map(x=>(+x.qty||1)>1?x.name+' ×'+(+x.qty||1):x.name).join('، '))}</span><span>${fmtD((assigned[idx]||[])[0].date)}</span></div>`:''}
        </div>
        <div class="bc"><span class="bn">${esc(i.label||'منتج')}</span><div class="bprow"><span class="bpl">شراء</span><input class="bprice" data-bprice="${idx}" inputmode="decimal" value="${i.price!=null?+i.price:''}" placeholder="0">${(+i.qty||1)>1?`<span class="bpt">× ${(+i.qty)} = ${money((+i.price||0)*(+i.qty||1))}</span>`:''}</div>
          ${(()=>{const oq=ordQ[idx]||0;
            if(!isNewBag||!oq)return `<input class="bqty" data-bqty="${idx}" inputmode="numeric" placeholder="العدد" value="${(+i.qty||1)}">`;
            if(edq===idx)return `<input class="bqty" data-bqty="${idx}" data-ord="${oq}" inputmode="numeric" value="${(+i.qty||1)}"><div class="bwarn" data-bwarn="${idx}" style="display:none"></div>`;
            return `<div class="boq">العدد من الأوردر: ${oq}<button class="beditq" data-beditq="${idx}">✏️ تعديل العدد</button></div>`;})()}
          <input class="bsell${i.sell!=null?' on':''}" data-bsell="${idx}" inputmode="decimal" placeholder="سعر البيع" value="${i.sell!=null?i.sell:''}">
          ${(assignedT[idx]||[]).length?`<div class="bavail" style="background:rgba(112,72,232,.12);color:var(--violet)">🏪 راح لـ ${esc((assignedT[idx]||[]).map(x=>(+x.qty||1)>1?x.name+' ×'+(+x.qty||1):x.name).join('، '))}</div>`:''}
          ${(()=>{const a=assigned[idx]||[],at=assignedT[idx]||[],q=+i.qty||1,aq=a.reduce((s,x)=>s+(+x.qty||1),0)+at.reduce((s,x)=>s+(+x.qty||1),0),av=q-aq;
            if(av<=0)return `<div class="bavail done">✅ خلص — ${q>1?q+' قطع ':''}راح كله (عميل / تاجر)</div>`;
            return `<div class="bavail">متاح ${av}${q>1?' من '+q:''}</div><button class="bassign noprint" data-bassign="${idx}">👤 حطه على عميل</button><button class="bassign tr noprint" data-basgnt="${idx}">🏪 حطه على تاجر جملة</button>`;})()}
          ${(assigned[idx]||[]).length?`<button class="bassign undo noprint" data-bunassign="${idx}">↩️ فك الربط</button>`:''}
          ${(assignedT[idx]||[]).length?`<button class="bassign undo noprint" data-btunassign="${idx}">↩️ فك ربط التاجر</button>`:''}
          ${asg===idx?`<div class="asgbox" data-asgbox="${idx}"></div>`:''}
          ${tasg===idx?`<div class="asgbox" data-tasgbox="${idx}"></div>`:''}</div>
        <button class="bdel noprint" data-bidel="${idx}" title="حذف المنتج">🗑</button>
      </div>`).join('')}</div>`;
  }

  async function injectBagDetail(id){
    const wrap=document.querySelector('.wrap');
    if(!wrap)return;
    const b=(BAGS||[]).find(x=>x.id===+id);
    if(!b)return;
    const items=itemsOf(b);
    /* تطبيع عربي للمقارنة: تشكيل/تطويل، ة-ه، ى-ي، أ-ا، علامات ترقيم */
    const nrm=s=>String(s==null?'':s)
      .replace(/[\u0640]/g,'')
      .replace(/[\u064B-\u0652\u0670]/g,'')
      .replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/ؤ/g,'و').replace(/ئ/g,'ي')
      .replace(/[^\w\u0621-\u064A0-9\s]/g,' ')
      .replace(/\s+/g,' ').trim().toLowerCase();
    const tks=s=>nrm(s).split(' ').filter(Boolean);
    const thit=(a,b)=>!!a&&!!b&&(a===b||(a.length>=3&&b.length>=3&&(a.indexOf(b)===0||b.indexOf(a)===0)));
    const ordList=[];
    try{
      const ords=await getOrders();
      (ords||[]).forEach(o=>(o.ss_order_items||[]).forEach(i=>{
        if(typeof itemBagOf==='function'&&itemBagOf(o,i)!==+id)return;
        const d=nrm(i.description);
        if(!d)return;
        ordList.push({norm:d,toks:tks(i.description),qty:+i.qty||1});
      }));
    }catch(e){}
    /* مين راح لمين: كل قطعة في الباج واسم العميلة اللي خدتها وتاريخها */
    const bagKeyIdx={};
    items.forEach((x,ix)=>{bagKeyIdx[itemKeyOf({description:x.label,size:''})]=ix;});
    const bagLabels=items.map(x=>x.label||'');
    const matchBagIdx=desc=>{
      const k=itemKeyOf({description:desc,size:''});
      if(bagKeyIdx[k]!=null)return bagKeyIdx[k];
      const wt=tks(desc);let hit=-1,hitLen=-1;
      bagLabels.forEach((lab,ix)=>{
        const lt=tks(lab);
        if(wt.length&&wt.every(t=>lt.some(x=>thit(t,x)))){if(wt.length>hitLen){hitLen=wt.length;hit=ix;}}
      });
      if(hit>=0)return hit;
      const L=nrm(desc);let b2=-1,b2len=-1;
      bagLabels.forEach((lab,ix)=>{const ll=nrm(lab);if(!ll)return;if(ll.indexOf(L)>=0||L.indexOf(ll)>=0){if(ll.length>b2len){b2len=ll.length;b2=ix;}}});
      return b2;
    };
    const assigned=[];
    try{
      const ords2=await getOrders();
      (ords2||[]).forEach(o=>(o.ss_order_items||[]).forEach(i=>{
        if(typeof itemBagOf==='function'&&itemBagOf(o,i)!==+id)return;
        const ix=matchBagIdx(i.description);
        if(ix==null||ix<0)return;
        (assigned[ix]=assigned[ix]||[]).push({name:o.customer_name||'عميل',date:i.created_at||o.created_at,itemId:i.id,orderId:o.id,qty:+i.qty||1});
      }));
    }catch(e){}
    /* مين راح لتاجر جملة: من حركات التجار (فاتورة بيع فيها bag) */
    const assignedT=[];
    const traderName={};
    try{
      const trs0=await getTraders();
      (trs0||[]).forEach(t=>{traderName[+t.id]=t.name;});
      const tl=(await getTraderLedgerAll()).filter(r=>!isCancelled(r)&&r.kind==='sale'&&Array.isArray(r.items));
      tl.forEach(r=>{
        r.items.forEach(si=>{
          if(!si||si.bag==null||+si.bag!==+id)return;
          const ix=matchBagIdx(si.desc||'');
          if(ix==null||ix<0)return;
          (assignedT[ix]=assignedT[ix]||[]).push({name:traderName[+r.trader_id]||('تاجر #'+r.trader_id),date:r.entry_date||r.created_at,ledgerId:r.id,traderId:+r.trader_id,qty:+si.qty||1,price:+si.price||0});
        });
      });
    }catch(e){}
    const matchOrd=lab=>{
      const L=nrm(lab);
      if(!L)return 0;
      const lt=tks(lab);
      /* ١) كل كلمات قطعة العميلة موجودة في اسم منتج الباج — نختار الأكثر تفصيلًا */
      let best=0,bestLen=-1;
      ordList.forEach(o=>{
        if(!o.toks.length)return;
        if(!o.toks.every(t=>lt.some(x=>thit(t,x))))return;
        if(o.toks.length>bestLen){bestLen=o.toks.length;best=o.qty;}
      });
      if(best)return best;
      /* ٢) احتواء نصّي بعد التطبيع */
      let b2=0,b2len=-1;
      ordList.forEach(o=>{if(o.norm.indexOf(L)>=0||L.indexOf(o.norm)>=0){if(o.norm.length>b2len){b2len=o.norm.length;b2=o.qty;}}});
      return b2;
    };
    const ordQ=items.map(x=>matchOrd(x.label));
    const isNewBag=String(b.created_at||'')>=NEWQ_FROM;
    const header=wrap.querySelector('.card');
    if(!header)return;
    const urls=await urlMapOf(items);
    const totalItems=sumPrice(items);
    const pieces=items.reduce((a,i)=>a+(+i.qty||1),0);
    const sold=items.filter(i=>i.sell!=null&&+i.sell>0).length;
    const missing=items.length-sold;

    let led=[];
    try{led=(await getSupLedger()).filter(r=>+r.bag_id===+id&&r.kind==='paid');}catch(e){}
    const ledPaid=led.reduce((a,r)=>a+(+r.amount_egp||0),0);
    const paid=(b.paid_override!=null?+b.paid_override:ledPaid);
    const total=(b.value_override!=null?+b.value_override:(+b.supplier_total||totalItems))||totalItems;
    const rem=total-paid;
    const banner=(b.status&&b.status!=='مفتوح'&&b.status!=='اتأكد'&&b.status!=='وصل')
      ? `<div class="binote">${/استلام/.test(b.status)?'⏳ ':'📌 '}${esc(b.status)}</div>` : '';

    const html=`
    <div class="card">
      ${banner}
      <div class="mb"><b>🧾 منتجات الباج (${items.length})</b>${pieces>items.length?`<span class="muted" style="font-size:12px"> · ${pieces} قطعة</span>`:''}</div>
      <div class="muted" style="font-size:12.5px">إجمالي أسعار الشراء: <b>${money(totalItems)}</b> · البيع: <b>${sold}</b> محدد${missing?` · <b style="color:var(--red)">${missing} محتاج تسعير</b>`:''}</div>
      ${items.length?cardHtml(items,urls,ordQ,isNewBag,EDQ,ASG,TASG,assigned,assignedT):'<div class="empty" style="padding:18px 10px"><span class="ic">🧾</span>مفيش منتجات مسجلة في الباج ده لسه</div>'}
      <div class="row noprint" style="margin-top:10px">
        <button class="btn line sm" id="biAdd" style="flex:1">➕ ضيفي منتجات للباج</button>
      </div>
      <div id="biImport" style="display:none;margin-top:10px">
        <div class="field"><label>صور المنتجات (بالترتيب)</label><input id="biFiles" type="file" accept="image/*" multiple></div>
        <div class="muted" id="biCount" style="font-size:12px">مفيش صور مختارة</div>
        <div class="field mt"><label>قائمة المنتجات — كل سطر: الاسم | السعر</label><textarea id="biList" rows="7" placeholder="اسم المنتج | 365"></textarea></div>
        <div class="row"><button class="btn green sm" id="biSave" style="flex:1">حفظ المنتجات</button></div>
        <div class="muted" style="font-size:11.5px;margin-top:6px">لو ضفتي صور جديدة بس، سيبي القائمة فاضية واكتبي أسعارهم في نفس السطور.</div>
      </div>
    </div>
    ${items.length?`<div class="card">
      <div class="mb"><b>💰 حساب الباج</b></div>
      <div class="stats">
        <div class="stat"><b>${money(total)}</b><span>إجمالي الباج</span></div>
        <div class="stat"><b style="color:var(--green)">${money(paid)}</b><span>المدفوع للسيلر</span></div>
        <div class="stat"><b style="color:${rem>0?'var(--red)':'var(--green)'}">${money(rem)}</b><span>المتبقي للسيلر</span></div>
      </div>
    </div>`:''}`;
    header.insertAdjacentHTML('afterend',html);

    // العدد لكل منتج
    const saveQty=async(idx,q)=>{
      const cur=itemsOf(b).slice();
      if(!cur[idx])return;
      if(q===(+cur[idx].qty||1)){EDQ=-1;bagDetail(+id);return;}
      cur[idx].qty=q;
      const {error}=await sb.from('ss_bags').update({items:cur}).eq('id',+id);
      if(error){toast('مش عارف أحفظ العدد');return;}
      b.items=cur;dqBust();EDQ=-1;toast('اتحفظ العدد');bagDetail(+id);
    };
    wrap.querySelectorAll('[data-beditq]').forEach(bn=>{
      bn.onclick=()=>{EDQ=+bn.dataset.beditq;bagDetail(+id);};
    });
    // تعديل سعر الشراء لأي منتج في الباج
    const saveBPrice=async(idx,v)=>{
      const cur=itemsOf(b).slice();
      if(!cur[idx])return;
      const old=(cur[idx].price!=null?+cur[idx].price:0);
      if(v===old){bagDetail(+id);return;}
      cur[idx].price=v;
      const {error}=await sb.from('ss_bags').update({items:cur}).eq('id',+id);
      if(error){toast('مش عارف أحفظ السعر');bagDetail(+id);return;}
      b.items=cur;dqBust();
      const tot=cur.reduce((a,x)=>a+((+x.price||0)*(+x.qty||1)),0);
      const agreed=(b.value_override!=null?+b.value_override:(+b.supplier_total||0));
      toast(agreed>0&&Math.abs(tot-agreed)>0.5?('السعر اتحفظ ✅ مجموع السطور '+money(tot)+' — فرق '+money(tot-agreed)+' عن المتفق عليه'):('السعر اتحفظ ✅ مجموع السطور '+money(tot)));
      bagDetail(+id);
    };
    wrap.querySelectorAll('[data-bprice]').forEach(inp=>{
      inp.onchange=()=>{
        const idx=+inp.dataset.bprice;
        const cur=itemsOf(b).slice();
        if(!cur[idx])return;
        const raw=String(inp.value||'').replace(/[^\d.]/g,'');
        const v=raw===''?0:parseFloat(raw);
        if(!isFinite(v)||v<0){toast('اكتبي سعر صح');inp.value=(cur[idx].price!=null?cur[idx].price:'');return;}
        saveBPrice(idx,v);
      };
    });
    wrap.querySelectorAll('[data-bqty]').forEach(inp=>{
      inp.onchange=()=>{
        const idx=+inp.dataset.bqty;
        const cur=itemsOf(b).slice();
        if(!cur[idx])return;
        const q=parseInt(String(inp.value).replace(/[^\d]/g,''),10);
        if(!(q>0)){toast('العدد لازم يكون 1 أو أكتر');inp.value=(+cur[idx].qty||1);return;}
        const ord=+inp.dataset.ord||0;
        const box=wrap.querySelector('[data-bwarn="'+idx+'"]');
        if(ord&&q!==ord&&box){
          const cust=esc((b.seller_id?'':'')+'');
          box.style.display='block';
          box.innerHTML=`<div style="color:var(--red);font-weight:800;font-size:12px;line-height:1.6;margin-top:6px">⚠️ العدد في أوردر العميلة ${ord} — الرقم اللي كتبتيه ${q} مش مطابق للعميلة صاحبة المنتج. الحفظ هيخلّي الباج مختلف عن أوردرها.</div>
            <div class="row" style="gap:6px;margin-top:6px"><button class="btn green sm" data-byes="${idx}">أيوة، احفظ (${q})</button><button class="btn ghost sm" data-bno="${idx}">رجوع</button></div>`;
          box.querySelector('[data-byes]').onclick=()=>saveQty(idx,q);
          box.querySelector('[data-bno]').onclick=()=>{EDQ=-1;bagDetail(+id);};
          return;
        }
        saveQty(idx,q);
      };
    });

    // ===== حطه على عميل: تسجيل منتج من الباج على عميل =====
    wrap.querySelectorAll('[data-bassign]').forEach(btn=>{
      btn.onclick=()=>{ASG=+btn.dataset.bassign;bagDetail(+id);};
    });
    if(ASG>=0&&items[ASG]){
      const box=wrap.querySelector('[data-asgbox="'+ASG+'"]');
      if(box){
        const idx=ASG,it=items[idx];
        let all=[],custs=[],pcRows=null,pcDue=0;
        try{all=await getOrdersAll();}catch(e){all=[];}
        const seen={};
        (all||[]).forEach(o=>{const k=custKey(o);if(!seen[k]){seen[k]=1;custs.push({key:k,name:o.customer_name||'بدون اسم',phone:o.customer_phone||''});}});
        custs.sort((a,c)=>String(a.name).localeCompare(String(c.name),'ar'));
        try{const pr=await loadBagPrices();const oo=await getOrders();const pc=bagPricing(+id,oo,pr,total);pcRows=pc.rows;pcDue=pc.due;}catch(e){}

        box.innerHTML=`<div style="border-top:1px dashed var(--line);margin-top:8px;padding-top:8px">
          <div class="field" style="margin-bottom:6px"><label>العميل</label>
            <select data-asgcust="${idx}"><option value="">➕ عميل جديد...</option>${custs.map(c=>`<option value="${esc(c.key)}">${esc(c.name)}${c.phone?' · '+esc(c.phone):''}</option>`).join('')}</select></div>
          <div data-asgnewbox="${idx}" style="display:none">
            <div class="field" style="margin-bottom:6px"><label>اسم العميل</label><input data-asgname="${idx}" placeholder="اسم العميل"></div>
            <div class="field" style="margin-bottom:6px"><label>الموبايل (اختياري)</label><input data-asgphone="${idx}" inputmode="tel" placeholder="01xxxxxxxxx"></div>
          </div>
          <div class="row" style="gap:6px">
            <div class="field" style="flex:0 0 78px;margin:0"><label style="font-size:11.5px">العدد</label><input data-asgqty="${idx}" inputmode="numeric" value="1"></div>
            <div class="field" style="flex:1;margin:0"><label style="font-size:11.5px">سعر البيع للقطعة</label><input data-asgprice="${idx}" inputmode="decimal" value="${it.sell!=null?it.sell:''}" placeholder="اكتبي السعر"></div>
          </div>
          <div class="muted" data-asgprev="${idx}" style="font-size:12px;line-height:1.8;margin:6px 0"></div>
          <div class="row" style="gap:6px"><button class="btn green sm" data-asgsave="${idx}" style="flex:1">سجّل على العميل</button><button class="btn ghost sm" data-asgx="${idx}" style="flex:none;width:auto">إلغاء</button></div>
        </div>`;

        const elQ=box.querySelector('[data-asgqty]'),elP=box.querySelector('[data-asgprice]'),
              elCust=box.querySelector('[data-asgcust]'),elNew=box.querySelector('[data-asgnewbox]'),
              elName=box.querySelector('[data-asgname]'),elPhone=box.querySelector('[data-asgphone]'),
              elPrev=box.querySelector('[data-asgprev]');
        const availNow=()=>{const a=assigned[idx]||[];const aq=a.reduce((s2,x)=>s2+(+x.qty||1),0);return Math.max(0,(+it.qty||1)-aq);};
        const getQ=()=>Math.max(1,parseInt(String(elQ.value||'1').replace(/[^\d]/g,''),10)||1);
        const getP=()=>{const v=parseFloat(String(elP.value||'').replace(/[^\d.]/g,''));return (isFinite(v)&&v>0)?v:0;};
        const prev=()=>{
          const qq=getQ(),pp=getP(),line=qq*pp;
          let who='',ordTxt='';
          if(elCust.value){
            const c=custs.find(x=>x.key===elCust.value);who=c?c.name:'';
            const mine=(all||[]).filter(o=>custKey(o)===elCust.value&&o.status!=='ملغي');
            const ord=mine[0];
            if(ord){const t=orderTotals(ord);ordTxt='هيتضاف على أوردر #'+ord.id+': الإجمالي '+money(t.total)+' ← '+money(t.total+line)+' · الباقي عليه '+money(t.rem)+' ← '+money(t.rem+line);}
            else ordTxt='هيتعمل أوردر جديد للعميل ده';
          }else{
            who=String(elName.value||'').trim()||'عميل جديد';
            ordTxt='هيتعمل أوردر جديد للعميل ده';
          }
          const row=pcRows?pcRows.find(x=>x.key===itemKeyOf({description:it.label,size:''})):null;
          let dueTxt;
          if(row&&row.unit!=null){
            const nq=Math.max(row.qty,(row.ordQty||0)+qq);
            const delta=row.unit*(nq-row.qty);
            dueTxt=delta?('مستحق السيلر: '+money(pcDue)+' ← '+money(pcDue+delta)+' (اتحسبت '+nq+' قطعة)'):('مستحق السيلر مش هيتغير ('+money(pcDue)+')');
          }else dueTxt='مستحق السيلر: '+money(pcDue)+' — المنتج لسه مش مسعّر عند السيلر';
          elPrev.innerHTML='<div class="muted">المتاح من القطعة دي: <b>'+availNow()+'</b> من '+(+it.qty||1)+'</div><div><b>'+esc(who)+'</b> · '+esc(it.label)+' × '+qq+' = <b>'+money(line)+'</b></div><div>'+ordTxt+'</div><div>'+dueTxt+'</div>';
        };
        elNew.style.display=elCust.value?'none':'block';
        elCust.onchange=()=>{elNew.style.display=elCust.value?'none':'block';prev();};
        [elQ,elP,elName,elPhone].forEach(inp=>{inp.oninput=prev;inp.onchange=prev;});
        box.querySelector('[data-asgx]').onclick=()=>{ASG=-1;bagDetail(+id);};
        const saveBtn=box.querySelector('[data-asgsave]');
        saveBtn.onclick=async()=>{
          const qq=getQ(),pp=getP();
          if(!(pp>0)){toast('اكتبي سعر البيع الأول');return;}
          const av=availNow();
          if(av<=0){toast('القطعة دي راحت لعميل خلاص');return;}
          if(qq>av){toast('العدد المتاح من القطعة دي '+av);return;}
          let name='',phone='';
          if(elCust.value){const c=custs.find(x=>x.key===elCust.value);name=c.name;phone=c.phone;}
          else{name=String(elName.value||'').trim();phone=String(elPhone.value||'').trim();if(!name){toast('اكتبي اسم العميل');return;}}
          saveBtn.disabled=true;
          try{
            const orders2=await getOrdersAll();
            const k=custKey({customer_name:name,customer_phone:phone});
            const mine=(orders2||[]).filter(o=>custKey(o)===k&&o.status!=='ملغي').sort((a,c)=>String(c.created_at).localeCompare(String(a.created_at)));
            let ordId=mine[0]?+mine[0].id:null;
            if(!ordId){
              const {data,error}=await sb.from('ss_orders').insert({customer_name:name,customer_phone:phone||null,status:'جديد',delivery:'استلام',bag_id:+id,entered_by:(typeof me!=='undefined'&&me)?me.name:null}).select().single();
              if(error)throw error;
              ordId=+data.id;
            }
            const {error:e2}=await sb.from('ss_order_items').insert({order_id:ordId,description:it.label,size:null,qty:qq,price_egp:pp,cost_egp:(+it.price||null),bag_id:+id});
            if(e2)throw e2;
            if(it.sell==null){
              const cur=itemsOf(b).slice();
              if(cur[idx])cur[idx].sell=pp;
              const {error:e3}=await sb.from('ss_bags').update({items:cur}).eq('id',+id);
              if(!e3)b.items=cur;
            }
            dqBust();ASG=-1;toast('اتسجل على '+name+' ✅');
            bagDetail(+id);
          }catch(err){saveBtn.disabled=false;toast('مش عارف أسجل، جربي تاني');}
        };
        prev();
      }
    }

    // ===== حطه على تاجر جملة =====
    wrap.querySelectorAll('[data-basgnt]').forEach(btn=>{
      btn.onclick=()=>{TASG=+btn.dataset.basgnt;bagDetail(+id);};
    });
    if(TASG>=0&&items[TASG]){
      const tbox=wrap.querySelector('[data-tasgbox="'+TASG+'"]');
      if(tbox){
        const idx=TASG,it=items[idx];
        let trs=[];
        try{trs=await getTraders();}catch(e){trs=[];}
        const bal={};
        try{
          (await getTraderLedgerAll()).filter(r=>!isCancelled(r)).forEach(r=>{
            const k=+r.trader_id;bal[k]=bal[k]||{took:0,paid:0};
            if(r.kind==='sale')bal[k].took+=+r.amount_egp||0;else bal[k].paid+=+r.amount_egp||0;
          });
        }catch(e){}
        tbox.innerHTML=`<div style="border-top:1px dashed var(--line);margin-top:8px;padding-top:8px">
          <div class="field" style="margin-bottom:6px"><label>تاجر الجملة</label>
            <select data-tasgtr="${idx}"><option value="">➕ تاجر جديد...</option>${(trs||[]).map(t=>`<option value="${t.id}">${esc(t.name)}${t.phone?' · '+esc(t.phone):''}</option>`).join('')}</select></div>
          <div data-tasgnew="${idx}" style="display:none">
            <div class="field" style="margin-bottom:6px"><label>اسم التاجر</label><input data-tasgname="${idx}" placeholder="اسم التاجر"></div>
            <div class="field" style="margin-bottom:6px"><label>الموبايل (اختياري)</label><input data-tasgphone="${idx}" inputmode="tel" placeholder="01xxxxxxxxx"></div>
          </div>
          <div class="row" style="gap:6px">
            <div class="field" style="flex:0 0 78px;margin:0"><label style="font-size:11.5px">العدد</label><input data-tasgqty="${idx}" inputmode="numeric" value="1"></div>
            <div class="field" style="flex:1;margin:0"><label style="font-size:11.5px">سعر الجملة للقطعة</label><input data-tasgprice="${idx}" inputmode="decimal" value="${it.sell!=null?it.sell:''}" placeholder="اكتبي السعر"></div>
          </div>
          <div class="muted" data-tasgprev="${idx}" style="font-size:12px;line-height:1.8;margin:6px 0"></div>
          <div class="row" style="gap:6px"><button class="btn green sm" data-tasgsave="${idx}" style="flex:1">سجّل على التاجر</button><button class="btn ghost sm" data-tasgx="${idx}" style="flex:none;width:auto">إلغاء</button></div>
        </div>`;
        const elT=tbox.querySelector('[data-tasgtr]'),elTN=tbox.querySelector('[data-tasgnew]'),
              elN=tbox.querySelector('[data-tasgname]'),elPh=tbox.querySelector('[data-tasgphone]'),
              elQ2=tbox.querySelector('[data-tasgqty]'),elP2=tbox.querySelector('[data-tasgprice]'),
              elPv=tbox.querySelector('[data-tasgprev]');
        const availT=()=>{const a=(assigned[idx]||[]).reduce((s,x)=>s+(+x.qty||1),0)+(assignedT[idx]||[]).reduce((s,x)=>s+(+x.qty||1),0);return Math.max(0,(+it.qty||1)-a);};
        const getQ2=()=>Math.max(1,parseInt(String(elQ2.value||'1').replace(/[^\d]/g,''),10)||1);
        const getP2=()=>{const v=parseFloat(String(elP2.value||'').replace(/[^\d.]/g,''));return (isFinite(v)&&v>0)?v:0;};
        const prevT=()=>{
          const qq=getQ2(),pp=getP2(),line=qq*pp;
          let nm='',balTxt='';
          if(elT.value){
            const t=(trs||[]).find(x=>+x.id===+elT.value);
            nm=t?t.name:'';
            const bl=bal[+elT.value]||{took:0,paid:0};
            balTxt='عليه للتاجر: '+money(bl.took-bl.paid)+' ← '+money(bl.took-bl.paid+line);
          }else{nm=String(elN.value||'').trim()||'تاجر جديد';balTxt='هيتعمل حساب تاجر جديد عليه '+money(line);}
          elPv.innerHTML='<div class="muted">المتاح من القطعة دي: <b>'+availT()+'</b> من '+(+it.qty||1)+'</div><div><b>'+esc(nm)+'</b> · '+esc(it.label)+' × '+qq+' = <b>'+money(line)+'</b></div><div>'+balTxt+'</div>';
        };
        elT.onchange=()=>{elTN.style.display=elT.value?'none':'block';prevT();};
        [elQ2,elP2,elN,elPh].forEach(inp=>{inp.oninput=prevT;inp.onchange=prevT;});
        tbox.querySelector('[data-tasgx]').onclick=()=>{TASG=-1;bagDetail(+id);};
        const svT=tbox.querySelector('[data-tasgsave]');
        svT.onclick=async()=>{
          const qq=getQ2(),pp=getP2();
          if(!(pp>0)){toast('اكتبي سعر الجملة الأول');return;}
          const av=availT();
          if(av<=0){toast('القطعة دي راحت خلاص');return;}
          if(qq>av){toast('العدد المتاح من القطعة دي '+av);return;}
          svT.disabled=true;
          try{
            let tid=elT.value?+elT.value:0,name='',phone='';
            if(tid){const t=(trs||[]).find(x=>+x.id===tid);name=t?t.name:'';}
            else{
              name=String(elN.value||'').trim();phone=String(elPh.value||'').trim();
              if(!name){toast('اكتبي اسم التاجر');svT.disabled=false;return;}
              const {data,error}=await sb.from('ss_traders').insert({name,phone:phone||null}).select().single();
              if(error)throw error;
              tid=+data.id;
            }
            const {error:e2}=await sb.from('ss_trader_ledger').insert({trader_id:tid,kind:'sale',amount_egp:qq*pp,note:'من باج '+b.name+' · '+it.label,items:[{desc:it.label,qty:qq,price:pp,bag:+id}],entry_date:cairoDay(new Date())});
            if(e2)throw e2;
            dqBust();TASG=-1;toast('اتسجل على '+name+' ✅');
            bagDetail(+id);
          }catch(err){svT.disabled=false;toast('مش عارف أسجل، جربي تاني');}
        };
        prevT();
      }
    }

    // فك الربط: نشيل القطعة من أوردر العميل (بعد تأكيد)
    wrap.querySelectorAll('[data-bunassign]').forEach(btn=>{
      btn.onclick=async()=>{
        const ix=+btn.dataset.bunassign,a=assigned[ix]||[];
        if(!a.length)return;
        const names=a.map(x=>x.name).join('، ');
        if(!confirm('هفك ربط "'+((items[ix]||{}).label||'المنتج')+'" من '+names+'؟\nهتتشال القطعة من أوردر العميل، ولو الأوردر مبقاش فيه حاجة ومدفعش عليه حاجة هيتشال كمان.'))return;
        for(const x of a){
          const {error}=await sb.from('ss_order_items').delete().eq('id',x.itemId);
          if(error){toast('مش عارف أفك الربط، جربي تاني');return;}
          try{
            const {data:rest}=await sb.from('ss_order_items').select('id').eq('order_id',x.orderId);
            if(!rest||!rest.length){
              const {data:ord}=await sb.from('ss_orders').select('paid_egp').eq('id',x.orderId).single();
              if(ord&&(+ord.paid_egp||0)===0)await sb.from('ss_orders').delete().eq('id',x.orderId);
            }
          }catch(e){}
        }
        dqBust();toast('اتفك الربط ✅');bagDetail(+id);
      };
    });

    // فك ربط التاجر: نلغي فاتورة البيع (السطر بيفضل في السجل ومش محسوب)
    wrap.querySelectorAll('[data-btunassign]').forEach(btn=>{
      btn.onclick=async()=>{
        const ix=+btn.dataset.btunassign,a=assignedT[ix]||[];
        if(!a.length)return;
        const names=a.map(x=>x.name).join('، ');
        if(!confirm('هفك ربط "'+((items[ix]||{}).label||'المنتج')+'" من التاجر '+names+'؟\nفاتورة البيع هتتلغي — هتفضل في السجل بس مش هتتحسب في رصيد التاجر.'))return;
        for(const x of a){
          const {data:row}=await sb.from('ss_trader_ledger').select('*').eq('id',x.ledgerId).single();
          if(!row)continue;
          const {error}=await sb.from('ss_trader_ledger').update({note:cancelStamp()+(row.note?' · '+row.note:'')}).eq('id',row.id);
          if(error){toast('مش عارف أفك الربط، جربي تاني');return;}
          try{await chCancel('ss_trader_ledger',row.id,'إلغاء فاتورة تاجر '+money(+row.amount_egp||0),row);}catch(e){}
        }
        dqBust();toast('اتفك الربط ✅');bagDetail(+id);
      };
    });

    // سعر البيع لكل منتج (سعر الشراء ثابت من قائمة الباج)
    wrap.querySelectorAll('[data-bsell]').forEach(inp=>{
      inp.onchange=async()=>{
        const idx=+inp.dataset.bsell;
        const cur=itemsOf(b).slice();
        if(!cur[idx])return;
        const raw=String(inp.value).replace(/[^\d.]/g,'');
        const v=raw===''?null:Number(raw);
        if(v!==null&&!(v>0)){toast('سعر البيع مش مظبوط');return;}
        if(v===(cur[idx].sell!=null?+cur[idx].sell:null))return;
        cur[idx].sell=v;
        const {error}=await sb.from('ss_bags').update({items:cur}).eq('id',+id);
        if(error){toast('مش عارف أحفظ سعر البيع');return;}
        b.items=cur;dqBust();toast(v!=null?'اتحفظ سعر البيع':'اتشال سعر البيع');
        bagDetail(+id);
      };
    });

    // اخفاء كروت أوردرات العملاء لو الباج مفيهوش أوردرات
    try{
      const orders=await getOrders();
      const hasOrders=(orders||[]).some(o=>+o.bag_id===+id);
      if(items.length&&!hasOrders){
        wrap.querySelectorAll('.card').forEach(c=>{
          if(c===header)return;
          if(/تحصيل الباج/.test(c.textContent))c.remove();
        });
        wrap.querySelectorAll('.stats').forEach(s=>{
          if(/إجمالي أوردرات العملاء/.test(s.textContent)){const p=s.parentElement;if(p&&/إجمالي أوردرات العملاء/.test(p.textContent))s.remove();else s.remove();}
        });
        wrap.querySelectorAll('.empty').forEach(e=>{if(/مفيش أوردرات في الباج/.test(e.textContent))e.remove();});
      }
    }catch(e){}

    // حالة «تم الطلب ولم يتم الاستلام»
    const seg=document.getElementById('bSeg');
    if(seg){
      const ST='تم الطلب ولم يتم الاستلام';
      const sb2=document.createElement('button');
      sb2.textContent='⏳ '+ST;
      if(b.status===ST)sb2.className='on';
      sb2.onclick=async()=>{
        const {error}=await sb.from('ss_bags').update({status:ST}).eq('id',+id);
        if(error){toast('مش عارف أحفظ الحالة');return;}
        b.status=ST;dqBust();toast('اتسجلت الحالة');bagDetail(+id);
      };
      seg.appendChild(sb2);
    }

    // حذف منتج
    wrap.querySelectorAll('[data-bidel]').forEach(btn=>{
      btn.onclick=async()=>{
        const idx=+btn.dataset.bidel;
        const cur=itemsOf(b).slice();
        if(!cur[idx])return;
        if(!confirm('أحذف «'+(cur[idx].label||'المنتج')+'» من الباج؟'))return;
        cur.splice(idx,1);
        const {error}=await sb.from('ss_bags').update({items:cur}).eq('id',+id);
        if(error){toast('مش عارف أحذف');return;}
        b.items=cur;dqBust();toast('اتحذف');
        bagDetail(+id);
      };
    });

    // صورة المنتج: إضافة أو تغيير أو شيل
    const savePhoto=async(idx,file)=>{
      if(!file)return;
      toast('بترفع الصورة...');
      try{
        const blob=await compressPhoto(file);
        const path='ss/bag-'+id+'-'+idx+'-'+Date.now()+'.jpg';
        await uploadPhoto(path,blob,'image/jpeg');
        const cur=itemsOf(b).slice();
        cur[idx]=Object.assign({},cur[idx],{photo:path});
        const {error}=await sb.from('ss_bags').update({items:cur}).eq('id',+id);
        if(error)throw error;
        b.items=cur;dqBust();toast('الصورة اتحفظت ✅');bagDetail(+id);
      }catch(e){console.warn(e);toast('مش عارف أرفع الصورة، جربي تاني');}
    };
    wrap.querySelectorAll('input[data-bup]').forEach(inp=>{
      inp.onchange=()=>{const f=inp.files&&inp.files[0];if(f)savePhoto(+inp.dataset.bup,f);};
    });
    wrap.querySelectorAll('[data-bphoto]').forEach(btn=>{
      btn.onclick=e=>{e.preventDefault();const inp=wrap.querySelector('input[data-bup="'+btn.dataset.bphoto+'"]');if(inp)inp.click();};
    });
    wrap.querySelectorAll('[data-brmphoto]').forEach(btn=>{
      btn.onclick=async e=>{
        e.preventDefault();
        const idx=+btn.dataset.brmphoto;
        if(!confirm('أشيل صورة «'+((itemsOf(b)[idx]||{}).label||'المنتج')+'»؟\nالمنتج وسعره مش هيتغيروا — الصورة بس اللي هتتشال.'))return;
        const cur=itemsOf(b).slice();
        cur[idx]=Object.assign({},cur[idx],{photo:null});
        const {error}=await sb.from('ss_bags').update({items:cur}).eq('id',+id);
        if(error){toast('مش عارف أشيل الصورة');return;}
        b.items=cur;dqBust();toast('الصورة اتشالت — المنتج وسعره زي ما هما ✅');bagDetail(+id);
      };
    });

    // بانل الإضافة
    const btnAdd=document.getElementById('biAdd');
    const panel=document.getElementById('biImport');
    if(btnAdd&&panel)btnAdd.onclick=()=>{panel.style.display=panel.style.display==='none'?'block':'none';};
    let picked=[];
    const fileEl=document.getElementById('biFiles');
    const cntEl=document.getElementById('biCount');
    if(fileEl)fileEl.addEventListener('change',e=>{
      picked=picked.concat([...(e.target.files||[])]);
      if(cntEl)cntEl.textContent=picked.length?picked.length+' صورة مختارة':'مفيش صور مختارة';
    });
    const saveBtn=document.getElementById('biSave');
    if(saveBtn)saveBtn.onclick=async()=>{
      const rows=parseList(document.getElementById('biList').value);
      if(!rows.length){toast('اكتبي المنتجات الأول');return;}
      if(picked.length&&picked.length!==rows.length){toast('عدد الصور ('+picked.length+') مش زي عدد السطور ('+rows.length+')');return;}
      saveBtn.disabled=true;const old=saveBtn.textContent;saveBtn.textContent='بتحفظ...';
      try{
        const cur=itemsOf(b).slice();
        const base=Date.now();
        for(let i=0;i<rows.length;i++){
          let path=null;
          if(picked[i]){
            const blob=await compressPhoto(picked[i]);
            path='ss/bag-'+id+'-'+base+'-'+i+'.jpg';
            await uploadPhoto(path,blob,'image/jpeg');
          }
          cur.push({label:rows[i].label,price:rows[i].price,qty:rows[i].qty||1,sell:null,photo:path});
        }
        const {error}=await sb.from('ss_bags').update({items:cur}).eq('id',+id);
        if(error)throw error;
        b.items=cur;dqBust();toast('اتحفظ '+rows.length+' منتج');
        bagDetail(+id);
      }catch(e){console.warn(e);toast('حصلت مشكلة في الحفظ');saveBtn.disabled=false;saveBtn.textContent=old;}
    };
  }

  async function injectSheet(id){
    const b=(BAGS||[]).find(x=>x.id===+id);
    if(!b)return;
    const items=itemsOf(b);
    if(!items.length)return;
    const grid=document.querySelector('.photogrid');
    if(!grid)return;
    const urls=await urlMapOf(items);
    grid.insertAdjacentHTML('beforeend',items.map(i=>`
      <div class="phcard">
        ${urls[i.photo]?`<img src="${urls[i.photo]}" loading="lazy">`:'<div class="phno">📷 مفيش صورة</div>'}
        <div class="phcap"><b>${esc(i.label||'منتج')}</b><br><span>${money(i.price||0)}</span></div>
      </div>`).join(''));
    const foot=document.querySelector('.invfoot');
    if(foot){
      const m=foot.textContent.match(/(\d+)\s*صورة/);
      foot.textContent=foot.textContent.replace(/(\d+)\s*صورة/,(m?+m[1]:0)+items.length+' صورة');
    }
  }

  async function patchTiles(){
    document.querySelectorAll('a.bagtile').forEach(t=>{
      const m=(t.getAttribute('href')||'').match(/#\/bags\/(\d+)/);
      if(!m)return;
      const b=(BAGS||[]).find(x=>x.id===+m[1]);
      if(!b)return;
      const n=itemsOf(b).length;
      if(!n)return;
      const sp=[...t.querySelectorAll('span')].find(s=>/أوردر/.test(s.textContent));
      const noOrders=!!sp&&/^\s*0\s*أوردر/.test(sp.textContent);
      if(sp)sp.textContent=n+' منتج';
      if(noOrders){
        const prog=t.querySelector('.prog');if(prog)prog.remove();
        [...t.querySelectorAll('span')].forEach(x=>{if(/متبقي تحصيل|اتحصل بالكامل|زيادة تحصيل/.test(x.textContent))x.remove();});
      }
    });
  }

  function wrapFn(name,after){
    const orig=window[name];
    if(typeof orig!=='function')return;
    window[name]=async function(){
      const r=await orig.apply(this,arguments);
      try{await after.apply(this,arguments);}catch(e){console.warn('[bagitems]',e);}
      return r;
    };
  }
  wrapFn('bagDetail',injectBagDetail);
  wrapFn('photoSheetScreen',injectSheet);
  wrapFn('bagsScreen',patchTiles);
})();
