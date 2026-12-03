/* NixCorrect — interface : dictée (Web Speech API), voix (SpeechSynthesis), moteur Python local */
"use strict";
const $ = id => document.getElementById(id);
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const LS = { get:(k,d)=>{ try{ const v=localStorage.getItem("nixc_"+k); return v===null?d:JSON.parse(v);}catch(e){return d;} },
             set:(k,v)=>{ try{ localStorage.setItem("nixc_"+k, JSON.stringify(v)); }catch(e){} } };

function toast(msg, ms=2600){
  const t = $("toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toast._h); toast._h = setTimeout(()=>t.classList.remove("show"), ms);
}

/* ---------------- voix : choisir la plus humaine disponible ---------------- */
const HUMAN = ["Natural","Neural","Premium","Enhanced","Studio","Multilingual"];
const scoreVoice = v => (HUMAN.some(k=>v.name.includes(k))?6:0) + (v.name.includes("Google")?4:0) + (!v.localService?1:0);
let VOICES = [];
function loadVoices(){
  VOICES = speechSynthesis.getVoices() || [];
  const sel = $("voice"), saved = LS.get("voice","");
  const fr = VOICES.filter(v => /^(fr|en|ar)/i.test(v.lang))
                   .sort((a,b)=>scoreVoice(b)-scoreVoice(a));
  sel.innerHTML = '<option value="">🔊 voix auto (la plus humaine)</option>' +
    fr.map(v=>`<option value="${v.name}">${v.name} (${v.lang})${scoreVoice(v)>=6?" ✨":""}</option>`).join("");
  if(saved && fr.some(v=>v.name===saved)) sel.value = saved;
}
function pickVoice(lang){
  const chosen = $("voice").value;
  const base = lang === "darija" ? "ar" : lang;
  const pool = VOICES.filter(v=>v.lang.toLowerCase().startsWith(base));
  if(chosen){ const v = pool.find(v=>v.name===chosen); if(v) return v; }
  return pool.sort((a,b)=>scoreVoice(b)-scoreVoice(a))[0] || null;
}
function say(text, lang){
  if(!("speechSynthesis" in window) || !text.trim()){ return; }
  speechSynthesis.cancel();
  const v = pickVoice(lang || "fr");
  const u = new SpeechSynthesisUtterance(text);
  if(v){ u.voice = v; u.lang = v.lang; } else { u.lang = lang==="darija" ? "ar-SA" : (lang==="en"?"en-US":"fr-FR"); }
  u.rate = 1; u.pitch = 1;
  speechSynthesis.speak(u);
}

/* ---------------- dictée : écoute continue du micro ---------------- */
let recog = null, listening = false;
function startDictation(){
  if(!SR){ toast("Ce navigateur n'a pas de dictée — utilise Chrome ou Edge"); return; }
  speechSynthesis.cancel();
  recog = new SR();
  recog.lang = ($("lang").value === "darija") ? "ar-MA" :
               ($("lang").value === "en") ? "en-US" :
               ($("lang").value === "fr") ? "fr-FR" : (LS.get("recoLang","fr-FR"));
  recog.continuous = true; recog.interimResults = true;
  recog.onstart = ()=>{ listening = true; $("btnListen").textContent = "⏹ ARRÊTER LA DICTÉE";
    $("listenbar").classList.remove("hidden"); $("listenState").textContent = "dictée à l'écoute… parle !"; };
  recog.onresult = ev=>{
    let interim = "", final = "";
    for(let i=ev.resultIndex; i<ev.results.length; i++){
      const t = ev.results[i][0].transcript;
      if(ev.results[i].isFinal) final += t; else interim += t;
    }
    $("interim").textContent = interim;
    if(final.trim()) handleSpoken(final.trim());
  };
  recog.onerror = ev=>{
    if(ev.error==="not-allowed"||ev.error==="service-not-allowed"){
      toast("Micro refusé — autorise le micro dans le navigateur"); stopDictation();
    }
  };
  recog.onend = ()=>{ if(listening){ try{ recog.start(); }catch(e){} } };   /* boucle hands-free */
  try{ recog.start(); }catch(e){ toast("la dictée redémarre…"); }
}
function stopDictation(){
  listening = false;
  if(recog){ try{ recog.stop(); }catch(e){} recog = null; }
  $("btnListen").textContent = "🎙 DICTÉE — écouter et écrire";
  $("listenbar").classList.add("hidden");
  $("interim").textContent = "";
}
async function handleSpoken(text){
  $("listenState").textContent = "correction du discours…";
  const autoFix = $("ckAutoFix").checked, autoSay = $("ckAutoSay").checked;
  const el = $("txt");
  let res;
  try{ res = await correct(text); }catch(e){ toast(e.message); return; }
  if(autoFix){
    el.value = (el.value ? el.value.replace(/\s*$/," ") : "") + res.corrected;
  }else{
    el.value = (el.value ? el.value.replace(/\s*$/," ") : "") + text;
  }
  render(res);
  $("listenState").textContent = "dictée à l'écoute… parle !";
  if(autoSay && res.corrections.length) say(res.corrected, res.lang);
}

/* ---------------- moteur Python local ---------------- */
async function correct(text){
  const r = await fetch("/api/correct", { method:"POST", headers:{"Content-Type":"application/json"},
    body: JSON.stringify({ text, lang: $("lang").value }) });
  if(!r.ok) throw new Error("moteur indisponible (HTTP "+r.status+")");
  return r.json();
}

/* ---------------- rendu des corrections (style Grammarly) ---------------- */
function render(res){
  $("chipLang").textContent = "langue : " + res.lang + (res.stats.dict_size ? " · dict " + res.stats.dict_size : "");
  $("stWords").textContent = res.stats.words + " mot" + (res.stats.words>1?"s":"");
  $("stCorr").textContent = res.stats.corrections + " correction" + (res.stats.corrections>1?"s":"");
  $("stSpeed").textContent = "";
  const box = $("cards");
  $("btnApply").classList.toggle("hidden", !res.corrections.length || !res.corrected);
  $("btnApply").dataset.corrected = res.corrected;
  if(!res.corrections.length){
    box.innerHTML = '<div class="empty">✓ aucun problème détecté — texte propre</div>';
    return;
  }
  box.innerHTML = res.corrections.map(c=>
    `<div class="card"><span class="b">${esc(c.before)}</span> → <span class="a">${esc(c.after)}</span>` +
    `<span class="badge">${esc(c.type)}</span><span class="why">${esc(c.reason)}</span></div>`).join("");
  toast(res.stats.corrections + " correction(s) proposée(s)");
}
const esc = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");

/* ---------------- câblage ---------------- */
$("btnFix").onclick = async ()=>{
  const t = $("txt").value.trim();
  if(!t){ toast("écris ou dicte d'abord du texte"); return; }
  try{ render(await correct(t)); }catch(e){ toast(e.message); }
};
$("btnApply").onclick = e=>{
  const fixed = e.target.dataset.corrected || "";
  if(fixed){ $("txt").value = fixed; toast("texte corrigé appliqué ✓"); }
};
$("btnSay").onclick = ()=>{
  const fixed = $("btnApply").dataset.corrected;
  say(fixed || $("txt").value, ($("lang").value==="auto") ? ($("chipLang").textContent.includes("en") ? "en" : "fr") : $("lang").value);
};
$("btnListen").onclick = ()=> listening ? stopDictation() : startDictation();
$("btnClear").onclick = ()=>{ $("txt").value=""; $("cards").innerHTML='<div class="empty">les corrections s\'affichent ici, avec la raison de chaque changement</div>';
  $("stWords").textContent="0 mot"; $("stCorr").textContent="0 correction"; $("btnApply").classList.add("hidden"); };
$("voice").onchange = e=>LS.set("voice", e.target.value);
$("lang").onchange = e=>{ LS.set("lang", e.target.value);
  if(listening){ stopDictation(); startDictation(); } };
$("ckAutoFix").checked = LS.get("autoFix", true); $("ckAutoFix").onchange = e=>LS.set("autoFix", e.target.checked);
$("ckAutoSay").checked = LS.get("autoSay", true); $("ckAutoSay").onchange = e=>LS.set("autoSay", e.target.checked);
$("txt").addEventListener("keydown", e=>{
  if((e.ctrlKey||e.metaKey) && e.key==="Enter") $("btnFix").click();
});

/* ---------------- démarrage ---------------- */
(async ()=>{
  $("chipSR").textContent = SR ? "🎙 dictée : navigateur ✓" : "🎙 dictée : Chrome/Edge requis";
  $("chipSR").classList.add(SR ? "ok" : "err");
  try{
    const h = await (await fetch("/api/health")).json();
    $("chipHealth").textContent = `🧠 moteur Python v${h.version} ✓ · dict ${h.dict.fr}/${h.dict.en}/${h.dict.darija}`;
    $("chipHealth").classList.add("ok");
  }catch(e){
    $("chipHealth").textContent = "🧠 moteur : joindre server.py !";
    $("chipHealth").classList.add("err");
  }
  const saved = LS.get("lang","auto"); if($("lang").querySelector(`option[value="${saved}"]`)) $("lang").value = saved;
  speechSynthesis.onvoiceschanged = loadVoices;
  loadVoices(); setTimeout(loadVoices, 800); setTimeout(loadVoices, 2200);
})();
