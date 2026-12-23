const ANSWERS=[2,6,6,1,1,3,1,4,4,4,8,3,4,3,2,2,1,3,1,5,3,4,6,4,6,2,1,3,3,4,4,1];
const POINTS=[3,4,3,3,3,4,3,4,3,3,1,1,1,4,3,3,4,3,3,4,3,4,3,3,3,4,4,3,3,4,3,3];
const GROUPS=[{name:"第1問",start:0,end:5},{name:"第2問",start:6,end:13},{name:"第3問",start:14,end:19},{name:"第4問",start:20,end:25},{name:"第5問",start:26,end:31}];
const STORAGE_KEY="kyote_chemistry_mock_2027_v1";
const STATS_KEY="kyote_chemistry_mock_2027_stats_v1";
let values=Array(32).fill("");
let active=0;
let locked=false;
let registration=null;
const $=id=>document.getElementById(id);
const grid=$("answerGrid");
function buildInputs(){
  grid.innerHTML="";
  values.forEach((v,i)=>{
    const cell=document.createElement("div");cell.className="answer-cell";
    const label=document.createElement("label");label.htmlFor="a"+i;label.textContent="解答 "+(i+1);
    const input=document.createElement("input");input.id="a"+i;input.inputMode="numeric";input.maxLength=1;input.autocomplete="off";input.value=v;input.setAttribute("aria-label","解答番号"+(i+1));
    input.addEventListener("focus",()=>active=i);
    input.addEventListener("input",()=>{const n=input.value.replace(/[^0-9]/g,"").slice(-1);input.value=n;values[i]=n;updateProgress();if(n!==""&&i<31)focusIndex(i+1);});
    input.addEventListener("keydown",e=>{if(e.key==="ArrowRight"||e.key==="Enter"){e.preventDefault();focusIndex(Math.min(31,i+1));}if(e.key==="ArrowLeft"){e.preventDefault();focusIndex(Math.max(0,i-1));}if(e.key==="Backspace"&&!input.value&&i>0){focusIndex(i-1);}});
    cell.append(label,input);grid.append(cell);
  });
  updateProgress();
}
function focusIndex(i){active=i;const el=$("a"+i);if(el){el.focus();el.select();}}
function updateProgress(){const n=values.filter(x=>x!=="").length;$("progress").textContent=`入力済み ${n} / 32`;$("unanswered").textContent=`未入力：${32-n}箇所`;}
function setValue(v){if(locked)return;const el=$("a"+active);if(!el)return;if(v==="clear"){values[active]="";el.value="";updateProgress();return;}if(v==="back"){focusIndex(Math.max(0,active-1));return;}if(v==="next"){focusIndex(Math.min(31,active+1));return;}values[active]=String(v);el.value=String(v);updateProgress();if(active<31)focusIndex(active+1);}
$("keypad").addEventListener("click",e=>{const b=e.target.closest("button[data-key]");if(b)setValue(b.dataset.key);});
document.addEventListener("keydown",e=>{if(locked||$("entrySection").hidden||document.activeElement?.tagName==="BUTTON")return;if(/^[0-9]$/.test(e.key)&&document.activeElement?.tagName!=="INPUT"){e.preventDefault();setValue(e.key);}});
function scoreOne(i){return Number(values[i])===ANSWERS[i]?POINTS[i]:0;}
function totalScore(){return POINTS.reduce((s,p,i)=>s+scoreOne(i),0);}
function statsLoad(){try{return JSON.parse(localStorage.getItem(STATS_KEY)||"[]");}catch{return [];}}
function isStatsEligible(v){const blank=v.filter(x=>x==="").length;return blank<16 && !(v[29]==="0"&&v[30]==="0"&&v[31]==="0");}
function saveStats(record){if(!isStatsEligible(record.values))return;const all=statsLoad();all.push(record);localStorage.setItem(STATS_KEY,JSON.stringify(all));}
function sectionScore(record,g){return POINTS.slice(g.start,g.end+1).reduce((s,p,j)=>s+(Number(record.values[g.start+j])===ANSWERS[g.start+j]?p:0),0);}
function mean(arr){return arr.length?arr.reduce((a,b)=>a+b,0)/arr.length:0;}
function renderConfirm(){
  $("confirmAnswers").innerHTML=values.map((v,i)=>`<div class="confirm-item">${i+1}: ${v===""?"—":v}</div>`).join("");
  $("entrySection").hidden=true;$("confirmSection").hidden=false;
}
$("reviewButton").addEventListener("click",renderConfirm);
$("backButton").addEventListener("click",()=>{$("confirmSection").hidden=true;$("entrySection").hidden=false;});
$("registerButton").addEventListener("click",()=>{
  if(locked)return;
  registration={values:[...values],score:totalScore(),time:Date.now()};
  localStorage.setItem(STORAGE_KEY,JSON.stringify(registration));
  saveStats(registration);locked=true;
  $("confirmSection").hidden=true;$("entrySection").hidden=true;$("resultSection").hidden=false;
  $("explanationLink").hidden=false;renderResult(registration);
});
function restore(){
  try{const saved=JSON.parse(localStorage.getItem(STORAGE_KEY));if(saved&&Array.isArray(saved.values)&&saved.values.length===32){registration=saved;values=[...saved.values];locked=true;$("entrySection").hidden=true;$("confirmSection").hidden=true;$("resultSection").hidden=false;$("explanationLink").hidden=false;renderResult(saved);return;}}catch{}
  buildInputs();
}
function renderResult(record) {
  const all = statsLoad();

  // 総得点
  $("totalScore").textContent = record.score;

  // 偏差値（統計対象者が2人以上の場合）
  const scores = all.map(r => r.score);
  const avg = mean(scores);

  if (scores.length >= 2) {
    const variance = mean(scores.map(s => (s - avg) ** 2));
    const sd = Math.sqrt(variance);

    $("deviation").textContent = sd > 0
      ? `暫定偏差値：${(50 + 10 * (record.score - avg) / sd).toFixed(1)}`
      : "偏差値：算出できません";
  } else {
    $("deviation").textContent = "偏差値：統計データ不足";
  }

  // 統計対象者数
  $("respondentCount").textContent =
    `統計対象の受験者数：${all.length}人`;

  // 大問別結果
  $("sectionResults").innerHTML = GROUPS.map(g => {
    const score = sectionScore(record, g);
    const sectionScores = all.map(r => sectionScore(r, g));
    const sectionAvg = mean(sectionScores);
    const sectionMax = sectionScores.length
      ? Math.max(...sectionScores)
      : 0;

    return `
      <div class="section-result">
        <strong>${score} / 20点</strong>
        <span>${g.name}</span>
        <p>平均：${sectionScores.length ? sectionAvg.toFixed(1) : "--"}点</p>
        <p>最高：${sectionScores.length ? sectionMax : "--"}点</p>
        <p>受験者数：${sectionScores.length}人</p>
      </div>
    `;
  }).join("");

  // 解答番号別結果
  $("detailRows").innerHTML = ANSWERS.map((answer, i) => {
    const input = record.values[i];
    const correct = Number(input) === answer;
    const correctCount = all.filter(
      r => Number(r.values[i]) === answer
    ).length;

    const rate = all.length
      ? `${(correctCount / all.length * 100).toFixed(1)}%`
      : "--";

    return `
      <tr>
        <td>${i + 1}</td>
        <td class="${correct ? "correct" : "incorrect"}">
          ${input === "" ? "未入力" : input}
        </td>
        <td>${answer}</td>
        <td>${POINTS[i]}</td>
        <td>${rate}</td>
      </tr>
    `;
  }).join("");
}
restore();
