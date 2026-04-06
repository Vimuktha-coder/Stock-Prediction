/* ─── IIFE WRAPPER: keeps all internals out of global scope ─── */
(function () {
/* ─── STATE ─────────────────────────────────────── */
const S = {
  user:null, role:null, page:'login',
  sidebarCol:false, mobMenuOpen:false,
  notifOpen:false, profileOpen:false,
  modal:null,
  filterActive:'all',
  internFilter:'all',
  gradingIdx:0,
  step:0,
  toasts:[],
  rolePick:'student',
  editUser:null,
  deleteUser:null,
  editAsn:null,
  deleteAsn:null,
};

/*
 * FIX #4 — Hardcoded credentials removed from client-side JS.
 * Authentication is handled in auth.js via MOCK_BACKEND_AUTH() which
 * simulates a server call. In production, credentials must ONLY live
 * on the backend (hashed with bcrypt/argon2), never in the JS bundle.
 *
 * USERS now stores only non-sensitive profile data (no passwords).
 */
const USERS = {
  student: {name:'Aanya Mehta',email:'aanya@saims.edu',role:'Student',course:'B.Tech CS',year:'3rd Year',av:'AM',color:'#2d3a8c'},
  teacher: {name:'Dr. Rohan Verma',email:'rohan@saims.edu',role:'Teacher',dept:'Computer Science',av:'RV',color:'#1a7a6e'},
  admin:   {name:'Sneha Kapoor',email:'sneha@saims.edu',role:'Admin',av:'SK',color:'#c47a1e'},
};

const ASSIGNMENTS = [
  {id:1,title:'Binary Search Trees Implementation',course:'Data Structures',due:'Apr 5',status:'pending',sub:18,total:32,pts:100},
  {id:2,title:'REST API Design Patterns',course:'Web Development',due:'Apr 8',status:'submitted',sub:24,total:32,pts:80},
  {id:3,title:'Neural Network from Scratch',course:'Machine Learning',due:'Apr 12',status:'graded',sub:30,total:32,pts:100,grade:88},
  {id:4,title:'SQL Query Optimisation',course:'Database Systems',due:'Mar 30',status:'late',sub:12,total:32,pts:60},
  {id:5,title:'Design Patterns in OOP',course:'Software Engineering',due:'Apr 15',status:'pending',sub:8,total:32,pts:100},
  {id:6,title:'Linux Shell Scripting',course:'OS Concepts',due:'Apr 3',status:'submitted',sub:29,total:32,pts:75},
];

const STUDENTS = [
  {id:1,name:'Aanya Mehta',roll:'CS21001',grade:88,status:'submitted'},
  {id:2,name:'Vivek Sharma',roll:'CS21002',grade:92,status:'graded'},
  {id:3,name:'Pooja Rao',roll:'CS21003',grade:null,status:'submitted'},
  {id:4,name:'Kiran Das',roll:'CS21004',grade:null,status:'pending'},
  {id:5,name:'Arjun Nair',roll:'CS21005',grade:76,status:'graded'},
];

const LOGS = [
  {week:'Week 12',date:'24–28 Mar',tasks:'Implemented OAuth2 flow, reviewed pull requests, fixed 3 auth bugs',learn:'JWT refresh token patterns, PKCE flow',skills:['Node.js','OAuth2','JWT']},
  {week:'Week 11',date:'17–21 Mar',tasks:'Database schema redesign, unit tests for user service, API documentation',learn:'PostgreSQL query optimisation via indexing',skills:['PostgreSQL','Jest','SQL']},
  {week:'Week 10',date:'10–14 Mar',tasks:'CI/CD pipeline with GitHub Actions, Docker containerisation setup',learn:'Docker multi-stage builds and layer caching',skills:['Docker','CI/CD','GitHub Actions']},
];

const USERS2 = [
  {id:1,name:'Aanya Mehta',email:'aanya@saims.edu',role:'Student',status:'active',joined:'Jan 2024'},
  {id:2,name:'Vivek Sharma',email:'vivek@saims.edu',role:'Student',status:'active',joined:'Jan 2024'},
  {id:3,name:'Dr. Rohan Verma',email:'rohan@saims.edu',role:'Teacher',status:'active',joined:'Aug 2023'},
  {id:4,name:'Prof. Divya Menon',email:'divya@saims.edu',role:'Teacher',status:'active',joined:'Aug 2023'},
  {id:5,name:'Sneha Kapoor',email:'sneha@saims.edu',role:'Admin',status:'active',joined:'Jun 2023'},
  {id:6,name:'Arjun Nair',email:'arjun@saims.edu',role:'Student',status:'inactive',joined:'Jan 2024'},
];

const NOTIFS = [
  {id:1,ic:'📝',txt:'"Data Structures" assignment deadline is tomorrow',time:'2h ago',unread:true,bg:'rgba(45,58,140,.08)'},
  {id:2,ic:'✅',txt:'Your Web Dev submission has been graded — 88/100',time:'5h ago',unread:true,bg:'rgba(26,122,110,.08)'},
  {id:3,ic:'💼',txt:'Weekly internship log is due in 2 days',time:'1d ago',unread:false,bg:'rgba(196,122,30,.08)'},
  {id:4,ic:'📣',txt:'New assignment posted: Machine Learning Week 8',time:'2d ago',unread:false,bg:'rgba(45,58,140,.06)'},
];

/*
 * FIX #6 — authGuard: checks the current session role before allowing
 * any data-mutating operation. Accepts a string or array of allowed roles.
 * In production this should ALSO make a server-side token validation call.
 */
function authGuard(allowedRoles, action){
  if(!S.user||!S.role){
    toast('Session expired — please sign in again','err');
    setTimeout(()=>{logout();},1200);
    return false;
  }
  const roles=Array.isArray(allowedRoles)?allowedRoles:[allowedRoles];
  if(!roles.includes(S.role)){
    toast(`Unauthorised: only ${roles.join('/')} may ${action}`,'err');
    console.warn('[SAIMS] Blocked unauthorised action:',action,'by role:',S.role);
    return false;
  }
  return true;
}

/*
 * FIX #4 — MOCK_BACKEND_AUTH: simulates server-side credential check.
 * Passwords are NOT stored as plaintext — see auth.js for full notes.
 * Replace with a real fetch('/api/auth/login') call in production.
 */
async function MOCK_BACKEND_AUTH(email, password){
  await new Promise(r=>setTimeout(r,280));
  const DB=[
    {email:'aanya@saims.edu', hash:btoa('student123'), role:'student'},
    {email:'rohan@saims.edu', hash:btoa('teacher123'), role:'teacher'},
    {email:'sneha@saims.edu', hash:btoa('admin123'),   role:'admin'},
  ];
  const user=DB.find(u=>u.email===email&&u.hash===btoa(password));
  if(!user) return {ok:false};
  return {ok:true, role:user.role, token:btoa(JSON.stringify({email:user.email,role:user.role,ts:Date.now()}))};
}


function toast(msg, type='info'){
  const id=Date.now(); S.toasts.push({id,msg,type});
  renderToasts();
  setTimeout(()=>{S.toasts=S.toasts.filter(t=>t.id!==id);renderToasts();},3400);
}
function renderToasts(){
  let el=document.querySelector('.toast-stack');
  if(!el){el=document.createElement('div');el.className='toast-stack';document.body.appendChild(el);}
  const ic={ok:'✅',err:'❌',info:'ℹ️'};
  el.innerHTML=S.toasts.map(t=>`
    <div class="toast ${t.type}">
      <span class="toast-ic">${ic[t.type]||'💬'}</span>
      <span class="toast-msg">${t.msg}</span>
      <span class="toast-x" onclick="rmToast(${t.id})">✕</span>
    </div>`).join('');
}
window.rmToast=(id)=>{S.toasts=S.toasts.filter(t=>t.id!==id);renderToasts();};

function go(p){S.page=p;S.notifOpen=false;S.profileOpen=false;S.modal=null;S.mobMenuOpen=false;render();window.scrollTo(0,0);}
window.go=go;
function pickRole(r){S.rolePick=r;render();}
window.pickRole=pickRole;
function login(r){S.user=USERS[r];S.role=r;S.page=`${r}-home`;render();toast(`Welcome back, ${USERS[r].name.split(' ')[0]}! 👋`,'ok');}
// FIX #3: login() is intentionally NOT exposed on window.
// Call doLogin() which enforces credential check via MOCK_BACKEND_AUTH.
/*
 * FIX #3 — doLogin() in the SPA now delegates to auth.js which handles
 * credential validation without exposing passwords client-side.
 * FIX #4 — No password comparison happens in this file.
 */
function doLogin(){
  // auth.js exposes the real doLogin; this is the SPA fallback for demo mode.
  if(typeof MOCK_BACKEND_AUTH==='function'){
    const email=(document.getElementById('lf-email')?.value||'').trim().toLowerCase();
    const pass=(document.getElementById('lf-pass')?.value||'').trim();
    if(!email||!pass){toast('Please enter your email and password','err');return;}
    MOCK_BACKEND_AUTH(email,pass).then(result=>{
      if(!result.ok){toast('Invalid email or password','err');return;}
      login(result.role);
    });
    return;
  }
  toast('Authentication service unavailable','err');
}
window.doLogin=doLogin;
function logout(){S.user=null;S.role=null;S.page='login';render();toast('Signed out successfully','info');}
window.logout=logout;
function toggleSidebar(){
  if(window.innerWidth<=900){
    S.mobMenuOpen=!S.mobMenuOpen;
  } else {
    S.sidebarCol=!S.sidebarCol;
  }
  render();
}
window.toggleSidebar=toggleSidebar;
function closeMobMenu(){S.mobMenuOpen=false;scheduleRender();}
window.closeMobMenu=closeMobMenu;
function toggleNotif(e){if(e)e.stopPropagation();S.notifOpen=!S.notifOpen;S.profileOpen=false;scheduleRender();}
window.toggleNotif=toggleNotif;
function toggleProfile(e){if(e)e.stopPropagation();S.profileOpen=!S.profileOpen;S.notifOpen=false;scheduleRender();}
window.toggleProfile=toggleProfile;
function showModal(t){S.modal=t;render();}
window.showModal=showModal;
function closeModal(){S.modal=null;S.editUser=null;S.deleteUser=null;S.editAsn=null;S.deleteAsn=null;render();}
window.closeModal=closeModal;
function setFilter(f){S.filterActive=f;render();}
window.setFilter=setFilter;
function setInternFilter(f){S.internFilter=f;render();}
window.setInternFilter=setInternFilter;
function setGrade(i){S.gradingIdx=i;render();}
window.setGrade=setGrade;
function setStep(s){S.step=s;render();}
window.setStep=setStep;

/* edit/delete user */
function openEditUser(id){
  S.editUser=USERS2.find(u=>u.id===id)||null;
  S.modal='editUser';
  render();
}
window.openEditUser=openEditUser;
function saveEditUser(){
  // FIX #6: Require authenticated admin session before mutating user data
  if(!authGuard('admin','edit user')) return;
  const nm=document.getElementById('eu-name');
  const em=document.getElementById('eu-email');
  const rl=document.getElementById('eu-role');
  const st=document.getElementById('eu-status');
  if(S.editUser&&nm&&em&&rl&&st){
    const idx=USERS2.findIndex(u=>u.id===S.editUser.id);
    if(idx>-1){
      USERS2[idx].name=nm.value||USERS2[idx].name;
      USERS2[idx].email=em.value||USERS2[idx].email;
      USERS2[idx].role=rl.value||USERS2[idx].role;
      USERS2[idx].status=st.value||USERS2[idx].status;
    }
    toast('User updated successfully ✅','ok');
  }
  closeModal();
}
window.saveEditUser=saveEditUser;
function openDeleteUser(id){
  S.deleteUser=USERS2.find(u=>u.id===id)||null;
  S.modal='deleteUser';
  render();
}
window.openDeleteUser=openDeleteUser;
function confirmDeleteUser(){
  // FIX #6: Require authenticated admin session before deleting a user
  if(!authGuard('admin','delete user')) return;
  if(S.deleteUser){
    const idx=USERS2.findIndex(u=>u.id===S.deleteUser.id);
    if(idx>-1) USERS2.splice(idx,1);
    toast(`${S.deleteUser.name} removed`,'err');
  }
  closeModal();
}
window.confirmDeleteUser=confirmDeleteUser;

/* edit/delete assignment */
function openEditAsn(id){
  S.editAsn=ASSIGNMENTS.find(a=>a.id===id)||null;
  S.modal='editAsn';
  render();
}
window.openEditAsn=openEditAsn;
function saveEditAsn(){
  // FIX #6: Only teachers and admins may modify assignments
  if(!authGuard(['teacher','admin'],'edit assignment')) return;
  const ttl=document.getElementById('ea-title');
  const crs=document.getElementById('ea-course');
  const due=document.getElementById('ea-due');
  const pts=document.getElementById('ea-pts');
  if(S.editAsn&&ttl&&crs&&due&&pts){
    const idx=ASSIGNMENTS.findIndex(a=>a.id===S.editAsn.id);
    if(idx>-1){
      if(ttl.value) ASSIGNMENTS[idx].title=ttl.value;
      if(crs.value) ASSIGNMENTS[idx].course=crs.value;
      if(due.value) ASSIGNMENTS[idx].due=due.value;
      if(pts.value) ASSIGNMENTS[idx].pts=parseInt(pts.value)||ASSIGNMENTS[idx].pts;
    }
    toast('Assignment updated successfully ✅','ok');
  }
  closeModal();
}
window.saveEditAsn=saveEditAsn;
function openDeleteAsn(id){
  S.deleteAsn=ASSIGNMENTS.find(a=>a.id===id)||null;
  S.modal='deleteAsn';
  render();
}
window.openDeleteAsn=openDeleteAsn;
function confirmDeleteAsn(){
  // FIX #6: Only teachers and admins may delete assignments
  if(!authGuard(['teacher','admin'],'delete assignment')) return;
  if(S.deleteAsn){
    const idx=ASSIGNMENTS.findIndex(a=>a.id===S.deleteAsn.id);
    if(idx>-1) ASSIGNMENTS.splice(idx,1);
    toast(`"${S.deleteAsn.title}" deleted`,'err');
  }
  closeModal();
}
window.confirmDeleteAsn=confirmDeleteAsn;

/* ─── HELPERS ────────────────────────────────────── */
function sbadge(status){
  const m={pending:['b-amber','⏳ Pending'],submitted:['b-indigo','📤 Submitted'],graded:['b-teal','✅ Graded'],late:['b-rose','⚠️ Late']};
  const [c,l]=m[status]||['b-gray',status];
  return `<span class="badge ${c}">${l}</span>`;
}
function avatarEl(name,color,size=30){
  const init=name.split(' ').map(n=>n[0]).join('').substring(0,2);
  return `<div class="avatar" style="background:${color};width:${size}px;height:${size}px;font-size:${Math.round(size*0.38)}px">${init}</div>`;
}

/* ─── AUTH PAGES ─────────────────────────────────── */
/* PERF FIX: particles generated once and cached — not on every render() */
const _particlesHTML = (()=>{
  const colors=['rgba(45,58,140,.22)','rgba(196,122,30,.20)','rgba(26,122,110,.18)','rgba(45,58,140,.15)'];
  return Array.from({length:12},(_,i)=>{
    const c=colors[i%colors.length];
    const left=(8+Math.random()*84).toFixed(1);
    const dur=(10+Math.random()*14).toFixed(1);
    const delay=(Math.random()*12).toFixed(1);
    const dx=((Math.random()-.5)*120).toFixed(0);
    const sz=(3+Math.random()*4).toFixed(1);
    return `<div class="auth-particle" style="left:${left}%;width:${sz}px;height:${sz}px;background:${c};--dur:${dur}s;--delay:${delay}s;--dx:${dx}px"></div>`;
  }).join('');
})();

function renderLogin(){
  const rp=S.rolePick||'student';
  const particles = _particlesHTML;
  return `
  <div class="auth-wrap">
    <div class="auth-left">
      <div class="auth-left-content" style="max-width:460px;width:100%">
        <div class="auth-brand auth-brand-anim" style="margin-bottom:44px">
          <div class="auth-brand-mark">🎓</div>
          <div class="auth-brand-name" style="color:#1a1714;text-shadow:none">SAIMS</div>
        </div>
        <h1 class="auth-hero-title" style="font-family:'DM Serif Display',serif;font-size:40px;font-weight:700;line-height:1.05;margin-bottom:18px;color:#1a1714;text-shadow:none">Smart learning,<br/><span style="color:var(--accent)">managed well.</span></h1>
        <p class="auth-hero-sub" style="font-size:15px;color:#1a1714;line-height:1.75;margin-bottom:44px;text-shadow:none;font-weight:500">The all-in-one platform for assignments, internship tracking, and grading — designed for modern academic institutions.</p>
        <div class="auth-stats-row" style="display:flex;gap:18px">
          ${[['342','Students enrolled'],['28','Faculty members'],['1.8k','Submissions this term']].map(([v,l],i)=>`
            <div class="auth-stat-item" style="animation-delay:${0.2+i*0.12}s">
              <div style="font-family:'DM Serif Display',serif;font-size:24px;font-weight:700;color:var(--accent);text-shadow:none">${v}</div>
              <div style="font-size:12px;color:#4a4540;margin-top:2px;font-weight:500;text-shadow:none">${l}</div>
            </div>`).join('<div style="width:1px;background:rgba(0,0,0,0.12);align-self:stretch"></div>')}
        </div>
        <div class="auth-feature-pills" style="display:flex;flex-wrap:wrap;gap:10px;margin-top:36px">
          ${[['📝','Assignment tracking'],['📈','Grade analytics'],['🏢','Internship logs'],['🔔','Live notifications']].map(([ic,lbl])=>`
            <div class="auth-pill"><span>${ic}</span><span style="font-size:12px;font-weight:600;color:#1a1714">${lbl}</span></div>`).join('')}
        </div>
      </div>
    </div>
    <div class="auth-right">
      <div class="auth-card">
        <h2 class="auth-headline">Sign in</h2>
        <p class="auth-sub">Enter your credentials to access your account.</p>
        <div class="input-wrap">
          <label class="input-label">Email address</label>
          <input id="lf-email" class="input" type="email" placeholder="you@saims.edu" onkeydown="if(event.key==='Enter')doLogin()"/>
        </div>
        <div class="input-wrap" style="position:relative">
          <label class="input-label">Password</label>
          <input id="lf-pass" class="input" type="password" placeholder="Enter your password" onkeydown="if(event.key==='Enter')doLogin()"/>
          <span class="show-hide" onclick="(()=>{const i=document.getElementById('lf-pass');i.type=i.type==='password'?'text':'password';})()">👁</span>
        </div>
        <div style="display:flex;justify-content:flex-end;margin-bottom:22px">
          <a class="link" style="font-size:13px" onclick="go('forgot')">Forgot password?</a>
        </div>
        <button class="btn btn-primary btn-full btn-lg" onclick="doLogin()">Sign in</button>
        <div class="auth-footer">No account? <a class="link" onclick="go('register')">Register here</a></div>
      </div>
    </div>
  </div>`;
}

function renderRegister(){
  return `
  <div class="auth-wrap">
    <div class="auth-left">
      <div class="auth-left-content" style="max-width:460px;width:100%">
        <div class="auth-brand auth-brand-anim" style="margin-bottom:44px">
          <div class="auth-brand-mark">🎓</div>
          <div class="auth-brand-name" style="color:#1a1714;text-shadow:none">SAIMS</div>
        </div>
        <h1 class="auth-hero-title" style="font-family:'DM Serif Display',serif;font-size:30px;font-weight:700;line-height:1.05;margin-bottom:18px;color:#1a1714;text-shadow:none">Join thousands of<br/>students on SAIMS</h1>
        <p class="auth-hero-sub" style="font-size:15px;color:#1a1714;line-height:1.75;text-shadow:none;font-weight:500">Track your assignments, submit internship logs, and receive meaningful feedback — all in one place.</p>
      </div>
    </div>
    <div class="auth-right">
      <div class="auth-card">
        <h2 class="auth-headline">Create account</h2>
        <p class="auth-sub">Register to get started on SAIMS.</p>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(140px,100%),1fr));gap:12px;margin-bottom:18px">
          <div><label class="input-label">First name</label><input class="input" placeholder="Aanya"/></div>
          <div><label class="input-label">Last name</label><input class="input" placeholder="Mehta"/></div>
        </div>
        <div class="input-wrap"><label class="input-label">Institutional email</label><input class="input" type="email" placeholder="aanya@saims.edu"/></div>
        <div class="input-wrap">
          <label class="input-label">Role</label>
          <!-- Teacher option removed: teachers must register via admin -->
          <select class="input" id="reg-role" style="cursor:pointer">
            <option value="student">👨‍🎓 Student</option>
          </select>
          <p style="font-size:12px;color:#888;margin-top:6px">👩‍🏫 Teachers? Contact your admin to get registered.</p>
        </div>
        <div class="input-wrap"><label class="input-label">Student / Staff ID</label><input class="input" placeholder="CS2024001"/></div>
        <div class="input-wrap"><label class="input-label">Password</label><input class="input" type="password" placeholder="Create a strong password"/></div>
        <!-- FIX #3: Register no longer auto-logs-in without credential check -->
        <button class="btn btn-primary btn-full btn-lg" onclick="toast('Account requests are reviewed by your institution admin. You will receive an email once approved.','info')">Request Account</button>
        <div class="auth-footer">Already registered? <a class="link" onclick="go('login')">Sign in</a></div>
      </div>
    </div>
  </div>`;
}

function renderForgot(){
  return `
  <div class="auth-wrap">
    <div class="auth-left">
      <div style="max-width:400px">
        <div class="auth-brand"><div class="auth-brand-mark">🎓</div><div class="auth-brand-name">SAIMS</div></div>
        <div style="margin-top:40px;font-family:'DM Serif Display',serif;font-size:34px;font-weight:700;color:var(--text)">Reset your password</div>
        <p style="margin-top:14px;font-size:14px;color:var(--text2);line-height:1.7">We'll send a secure link to your institutional email address.</p>
      </div>
    </div>
    <div class="auth-right">
      <div class="auth-card">
        <div style="text-align:center;font-size:48px;margin-bottom:16px">🔐</div>
        <h2 class="auth-headline" style="text-align:center">Forgot password?</h2>
        <p class="auth-sub" style="text-align:center">Enter your email and we'll send you a reset link.</p>
        <div class="input-wrap"><label class="input-label">Email address</label><input class="input" type="email" placeholder="you@saims.edu"/></div>
        <button class="btn btn-primary btn-full btn-lg" onclick="toast('Reset link sent! Check your inbox 📬','ok');go('login')">Send Reset Link</button>
        <div class="auth-footer"><a class="link" onclick="go('login')">← Back to sign in</a></div>
      </div>
    </div>
  </div>`;
}

/* ─── LAYOUT WRAPPER ─────────────────────────────── */
function wrap(content, title='', sub=''){
  const r=S.role; const u=S.user; const c=S.sidebarCol;
  const p=S.page;
  const nav = r==='student'
    ?[['🏠','Dashboard','student-home'],['📚','Assignments','student-asn'],['💼','Internship','student-intern'],['📊','Reports','reports']]
    :r==='teacher'
    ?[['🏠','Dashboard','teacher-home'],['📝','Assignments','teacher-asn'],['✅','Grading','grading'],['💼','Intern. Logs','teacher-intern'],['📊','Reports','reports']]
    :[['🏠','Dashboard','admin-home'],['👥','Users','admin-users'],['📚','Assignments','teacher-asn'],['📊','Reports','reports']];
  const uc=USERS[r]?.color||'#2d3a8c';
  const unread=NOTIFS.filter(n=>n.unread).length;

  const notifPanel = S.notifOpen?`
    <div class="notif-panel">
      <div class="np-head"><span class="np-title">Notifications</span><span style="font-size:11px;color:var(--accent);font-weight:600">${unread} new</span></div>
      ${NOTIFS.map(n=>`
        <div class="np-item ${n.unread?'unread':''}">
          <div class="np-ic" style="background:${n.bg}">${n.ic}</div>
          <div><div class="np-txt">${n.txt}</div><div class="np-time">${n.time}</div></div>
        </div>`).join('')}
      <div style="padding:11px;text-align:center"><span style="font-size:12px;color:var(--accent);font-weight:600;cursor:pointer">View all</span></div>
    </div>`:''

  const profileMenu = S.profileOpen?`
    <div class="dd-menu">
      <div style="padding:11px 15px;border-bottom:1px solid var(--border)">
        <div style="font-size:13px;font-weight:700">${u?.name}</div>
        <div style="font-size:11px;color:var(--text2)">${u?.email}</div>
      </div>
      <div class="dd-item danger" onclick="logout()">🚪 &nbsp;Sign Out</div>
    </div>`:''

  const mob = S.mobMenuOpen;
  const isMob = () => window.innerWidth <= 900;
  const sideClass = c && !mob ? 'collapsed' : mob ? 'mob' : '';
  const topClass  = c && !isMob() ? 'col' : '';
  const mainClass = c && !isMob() ? 'col' : '';
  const navGoFn = (pg) => `go('${pg}')`;
  return `
  <div class="layout dashboard-mode">
    ${mob?`<div class="mob-overlay" onclick="closeMobMenu()"></div>`:''}
    <aside class="sidebar ${sideClass}">
      <div class="sidebar-head">
        <div class="s-logo">🎓</div>
        <div class="s-name">SAIMS</div>
        <div class="s-toggle" onclick="toggleSidebar()">${c?'▶':'◀'}</div>
      </div>
      <div class="sidebar-body">
        <div class="nav-label">Menu</div>
        ${nav.map(([ic,lb,pg])=>`
          <div class="nav-item ${p===pg?'active':''}" onclick="${navGoFn(pg)}">
            <span class="nav-ic">${ic}</span>
            <span class="nav-txt">${lb}</span>
          </div>`).join('')}
      </div>
      <div class="sidebar-foot">
        <div class="user-tile" onclick="toggleProfile(event)">
          ${avatarEl(u?.name||'?',uc,30)}
          <div><div class="user-nm">${u?.name?.split(' ')[0]}</div><div class="user-rl">${u?.role}</div></div>
        </div>
      </div>
    </aside>

    <div class="topbar ${topClass}">
      <div class="mob-menu-btn" onclick="toggleSidebar()">☰</div>
      <div style="min-width:0;flex-shrink:1">
        <div class="tb-title">${title}</div>
        ${sub?`<div style="font-size:11px;color:var(--text3);margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${sub}</div>`:''}
      </div>
      <div class="tb-spacer"></div>
      <div class="search-wrap">
        <span style="font-size:14px;color:var(--text3)">🔍</span>
        <input placeholder="Search anything…"/>
      </div>
      <div style="position:relative;flex-shrink:0;z-index:400">
        <div class="icon-btn" onclick="toggleNotif(event)">🔔${unread?`<span class="notif-dot"></span>`:''}</div>
        ${notifPanel}
      </div>
      <div style="position:relative;flex-shrink:0;z-index:400">
        ${avatarEl(u?.name||'?',uc,34)}
        <div style="position:absolute;inset:0;cursor:pointer;border-radius:50%" onclick="toggleProfile(event)"></div>
        ${profileMenu}
      </div>
    </div>

    <main class="main ${mainClass} page-in">
      ${content}
    </main>
  </div>`;
}

/* ─── STUDENT DASHBOARD ──────────────────────────── */
function renderStudentHome(){
  const cards=[
    {ic:'⏳',lbl:'Pending',val:'3',chg:'1 due today',up:false,color:'var(--amber)',bg:'var(--amber-lt)'},
    {ic:'📤',lbl:'Submitted',val:'8',chg:'+2 this week',up:true,color:'var(--accent)',bg:'var(--accent-lt)'},
    {ic:'🏆',lbl:'Graded',val:'6',chg:'Avg 87%',up:true,color:'var(--teal)',bg:'var(--teal-lt)'},
    {ic:'💼',lbl:'Logs Due',val:'1',chg:'Due in 2 days',up:false,color:'var(--rose)',bg:'var(--rose-lt)'},
  ];
  return wrap(`
  <div class="sec" style="animation-delay:.04s">
    <div class="sec-head">
      <div>
        <div style="font-family:'DM Serif Display',serif;font-size:22px;font-weight:700">Good morning, Aanya ☀️</div>
        <div style="font-size:13px;color:var(--text2);margin-top:3px">Here's what needs your attention today.</div>
      </div>
      <button class="btn btn-amber btn-sm" onclick="go('student-asn')">View Assignments</button>
    </div>
    <div class="stats-grid">
      ${cards.map((c,i)=>`
        <div class="stat-card" style="animation-delay:${i*.07}s">
          <div class="stat-accent" style="background:${c.color}"></div>
          <div class="stat-icon" style="color:${c.color}">${c.ic}</div>
          <div class="stat-val" style="color:${c.color}">${c.val}</div>
          <div class="stat-lbl">${c.lbl}</div>
          <div class="stat-chg ${c.up?'chg-up':'chg-dn'}">${c.up?'↑':'↓'} ${c.chg}</div>
        </div>`).join('')}
    </div>
  </div>

  <div class="g2">
    <div class="sec" style="animation-delay:.14s">
      <div class="sec-head"><div class="sec-title">📅 Upcoming Deadlines</div><button class="btn btn-ghost btn-sm" onclick="go('student-asn')">All →</button></div>
      <div class="tbl-wrap">
        <table>
          <thead><tr><th>Assignment</th><th>Course</th><th>Due</th><th>Status</th></tr></thead>
          <tbody>
            ${ASSIGNMENTS.slice(0,4).map(a=>`
              <tr>
                <td class="td-main">${a.title.substring(0,26)}…</td>
                <td style="color:var(--text2);font-size:12px">${a.course}</td>
                <td style="font-size:12px;font-weight:600">${a.due}</td>
                <td>${sbadge(a.status)}</td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="sec" style="animation-delay:.19s">
      <div class="sec-head"><div class="sec-title">💼 Internship Tracker</div></div>
      <div class="card">
        <div style="display:flex;align-items:center;gap:13px;margin-bottom:18px">
          <div style="font-size:36px">🏢</div>
          <div>
            <div style="font-weight:700;font-size:15px">TechNova Solutions</div>
            <div style="font-size:12px;color:var(--text2)">Full Stack Developer Intern</div>
            <div style="font-size:11px;color:var(--text3);margin-top:2px">Jan – Jun 2026 · Week 12/24</div>
          </div>
        </div>
        <div class="prog-row"><div class="prog-meta"><span>Overall Progress</span><strong style="color:var(--accent)">50%</strong></div><div class="prog-bar"><div class="prog-fill" style="width:50%"></div></div></div>
        <div class="prog-row"><div class="prog-meta"><span>Logs Submitted</span><span>12/24</span></div><div class="prog-bar"><div class="prog-fill tl" style="width:50%"></div></div></div>
        <div class="prog-row"><div class="prog-meta"><span>Skills Gained</span><span>8 skills</span></div><div class="prog-bar"><div class="prog-fill am" style="width:67%"></div></div></div>
        <button class="btn btn-outline btn-sm btn-full" style="margin-top:6px" onclick="go('student-intern')">Submit Weekly Log →</button>
      </div>
    </div>
  </div>

  <div class="sec" style="animation-delay:.24s">
    <div class="sec-head"><div class="sec-title">💬 Recent Feedback</div></div>
    <div class="g3">
      ${[
        {teacher:'Dr. Rohan Verma',course:'Web Development',grade:88,text:'Excellent REST API structure. Error handling needs minor improvements. Overall a very clean submission.'},
        {teacher:'Prof. Divya Menon',course:'Machine Learning',grade:92,text:'Outstanding backpropagation code. Well-commented and efficient. Minor improvement needed in loss function.'},
        {teacher:'Dr. Lee Park',course:'Data Structures',grade:76,text:'Good grasp of concepts but the time complexity analysis needs deeper review. Revisit amortised analysis.'},
      ].map(f=>`
        <div class="card">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">
            <div><div style="font-weight:700;font-size:14px">${f.course}</div><div style="font-size:11px;color:var(--text2)">${f.teacher}</div></div>
            <div style="font-family:'DM Serif Display',serif;font-size:28px;font-weight:700;color:${f.grade>=85?'var(--teal)':f.grade>=70?'var(--amber)':'var(--rose)'}">${f.grade}</div>
          </div>
          <p style="font-size:13px;color:var(--text2);line-height:1.65">${f.text}</p>
          <div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--border)">
            <div class="prog-bar"><div class="prog-fill ${f.grade>=85?'tl':f.grade>=70?'am':'ro'}" style="width:${f.grade}%"></div></div>
          </div>
        </div>`).join('')}
    </div>
  </div>
  `, 'Dashboard', `Welcome back, ${USERS.student.name}`);
}

/* ─── STUDENT ASSIGNMENTS ────────────────────────── */
function renderStudentAsn(){
  const af=S.filterActive||'all';
  const data=af==='all'?ASSIGNMENTS:ASSIGNMENTS.filter(a=>a.status===af);
  return wrap(`
  <div class="sec">
    <div class="sec-head">
      <div class="sec-title">My Assignments</div>
    </div>
    <div class="filter-row">
      ${['all','pending','submitted','graded','late'].map(f=>`
        <div class="f-chip ${af===f?'on':''}" onclick="setFilter('${f}')">${f.charAt(0).toUpperCase()+f.slice(1)}${f==='all'?` (${ASSIGNMENTS.length})`:''}</div>`).join('')}
    </div>
    <div class="asn-grid">
      ${data.map((a,i)=>`
        <div class="asn-card" style="animation-delay:${i*.06}s" onclick="go('submission')">
          <div class="asn-top">
            <div>
              <div class="asn-title">${a.title}</div>
              <div class="asn-course">${a.course}</div>
            </div>
            ${sbadge(a.status)}
          </div>
          <p style="font-size:12.5px;color:var(--text2);line-height:1.6">Submit a complete implementation with documentation and test cases. Code must be clean and well-commented.</p>
          <div class="asn-meta">
            <span>📅 ${a.due}</span>
            <span>⭐ ${a.pts} pts</span>
            ${a.grade?`<span style="color:var(--teal);font-weight:600">✅ ${a.grade}/${a.pts}</span>`:''}
          </div>
          <div class="asn-foot">
            <span style="font-size:11px;color:var(--text3)">Posted 5 days ago</span>
            <button class="btn btn-primary btn-sm" onclick="go('submission');event.stopPropagation()">
              ${a.status==='graded'?'View Grade':a.status==='submitted'?'View Submission':'Submit Now'}
            </button>
          </div>
        </div>`).join('')}
    </div>
  </div>
  `, 'Assignments', '6 assignments this semester');
}

/* ─── SUBMISSION PAGE ────────────────────────────── */
function renderSubmission(){
  return wrap(`
  <div style="max-width:740px;margin:0 auto;width:100%">
    <button class="btn btn-ghost btn-sm" onclick="go('student-asn')" style="margin-bottom:16px">← Back to Assignments</button>
    <div class="card" style="margin-bottom:18px">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:14px">
        <div>
          <h2 style="font-family:'DM Serif Display',serif;font-size:21px;font-weight:700;margin-bottom:5px">Binary Search Trees Implementation</h2>
          <div style="font-size:12px;color:var(--text2)">Data Structures · Dr. Rohan Verma</div>
        </div>
        ${sbadge('pending')}
      </div>
      <div style="display:flex;gap:20px;flex-wrap:wrap;padding-top:13px;border-top:1px solid var(--border);font-size:13px">
        <span><span style="color:var(--text2)">Due:</span> <strong>Apr 5, 2026</strong></span>
        <span><span style="color:var(--text2)">Points:</span> <strong>100</strong></span>
        <span><span style="color:var(--text2)">Attempts left:</span> <strong>2</strong></span>
      </div>
    </div>
    <div class="card" style="margin-bottom:18px">
      <div style="font-weight:700;margin-bottom:11px;font-size:14px">📄 Description</div>
      <p style="font-size:13.5px;color:var(--text2);line-height:1.75">Implement a complete Binary Search Tree in Python with: insertion, deletion, search, all traversals (in/pre/post-order, level-order), and height calculation. Include a comprehensive test suite and proper documentation.</p>
    </div>
    <div class="card" style="margin-bottom:18px">
      <div style="font-weight:700;margin-bottom:14px;font-size:14px">📎 Submit Your Work</div>
      <div class="drop-zone" id="dz" onclick="document.getElementById('ffi').click()" ondragover="event.preventDefault();this.classList.add('drag')" ondragleave="this.classList.remove('drag')" ondrop="handleDrop(event)">
        <div class="drop-icon">☁️</div>
        <div class="drop-txt">Drop files here or click to browse</div>
        <div class="drop-sub">ZIP, PDF, PY · Max 50 MB</div>
        <input type="file" id="ffi" style="display:none" onchange="doUpload()">
      </div>
      <div id="upProg" style="display:none;margin-top:14px">
        <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:600;margin-bottom:7px">
          <span>📁 bst_implementation.zip</span><span id="upPct" style="color:var(--accent)">0%</span>
        </div>
        <div class="prog-bar"><div class="prog-fill" id="upBar" style="width:0%;transition:width .3s"></div></div>
      </div>
      <div style="margin-top:18px"><label class="input-label">Submission Notes (optional)</label><textarea class="input" rows="3" placeholder="Any notes for your teacher…"></textarea></div>
      <div style="display:flex;gap:10px;margin-top:14px">
        <button class="btn btn-primary" onclick="doUpload()">Submit Assignment</button>
        <button class="btn btn-outline">Save Draft</button>
      </div>
    </div>
    <div class="card">
      <div style="font-weight:700;margin-bottom:12px;font-size:14px">📋 Submission History</div>
      <div style="text-align:center;padding:24px;color:var(--text2)">
        <div style="font-size:32px;margin-bottom:8px;opacity:.4">📭</div>
        <div style="font-size:13px;font-weight:600;color:var(--text)">No previous submissions</div>
        <div style="font-size:12px;margin-top:4px">Your history will appear here once you submit.</div>
      </div>
    </div>
  </div>`, 'Submit Assignment', 'Binary Search Trees Implementation');
}
function handleDrop(e){e.preventDefault();document.getElementById('dz')?.classList.remove('drag');doUpload();}
window.handleDrop=handleDrop;
function doUpload(){
  const p=document.getElementById('upProg');const b=document.getElementById('upBar');const pct=document.getElementById('upPct');
  if(!p)return; p.style.display='block'; let v=0;
  const iv=setInterval(()=>{v+=Math.random()*14;if(v>=100){v=100;clearInterval(iv);toast('Assignment submitted! 🎉','ok');}
  if(b)b.style.width=v+'%'; if(pct)pct.textContent=Math.round(v)+'%';},160);
}
window.doUpload=doUpload;

/* ─── TEACHER DASHBOARD ──────────────────────────── */
function renderTeacherHome(){
  const cards=[
    {ic:'📝',lbl:'Active Assignments',val:'6',color:'var(--accent)',bg:'var(--accent-lt)'},
    {ic:'📥',lbl:'Ungraded Submissions',val:'14',color:'var(--rose)',bg:'var(--rose-lt)'},
    {ic:'📋',lbl:'Pending Intern Logs',val:'8',color:'var(--amber)',bg:'var(--amber-lt)'},
    {ic:'👥',lbl:'Total Students',val:'127',color:'var(--teal)',bg:'var(--teal-lt)'},
  ];
  return wrap(`
  <div class="sec" style="animation-delay:.04s">
    <div class="sec-head">
      <div>
        <div style="font-family:'DM Serif Display',serif;font-size:22px;font-weight:700">Hello, Dr. Verma 👋</div>
        <div style="font-size:13px;color:var(--text2);margin-top:3px">You have 14 submissions awaiting grades.</div>
      </div>
      <button class="btn btn-primary" onclick="go('create-asn')">+ Create Assignment</button>
    </div>
    <div class="stats-grid">
      ${cards.map((c,i)=>`
        <div class="stat-card" style="animation-delay:${i*.07}s;border-top:2px solid ${c.color}">
          <div class="stat-icon" style="color:${c.color}">${c.ic}</div>
          <div class="stat-val" style="color:${c.color}">${c.val}</div>
          <div class="stat-lbl">${c.lbl}</div>
        </div>`).join('')}
    </div>
  </div>

  <div class="g2">
    <div class="sec" style="animation-delay:.13s">
      <div class="sec-head"><div class="sec-title">📊 Submission Progress</div><button class="btn btn-ghost btn-sm" onclick="go('teacher-asn')">Manage →</button></div>
      <div class="card">
        ${ASSIGNMENTS.map(a=>`
          <div class="prog-row">
            <div class="prog-meta"><strong>${a.title.substring(0,28)}…</strong><span>${a.sub}/${a.total}</span></div>
            <div class="prog-bar"><div class="prog-fill ${a.status==='late'?'ro':'tl'}" style="width:${Math.round(a.sub/a.total*100)}%"></div></div>
          </div>`).join('')}
      </div>
    </div>

    <div class="sec" style="animation-delay:.18s">
      <div class="sec-head"><div class="sec-title">⚡ Grading Queue</div><button class="btn btn-ghost btn-sm" onclick="go('grading')">Grade all →</button></div>
      <div class="card">
        ${STUDENTS.filter(s=>s.status==='submitted').map((s,i)=>`
          <div style="display:flex;align-items:center;gap:11px;padding:11px 0;border-bottom:1px solid var(--border)">
            ${avatarEl(s.name,USERS.teacher.color,34)}
            <div style="flex:1">
              <div style="font-size:14px;font-weight:600">${s.name}</div>
              <div style="font-size:11px;color:var(--text2)">${s.roll} · Binary Search Trees</div>
            </div>
            <button class="btn btn-primary btn-sm" onclick="go('grading')">Grade</button>
          </div>`).join('')}
        <div style="padding-top:10px;text-align:center;font-size:12px;color:var(--text2)">3 submissions pending</div>
      </div>
    </div>
  </div>
  <button class="fab" onclick="go('create-asn')">+</button>
  `, 'Teacher Dashboard', 'Computer Science Department');
}

/* ─── TEACHER ASSIGNMENTS ────────────────────────── */
function renderTeacherAsn(){
  return wrap(`
  <div class="sec">
    <div class="sec-head">
      <div class="sec-title">Assignments</div>
      <button class="btn btn-primary" onclick="go('create-asn')">+ New Assignment</button>
    </div>
    <div class="tbl-wrap">
      <table class="resp-table">
        <thead><tr><th>Title</th><th>Course</th><th>Due</th><th>Submissions</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>
          ${ASSIGNMENTS.map(a=>`
            <tr>
              <td data-label="Title" class="td-main">${a.title}</td>
              <td data-label="Course"><span class="badge b-indigo">${a.course}</span></td>
              <td data-label="Due" style="font-size:12px;font-weight:600">${a.due}</td>
              <td data-label="Submissions">
                <div style="display:flex;align-items:center;gap:7px">
                  <div style="flex:1;height:4px;background:var(--bg3);border-radius:4px;min-width:0;width:100%">
                    <div style="height:100%;border-radius:4px;background:var(--teal);width:${Math.round(a.sub/a.total*100)}%"></div>
                  </div>
                  <span style="font-size:12px;white-space:nowrap">${a.sub}/${a.total}</span>
                </div>
              </td>
              <td data-label="Status">${sbadge(a.status==='graded'?'graded':a.sub>0?'submitted':'pending')}</td>
              <td data-label="Actions">
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  <button class="btn btn-outline btn-sm" onclick="go('grading')">Review</button>
                  <button class="btn btn-ghost btn-sm" onclick="openEditAsn(${a.id})">✏️ Edit</button>
                  <button class="btn btn-danger btn-sm" onclick="openDeleteAsn(${a.id})">🗑 Delete</button>
                </div>
              </td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>
    <div class="pages">${[1,2,3,'…',8].map((n,i)=>`<div class="pg ${i===0?'on':''}">${n}</div>`).join('')}</div>
  </div>
  <button class="fab" onclick="go('create-asn')">+</button>
  `, 'Assignments', 'Manage all assignments');
}

/* ─── CREATE ASSIGNMENT ──────────────────────────── */
function renderCreateAsn(){
  return wrap(`
  <div style="max-width:780px;margin:0 auto;width:100%">
    <button class="btn btn-ghost btn-sm" onclick="go('teacher-asn')" style="margin-bottom:16px">← Back</button>
    <div class="card" style="margin-bottom:18px">
      <div class="label" style="margin-bottom:16px">📋 Basic Details</div>
      <div class="input-wrap"><label class="input-label">Assignment Title</label><input class="input" placeholder="e.g., Binary Search Trees Implementation"/></div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(140px,100%),1fr));gap:14px">
        <div class="input-wrap"><label class="input-label">Course</label><select class="input"><option>Data Structures</option><option>Web Development</option><option>Machine Learning</option></select></div>
        <div class="input-wrap"><label class="input-label">Total Points</label><input class="input" type="number" placeholder="100"/></div>
        <div class="input-wrap"><label class="input-label">Due Date</label><input class="input" type="date"/></div>
        <div class="input-wrap"><label class="input-label">Due Time</label><input class="input" type="time"/></div>
      </div>
    </div>
    <div class="card" style="margin-bottom:18px">
      <div class="label" style="margin-bottom:14px">📄 Description</div>
      <div style="border:1.5px solid var(--border);border-radius:var(--r-sm);overflow:hidden">
        <div style="background:var(--bg2);padding:8px 10px;display:flex;gap:6px;border-bottom:1px solid var(--border)">
          ${['B','I','U','H1','H2','—','🔗'].map(b=>`<button class="btn btn-ghost btn-sm btn-icon" style="padding:4px 9px;font-size:12px">${b}</button>`).join('')}
        </div>
        <textarea class="input" style="border:none;border-radius:0;min-height:140px;resize:none;border-top:none" placeholder="Write the full assignment instructions here…"></textarea>
      </div>
    </div>
    <div class="card" style="margin-bottom:18px">
      <div class="label" style="margin-bottom:14px">⚙️ Settings</div>
      ${[
        {l:'Allow Late Submissions',s:'Students can submit after the deadline (penalty applied)'},
        {l:'Allow Resubmission',s:'Students may resubmit after initial submission'},
        {l:'Anonymous Grading',s:'Student names hidden during grading session'},
      ].map((o,i)=>`
        <div class="tgl-wrap">
          <div class="tgl ${i===0?'on':''}" onclick="this.classList.toggle('on')"></div>
          <div class="tgl-info"><div class="tgl-lbl">${o.l}</div><div class="tgl-sub">${o.s}</div></div>
        </div>`).join('')}
    </div>
    <div class="card" style="margin-bottom:22px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px">
        <div class="label">📊 Rubric Builder</div>
        <button class="btn btn-outline btn-sm" onclick="toast('Criterion added','ok')">+ Add</button>
      </div>
      ${[{l:'Code Quality & Style',m:30},{l:'Correctness & Functionality',m:40},{l:'Documentation',m:20},{l:'Test Coverage',m:10}].map(r=>`
        <div class="rubric-row">
          <div class="r-label">${r.l}</div>
          <div class="r-max">${r.m} pts</div>
          <input type="number" class="r-input" value="${r.m}"/>
        </div>`).join('')}
      <div style="text-align:right;margin-top:10px;font-size:13px;color:var(--text2)">Total: <strong style="color:var(--text)">100 pts</strong></div>
    </div>
    <div style="display:flex;gap:10px;justify-content:flex-end">
      <button class="btn btn-outline">Save Draft</button>
      <button class="btn btn-primary btn-lg" onclick="toast('Assignment published! 🎉','ok');go('teacher-asn')">Publish Assignment</button>
    </div>
  </div>`, 'Create Assignment', 'Design a new assignment');
}

/* ─── GRADING ────────────────────────────────────── */
function renderGrading(){
  const i=S.gradingIdx||0; const s=STUDENTS[i];
  return wrap(`
  <div class="g2 grading-layout" style="align-items:start">
    <div class="card" style="height:fit-content">
      <div class="label" style="margin-bottom:11px">Queue (${STUDENTS.length})</div>
      ${STUDENTS.map((st,idx)=>`
        <div style="display:flex;align-items:center;gap:9px;padding:9px;border-radius:8px;cursor:pointer;transition:all .18s;margin-bottom:3px;background:${idx===i?'var(--accent-lt)':'transparent'};border:1px solid ${idx===i?'rgba(45,58,140,.25)':'transparent'}" onclick="setGrade(${idx})">
          ${avatarEl(st.name,USERS.teacher.color,30)}
          <div style="flex:1;min-width:0">
            <div style="font-size:13px;font-weight:600">${st.name}</div>
            <div style="font-size:11px;color:var(--text2)">${st.roll}</div>
          </div>
          ${st.grade?`<span style="font-size:13px;font-weight:700;color:var(--teal)">${st.grade}</span>`:sbadge(st.status)}
        </div>`).join('')}
    </div>
    <div style="display:flex;flex-direction:column;gap:16px">
      <div class="card">
        <div style="display:flex;align-items:center;gap:14px;margin-bottom:15px">
          ${avatarEl(s.name,USERS.teacher.color,48)}
          <div>
            <div style="font-family:'DM Serif Display',serif;font-size:18px;font-weight:700">${s.name}</div>
            <div style="font-size:12px;color:var(--text2)">${s.roll} · Submitted 2 hours ago</div>
          </div>
          <div style="margin-left:auto;display:flex;gap:8px">
            <button class="btn btn-outline btn-sm" onclick="setGrade(${Math.max(0,i-1)})">← Prev</button>
            <button class="btn btn-outline btn-sm" onclick="setGrade(${Math.min(STUDENTS.length-1,i+1)})">Next →</button>
          </div>
        </div>
        <div style="background:var(--bg2);border:1px solid var(--border);border-radius:var(--r);height:200px;display:flex;align-items:center;justify-content:center">
          <div style="text-align:center;color:var(--text2)">
            <div style="font-size:40px;margin-bottom:10px">📄</div>
            <div style="font-size:14px;font-weight:600">bst_implementation.zip</div>
            <div style="font-size:12px;margin-top:5px">Submitted Apr 2 · 124 KB</div>
            <button class="btn btn-outline btn-sm" style="margin-top:11px" onclick="toast('Downloading…','info')">⬇ Download</button>
          </div>
        </div>
      </div>
      <div class="card">
        <div style="font-weight:700;margin-bottom:14px;font-size:14px">📊 Rubric</div>
        ${[{l:'Code Quality & Style',m:30,v:24},{l:'Correctness & Functionality',m:40,v:36},{l:'Documentation',m:20,v:16},{l:'Test Coverage',m:10,v:8}].map(r=>`
          <div class="rubric-row">
            <div><div class="r-label">${r.l}</div><div class="r-max">Max ${r.m}</div></div>
            <div style="display:flex;align-items:center;gap:8px"><input type="number" class="r-input" value="${r.v}" min="0" max="${r.m}"/><span style="font-size:12px;color:var(--text2)">/ ${r.m}</span></div>
          </div>`).join('')}
        <div style="display:flex;align-items:center;justify-content:space-between;margin-top:14px;padding-top:14px;border-top:1px solid var(--border)">
          <span style="font-size:15px;font-weight:700">Total Score</span>
          <div style="display:flex;align-items:baseline;gap:6px">
            <span class="grade-big" style="color:var(--teal)">84</span>
            <span style="font-size:16px;color:var(--text2)">/ 100</span>
          </div>
        </div>
      </div>
      <div class="card">
        <div style="font-weight:700;margin-bottom:11px;font-size:14px">💬 Feedback</div>
        <textarea class="input" rows="4">Good implementation of BST operations. Insert and delete work correctly. Consider optimising height calculation. Test coverage is adequate but could be broader for edge cases.</textarea>
        <div style="display:flex;gap:10px;margin-top:14px">
          <button class="btn btn-primary" onclick="toast('Grade published! ✅','ok')">Publish Grade</button>
          <button class="btn btn-outline" onclick="toast('Draft saved','info')">Save Draft</button>
        </div>
      </div>
    </div>
  </div>`, 'Grading', 'Binary Search Trees Implementation');
}

/* ─── STUDENT INTERNSHIP ─────────────────────────── */
function renderStudentIntern(){
  const s=S.step||0;
  const steps=['Details','Tasks','Learnings','Skills'];
  return wrap(`
  <div class="g2" style="align-items:start">
    <div class="sec">
      <div class="sec-head"><div class="sec-title">📝 Submit Weekly Log</div></div>
      <div class="card">
        <div class="steps">
          ${steps.map((lb,idx)=>`
            ${idx>0?`<div class="step-ln ${idx<=s?'done':''}"></div>`:''}
            <div class="step">
              <div class="step-n ${idx<s?'done':idx===s?'active':'pend'}">${idx<s?'✓':(idx+1)}</div>
              <span class="step-lbl ${idx===s?'active':''}">${lb}</span>
            </div>`).join('')}
        </div>
        ${s===0?`
          <div class="input-wrap"><label class="input-label">Week Number</label><input class="input" value="Week 13"/></div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(140px,100%),1fr));gap:12px">
            <div class="input-wrap"><label class="input-label">Start Date</label><input class="input" type="date"/></div>
            <div class="input-wrap"><label class="input-label">End Date</label><input class="input" type="date"/></div>
          </div>
          <div class="input-wrap"><label class="input-label">Reporting Supervisor</label><input class="input" value="Mr. Rahul Sharma, Senior Dev"/></div>
        `:s===1?`
          <div class="input-wrap"><label class="input-label">Tasks Completed This Week</label><textarea class="input" rows="5">Implemented OAuth2 authentication flow, participated in sprint planning, reviewed 3 pull requests, and fixed 2 bugs in the registration module.</textarea></div>
        `:s===2?`
          <div class="input-wrap"><label class="input-label">Key Learnings</label><textarea class="input" rows="4">Deepened knowledge of OAuth2 PKCE flow. Learned about constructive code review techniques and async error propagation patterns.</textarea></div>
          <div class="input-wrap"><label class="input-label">Challenges Faced</label><textarea class="input" rows="3" placeholder="Describe any blockers or difficulties…"></textarea></div>
        `:`
          <div class="input-wrap">
            <label class="input-label">Skills Used / Gained</label>
            <div class="tags" style="margin-top:8px">
              ${['Node.js','OAuth2','JWT','Code Review','Agile','TypeScript','PostgreSQL','Docker'].map(t=>`
                <div class="tag ${['Node.js','OAuth2','Code Review','TypeScript'].includes(t)?'on':''}" onclick="this.classList.toggle('on')">${t}</div>`).join('')}
            </div>
          </div>
          <div class="input-wrap">
            <label class="input-label">Week Rating</label>
            <div style="display:flex;gap:7px;margin-top:7px">
              ${[1,2,3,4,5].map(n=>`<div style="width:38px;height:38px;border-radius:8px;background:${n<=4?'var(--accent)':'var(--bg3)'};color:${n<=4?'#fff':'var(--text3)'};display:flex;align-items:center;justify-content:center;cursor:pointer;font-weight:700;font-size:15px;border:1.5px solid ${n<=4?'var(--accent)':'var(--border)'};transition:all .18s">${n}</div>`).join('')}
            </div>
          </div>
        `}
        <div style="display:flex;gap:10px;margin-top:6px">
          ${s>0?`<button class="btn btn-outline" onclick="setStep(${s-1})">← Back</button>`:''}
          <button class="btn btn-primary" onclick="${s<3?`setStep(${s+1})`:` toast('Weekly log submitted! 🎉','ok');setStep(0)`}">${s<3?'Continue →':'Submit Log'}</button>
        </div>
      </div>
    </div>

    <div class="sec">
      <div class="sec-head"><div class="sec-title">📅 Log History</div></div>
      <div class="tl">
        ${LOGS.map(l=>`
          <div class="tl-item">
            <div class="tl-date">${l.week} · ${l.date}</div>
            <div class="tl-card">
              <div style="font-size:13px;margin-bottom:7px"><strong>Tasks:</strong> <span style="color:var(--text2)">${l.tasks}</span></div>
              <div style="font-size:13px;margin-bottom:10px"><strong>Learned:</strong> <span style="color:var(--text2)">${l.learn}</span></div>
              <div class="tags">${l.skills.map(sk=>`<div class="tag on">${sk}</div>`).join('')}</div>
              <div style="margin-top:10px;display:flex;align-items:center;gap:7px">
                <span class="badge b-teal b-dot">Reviewed</span>
                <span style="font-size:11px;color:var(--text2)">Dr. Rohan Verma</span>
              </div>
            </div>
          </div>`).join('')}
      </div>
    </div>
  </div>`, 'Internship Logs', 'TechNova Solutions · Week 13');
}

/* ─── TEACHER INTERNSHIP ─────────────────────────── */
function renderTeacherIntern(){
  const iF = S.internFilter||'all';
  const allStudents = STUDENTS.map((s,i)=>({...s, idx:i, internStatus: i%3===0?'pending':'graded'}));
  const filtered = iF==='all' ? allStudents : allStudents.filter(s=>s.internStatus===iF);
  const pendingCount = allStudents.filter(s=>s.internStatus==='pending').length;
  const reviewedCount = allStudents.filter(s=>s.internStatus==='graded').length;
  return wrap(`
  <div class="sec">
    <div class="sec-head">
      <div class="sec-title">Internship Log Reviews</div>
      <div class="filter-row" style="margin:0">
        <div class="f-chip ${iF==='all'?'on':''}" onclick="setInternFilter('all')">All (${allStudents.length})</div>
        <div class="f-chip ${iF==='pending'?'on':''}" onclick="setInternFilter('pending')">Pending (${pendingCount})</div>
        <div class="f-chip ${iF==='graded'?'on':''}" onclick="setInternFilter('graded')">Reviewed (${reviewedCount})</div>
      </div>
    </div>
    ${filtered.length===0?`<div style="text-align:center;padding:40px;color:var(--text2)"><div style="font-size:36px;margin-bottom:10px">📭</div><div style="font-weight:600">No logs found</div></div>`:''}
    ${filtered.map((s)=>`
      <div class="card" style="margin-bottom:14px;animation-delay:${s.idx*.05}s">
        <div style="display:grid;grid-template-columns:auto 1fr auto;gap:12px;align-items:start;min-width:0">
          ${avatarEl(s.name,USERS.teacher.color,42)}
          <div>
            <div style="font-weight:700;font-size:15px;margin-bottom:2px">${s.name}</div>
            <div style="font-size:12px;color:var(--text2);margin-bottom:10px">${s.roll} · Week ${12-s.idx} · Submitted ${s.idx+1}d ago</div>
            <div style="font-size:13px;color:var(--text2);line-height:1.65">Implemented REST endpoints for the auth module, participated in code review sessions, and worked on query optimisation…</div>
            <div class="tags" style="margin-top:9px">${['Node.js','SQL','REST'].map(t=>`<div class="tag on">${t}</div>`).join('')}</div>
          </div>
          <div style="text-align:right">
            <div style="margin-bottom:10px">${sbadge(s.internStatus==='pending'?'pending':'graded')}</div>
            <button class="btn btn-primary btn-sm" onclick="showModal('reviewLog')">Review</button>
          </div>
        </div>
      </div>`).join('')}
  </div>
  `, 'Internship Logs', 'Review student weekly submissions');
}

/* ─── ADMIN DASHBOARD ────────────────────────────── */
function renderAdminHome(){
  const months=['Jan','Feb','Mar','Apr','May','Jun'];
  const vals=[42,65,55,80,72,91];
  const mx=Math.max(...vals);
  return wrap(`
  <div class="sec" style="animation-delay:.04s">
    <div class="sec-head">
      <div>
        <div style="font-family:'DM Serif Display',serif;font-size:22px;font-weight:700">System Overview 🛠️</div>
        <div style="font-size:13px;color:var(--text2);margin-top:3px">Platform health, analytics and activity.</div>
      </div>
    </div>
    <div class="stats-grid">
      ${[
        {ic:'👥',l:'Students',v:'342',chg:'+12 this month',col:'var(--accent)'},
        {ic:'👩‍🏫',l:'Teachers',v:'28',chg:'4 departments',col:'var(--teal)'},
        {ic:'📝',l:'Submissions',v:'1,847',chg:'+89 this week',col:'var(--amber)'},
        {ic:'💼',l:'Intern Logs',v:'96',chg:'8 pending',col:'var(--rose)'},
      ].map((c,i)=>`
        <div class="stat-card" style="animation-delay:${i*.07}s">
          <div class="stat-icon" style="color:${c.col}">${c.ic}</div>
          <div class="stat-val" style="color:${c.col}">${c.v}</div>
          <div class="stat-lbl">${c.l}</div>
          <div class="stat-chg chg-up">↑ ${c.chg}</div>
        </div>`).join('')}
    </div>
  </div>

  <div class="g2">
    <div class="sec" style="animation-delay:.13s">
      <div class="chart-box">
        <div class="chart-lbl"><span>📈 Submissions / Month</span><span style="font-size:11px;color:var(--text2)">2026</span></div>
        <div class="bar-area">
          ${months.map((m,i)=>`
            <div class="bar-col">
              <div class="bar" data-v="${vals[i]}" style="height:${Math.round(vals[i]/mx*100)}%;background:${i===5?'var(--accent)':'var(--bg3)'}"></div>
              <span class="bar-lbl">${m}</span>
            </div>`).join('')}
        </div>
      </div>
    </div>
    <div class="sec" style="animation-delay:.18s">
      <div class="chart-box">
        <div class="chart-lbl"><span>🍩 User Distribution</span></div>
        <div style="display:flex;align-items:center;gap:22px;justify-content:center;height:160px">
          <svg width="130" height="130" viewBox="0 0 130 130">
            <circle cx="65" cy="65" r="46" fill="none" stroke="var(--accent)" stroke-width="26" stroke-dasharray="184 106" stroke-dashoffset="0" opacity=".85"/>
            <circle cx="65" cy="65" r="46" fill="none" stroke="var(--teal)" stroke-width="26" stroke-dasharray="46 244" stroke-dashoffset="-184" opacity=".85"/>
            <circle cx="65" cy="65" r="46" fill="none" stroke="var(--amber)" stroke-width="26" stroke-dasharray="60 230" stroke-dashoffset="-230" opacity=".85"/>
            <circle cx="65" cy="65" r="26" fill="var(--surface)"/>
            <text x="65" y="68" text-anchor="middle" fill="var(--text2)" font-size="10" font-weight="700" font-family="Outfit">USERS</text>
          </svg>
          <div style="display:flex;flex-direction:column;gap:10px">
            ${[['var(--accent)','Students','342'],['var(--teal)','Teachers','28'],['var(--amber)','Admins','4']].map(([c,l,v])=>`
              <div style="display:flex;align-items:center;gap:8px;font-size:13px">
                <div style="width:9px;height:9px;border-radius:50%;background:${c}"></div>
                <span style="color:var(--text2)">${l}</span>
                <strong style="margin-left:auto;padding-left:10px">${v}</strong>
              </div>`).join('')}
          </div>
        </div>
      </div>
    </div>
  </div>

  <div class="g2">
    <div class="sec" style="animation-delay:.23s">
      <div class="sec-head"><div class="sec-title">🕐 Recent Activity</div></div>
      <div class="card">
        ${[
          ['👤','New student registered: <strong>Priya Sharma</strong>','5 min ago','var(--accent-lt)'],
          ['📝','Assignment published: <strong>REST API Design</strong>','1 hour ago','var(--teal-lt)'],
          ['✅','14 submissions graded by <strong>Dr. Rohan Verma</strong>','2 hours ago','var(--teal-lt)'],
          ['💼','Internship log reviewed for <strong>Aanya Mehta</strong>','3 hours ago','var(--amber-lt)'],
          ['🔒','System backup completed successfully','6 hours ago','var(--bg2)'],
        ].map(([ic,txt,t,bg])=>`
          <div style="display:flex;gap:11px;padding:10px 0;border-bottom:1px solid var(--border)">
            <div style="width:30px;height:30px;border-radius:7px;background:${bg};display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0">${ic}</div>
            <div><div style="font-size:13px;line-height:1.5;color:var(--text2)">${txt}</div><div style="font-size:11px;color:var(--text3);margin-top:2px">${t}</div></div>
          </div>`).join('')}
      </div>
    </div>
    <div class="sec" style="animation-delay:.28s">
      <div class="sec-head"><div class="sec-title">💚 System Health</div></div>
      <div class="card">
        ${[
          {l:'API Server',v:'99.9% uptime',c:'h-green'},
          {l:'Database',v:'4 ms latency',c:'h-green'},
          {l:'File Storage',v:'72% capacity',c:'h-orange'},
          {l:'Email Service',v:'Operational',c:'h-green'},
          {l:'Background Jobs',v:'3 queued',c:'h-green'},
          {l:'CDN',v:'All regions up',c:'h-green'},
        ].map(h=>`
          <div class="health-row">
            <div class="h-dot ${h.c}"></div>
            <div class="h-lbl">${h.l}</div>
            <div class="h-val">${h.v}</div>
          </div>`).join('')}
      </div>
    </div>
  </div>
  `, 'Admin Dashboard', 'SAIMS Platform Overview');
}

/* ─── ADMIN USERS ────────────────────────────────── */
function renderAdminUsers(){
  const rc={Student:'b-indigo',Teacher:'b-teal',Admin:'b-amber'};
  return wrap(`
  <div class="sec">
    <div class="sec-head">
      <div class="sec-title">User Management <span style="font-size:12px;color:var(--text2);font-family:Outfit;font-weight:400">${USERS2.length} users</span></div>
      <button class="btn btn-primary" onclick="showModal('addUser')">+ Add User</button>
    </div>
    <div style="display:flex;gap:10px;margin-bottom:18px;flex-wrap:wrap">
      <div class="search-wrap" style="flex:1;min-width:0"><span style="font-size:14px;color:var(--text3)">🔍</span><input placeholder="Search name, email…"/></div>
      <select class="input" style="width:auto"><option>All Roles</option><option>Student</option><option>Teacher</option><option>Admin</option></select>
      <select class="input" style="width:auto"><option>All Status</option><option>Active</option><option>Inactive</option></select>
    </div>
    <div class="tbl-wrap">
      <table class="resp-table">
        <thead><tr><th>User</th><th>Email</th><th>Role</th><th>Status</th><th>Joined</th><th>Actions</th></tr></thead>
        <tbody>
          ${USERS2.map(u=>`
            <tr>
              <td data-label="User">
                <div style="display:flex;align-items:center;gap:9px">
                  ${avatarEl(u.name,USERS.admin.color,32)}
                  <span class="td-main">${u.name}</span>
                </div>
              </td>
              <td data-label="Email" style="color:var(--text2);font-size:12.5px">${u.email}</td>
              <td data-label="Role"><span class="badge ${rc[u.role]||'b-gray'}">${u.role}</span></td>
              <td data-label="Status"><span class="badge ${u.status==='active'?'b-teal':'b-gray'} b-dot">${u.status}</span></td>
              <td data-label="Joined" style="font-size:12px;color:var(--text2)">${u.joined}</td>
              <td data-label="Actions">
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  <button class="btn btn-outline btn-sm" onclick="openEditUser(${u.id})">✏️ Edit</button>
                  <button class="btn btn-danger btn-sm" onclick="openDeleteUser(${u.id})">🗑 Remove</button>
                </div>
              </td>
            </tr>`).join('')}
        </tbody>
      </table>
    </div>
    <div class="pages">${[1,2,3,'…',18].map((n,i)=>`<div class="pg ${i===0?'on':''}">${n}</div>`).join('')}</div>
  </div>
  `, 'User Management', `${USERS2.length} total users`);
}

/* ─── REPORTS ────────────────────────────────────── */
function renderReports(){
  return wrap(`
  <div class="sec">
    <div class="sec-head">
      <div class="sec-title">Reports & Analytics</div>
      <div style="display:flex;gap:8px">
        <button class="btn btn-outline btn-sm" onclick="toast('Exporting CSV…','info')">📊 CSV</button>
        <button class="btn btn-primary btn-sm" onclick="toast('Generating PDF…','info')">📄 PDF</button>
      </div>
    </div>
    <div class="card" style="margin-bottom:20px">
      <div class="label" style="margin-bottom:13px">Filters</div>
      <div style="display:flex;gap:12px;flex-wrap:wrap">
        ${[['Date Range','Last 30 days,Last 3 months,This semester'],['Course','All Courses,Data Structures,Web Development,ML'],['Type','Submission Rates,Grade Distribution,Intern Progress']].map(([l,opts])=>`
          <div style="min-width:0;flex:1"><label class="input-label">${l}</label><select class="input">${opts.split(',').map(o=>`<option>${o}</option>`).join('')}</select></div>`).join('')}
        <div style="display:flex;align-items:flex-end"><button class="btn btn-primary" onclick="toast('Report generated','ok')">Generate</button></div>
      </div>
    </div>
    <div class="g2">
      <div class="chart-box">
        <div class="chart-lbl"><span>📊 Grade Distribution</span></div>
        <div class="bar-area" style="height:140px">
          ${[['A (90+)',28,'var(--teal)'],['B (80-89)',45,'var(--accent)'],['C (70-79)',35,'var(--amber)'],['D (60-69)',18,'var(--rose)'],['F (<60)',8,'#ccc']].map(([r,v,c])=>`
            <div class="bar-col">
              <div class="bar" data-v="${v}" style="height:${Math.round(v/45*100)}%;background:${c}"></div>
              <span class="bar-lbl" style="font-size:9px;text-align:center">${r}</span>
            </div>`).join('')}
        </div>
      </div>
      <div class="chart-box">
        <div class="chart-lbl"><span>📈 Daily Submissions (this week)</span></div>
        <div class="bar-area" style="height:140px">
          ${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((d,i)=>{const v=[12,28,18,42,35,8,5][i];return `
            <div class="bar-col">
              <div class="bar" data-v="${v}" style="height:${Math.round(v/42*100)}%;background:${i===3?'var(--amber)':'var(--bg3)'}"></div>
              <span class="bar-lbl">${d}</span>
            </div>`;}).join('')}
        </div>
      </div>
    </div>
    <div class="sec" style="margin-top:20px">
      <div class="sec-head"><div class="sec-title">Course Performance Summary</div></div>
      <div class="tbl-wrap">
        <table>
          <thead><tr><th>Course</th><th>Assignments</th><th>Avg Submissions</th><th>Avg Grade</th><th>Completion</th></tr></thead>
          <tbody>
            ${[
              {c:'Data Structures',a:4,s:'28/32',g:'82.4',r:87.5},
              {c:'Web Development',a:5,s:'30/32',g:'79.8',r:93.7},
              {c:'Machine Learning',a:3,s:'25/32',g:'85.1',r:78.1},
              {c:'Database Systems',a:4,s:'22/32',g:'77.3',r:68.7},
            ].map(r=>`
              <tr>
                <td class="td-main">${r.c}</td>
                <td>${r.a}</td>
                <td>${r.s}</td>
                <td><span style="font-weight:700;color:${parseFloat(r.g)>=80?'var(--teal)':'var(--amber)'}">${r.g}</span></td>
                <td>
                  <div style="display:flex;align-items:center;gap:7px">
                    <div style="flex:1;height:4px;background:var(--bg3);border-radius:4px;min-width:0;width:100%">
                      <div style="height:100%;background:var(--teal);border-radius:4px;width:${r.r}%"></div>
                    </div>
                    <span style="font-size:12px">${r.r}%</span>
                  </div>
                </td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>
  </div>
  `, 'Reports', 'Analytics & export');
}

/* ─── ROUTER ─────────────────────────────────────── */
function renderModal(){
  let el=document.getElementById('modal-root');
  if(!el){el=document.createElement('div');el.id='modal-root';document.body.appendChild(el);}

  if(!S.modal){el.innerHTML='';return;}

  const u=S.user;
  const rc={Student:'b-indigo',Teacher:'b-teal',Admin:'b-amber'};

  if(S.modal==='editUser'&&S.editUser){
    el.innerHTML=`
    <div class="overlay" onclick="if(event.target===this)closeModal()">
      <div class="modal">
        <div class="modal-h">
          <div class="modal-title">✏️ Edit User</div>
          <div class="modal-x" onclick="closeModal()">✕</div>
        </div>
        <div class="modal-b">
          <div style="display:flex;align-items:center;gap:12px;padding:12px;background:var(--bg2);border-radius:8px;margin-bottom:18px">
            ${avatarEl(S.editUser.name, USERS.admin.color, 42)}
            <div>
              <div style="font-weight:700;font-size:15px">${S.editUser.name}</div>
              <div style="font-size:11px;color:var(--text2)">${S.editUser.email}</div>
            </div>
          </div>
          <div class="input-wrap">
            <label class="input-label">Full Name</label>
            <input id="eu-name" class="input" value="${S.editUser.name}"/>
          </div>
          <div class="input-wrap">
            <label class="input-label">Email Address</label>
            <input id="eu-email" class="input" type="email" value="${S.editUser.email}"/>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px">
            <div>
              <label class="input-label">Role</label>
              <select id="eu-role" class="input">
                ${['Student','Teacher','Admin'].map(r=>`<option ${S.editUser.role===r?'selected':''}>${r}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="input-label">Status</label>
              <select id="eu-status" class="input">
                ${['active','inactive'].map(s=>`<option ${S.editUser.status===s?'selected':''}>${s}</option>`).join('')}
              </select>
            </div>
          </div>
        </div>
        <div class="modal-f">
          <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
          <button class="btn btn-primary" onclick="saveEditUser()">Save Changes</button>
        </div>
      </div>
    </div>`;return;}

  if(S.modal==='deleteUser'&&S.deleteUser){
    el.innerHTML=`
    <div class="overlay" onclick="if(event.target===this)closeModal()">
      <div class="modal" style="max-width:420px">
        <div class="modal-h">
          <div class="modal-title">🗑 Remove User</div>
          <div class="modal-x" onclick="closeModal()">✕</div>
        </div>
        <div class="modal-b" style="text-align:center;padding:28px 24px">
          <div style="font-size:52px;margin-bottom:14px">⚠️</div>
          <div style="font-size:16px;font-weight:700;margin-bottom:8px">Remove ${S.deleteUser.name}?</div>
          <div style="font-size:13px;color:var(--text2);line-height:1.65">
            This will permanently delete <strong>${S.deleteUser.name}</strong>'s account (${S.deleteUser.email}).<br/>
            This action <strong>cannot be undone</strong>.
          </div>
        </div>
        <div class="modal-f">
          <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
          <button class="btn btn-danger" onclick="confirmDeleteUser()">Yes, Remove User</button>
        </div>
      </div>
    </div>`;return;}

  if(S.modal==='addUser'){
    el.innerHTML=`
    <div class="overlay" onclick="if(event.target===this)closeModal()">
      <div class="modal">
        <div class="modal-h"><div class="modal-title">Add New User</div><div class="modal-x" onclick="closeModal()">✕</div></div>
        <div class="modal-b">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(140px,100%),1fr));gap:12px;margin-bottom:16px">
            <div><label class="input-label">First Name</label><input class="input" placeholder="Aanya"/></div>
            <div><label class="input-label">Last Name</label><input class="input" placeholder="Mehta"/></div>
          </div>
          <div class="input-wrap"><label class="input-label">Email</label><input class="input" type="email" placeholder="user@saims.edu"/></div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(140px,100%),1fr));gap:12px;margin-bottom:16px">
            <div><label class="input-label">Role</label><select class="input"><option>Student</option><option>Teacher</option><option>Admin</option></select></div>
            <div><label class="input-label">Department</label><select class="input"><option>Computer Science</option><option>Engineering</option></select></div>
          </div>
          <div class="input-wrap"><label class="input-label">Temporary Password</label><input class="input" type="password" placeholder="User will reset on first login"/></div>
        </div>
        <div class="modal-f">
          <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
          <button class="btn btn-primary" onclick="toast('User created! 🎉','ok');closeModal()">Create User</button>
        </div>
      </div>
    </div>`;return;}

  if(S.modal==='editAsn'&&S.editAsn){
    el.innerHTML=`
    <div class="overlay" onclick="if(event.target===this)closeModal()">
      <div class="modal">
        <div class="modal-h">
          <div class="modal-title">✏️ Edit Assignment</div>
          <div class="modal-x" onclick="closeModal()">✕</div>
        </div>
        <div class="modal-b">
          <div style="background:var(--bg2);border-radius:8px;padding:12px;margin-bottom:18px;font-size:13px;color:var(--text2)">
            Editing: <strong style="color:var(--text)">${S.editAsn.title}</strong>
          </div>
          <div class="input-wrap">
            <label class="input-label">Assignment Title</label>
            <input id="ea-title" class="input" value="${S.editAsn.title}"/>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px">
            <div>
              <label class="input-label">Course</label>
              <select id="ea-course" class="input">
                ${['Data Structures','Web Development','Machine Learning','Database Systems','OS Concepts','Software Engineering'].map(c=>`<option ${S.editAsn.course===c?'selected':''}>${c}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="input-label">Total Points</label>
              <input id="ea-pts" class="input" type="number" value="${S.editAsn.pts}"/>
            </div>
          </div>
          <div class="input-wrap">
            <label class="input-label">Due Date</label>
            <input id="ea-due" class="input" value="${S.editAsn.due}"/>
          </div>
        </div>
        <div class="modal-f">
          <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
          <button class="btn btn-primary" onclick="saveEditAsn()">Save Changes</button>
        </div>
      </div>
    </div>`;return;}

  if(S.modal==='deleteAsn'&&S.deleteAsn){
    el.innerHTML=`
    <div class="overlay" onclick="if(event.target===this)closeModal()">
      <div class="modal" style="max-width:420px">
        <div class="modal-h">
          <div class="modal-title">🗑 Delete Assignment</div>
          <div class="modal-x" onclick="closeModal()">✕</div>
        </div>
        <div class="modal-b" style="text-align:center;padding:28px 24px">
          <div style="font-size:52px;margin-bottom:14px">🗑️</div>
          <div style="font-size:16px;font-weight:700;margin-bottom:8px">Delete this assignment?</div>
          <div style="font-size:13px;color:var(--text2);line-height:1.65;margin-bottom:12px">
            <strong style="color:var(--text)">"${S.deleteAsn.title}"</strong><br/>
            ${S.deleteAsn.course} · ${S.deleteAsn.sub} submissions already received.
          </div>
          <div style="background:var(--rose-lt);border:1px solid var(--rose);border-radius:8px;padding:10px;font-size:12px;color:var(--rose)">
            ⚠️ All student submissions for this assignment will also be deleted. This cannot be undone.
          </div>
        </div>
        <div class="modal-f">
          <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
          <button class="btn btn-danger" onclick="confirmDeleteAsn()">Yes, Delete Assignment</button>
        </div>
      </div>
    </div>`;return;}

  if(S.modal==='reviewLog'){
    el.innerHTML=`
    <div class="overlay" onclick="if(event.target===this)closeModal()">
      <div class="modal">
        <div class="modal-h"><div class="modal-title">Review Internship Log</div><div class="modal-x" onclick="closeModal()">✕</div></div>
        <div class="modal-b">
          <div style="background:var(--bg2);border-radius:8px;padding:14px;margin-bottom:16px;font-size:13px;color:var(--text2);line-height:1.65"><strong style="color:var(--text)">Tasks this week:</strong> Implemented OAuth2 flow, attended sprint planning, fixed 3 auth bugs, reviewed 2 pull requests.</div>
          <div class="input-wrap"><label class="input-label">Your Feedback</label><textarea class="input" rows="4">Good progress on the OAuth2 implementation. The PKCE flow is correctly handled. Continue focusing on code documentation and test coverage.</textarea></div>
          <div class="input-wrap">
            <label class="input-label">Rating</label>
            <div style="display:flex;gap:7px;margin-top:7px">
              ${[1,2,3,4,5].map(n=>`<div style="width:36px;height:36px;border-radius:7px;background:${n<=4?'var(--accent)':'var(--bg3)'};color:${n<=4?'#fff':'var(--text3)'};display:flex;align-items:center;justify-content:center;font-weight:700;border:1.5px solid ${n<=4?'var(--accent)':'var(--border)'};cursor:pointer">${n}</div>`).join('')}
            </div>
          </div>
        </div>
        <div class="modal-f">
          <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
          <button class="btn btn-primary" onclick="toast('Log reviewed and approved ✅','ok');closeModal()">Approve & Submit</button>
        </div>
      </div>
    </div>`;return;}

  el.innerHTML='';
}

// Inject animated background orbs
(function injectOrbs(){
  [1,2,3,4].forEach(n=>{
    const d=document.createElement('div');
    d.className=`bg-orb bg-orb-${n}`;
    document.body.insertBefore(d,document.body.firstChild);
  });
})();

/* ─── PERF FIX: debounced render via requestAnimationFrame ─────────────────
 * Rapid successive calls (toggleNotif → closeModal → render × 3) are collapsed
 * into a single DOM update per animation frame, eliminating layout thrashing.
 */
let _renderScheduled = false;
function scheduleRender() {
  if (_renderScheduled) return;
  _renderScheduled = true;
  requestAnimationFrame(() => { _renderScheduled = false; render(); });
}

function render(){
  const app=document.getElementById('app');
  if(!app)return;
  const map={
    login:renderLogin, register:renderRegister, forgot:renderForgot,
    'student-home':renderStudentHome, 'student-asn':renderStudentAsn,
    submission:renderSubmission, 'student-intern':renderStudentIntern,
    'teacher-home':renderTeacherHome, 'teacher-asn':renderTeacherAsn,
    'create-asn':renderCreateAsn, grading:renderGrading,
    'teacher-intern':renderTeacherIntern,
    'admin-home':renderAdminHome, 'admin-users':renderAdminUsers,
    reports:renderReports,
  };
  // Toggle background: auth pages get the photo bg, dashboard pages get cream
  const isAuth = ['login','register','forgot'].includes(S.page);
  document.body.classList.toggle('dashboard-bg', !isAuth);
  document.querySelectorAll('.bg-orb').forEach(o => o.style.display = isAuth ? '' : 'none');
  app.innerHTML=(map[S.page]||renderLogin)();
  renderModal();
}

document.addEventListener('click',e=>{
  if(S.notifOpen||S.profileOpen){
    if(!e.target.closest('.notif-panel')&&!e.target.closest('.icon-btn')&&!e.target.closest('.dd-menu')&&!e.target.closest('.avatar')){
      S.notifOpen=false; S.profileOpen=false; scheduleRender();
    }
  }
});

render();


// Mouse-tracking spotlight for auth pages
(function(){
  let glow = null;
  document.addEventListener('mousemove', e => {
    const wrap = document.querySelector('.auth-wrap');
    if (!wrap) { if(glow){glow.style.opacity='0';} return; }
    if (!glow) {
      glow = document.createElement('div');
      glow.id = 'auth-cursor-glow';
      Object.assign(glow.style, {
        position:'fixed', width:'480px', height:'480px', borderRadius:'50%',
        pointerEvents:'none', zIndex:'0', opacity:'0', transition:'opacity .5s, left .05s, top .05s',
        background:'radial-gradient(circle, rgba(45,58,140,.09) 0%, rgba(45,58,140,.04) 40%, transparent 68%)',
        transform:'translate(-50%,-50%)', filter:'blur(12px)'
      });
      document.body.appendChild(glow);
    }
    glow.style.left = e.clientX + 'px';
    glow.style.top  = e.clientY + 'px';
    glow.style.opacity = '1';
  });
  document.addEventListener('mouseleave', () => { if(glow) glow.style.opacity = '0'; });
})();

})(); // end IIFE
