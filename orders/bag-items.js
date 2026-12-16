/* منتجات الباج — صور وأسعار لكل باج
   بتتخزن في ss_bags.items (JSON): [{label, price, photo}]
   الصور في storage bucket order-photos تحت bagitems/<bagId>/
*/
(function(){
  if(window.__bagItemsLoaded)return;
  window.__bagItemsLoaded=1;
  let BSHEET=null,BSHEETID=null;

  const st=document.createElement('style');
  st.textContent=`
  /* ===== كارت المنتج المقفول + الشيت (v130) ===== */
  .bitems.v2{display:block;margin-top:10px}
  .bitem.v2{position:relative;display:flex;flex-direction:row;align-items:center;gap:11px;border:1px solid var(--calm-line);border-radius:18px;background:var(--card);padding:10px 12px;margin-bottom:9px;box-shadow:0 1px 2px rgba(18,40,48,.03)}
  .bitem.v2 .bi-ph{width:62px;height:62px;border-radius:14px;object-fit:cover;border:1px solid var(--calm-line);flex:0 0 62px;background:var(--calm-line2);display:block}
  .bitem.v2 .bi-ph.empty{display:grid;place-items:center;font-size:19px;color:var(--calm-ink3);padding:0}
  .bitem.v2 .bi-in{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:3px}
  .bitem.v2 .bn{font-size:13.5px;font-weight:800;line-height:1.3;color:var(--calm-ink);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .bitem.v2 .bi-pr{display:flex;align-items:baseline;gap:5px;font-size:11.5px;line-height:1.25;color:var(--calm-ink3);white-space:nowrap;overflow:hidden}
  .bitem.v2 .bi-pr b{font-weight:800;color:var(--calm-ink2);font-variant-numeric:tabular-nums}
  .bitem.v2 .bi-pr b.sell{color:var(--calm-brand)}
  .bitem.v2 .bi-pr b.off{color:var(--calm-ink3);font-weight:700}
  .bitem.v2 .bi-pr .dot{width:3px;height:3px;border-radius:99px;background:currentColor;opacity:.45;flex:none;transform:translateY(-1px)}
  .bitem.v2 .bi-st{display:flex;gap:5px;flex-wrap:nowrap;overflow:hidden}
  .bi-chip{border-radius:99px;padding:1.5px 8px;font-size:10.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:0 1 auto;min-width:0;line-height:1.45}
  .bi-chip.cust{background:var(--calm-green-t);color:var(--calm-green)}
  .bi-chip.trad{background:#f0ebff;color:#7048e8}
  .bi-chip.av{background:var(--calm-amber-t);color:var(--calm-amber)}
  .bi-chip.done{background:var(--calm-line2);color:var(--calm-ink2)}
  .bitem.v2 .bi-dots{width:44px;height:44px;border-radius:12px;border:0;background:transparent;color:var(--calm-ink3);flex:0 0 44px;display:grid;place-items:center;padding:0;line-height:1;align-self:center;margin-inline-start:-6px}
  .bitem.v2 .bi-dots svg{width:17px;height:17px}
  .bitem.v2 .bi-dots:active{background:var(--calm-line2)}
  .bsheet{display:none;position:fixed;inset:0;z-index:9998}
  .bsheet.on{display:block}
  .bsh-bg{position:absolute;inset:0;background:rgba(42,33,36,.45)}
  .bsh-panel{position:absolute;left:0;right:0;bottom:0;background:var(--card);border-radius:20px 20px 0 0;padding:12px 14px calc(16px + env(safe-area-inset-bottom));max-height:84vh;overflow-y:auto;box-shadow:0 -8px 24px rgba(42,33,36,.18);animation:bshup .18s ease}
  @keyframes bshup{from{transform:translateY(16%)}to{transform:none}}
  .bsh-top{display:flex;align-items:center;gap:8px;margin-bottom:10px}
  .bsh-top .bsh-t{flex:1;min-width:0;font-size:13.5px;font-weight:800;line-height:1.3}
  .bsh-x{width:32px;height:32px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink2);font-size:13px;flex:none;padding:0}
  .bsh-row{display:flex;align-items:center;gap:8px;margin-bottom:8px}
  .bsh-row label{font-size:11.5px;font-weight:800;color:var(--ink2);flex:none;width:56px}
  .bsh-row .bprice,.bsh-row .bsell,.bsh-row .bqty{flex:1;min-width:0;border:1px solid var(--line);border-radius:10px;padding:8px 10px;font-size:13px;background:var(--soft);color:var(--ink);margin:0}
  .bsh-row .boq{flex:1;font-size:12px;color:var(--ink2)}
  .bsh-actions{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:4px}
  .bsh-actions .bassign,.bsh-actions .bdel{position:static!important;width:auto!important;height:auto!important;border-radius:11px;padding:10px 6px;font-size:12px;font-weight:800;border:1px solid var(--line);background:var(--card);color:var(--ink);margin:0;box-shadow:none}
  .bsh-actions .bassign.tr{background:var(--violet-soft);border-color:#e2d8ff;color:var(--violet)}
  .bsh-actions .bassign.undo{background:var(--amber-soft);border-color:#f3e3c9;color:var(--amber)}
  .bsh-actions .bdel{background:var(--red-soft);border-color:#f3d9d7;color:var(--red);grid-column:1/-1}
  .bsheet .bavail{margin:0 0 8px}
  .bsh-save{display:block;width:100%;border:0;border-radius:12px;background:var(--pink);color:#fff;font-family:inherit;font-size:13.5px;font-weight:800;padding:12px;margin:4px 0 6px;box-shadow:0 2px 8px rgba(214,51,108,.22)}
  .bsh-save[disabled]{opacity:.6}
  .bsh-hint{font-size:11px;color:var(--ink2);text-align:center;margin:0 0 8px}
  .bsh-grab{display:flex;justify-content:center;padding:0 0 10px;touch-action:none;cursor:grab}
  .bsh-grab span{width:46px;height:5px;border-radius:99px;background:var(--line);display:block}
  .bsh-ask{display:none;position:absolute;inset:0;z-index:3;background:rgba(42,33,36,.4);align-items:center;justify-content:center;padding:18px}
  .bsh-ask.on{display:flex}
  .ask-c{background:var(--card);border-radius:16px;padding:16px;width:100%;max-width:300px;text-align:center;box-shadow:0 10px 30px rgba(42,33,36,.25)}
  .ask-c b{display:block;font-size:14px;margin-bottom:4px}
  .ask-c p{font-size:12px;color:var(--ink2);margin:0 0 12px;line-height:1.5}
  .ask-c .btn{display:block;width:100%;margin-bottom:7px}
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
  /* ===== v152: حالة وصول المنتج ===== */
  .bi-chip.stbtn{border:0;font-family:inherit;cursor:pointer;padding:2px 9px;line-height:1.5}
  .bi-chip.st-ok{background:var(--calm-green-t);color:var(--calm-green)}
  .bi-chip.st-in{background:var(--calm-amber-t);color:var(--calm-amber)}
  .bitem.v2 .bi-meta{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;font-size:10.5px;color:var(--calm-ink3);overflow:hidden;line-height:1.45;word-break:break-word}
  .bitem.v2 .bi-meta b{font-weight:800;color:var(--calm-ink2)}
  .bstat{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px}
  .bstat span{font-size:11px;font-weight:800;border-radius:99px;padding:3px 9px;line-height:1.5}
  .bstat .ok{background:var(--calm-green-t);color:var(--calm-green)}
  .bstat .pend{background:var(--calm-amber-t);color:var(--calm-amber)}
  .bstat .due{background:var(--red-soft);color:var(--red)}
  .bseg{display:flex;gap:5px;flex:1;min-width:0}
  .bseg button{flex:1;border:1px solid var(--line);background:var(--soft);color:var(--ink2);font-family:inherit;font-size:11.5px;font-weight:800;border-radius:10px;padding:7px 4px;line-height:1.3}
  .bseg button.on{background:var(--pink);border-color:var(--pink);color:#fff}
  .bsh-row .bnote,.bsh-row .beta{flex:1;min-width:0;border:1px solid var(--line);border-radius:10px;padding:8px 10px;font-size:12.5px;background:var(--soft);color:var(--ink);margin:0;font-family:inherit}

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
  /* v152: حالة المنتج — لو متسجلتش، باجات «وصل» بتتحسب واصلة */
  function stOf(bag,item){
    const v=(item&&item.st)?item.st:'';
    if(v==='ok')return 'ok';
    if(v==='in')return 'in';
    return (bag&&bag.status==='وصل')?'ok':'in';
  }
  /* v152: صياغة تاريخ الوصول المتوقع */
  function etaText(v){
    const s=String(v||'').slice(0,10);
    if(!s)return '';
    try{
      const d=new Date(s+'T00:00:00');
      if(isNaN(d.getTime()))return s;
      const day=(typeof cairoDay==='function')?cairoDay(d):d.toISOString().slice(0,10);
      const today=(typeof cairoDay==='function')?cairoDay(new Date()):new Date().toISOString().slice(0,10);
      const diff=Math.round((new Date(day+'T00:00:00')-new Date(today+'T00:00:00'))/86400000);
      if(diff===0)return 'النهاردة';
      if(diff===1)return 'بكرة';
      if(diff===-1)return 'امبارح';
      if(diff<0)return 'فات معاده ('+d.toLocaleDateString('ar-EG',{day:'numeric',month:'short'})+')';
      return d.toLocaleDateString('ar-EG',{day:'numeric',month:'long'});
    }catch(e){return s;}
  }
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

  function cardHtml(items,urls,ordQ,isNewBag,edq,asg,tasg,assigned,assignedT,defSt){
    ordQ=ordQ||[];assigned=assigned||[];assignedT=assignedT||[];
    const DOTS='<svg viewBox="0 0 16 16" fill="currentColor"><circle cx="3" cy="8" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="13" cy="8" r="1.5"/></svg>';
    const nmOf=arr=>arr.map(x=>(+x.qty||1)>1?x.name+' \u00d7'+(+x.qty||1):x.name).join('\u060c ');
    return `<div class="bitems v2">${items.map((i,idx)=>{
      const q=+i.qty||1,a=assigned[idx]||[],at=assignedT[idx]||[];
      const aq=a.reduce((s,x)=>s+(+x.qty||1),0)+at.reduce((s,x)=>s+(+x.qty||1),0),av=q-aq;
      const stv=i.st?((i.st==='ok')?'ok':'in'):((defSt==='ok')?'ok':'in');
      const stPill=`<button type="button" class="bi-chip stbtn ${stv==='ok'?'st-ok':'st-in'}" data-bst="${idx}" title="دوس لتغيير الحالة">${stv==='ok'?'✅ وصل':'⏳ لسه ما وصلش'}</button>`;
      const stMeta=(i.stNote||i.stEta)?`<span class="bi-meta">${i.stNote?`📝 ${esc(i.stNote)}`:''}${i.stEta?`${i.stNote?' · ':''}⏰ <b>${esc(etaText(i.stEta))}</b>`:''}</span>`:'';
      let chips='';
      if(a.length)chips+=`<span class="bi-chip cust">\ud83d\udc64 ${esc(nmOf(a))}</span>`;
      if(at.length)chips+=`<span class="bi-chip trad">\ud83c\udfea ${esc(nmOf(at))}</span>`;
      if(!a.length&&!at.length)chips+=av>0?`<span class="bi-chip av">\u0645\u062a\u0627\u062d ${av}${q>1?' \u0645\u0646 '+q:''}</span>`:`<span class="bi-chip done">\u2705 \u062e\u0644\u0635</span>`;
      const price=`<span>\u0634\u0631\u0627\u0621</span><b>${i.price!=null?+i.price:0}</b><i class="dot"></i>`+(i.sell!=null?`<span>\u0628\u064a\u0639</span><b class="sell">${+i.sell} \u062c.\u0645</b>`:`<span>\u0628\u064a\u0639</span><b class="off">\u2014</b>`);
      return `<div class="bitem v2" data-bi="${idx}">
        <input type="file" class="bup" data-bup="${idx}" accept="image/*" hidden>
        ${urls[i.photo]?`<a href="${urls[i.photo]}" target="_blank" rel="noopener noreferrer"><img class="bi-ph" src="${urls[i.photo]}" loading="lazy" alt="${esc(i.label||'')}"></a>`:`<button type="button" class="bi-ph empty noprint" data-bphoto="${idx}"><span>\ud83d\udcf7</span></button>`}
        <div class="bi-in">
          <span class="bn">${esc(i.label||'\u0645\u0646\u062a\u062c')}</span>
          <span class="bi-pr">${price}</span>
          <span class="bi-st">${stPill}</span>
          ${stMeta}
          ${chips?`<span class="bi-st">${chips}</span>`:''}
        </div>
        <button type="button" class="bi-dots noprint" data-bopen="${idx}" title="\u062e\u064a\u0627\u0631\u0627\u062a \u0627\u0644\u0645\u0646\u062a\u062c">${DOTS}</button>
        <div class="bsheet${BSHEET===idx?' on':''}" data-bsheet="${idx}">
          <div class="bsh-bg" data-bclose="${idx}"></div>
          <div class="bsh-panel">
            <div class="bsh-grab" data-bgrab="${idx}"><span></span></div>
            <div class="bsh-top"><span class="bsh-t">${esc(i.label||'\u0645\u0646\u062a\u062c')}</span><button type="button" class="bsh-x" data-bclose="${idx}">\u2715</button></div>
            <div class="bsh-row"><label>\u0634\u0631\u0627\u0621</label><input class="bprice" data-bprice="${idx}" inputmode="decimal" value="${i.price!=null?+i.price:''}" placeholder="0">${q>1?`<span class="bpt">\u00d7 ${q} = ${money((+i.price||0)*q)}</span>`:''}</div>
            ${(()=>{const oq=ordQ[idx]||0;
              if(!isNewBag||!oq)return `<div class="bsh-row"><label>\u0627\u0644\u0639\u062f\u062f</label><input class="bqty" data-bqty="${idx}" inputmode="numeric" placeholder="\u0627\u0644\u0639\u062f\u062f" value="${q}"></div>`;
              if(edq===idx)return `<div class="bsh-row"><label>\u0627\u0644\u0639\u062f\u062f</label><input class="bqty" data-bqty="${idx}" data-ord="${oq}" inputmode="numeric" value="${q}"></div><div class="bwarn" data-bwarn="${idx}" style="display:none"></div>`;
              return `<div class="bsh-row"><label>\u0627\u0644\u0639\u062f\u062f</label><div class="boq">\u0627\u0644\u0639\u062f\u062f \u0645\u0646 \u0627\u0644\u0623\u0648\u0631\u062f\u0631: ${oq}<button class="beditq" data-beditq="${idx}">\u270f\ufe0f \u062a\u0639\u062f\u064a\u0644 \u0627\u0644\u0639\u062f\u062f</button></div></div>`;})()}
            <div class="bsh-row"><label>\u0633\u0639\u0631 \u0627\u0644\u0628\u064a\u0639</label><input class="bsell${i.sell!=null?' on':''}" data-bsell="${idx}" inputmode="decimal" placeholder="\u0633\u0639\u0631 \u0627\u0644\u0628\u064a\u0639" value="${i.sell!=null?i.sell:''}"></div>
            <div class="bsh-row"><label>الوصول</label><div class="bseg" data-bseg="${idx}"><button type="button" data-bsegv="in" class="${stv==='in'?'on':''}">⏳ لسه ما وصلش</button><button type="button" data-bsegv="ok" class="${stv==='ok'?'on':''}">✅ وصل</button></div></div>
            <div class="bsh-row"><label>ملاحظات</label><input class="bnote" data-bnote="${idx}" value="${esc(i.stNote||'')}" placeholder="مثال: كلمت المكتب، هيجي بكرة"></div>
            <div class="bsh-row"><label>متوقع يوصل</label><input class="beta" type="date" data-beta="${idx}" value="${esc(i.stEta||'')}"></div>
            ${at.length?`<div class="bavail" style="background:rgba(112,72,232,.12);color:var(--violet)">\ud83c\udfea \u0631\u0627\u062d \u0644\u0640 ${esc(nmOf(at))}</div>`:''}
            ${a.length?`<div class="bavail" style="background:rgba(43,138,62,.12);color:var(--green)">\ud83d\udc64 \u0631\u0627\u062d \u0644\u0640 ${esc(nmOf(a))}</div>`:''}
            ${av<=0?`<div class="bavail done">\u2705 \u062e\u0644\u0635 \u2014 ${q>1?q+' \u0642\u0637\u0639 ':''}\u0631\u0627\u062d \u0643\u0644\u0647 (\u0639\u0645\u064a\u0644 / \u062a\u0627\u062c\u0631)</div>`:`<div class="bavail">\u0645\u062a\u0627\u062d ${av}${q>1?' \u0645\u0646 '+q:''}</div>`}
            <button type="button" class="bsh-save" data-bsave="${idx}">\ud83d\udcbe \u062d\u0641\u0638</button>
            <div class="bsh-hint">\u0644\u0648 \u0642\u0641\u0644\u062a\u064a \u0627\u0644\u0644\u0648\u062d\u0629 \u0645\u0646 \u063a\u064a\u0631 \u062d\u0641\u0638\u060c \u0627\u0644\u062a\u0639\u062f\u064a\u0644\u0627\u062a \u0645\u0634 \u0647\u062a\u062a\u0637\u0628\u0642</div>
            <div class="bsh-actions">
              ${av>0?`<button class="bassign noprint" data-bassign="${idx}">\ud83d\udc64 \u062d\u0637\u0647 \u0639\u0644\u0649 \u0639\u0645\u064a\u0644</button><button class="bassign tr noprint" data-basgnt="${idx}">\ud83c\udfea \u062d\u0637\u0647 \u0639\u0644\u0649 \u062a\u0627\u062c\u0631 \u062c\u0645\u0644\u0629</button>`:''}
              ${a.length?`<button class="bassign undo noprint" data-bunassign="${idx}">\u21a9\ufe0f \u0641\u0643 \u0627\u0644\u0631\u0628\u0637</button>`:''}
              ${at.length?`<button class="bassign undo noprint" data-btunassign="${idx}">\u21a9\ufe0f \u0641\u0643 \u0631\u0628\u0637 \u0627\u0644\u062a\u0627\u062c\u0631</button>`:''}
              <button class="bassign noprint" data-bphoto="${idx}">\ud83d\udcf7 ${urls[i.photo]?'\u063a\u064a\u0651\u0631 \u0627\u0644\u0635\u0648\u0631\u0629':'\u0636\u064a\u0641\u064a \u0635\u0648\u0631\u0629'}</button>
              ${urls[i.photo]?`<button class="bassign noprint" data-brmphoto="${idx}">\u2715 \u0627\u0645\u0633\u062d \u0627\u0644\u0635\u0648\u0631\u0629</button>`:''}
              <button class="bdel noprint" data-bidel="${idx}">\ud83d\uddd1 \u062d\u0630\u0641 \u0627\u0644\u0645\u0646\u062a\u062c</button>
            </div>
            ${asg===idx?`<div class="asgbox" data-asgbox="${idx}"></div>`:''}
            ${tasg===idx?`<div class="asgbox" data-tasgbox="${idx}"></div>`:''}
          </div>
          <div class="bsh-ask" data-askbox="${idx}">
            <div class="ask-c">
              <b>\u0641\u064a\u0647 \u062a\u0639\u062f\u064a\u0644\u0627\u062a \u0645\u0634 \u0645\u062d\u0641\u0648\u0638\u0629</b>
              <p>\u062a\u062d\u0628 \u0623\u062d\u0641\u0638\u0647\u0627 \u0642\u0628\u0644 \u0645\u0627 \u0623\u0642\u0641\u0644 \u0627\u0644\u0644\u0648\u062d\u0629\u061f</p>
              <button type="button" class="btn sm" data-bask="save" data-askidx="${idx}">\ud83d\udcbe \u062d\u0641\u0638</button>
              <button type="button" class="btn ghost sm" data-bask="drop" data-askidx="${idx}">\ud83d\uddd1 \u062a\u062c\u0627\u0647\u0644 \u0627\u0644\u062a\u0639\u062f\u064a\u0644\u0627\u062a</button>
              <button type="button" class="btn line sm" data-bask="back" data-askidx="${idx}">\u21a9\ufe0f \u0631\u062c\u0648\u0639 \u0644\u0644\u0648\u062d\u0629</button>
            </div>
          </div>
        </div>
      </div>`;}).join('')}</div>`;
  }

  async function injectBagDetail(id){
    const wrap=document.querySelector('.wrap');
    if(!wrap)return;
    const b=(BAGS||[]).find(x=>x.id===+id);
    if(!b)return;
    if(BSHEETID!==+id){BSHEET=null;BSHEETID=+id;}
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
    const defSt=(b.status==='وصل')?'ok':'in';
    const arrivedN=items.filter(x=>stOf(b,x)==='ok').length;
    const pendingN=items.length-arrivedN;
    const todayD=cairoDay(new Date());
    const etaDue=items.filter(x=>stOf(b,x)!=='ok'&&x.stEta&&String(x.stEta)<=todayD);

    let led=[];
    try{led=(await getSupLedger()).filter(r=>+r.bag_id===+id&&r.kind==='paid');}catch(e){}
    const ledPaid=led.reduce((a,r)=>a+(+r.amount_egp||0),0);
    const paid=(b.paid_override!=null?+b.paid_override:ledPaid);
    const total=(b.value_override!=null?+b.value_override:(+b.supplier_total||totalItems))||totalItems;
    const rem=total-paid;
    /* v155: «المتبقي للسيلر» من إجمالي المستحق للسيلر (نفس رقم قسم «حسابي مع السيلر») */
    let pcDueV=null;
    try{const pr0=await loadBagPrices();const oo0=await getOrders();const pcv=bagPricing(+id,oo0,pr0,total);if(pcv&&pcv.due!=null)pcDueV=+pcv.due;}catch(e){}
    const dueSeller=(pcDueV!=null?pcDueV:totalItems);
    const paidSeller=ledPaid;
    const remSeller=dueSeller-paidSeller;
    const banner=(b.status&&b.status!=='مفتوح'&&b.status!=='اتأكد'&&b.status!=='وصل')
      ? `<div class="binote">${/استلام/.test(b.status)?'⏳ ':'📌 '}${esc(b.status)}</div>` : '';

    const html=`
    <div class="card">
      ${banner}
      <div class="mb"><b>🧾 منتجات الباج (${items.length})</b>${pieces>items.length?`<span class="muted" style="font-size:12px"> · ${pieces} قطعة</span>`:''}</div>
      <div class="muted" style="font-size:12.5px">إجمالي أسعار الشراء: <b>${money(totalItems)}</b> · البيع: <b>${sold}</b> محدد${missing?` · <b style="color:var(--red)">${missing} محتاج تسعير</b>`:''}</div>
      ${items.length?`<div class="bstat"><span class="ok">✅ وصل ${arrivedN}</span><span class="pend">⏳ لسه ما وصلش ${pendingN}</span>${etaDue.length?`<span class="due">⏰ ${etaDue.length} متوقع النهاردة أو فات معاده</span>`:''}</div>`:''}
      ${items.length?cardHtml(items,urls,ordQ,isNewBag,EDQ,ASG,TASG,assigned,assignedT,defSt):'<div class="empty" style="padding:18px 10px"><span class="ic">🧾</span>مفيش منتجات مسجلة في الباج ده لسه</div>'}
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
        <div class="stat"><b>${money(dueSeller)}</b><span>المستحق للسيلر</span></div>
        <div class="stat"><b style="color:var(--green)">${money(paidSeller)}</b><span>المدفوع للسيلر</span></div>
        <div class="stat"><b style="color:${remSeller>0?'var(--red)':'var(--green)'}">${money(remSeller)}</b><span>المتبقي للسيلر</span></div>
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
      b.items=cur;dqBust();if(typeof syncBagSellerTotal==='function'){try{syncBagSellerTotal(+id).catch(function(){});}catch(e){}}EDQ=-1;toast('اتحفظ العدد');bagDetail(+id);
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
      b.items=cur;dqBust();if(typeof syncBagSellerTotal==='function'){try{syncBagSellerTotal(+id).catch(function(){});}catch(e){}}
      const tot=cur.reduce((a,x)=>a+((+x.price||0)*(+x.qty||1)),0);
      const agreed=(b.value_override!=null?+b.value_override:0);
      toast(agreed>0&&Math.abs(tot-agreed)>0.5?('السعر اتحفظ ✅ مجموع السطور '+money(tot)+' — فرق '+money(tot-agreed)+' عن المتفق عليه'):('السعر اتحفظ ✅ مجموع السطور '+money(tot)));
      bagDetail(+id);
    };
    /* سعر الشراء بيتحفظ من زرار «حفظ» جوه الشيت (مفيش حفظ تلقائي) */
    /* العدد بيتحفظ من زرار «حفظ» جوه الشيت (مفيش حفظ تلقائي) */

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
          <div class="field" style="margin-bottom:6px"><label>يتسجل على</label>
            <select data-asgord="${idx}"><option value="">➕ أوردر جديد</option></select>
            <div class="muted" data-asgordwarn="${idx}" style="font-size:11.5px;color:var(--red);font-weight:800;margin-top:4px"></div>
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
              elPrev=box.querySelector('[data-asgprev]'),
              elOrd=box.querySelector('[data-asgord]'),elOrdWarn=box.querySelector('[data-asgordwarn]');
        /* الأوردرات المقفولة: القطعة ما تروحش لها لوحدها، بس تقدر تختارها بنفسك */
        const CLOSED=['وصل','اتسلم'];
        const nameKey=()=>{const n=String(elName.value||'').trim();if(!n)return '';return custKey({customer_name:n,customer_phone:String(elPhone.value||'').trim()});};
        const custOrders=()=>{
          const k=elCust.value||nameKey();
          if(!k)return [];
          return (all||[]).filter(o=>custKey(o)===k&&o.status!=='ملغي').sort((a,c)=>String(c.created_at).localeCompare(String(a.created_at)));
        };
        const ordLabel=o=>{const t=orderTotals(o),bb=o.bag_id?bagById(o.bag_id):null;
          return '#'+o.id+' · '+fmtD(o.created_at)+' · '+o.status+' · '+money(t.total)+(bb?' · 👜 '+bb.name:'');};
        let ordTouched=false;
        const fillOrds=()=>{
          const list=custOrders();
          const def=list.find(o=>CLOSED.indexOf(o.status)<0);
          const cur=elOrd.value;
          elOrd.innerHTML='<option value="">➕ أوردر جديد</option>'+list.map(o=>'<option value="'+o.id+'">'+esc(ordLabel(o))+'</option>').join('');
          elOrd.value=ordTouched?cur:(def?String(def.id):'');
        };
        const availNow=()=>{const a=assigned[idx]||[];const aq=a.reduce((s2,x)=>s2+(+x.qty||1),0);return Math.max(0,(+it.qty||1)-aq);};
        const getQ=()=>Math.max(1,parseInt(String(elQ.value||'1').replace(/[^\d]/g,''),10)||1);
        const getP=()=>{const v=parseFloat(String(elP.value||'').replace(/[^\d.]/g,''));return (isFinite(v)&&v>0)?v:0;};
        const prev=()=>{
          const qq=getQ(),pp=getP(),line=qq*pp;
          let who='',ordTxt='';
          if(elCust.value){const c=custs.find(x=>x.key===elCust.value);who=c?c.name:'';}
          else{who=String(elName.value||'').trim()||'عميل جديد';}
          const pickId=+elOrd.value||0;
          const ord=pickId?(all||[]).find(o=>+o.id===pickId):null;
          if(ord){
            const t=orderTotals(ord);
            ordTxt='هيتضاف على أوردر #'+ord.id+' ('+ord.status+'): الإجمالي '+money(t.total)+' ← '+money(t.total+line)+' · الباقي عليه '+money(t.rem)+' ← '+money(t.rem+line);
            elOrdWarn.textContent=CLOSED.indexOf(ord.status)>=0?('⚠️ الأوردر ده '+ord.status+' — الإجمالي هيزيد من '+money(t.total)+' لـ '+money(t.total+line)):'';
          }else{
            ordTxt='هيتعمل أوردر جديد للعميل ده';
            elOrdWarn.textContent='';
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
        elCust.onchange=()=>{elNew.style.display=elCust.value?'none':'block';ordTouched=false;fillOrds();prev();};
        elOrd.onchange=()=>{ordTouched=true;prev();};
        [elQ,elP].forEach(inp=>{inp.oninput=prev;inp.onchange=prev;});
        [elName,elPhone].forEach(inp=>{inp.oninput=()=>{ordTouched=false;fillOrds();prev();};inp.onchange=()=>{ordTouched=false;fillOrds();prev();};});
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
            const pickId=+elOrd.value||0;
            let ordId=null;
            if(pickId){
              const dest=(orders2||[]).find(o=>+o.id===pickId&&custKey(o)===k&&o.status!=='ملغي');
              if(!dest){toast('الأوردر ده مش للعميلة دي');saveBtn.disabled=false;return;}
              const td=orderTotals(dest),add=qq*pp;
              if(CLOSED.indexOf(dest.status)>=0&&!confirm('الأوردر #'+dest.id+' حالته «'+dest.status+'» — الإجمالي هيزيد من '+money(td.total)+' لـ '+money(td.total+add)+' والباقي من '+money(td.rem)+' لـ '+money(td.rem+add)+'.\nنكمل؟')){saveBtn.disabled=false;return;}
              ordId=+dest.id;
            }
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
            dqBust();
            try{await syncBagSellerTotal(+id);}catch(e){}
            ASG=-1;toast('اتسجل على '+name+' ✅'+(ordId?' — أوردر #'+ordId:''));
            bagDetail(+id);
          }catch(err){saveBtn.disabled=false;toast('مش عارف أسجل، جربي تاني');}
        };
        fillOrds();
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

    /* v152: اختيار حالة الوصول جوه الشيت */
    wrap.querySelectorAll('.bseg').forEach(g=>{
      g.dataset.orig=(g.querySelector('button.on')||{dataset:{}}).dataset.bsegv||'in';
      g.querySelectorAll('[data-bsegv]').forEach(bt=>{
        bt.onclick=e=>{
          e.preventDefault();
          g.querySelectorAll('[data-bsegv]').forEach(x=>x.classList.remove('on'));
          bt.classList.add('on');
        };
      });
    });
    wrap.querySelectorAll('[data-bst]').forEach(btn=>{
      btn.onclick=async e=>{
        e.preventDefault();e.stopPropagation();
        const idx=+btn.dataset.bst;
        const cur=itemsOf(b).slice();
        if(!cur[idx])return;
        const now=(stOf(b,cur[idx])==='ok')?'in':'ok';
        cur[idx]=Object.assign({},cur[idx],{st:now});
        const {error}=await sb.from('ss_bags').update({items:cur}).eq('id',+id);
        if(error){toast('مش عارف أحفظ الحالة');return;}
        b.items=cur;dqBust();if(typeof syncBagSellerTotal==='function'){try{syncBagSellerTotal(+id).catch(function(){});}catch(e){}}
        toast(now==='ok'?'اتعلم «وصل» ✅':'اتعلم «لسه ما وصلش» ⏳');
        bagDetail(+id);
      };
    });
    // فتح وقفل شيت المنتج
    wrap.querySelectorAll('[data-bopen]').forEach(btn=>{
      btn.onclick=e=>{e.preventDefault();e.stopPropagation();BSHEET=+btn.dataset.bopen;const sh=wrap.querySelector('[data-bsheet="'+BSHEET+'"]');if(sh)sh.classList.add('on');};
    });
    const sheetDirty=sh=>[...sh.querySelectorAll('input[data-bprice],input[data-bqty],input[data-bsell],input[data-bnote],input[data-beta]')].some(i=>String(i.value)!==String(i.defaultValue))||[...sh.querySelectorAll('.bseg')].some(g=>{const on=g.querySelector('button.on');return !!on&&on.dataset.bsegv!==g.dataset.orig;});
    const closeSheet=sh=>{
      if(!sh)return;
      sh.querySelectorAll('input[data-bprice],input[data-bqty],input[data-bsell]').forEach(i=>{i.value=i.defaultValue;});
      sh.querySelectorAll('.bsh-ask').forEach(a=>a.classList.remove('on'));
      const pn=sh.querySelector('.bsh-panel');if(pn)pn.style.transform='';
      sh.classList.remove('on');BSHEET=null;
    };
    const requestClose=sh=>{
      if(!sh)return;
      const ask=sh.querySelector('.bsh-ask');
      if(sheetDirty(sh)&&ask){ask.classList.add('on');return;}
      closeSheet(sh);
    };
    wrap.querySelectorAll('[data-bclose]').forEach(el=>{
      el.onclick=e=>{e.preventDefault();requestClose(el.closest('.bsheet'));};
    });
    wrap.querySelectorAll('[data-bask]').forEach(btn=>{
      btn.onclick=e=>{
        e.preventDefault();
        const sh=btn.closest('.bsheet'),act=btn.dataset.bask,ix=btn.dataset.askidx;
        if(!sh)return;
        if(act==='back'){sh.querySelector('.bsh-ask').classList.remove('on');return;}
        if(act==='drop'){closeSheet(sh);return;}
        const sv=sh.querySelector('[data-bsave="'+ix+'"]');
        sh.querySelector('.bsh-ask').classList.remove('on');
        if(sv)sv.click();
      };
    });
    /* سحب اللوحة لتحت = محاولة قفل (بيسأل لو فيه تعديلات) */
    wrap.querySelectorAll('[data-bgrab]').forEach(g=>{
      const sh=g.closest('.bsheet'),pn=sh.querySelector('.bsh-panel');
      let y0=null,dy=0;
      const start=e=>{const t=e.touches?e.touches[0]:e;y0=t.clientY;dy=0;pn.style.transition='none';};
      const move=e=>{
        if(y0==null)return;
        const t=e.touches?e.touches[0]:e;
        dy=Math.max(0,t.clientY-y0);
        pn.style.transform='translateY('+dy+'px)';
      };
      const end=()=>{
        if(y0==null)return;
        pn.style.transition='transform .18s ease';
        pn.style.transform='';
        if(dy>60)requestClose(sh);
        y0=null;dy=0;
      };
      g.addEventListener('touchstart',start,{passive:true});
      g.addEventListener('touchmove',move,{passive:true});
      g.addEventListener('touchend',end);
      g.addEventListener('mousedown',start);
      g.addEventListener('mousemove',move);
      g.addEventListener('mouseup',end);
      g.addEventListener('mouseleave',end);
    });
    wrap.querySelectorAll('[data-bsave]').forEach(btn=>{
      btn.onclick=async()=>{
        const idx=+btn.dataset.bsave;
        const sh=wrap.querySelector('[data-bsheet="'+idx+'"]');
        const cur=itemsOf(b).slice();
        if(!sh||!cur[idx])return;
        const pIn=sh.querySelector('input[data-bprice]'),qIn=sh.querySelector('input[data-bqty]'),sIn=sh.querySelector('input[data-bsell]'),nIn=sh.querySelector('input[data-bnote]'),eIn=sh.querySelector('input[data-beta]');
        const rawP=String(pIn?pIn.value:'').replace(/[^\d.]/g,'');
        const p=rawP===''?0:parseFloat(rawP);
        if(!isFinite(p)||p<0){toast('اكتبي سعر الشراء صح');return;}
        let q=+cur[idx].qty||1;
        if(qIn){const qq=parseInt(String(qIn.value).replace(/[^\d]/g,''),10);if(!(qq>0)){toast('العدد لازم 1 أو أكتر');return;}q=qq;}
        const rawS=String(sIn?sIn.value:'').replace(/[^\d.]/g,'');
        const sl=rawS===''?null:Number(rawS);
        if(sl!==null&&!(sl>0)){toast('سعر البيع مش مظبوط');return;}
        const ord=+(qIn&&qIn.dataset.ord)||0;
        const segOn=sh.querySelector('.bseg button.on');
        const stNew=segOn?segOn.dataset.bsegv:stOf(b,cur[idx]);
        const ntNew=nIn?String(nIn.value||'').trim():'';
        const etNew=eIn?String(eIn.value||'').trim():'';
        const same=(p===(cur[idx].price!=null?+cur[idx].price:0))&&(q===(+cur[idx].qty||1))&&(sl===(cur[idx].sell!=null?+cur[idx].sell:null))&&(stNew===stOf(b,cur[idx]))&&(ntNew===String(cur[idx].stNote||''))&&(etNew===String(cur[idx].stEta||''));
        if(same){toast('مفيش حاجة اتغيرت');BSHEET=null;bagDetail(+id);return;}
        if(ord&&q!==ord&&!confirm('العدد في أوردر العميلة '+ord+' والرقم اللي كتبتيه '+q+'.\nأحفظ برضه؟'))return;
        btn.disabled=true;btn.textContent='بيتحفظ...';
        cur[idx]=Object.assign({},cur[idx],{price:p,qty:q,sell:sl,st:stNew,stNote:ntNew||null,stEta:etNew||null});
        const {error}=await sb.from('ss_bags').update({items:cur}).eq('id',+id);
        if(error){btn.disabled=false;btn.innerHTML='\ud83d\udcbe \u062d\u0641\u0638';toast('مش عارف أحفظ، جربي تاني');return;}
        b.items=cur;dqBust();if(typeof syncBagSellerTotal==='function'){try{syncBagSellerTotal(+id).catch(function(){});}catch(e){}}BSHEET=null;toast('اتحفظ \u2705');bagDetail(+id);
      };
    });

    // سعر البيع لكل منتج (سعر الشراء ثابت من قائمة الباج)
    /* سعر البيع بيتحفظ من زرار «حفظ» جوه الشيت (مفيش حفظ تلقائي) */

    // اخفاء كروت أوردرات العملاء لو الباج مفيهوش أوردرات
    try{
      const orders=await getOrders();
      const hasOrders=(orders||[]).some(o=>+o.bag_id===+id);
      if(items.length&&!hasOrders){
        /* v154: كارت «تحصيل الباج» ميتشالش — جواه خانة «قيمة الباج يدويًا» */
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

    // حذف منتج — بيشيل سطره من الباج، ولو متسجل على عملاء بيتشال من أوردراتهم كمان (بعد تأكيد)
    wrap.querySelectorAll('[data-bidel]').forEach(btn=>{
      btn.onclick=async()=>{
        const idx=+btn.dataset.bidel;
        const cur=itemsOf(b).slice();
        if(!cur[idx])return;
        const it=cur[idx];
        const mine=(assigned[idx]||[]);
        const trs=(assignedT[idx]||[]);
        const lineVal=(it.price!=null?+it.price:0)*Math.max(1,+it.qty||1);
        let msg='أحذف «'+(it.label||'المنتج')+'» من الباج؟';
        if(mine.length)msg+='\n\nالمنتج ده متسجل على: '+mine.map(x=>x.name).join('، ')+'\nهيتشال من الباج ومن أوردر العميل كمان، وفاتورته هتتعدل.';
        if(trs.length)msg+='\n\nوفيه فاتورة تاجر جملة ('+trs.map(x=>x.name).join('، ')+') — مش هتتغير، الغيها من حساب التاجر لو محتاجة.';
        msg+='\n\nمستحق السيلر: '+money(dueSeller)+' ← '+money(Math.max(0,Math.round((dueSeller-lineVal)*100)/100));
        if(!confirm(msg))return;
        for(const x of mine){
          const {error:ue}=await sb.from('ss_order_items').delete().eq('id',x.itemId);
          if(ue){toast('مش عارف أشيل القطعة من أوردر العميل، جربي تاني');return;}
          try{chWrite({action:'delete',entity:'ss_order_items',entity_id:String(x.itemId),label:'حذف قطعة «'+String(it.label||'').slice(0,30)+'» من أوردر #'+x.orderId+' — اتحذفت من باج '+String(b.name||'').slice(0,30),before:{description:it.label,qty:x.qty}});}catch(e){}
          try{
            const {data:rest}=await sb.from('ss_order_items').select('id').eq('order_id',x.orderId);
            if(!rest||!rest.length){
              const {data:ord}=await sb.from('ss_orders').select('paid_egp').eq('id',x.orderId).single();
              if(ord&&(+ord.paid_egp||0)===0)await sb.from('ss_orders').delete().eq('id',x.orderId);
            }
          }catch(e){}
        }
        cur.splice(idx,1);
        const {error}=await sb.from('ss_bags').update({items:cur}).eq('id',+id);
        if(error){toast('مش عارف أحذف');return;}
        b.items=cur;dqBust();
        try{await syncBagSellerTotal(+id);}catch(e){}
        toast('اتحذف'+(mine.length?' واتشال من أوردر العميل':''));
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
        b.items=cur;dqBust();if(typeof syncBagSellerTotal==='function'){try{syncBagSellerTotal(+id).catch(function(){});}catch(e){}}toast('الصورة اتحفظت ✅');bagDetail(+id);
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
        b.items=cur;dqBust();if(typeof syncBagSellerTotal==='function'){try{syncBagSellerTotal(+id).catch(function(){});}catch(e){}}toast('الصورة اتشالت — المنتج وسعره زي ما هما ✅');bagDetail(+id);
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
        b.items=cur;dqBust();if(typeof syncBagSellerTotal==='function'){try{syncBagSellerTotal(+id).catch(function(){});}catch(e){}}toast('اتحفظ '+rows.length+' منتج');
        bagDetail(+id);
      }catch(e){console.warn(e);toast('حصلت مشكلة في الحفظ');saveBtn.disabled=false;saveBtn.textContent=old;}
    };
  }

  async function injectSheet(id){
    const b=(BAGS||[]).find(x=>x.id===+id);
    if(!b)return;
    if(BSHEETID!==+id){BSHEET=null;BSHEETID=+id;}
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
  /* ===== v152: مطابقة قطعة العميل بمنتج الباج (تستخدمها شاشة الأوردر) ===== */
  function nrmQ(s){return String(s==null?'':s)
    .replace(/[\u0640]/g,'')
    .replace(/[\u064B-\u0652\u0670]/g,'')
    .replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/ؤ/g,'و').replace(/ئ/g,'ي')
    .replace(/[^\w\u0621-\u064A0-9\s]/g,' ')
    .replace(/\s+/g,' ').trim().toLowerCase();}
  window.bagItemMatch=function(bagId,desc){
    try{
      const bid=+bagId||0;
      if(!bid)return null;
      const bag=(typeof BAGS!=='undefined'&&BAGS)?BAGS.find(x=>+x.id===bid):null;
      if(!bag||!Array.isArray(bag.items)||!bag.items.length)return null;
      const items=bag.items;
      let ix=-1;
      try{
        const key=itemKeyOf({description:desc,size:''});
        if(key)ix=items.findIndex(x=>itemKeyOf({description:x.label,size:''})===key);
      }catch(e){ix=-1;}
      if(ix<0){
        const L=nrmQ(desc),lt=L.split(' ').filter(Boolean);
        let best=-1,bestLen=-1;
        items.forEach((x,i2)=>{
          const ll=nrmQ(x.label);if(!ll)return;
          if(ll===L){best=i2;bestLen=999;return;}
          if(bestLen===999)return;
          const lt2=ll.split(' ').filter(Boolean);
          if(!lt.length)return;
          const all=lt.every(t=>lt2.some(y=>t===y||(t.length>=3&&y.length>=3&&(t.indexOf(y)===0||y.indexOf(t)===0))));
          if(all&&lt.length>bestLen){bestLen=lt.length;best=i2;}
        });
        ix=best;
      }
      if(ix<0||!items[ix])return null;
      return {idx:ix,item:items[ix],bag:bag};
    }catch(e){return null;}
  };
  window.bagItemState=function(bagId,desc){
    const hit=window.bagItemMatch(bagId,desc);
    if(!hit)return null;
    return stOf(hit.bag,hit.item);
  };
  window.bagArrival=function(bagId,desc){
    const hit=window.bagItemMatch(bagId,desc);
    if(!hit)return null;
    return (hit.item.st==='ok')?'ok':'in';
  };

  wrapFn('bagDetail',injectBagDetail);
  wrapFn('photoSheetScreen',injectSheet);
  wrapFn('bagsScreen',patchTiles);
})();
