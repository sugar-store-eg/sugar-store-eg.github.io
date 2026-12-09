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
  .binote{font-size:12.5px;font-weight:700;color:var(--violet);background:rgba(112,72,232,.09);border:1px solid rgba(112,72,232,.25);border-radius:12px;padding:7px 10px;margin-bottom:8px;text-align:center}
  `;
  document.head.appendChild(st);

  const AR='٠١٢٣٤٥٦٧٨٩';
  function normDigits(s){
    return String(s==null?'':s)
      .replace(/[٠-٩]/g,d=>String(AR.indexOf(d)))
      .replace(/[۰-۹]/g,d=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
  }
  let EDQ=-1; /* المنتج المفتوح لتعديل العدد */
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

  function cardHtml(items,urls,ordQ,isNewBag,edq){
    ordQ=ordQ||[];
    return `<div class="bitems">${items.map((i,idx)=>`
      <div class="bitem">
        ${urls[i.photo]?`<a href="${urls[i.photo]}" target="_blank" rel="noopener noreferrer"><img class="bimg" src="${urls[i.photo]}" loading="lazy" alt="${esc(i.label||'')}"></a>`:`<div class="bimg"></div>`}
        <div class="bc"><span class="bn">${esc(i.label||'منتج')}</span><span class="bp">شراء ${money(i.price||0)}${(+i.qty||1)>1?' × '+(+i.qty)+' = '+money((+i.price||0)*(+i.qty||1)):''}</span>
          ${(()=>{const oq=ordQ[idx]||0;
            if(!isNewBag||!oq)return `<input class="bqty" data-bqty="${idx}" inputmode="numeric" placeholder="العدد" value="${(+i.qty||1)}">`;
            if(edq===idx)return `<input class="bqty" data-bqty="${idx}" data-ord="${oq}" inputmode="numeric" value="${(+i.qty||1)}"><div class="bwarn" data-bwarn="${idx}" style="display:none"></div>`;
            return `<div class="boq">العدد من الأوردر: ${oq}<button class="beditq" data-beditq="${idx}">✏️ تعديل العدد</button></div>`;})()}
          <input class="bsell${i.sell!=null?' on':''}" data-bsell="${idx}" inputmode="decimal" placeholder="سعر البيع" value="${i.sell!=null?i.sell:''}"></div>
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
      ${items.length?cardHtml(items,urls,ordQ,isNewBag,EDQ):'<div class="empty" style="padding:18px 10px"><span class="ic">🧾</span>مفيش منتجات مسجلة في الباج ده لسه</div>'}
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
        ${urls[i.photo]?`<img src="${urls[i.photo]}" loading="lazy">`:'<img alt="">'}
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
