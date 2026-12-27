// Monetary units: ten thousand TWD at the plan's base date. Ages in months.
function ledgerOutlook(plan, price, withAI, rate) {
  const {start, cash, stocks, income, life, ai, months, rent, travel, dca} = plan;
  const end = 96 * 12, purchase = 37 * 12, cut = 45 * 12, goal = 65 * 12;
  const growth = (1+rate)**(1/12);
  const mortgage = price * .8 * .00225 / (1 - 1.00225 ** -360);
  const flows = Array.from({length:end-start}, (_,i)=>{
    const age = start+i, paid = age-purchase;
    const trip = travel[+(age>=600)+ +(age>=840)+ +(age>=960)]/12;
    const loan = paid<0 || paid>=360 ? 0 : mortgage / 1.02**((paid+1)/12);
    const side = withAI && i<months ? ai/1.02**((i+1)/12) : 0;
    return side - life + (paid>=0 ? rent-1 : 0) - trip - loan;
  });
  function feasible(stop, fraction) {
    let safe=cash, equity=stocks;
    for(let i=0;i<flows.length;i++){
      const age=start+i;
      if(age===purchase){
        safe-=price*.25;
        if(safe<0){equity+=safe;safe=0;}
        if(equity < -1e-7) return false;
      }
      const net=flows[i]+(age<stop ? income*(age<cut ? 1 : 1-fraction) : 0);
      const buy=age<stop ? Math.min(dca,Math.max(0,net)) : 0;
      safe+=net-buy;
      equity=equity*growth+buy+Math.min(0,safe);
      safe=Math.max(0,safe);
      if(equity < -1e-7) return false;
    }
    return true;
  }
  if(!feasible(end,0)) return {stop:null, max:null};
  let lo=start,hi=end;
  while(lo<hi){
    const mid=Math.floor((lo+hi)/2);
    if(feasible(mid,0)) hi=mid; else lo=mid+1;
  }
  const stop=lo;
  if(stop>goal) return {stop,max:null};
  lo=0;hi=1001;
  while(hi-lo>1){
    const mid=Math.floor((lo+hi)/2);
    if(feasible(goal,mid/1000)) lo=mid;else hi=mid;
  }
  return {stop,max:lo/10};
}

if(typeof module!=="undefined") module.exports=ledgerOutlook;
if(typeof document!=="undefined") {
  const root=document.querySelector("#outlook");
  if(root) initOutlook(root);
}

function initOutlook(root){
  const key="bucket-outlook-v1";
  const $=s=>root.querySelector(s);
  let config={price:3000,mode:0};
  try{const saved=JSON.parse(localStorage.getItem(key));if(saved && [2500,3000,3500].includes(saved.price)) config=saved;}catch{}
  const fields=[
    ["start","起算年齡（月數）",0,443],["cash","低風險資產",0],["stocks","美股市值",0],
    ["income","本業月實收",0],["life","月生活費含租不含旅費",0],["rent","其中月租",0],
    ["ai","AI 月實收",0],["months","AI 剩餘月數",0,720],["dca","美股月投入上限",0],
    ["t0","50 歲前年旅費",0],["t1","50–69 歲年旅費",0],["t2","70–79 歲年旅費",0],["t3","80 歲起年旅費",0]
  ];
  root.innerHTML=`
    <div class="section-heading"><h2>退休與減診</h2><span>住宅總價・萬元</span></div>
    <div class="op-prices">${[2500,3000,3500].map(p=>'<button type="button" data-p="'+p+'">'+p.toLocaleString('en-US')+'</button>').join("")}</div>
    <div class="op-result" aria-live="polite"></div>
    <details class="op-settings"><summary>本機設定與收支來源</summary>
    <form>
      <label>快速帶入（依下方順序，以空格分隔）<input class="op-paste" autocomplete="off" placeholder="貼上 13 個數字，自動填入"></label>
      <small>金額以萬元計。起算年齡填足歲 × 12 加已過月數，資產填起算時餘額。僅供購屋前規劃。</small>
      <div class="op-fields">${fields.map(([k,label,min,max])=>'<label>'+label+'<input required type="number" inputmode="decimal" step="'+(max?1:'any')+'" min="'+min+'" max="'+(max||1000000)+'" name="'+k+'"></label>').join("")}</div>
      <label>收支來源<select name="mode"><option value="0">上方設定值</option><option value="3">近 3 個完整月</option><option value="12">近 12 個完整月</option></select></label>
      <small>近期模式截至上月，僅替換本業、AI 月收入與非旅遊月支出。收入來源含 AI、Micro1、Deel 算兼職，其他收入算本業。請核對稅後金額、獎金與非工作收入。依旅遊分類排除旅費，轉帳不計。每月請同步更新起算月齡、剩餘 AI 月數及資產。設定僅存此瀏覽器，未納入備份。</small>
      <button class="op-save" type="submit">儲存並試算</button><small role="status"></small>
    </form></details>
    <details><summary>燈號與試算方式</summary>
    <small>🔵 ≤60 歲　🟢 ≤65 歲　🟡 ≤70 歲　🟠 ≤75 歲　🔴 更晚或資金不足。顏色只代表預估退休時間。<br>
    退休欄假設維持本業收入。減診欄另算 45 歲起永久減少收入的上限，目標 65 歲退休，向下取到 0.1%。兩欄不可同時套用。<br>
    37 歲購屋付 25%（含費用），貸八成、年息 2.7%、30 年，月租換成每月 1 萬持有費。通膨 2%，本業、生活與旅行費以起算時購買力計，AI 與房貸名目固定。低風險實質 0%，美股實質 5% 或 3%。每月正結餘先買美股至上限，退休後停扣。缺口先用現金再賣股。保留住宅至 95 歲結束，不另留遺產。固定報酬未模擬市場波動或失能。</small></details>`;
  const form=$("form"), msg=$('[role=status]');
  const fill=values=>fields.forEach(([k],i)=>form.elements[k].value=values[i]);
  if(config.values) fill(config.values);
  form.elements.mode.value=config.mode;
  $(".op-paste").oninput=e=>{
    const a=e.target.value.trim().split(/[\s，,]+/).map(Number);
    if(a.length===fields.length && a.every(Number.isFinite)){fill(a);e.target.value="";msg.textContent="已填入，請核對後儲存。";}
    else msg.textContent="請貼上完整的 13 個數字。";
  };
  function save(){
    try{localStorage.setItem(key,JSON.stringify(config));msg.textContent="已儲存在本機";}
    catch{msg.textContent="本機無法儲存，暫用本次設定";}
    render();
  }
  form.onsubmit=e=>{
    e.preventDefault();
    const values=fields.map(([k])=>form.elements[k].valueAsNumber);
    if(values[5]>values[4]){msg.textContent="月租不能超過生活費";return;}
    config={price:config.price,mode:Number(form.elements.mode.value),values};
    save();$(".op-settings").open=false;
  };
  root.querySelectorAll("[data-p]").forEach(btn=>btn.onclick=()=>{config.price=Number(btn.dataset.p);save()});
  function render(){
    const result=$(".op-result");
    root.querySelectorAll("[data-p]").forEach(btn=>btn.setAttribute("aria-pressed",Number(btn.dataset.p)===config.price));
    if(!config.values){result.textContent="請先設定收支與資產，再比較四種情境。";return;}
    const p=Object.fromEntries(fields.map(([k],i)=>[k,Number(config.values[i])]));
    p.travel=[p.t0,p.t1,p.t2,p.t3];
    let source="設定值";
    if(config.mode){
      const n=config.mode,now=currentMonth();
      const months=Array.from({length:n},(_,i)=>monthRecords(shiftMonth(now,-1-i)));
      if(months.some(m=>!m.incomes.length||!m.expenses.length)){
        result.textContent="⚪ 近 "+n+" 個完整月缺少收入或支出，請補齊或切換設定值。";return;
      }
      let main=0,ai=0,life=0;
      for(const m of months){
        for(const row of m.incomes){
          if(/\bAI\b|micro\s*1|deel/i.test(row.source||"")) ai+=Number(row.amount);
          else main+=Number(row.amount);
        }
        for(const row of m.expenses) if((row.categoryGroup||row.bucketId)!=="travel")life+=Number(row.amount);
      }
      p.income=main/n/10000;p.ai=ai/n/10000;p.life=life/n/10000;
      source=shiftMonth(now,-n)+" 至 "+shiftMonth(now,-1);
      if(p.life<p.rent){result.textContent="⚪ 平均生活費低於設定月租，請核對帳目";return;}
    }
    const rows=[];
    for(const rate of [.05,.03]) for(const side of [true,false]){
      const {stop,max}=ledgerOutlook(p,config.price,side,rate);
      const label=stop===null?"🔴 資金不足":stop===1152?"🔴 需工作至期末":
        ["🔵","🟢","🟡","🟠","🔴"][[720,780,840,900,Infinity].findIndex(k=>stop<=k)]+" "+Math.floor(stop/12)+"歲"+(stop%12?stop%12+"月":"");
      rows.push('<div><span>'+(side?'本業＋AI':'僅本業')+' · '+Math.round(rate*100)+'%</span><b>'+label+'</b><b>'+(max===null?'未達標':max+'%')+'</b></div>');
    }
    result.innerHTML='<div class="op-grid"><div><span>收入 · 美股</span><span>完全退休</span><span>45歲可減診</span></div>'+rows.join("")+'</div><small>'+source+' · 月均（萬）<br>本業 '+p.income.toFixed(2)+'　AI '+p.ai.toFixed(2)+'　生活 '+p.life.toFixed(2)+'<br>退休按全職推估，減診以 65 歲退休為目標。</small>';
  }
  new MutationObserver(render).observe(document.getElementById("monthRate"),{childList:true});
  render();
}
