/* ================================================================
   GRADE REPORT GENERATOR — script.js
   ================================================================ */

const API_BASE = "http://localhost:5000/api";

/* ---------- GRADE → POINT MAP (DBATU / standard) ---------- */
const GRADE_POINTS = {
  "O":10,"A+":9,"A":8,"B+":7,"B":6,"C":5,"D":4,"P":4,
  "F":0,"AB":0,"AU":null,
  /* two-letter legacy formats */
  "OO":10,"AA":9,"BB":6,"CC":5,"DD":4,"DE":4,"CD":5,"EE":0
};

function gradeToPoint(g){ return g in GRADE_POINTS ? GRADE_POINTS[g] : null; }

/* ---------- STATE ---------- */
let subjects = [];
let perfManualOverride = false; // true when user has manually edited current sem performance

/* ---------- DEFAULTS ---------- */
const DEFAULTS = {
  f_trust:              "LOKNETE MA. HANMANTRAO PATIL CHARITABLE TRUST'S",
  f_institutionName:    "ADARSH INSTITUTE OF TECHNOLOGY AND RESEARCH CENTRE,",
  f_address:            "A/P: Khambale(Bha) Near Karve MIDC, Vita  Tal: Khanapur  Dist: Sangli.415311",
  f_dteLine:            "DTE Code-EN6304 (NBA & NAAC Accredited Institute) MSBTE Code-0991",
  f_contactLine:        "Phone: 7755900777   Email: aitrc@agiv.edu.in   Web : www.aitrcvita.edu.in",
  f_leftOfficialName:   "Hon.Adv.Sadashivrao H Patil",
  f_leftOfficialTitle:  "Ex.MLA. Founder",
  f_rightOfficialName:  "Hon.Adv.Vaibhav S Patil",
  f_rightOfficialTitle: "President",
  f_universityName:     "DR.BABASAHEB AMBEDKAR TECHNOLOGICAL UNIVERSITY,",
  f_universityLocation: "Lonere- Raigad",
  f_examination:        "SUMMER/WINTER EXAMINATION - 202",
  f_faculty:            "ENGINEERING AND TECHNOLOGY",
  f_institute:          "ADARSH INSTITUTE OF TECHNOLOGY & RESEARCH CENTER",
  f_programme:          "",
  f_prn:                "",
  f_semester:           "",
  f_studentName:        "",
};

const DEFAULT_SUBJECTS = [
  { code:"",  name:"",                              credits:"", grade:""  },

];

/* ---------- INIT ---------- */
document.addEventListener("DOMContentLoaded", () => {
  loadDefaults();
  subjects = DEFAULT_SUBJECTS.map(s => ({...s}));
  renderSubjectForm();
  bindEvents();
  updatePreview();
});

/* ---------- LOAD DEFAULTS INTO FORM ---------- */
function loadDefaults(){
  for(const [id,val] of Object.entries(DEFAULTS)){
    const el = document.getElementById(id);
    if(el) el.value = val;
  }
}

/* ---------- BIND EVENTS ---------- */
function bindEvents(){
  /* live inputs */
  document.querySelectorAll("input,select,textarea").forEach(el=>{
    el.addEventListener("input", updatePreview);
    el.addEventListener("change", updatePreview);
  });

  document.getElementById("btnAddSubject").addEventListener("click", addSubject);
  document.getElementById("btnReset").addEventListener("click", resetForm);
  document.getElementById("btnDownloadPDF").addEventListener("click", downloadPDF);
  document.getElementById("btnPrint").addEventListener("click", handlePrint);
  document.getElementById("btnSave").addEventListener("click", saveToBackend);
  document.getElementById("btnLoadSaved").addEventListener("click", openLoadModal);
  document.getElementById("btnModalClose").addEventListener("click", closeModal);
  document.getElementById("btnAutoCalc").addEventListener("click", autoCalcPerf);

  /* detect manual override on current sem performance fields */
  ["f_curCredits","f_curEarnedCredits","f_curGradePoints","f_curSgpa"].forEach(id=>{
    document.getElementById(id).addEventListener("input", ()=>{
      perfManualOverride = true;
      document.getElementById("perfOverrideNote").style.display = "block";
      updatePreview();
    });
  });

  /* zoom */
  let zoom = 0.85;
  const wrap = document.getElementById("previewScale");
  const zoomLbl = document.getElementById("zoomLevel");
  const setZoom = z=>{
    zoom = Math.min(1.5, Math.max(0.3, z));
    wrap.style.transform = `scale(${zoom})`;
    zoomLbl.textContent = Math.round(zoom*100)+"%";
  };
  document.getElementById("btnZoomIn").addEventListener("click",()=>setZoom(zoom+0.1));
  document.getElementById("btnZoomOut").addEventListener("click",()=>setZoom(zoom-0.1));
  document.getElementById("btnZoomFit").addEventListener("click",()=>setZoom(0.85));
  setZoom(zoom);

  /* collapsible header section */
  document.querySelector(".section-title.toggleable").addEventListener("click",()=>{
    document.getElementById("secHeader").classList.toggle("collapsed");
  });
}

/* ---------- ADD / REMOVE SUBJECT ---------- */
function addSubject(){
  subjects.push({ code:"", name:"", credits:"", grade:"" });
  renderSubjectForm();
  updatePreview();
}
function removeSubject(idx){
  subjects.splice(idx,1);
  renderSubjectForm();
  updatePreview();
}
function renderSubjectForm(){
  const list = document.getElementById("subjectList");
  list.innerHTML = "";
  subjects.forEach((s,i)=>{
    const div = document.createElement("div");
    div.className = "subject-item";
    div.innerHTML = `
      <div class="subject-item-header">
        <span class="subject-num">Subject ${i+1}</span>
        <button class="btn-remove-subject" data-idx="${i}" title="Remove">✕</button>
      </div>
      <div class="subject-row2 field-row">
        <div class="field-group fg-name">
          <label>Subject Name</label>
          <input type="text" class="si-name" data-idx="${i}" value="${esc(s.name)}" placeholder="Subject Name"/>
        </div>
      </div>
      <div class="subject-row1 field-row">
        <div class="field-group fg-code">
          <label>Code</label>
          <input type="text" class="si-code" data-idx="${i}" value="${esc(s.code)}" placeholder=""/>
        </div>
        <div class="field-group fg-credits">
          <label>Credits</label>
          <input type="number" class="si-credits" data-idx="${i}" value="${s.credits}" placeholder="" min="0" max="10"/>
        </div>
        <div class="field-group fg-grade">
          <label>Grade</label>
          <input type="text" class="si-grade" data-idx="${i}" value="${esc(s.grade)}" placeholder="O/A/B/BB"/>
        </div>
      </div>
    `;
    list.appendChild(div);
  });

  /* bind subject field events */
  list.querySelectorAll(".si-code").forEach(el=>{
    el.addEventListener("input",e=>{ subjects[e.target.dataset.idx].code=e.target.value; updatePreview(); });
  });
  list.querySelectorAll(".si-name").forEach(el=>{
    el.addEventListener("input",e=>{ subjects[e.target.dataset.idx].name=e.target.value; updatePreview(); });
  });
  list.querySelectorAll(".si-credits").forEach(el=>{
    el.addEventListener("input",e=>{ subjects[e.target.dataset.idx].credits=e.target.value; updatePreview(); });
  });
  list.querySelectorAll(".si-grade").forEach(el=>{
    el.addEventListener("input",e=>{ subjects[e.target.dataset.idx].grade=e.target.value.toUpperCase(); updatePreview(); });
  });
  list.querySelectorAll(".btn-remove-subject").forEach(btn=>{
    btn.addEventListener("click",e=>removeSubject(+e.currentTarget.dataset.idx));
  });
}

/* ---------- CALCULATIONS ---------- */
function calcPerformance(){
  let totalCredits = 0, earnedCredits = 0, gradePoints = 0;
  subjects.forEach(s=>{
    const cr = parseFloat(s.credits) || 0;
    const gp = gradeToPoint(s.grade ? s.grade.trim().toUpperCase() : "");
    if(cr > 0){
      totalCredits += cr;
      if(gp !== null){
        gradePoints += cr * gp;
        earnedCredits += cr;
      }
    }
  });
  const sgpa = earnedCredits > 0 ? (gradePoints / totalCredits).toFixed(2) : "—";
  return { totalCredits, earnedCredits, gradePoints, sgpa };
}

/* ---------- UPDATE PREVIEW ---------- */
function updatePreview(){
  const v = id => (document.getElementById(id)||{}).value || "";

  /* header fields */
  setText("p_trust",            v("f_trust"));
  setHTML("p_institutionName",  boldText(v("f_institutionName")));
  setText("p_address",          v("f_address"));
  setDteLine("p_dteLine",       v("f_dteLine"));
  setText("p_contactLine",      v("f_contactLine"));
  setText("p_leftOfficialName", v("f_leftOfficialName"));
  setText("p_leftOfficialTitle",v("f_leftOfficialTitle"));
  setText("p_rightOfficialName",v("f_rightOfficialName"));
  setText("p_rightOfficialTitle",v("f_rightOfficialTitle"));
  setText("p_universityName",   v("f_universityName"));
  setText("p_universityLocation",v("f_universityLocation"));

  /* meta */
  setText("p_examination", v("f_examination"));
  setText("p_faculty",     v("f_faculty"));
  setText("p_institute",   v("f_institute"));
  setText("p_programme",   v("f_programme"));
  setText("p_prn",         v("f_prn"));
  setText("p_semester",    v("f_semester"));
  setText("p_studentName", v("f_studentName"));

  /* subjects */
  const tbody = document.getElementById("p_subjectRows");
  tbody.innerHTML = "";
  subjects.forEach(s=>{
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${esc(s.code)}</td>
      <td>${esc(s.name)}</td>
      <td>${s.credits !== "" ? s.credits : ""}</td>
      <td>${esc(s.grade)}</td>
    `;
    tbody.appendChild(tr);
  });

  /* calc — use manual fields if override active, else auto-calculate */
  let perf;
  if(perfManualOverride){
    const gv = id => { const el=document.getElementById(id); return el && el.value.trim() !== "" ? el.value.trim() : null; };
    perf = {
      totalCredits:  gv("f_curCredits")       ?? "",
      earnedCredits: gv("f_curEarnedCredits")  ?? "",
      gradePoints:   gv("f_curGradePoints")    ?? "",
      sgpa:          gv("f_curSgpa")           ?? ""
    };
  } else {
    perf = calcPerformance();
    /* keep input fields in sync so user sees current calculated values */
    const sv = (id,val) => { const el=document.getElementById(id); if(el && document.activeElement!==el) el.value = val||""; };
    sv("f_curCredits",       perf.totalCredits);
    sv("f_curEarnedCredits", perf.earnedCredits);
    sv("f_curGradePoints",   perf.gradePoints);
    sv("f_curSgpa",          perf.sgpa !== "—" ? perf.sgpa : "");
  }

  setText("p_totalCredits",  perf.totalCredits !== undefined ? perf.totalCredits : "");
  setText("p_earnedCredits", perf.earnedCredits !== undefined ? perf.earnedCredits : "");
  setText("p_gradePoints",   perf.gradePoints !== undefined ? perf.gradePoints : "");
  setText("p_sgpa",          perf.sgpa !== undefined && perf.sgpa !== "—" ? perf.sgpa : "");

  /* cumulative */
  setText("p_cumCredits",      v("f_cumCredits"));
  setText("p_cumGradePoints",  v("f_cumGradePoints"));
  setText("p_cgpa",            v("f_cgpa"));

  /* summary bar */
  const autoPerf = calcPerformance();
  document.getElementById("s_credits").textContent = autoPerf.totalCredits;
  document.getElementById("s_gp").textContent      = autoPerf.gradePoints;
  document.getElementById("s_sgpa").textContent    = autoPerf.sgpa;
}

/* ---------- HELPER: DTE LINE with bold underline ---------- */
function setDteLine(id, val){
  const el = document.getElementById(id);
  if(!el) return;
  /* bold the parenthetical part */
  const html = val.replace(/\(([^)]+)\)/g,'<b>($1)</b>');
  el.innerHTML = html;
}
function boldText(t){ return `<b>${t}</b>`; }
function setText(id,val){ const el=document.getElementById(id); if(el) el.textContent=val; }
function setHTML(id,val){ const el=document.getElementById(id); if(el) el.innerHTML=val; }
function esc(s){ return (s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }

/* ---------- VALIDATE ---------- */
function validate(){
  const required = [
    {id:"f_prn",         label:"PRN"},
    {id:"f_studentName", label:"Student Name"},
    {id:"f_examination", label:"Examination"},
  ];
  let ok = true;
  required.forEach(({id,label})=>{
    const el = document.getElementById(id);
    if(!el.value.trim()){
      el.classList.add("invalid");
      ok = false;
    } else {
      el.classList.remove("invalid");
    }
  });
  if(!ok) showToast("Please fill in all required fields","error");
  return ok;
}

/* ---------- AUTO-CALC (clear manual override) ---------- */
function autoCalcPerf(){
  perfManualOverride = false;
  document.getElementById("perfOverrideNote").style.display = "none";
  ["f_curCredits","f_curEarnedCredits","f_curGradePoints","f_curSgpa"].forEach(id=>{
    const el = document.getElementById(id);
    if(el) el.value = "";
  });
  updatePreview();
  showToast("Auto-calculation restored ✓","success");
}

/* ---------- RESET ---------- */
function resetForm(){
  if(!confirm("Reset all fields to default?")) return;
  loadDefaults();
  subjects = DEFAULT_SUBJECTS.map(s=>({...s}));
  ["f_cumCredits","f_cumGradePoints","f_cgpa",
   "f_curCredits","f_curEarnedCredits","f_curGradePoints","f_curSgpa"].forEach(id=>{
    const el=document.getElementById(id); if(el) el.value="";
  });
  perfManualOverride = false;
  document.getElementById("perfOverrideNote").style.display = "none";
  renderSubjectForm();
  updatePreview();
  showToast("Form reset to defaults","success");
}

/* ---------- COLLECT DATA ---------- */
function collectData(){
  const v = id=>(document.getElementById(id)||{}).value||"";
  const perf = calcPerformance();
  /* prefer manual override values if active */
  const curCredits     = perfManualOverride && v("f_curCredits")       ? v("f_curCredits")       : perf.totalCredits;
  const curEarned      = perfManualOverride && v("f_curEarnedCredits") ? v("f_curEarnedCredits") : perf.earnedCredits;
  const curGradePoints = perfManualOverride && v("f_curGradePoints")   ? v("f_curGradePoints")   : perf.gradePoints;
  const curSgpa        = perfManualOverride && v("f_curSgpa")          ? v("f_curSgpa")          : (perf.sgpa !== "—" ? perf.sgpa : null);
  return {
    prn:            v("f_prn").trim(),
    student_name:   v("f_studentName").trim(),
    semester:       v("f_semester"),
    examination:    v("f_examination").trim(),
    faculty:        v("f_faculty").trim(),
    institute_name: v("f_institute").trim(),
    programme:      v("f_programme").trim(),
    subjects:       subjects,
    total_credits:  curCredits,
    earned_credits: curEarned,
    grade_points:   curGradePoints,
    sgpa:           curSgpa ? parseFloat(curSgpa) : null,
    cumulative_credits:      v("f_cumCredits"),
    cumulative_grade_points: v("f_cumGradePoints"),
    cgpa:                    v("f_cgpa"),
  };
}

/* ---------- SAVE TO BACKEND ---------- */
async function saveToBackend(){
  if(!validate()) return;
  const data = collectData();
  try {
    const res = await fetch(`${API_BASE}/reports`, {
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body: JSON.stringify(data)
    });
    if(res.ok){
      showToast("Report saved successfully ✓","success");
    } else {
      const err = await res.json();
      showToast("Save failed: "+err.error,"error");
    }
  } catch(e){
    showToast("Cannot reach backend. Is Flask running?","error");
  }
}

/* ---------- LOAD FROM BACKEND ---------- */
async function openLoadModal(){
  document.getElementById("modalOverlay").style.display="flex";
  const listEl = document.getElementById("savedReportsList");
  listEl.innerHTML = "<p class='empty-msg'>Loading…</p>";
  try {
    const res = await fetch(`${API_BASE}/reports`);
    const reports = await res.json();
    if(!reports.length){
      listEl.innerHTML="<p class='empty-msg'>No saved reports found.</p>";
      return;
    }
    listEl.innerHTML = reports.map(r=>`
      <div class="saved-item">
        <div class="saved-item-info">
          <div class="saved-item-name">${r.student_name}</div>
          <div class="saved-item-meta">PRN: ${r.prn} | Sem: ${r.semester} | Updated: ${r.updated_at.slice(0,10)}</div>
        </div>
        <div class="saved-item-actions">
          <button class="btn btn-outline" onclick="loadReport('${r.prn}')">Load</button>
          <button class="btn" style="color:var(--danger);background:none;border:1px solid var(--border)" onclick="deleteReport('${r.prn}')">✕</button>
        </div>
      </div>
    `).join("");
  } catch(e){
    listEl.innerHTML="<p class='empty-msg'>Cannot reach backend.</p>";
  }
}

async function loadReport(prn){
  try {
    const res = await fetch(`${API_BASE}/reports/${prn}`);
    const data = await res.json();
    /* populate form */
    const set = (id,val)=>{ const el=document.getElementById(id); if(el) el.value=val||""; };
    set("f_prn",         data.prn);
    set("f_studentName", data.student_name);
    set("f_semester",    data.semester);
    set("f_examination", data.examination);
    set("f_faculty",     data.faculty);
    set("f_institute",   data.institute_name);
    set("f_programme",   data.programme);
    set("f_cumCredits",  data.cumulative_credits);
    set("f_cumGradePoints", data.cumulative_grade_points);
    set("f_cgpa",        data.cgpa);
    /* restore current sem performance as manual override */
    if(data.total_credits || data.earned_credits || data.grade_points || data.sgpa){
      set("f_curCredits",       data.total_credits);
      set("f_curEarnedCredits", data.earned_credits);
      set("f_curGradePoints",   data.grade_points);
      set("f_curSgpa",          data.sgpa);
      perfManualOverride = true;
      document.getElementById("perfOverrideNote").style.display = "block";
    }
    subjects = data.subjects;
    renderSubjectForm();
    updatePreview();
    closeModal();
    showToast("Report loaded ✓","success");
  } catch(e){
    showToast("Failed to load report","error");
  }
}

async function deleteReport(prn){
  if(!confirm(`Delete report for PRN ${prn}?`)) return;
  try {
    await fetch(`${API_BASE}/reports/${prn}`,{method:"DELETE"});
    openLoadModal();
    showToast("Deleted","success");
  } catch(e){}
}

function closeModal(){ document.getElementById("modalOverlay").style.display="none"; }

/* ---------- PRINT ---------- */
function handlePrint(){
  const scaleWrap  = document.getElementById("previewScale");
  const scroller   = document.getElementById("previewScroller");
  const marksheet  = document.getElementById("marksheet");

  /* snapshot current styles */
  const prevTransform  = scaleWrap.style.transform;
  const prevOverflow   = scroller.style.overflow;
  const prevShadow     = marksheet.style.boxShadow;

  /* flatten for printing */
  scaleWrap.style.transform = "none";
  scroller.style.overflow   = "visible";
  marksheet.style.boxShadow = "none";

  window.print();

  /* restore after dialog closes */
  setTimeout(()=>{
    scaleWrap.style.transform = prevTransform;
    scroller.style.overflow   = prevOverflow;
    marksheet.style.boxShadow = prevShadow;
  }, 500);
}

/* ---------- PDF DOWNLOAD ---------- */
function downloadPDF(){
  const el = document.getElementById("marksheet");
  const opt = {
    margin:      [6,6,6,6],
    filename:    `GradeReport_${(document.getElementById("f_prn")||{}).value||"report"}.pdf`,
    image:       { type:"jpeg", quality:0.98 },
    html2canvas: { scale:2, useCORS:true, logging:false },
    jsPDF:       { unit:"mm", format:"a4", orientation:"portrait" }
  };
  showToast("Generating PDF…");
  /* temporarily remove shadow/bg for clean export */
  const origShadow = el.style.boxShadow;
  el.style.boxShadow = "none";
  html2pdf().set(opt).from(el).save().then(()=>{
    el.style.boxShadow = origShadow;
    showToast("PDF downloaded ✓","success");
  });
}

/* ---------- TOAST ---------- */
let toastTimer;
function showToast(msg, type=""){
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.className = "toast show" + (type ? " "+type : "");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>t.classList.remove("show"), 3000);
}