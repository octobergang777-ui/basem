const $=x=>document.getElementById(x),cfg=window.MI_CONFIG||{};let db,me,perms=new Set(),editingProject=null,editingUser=null,editingUnit=null,editingClient=null,importRows=[];
const OWNER_ID='33786d9e-c561-418f-b8ef-a4976868e2f0';
const DEFAULT_BRANDING={name:'MARKET INTELLIGENCE',logo_url:'',icons:{home:'◈',workspace:'▦',projects:'▤',users:'♙',activity:'◷',branding:'✦'}};
let branding=JSON.parse(JSON.stringify(DEFAULT_BRANDING));
const ICON_OPTIONS=['◈','▦','▤','♙','◷','✦','⌂','◆','●','■','▲','★','⚙','☰','◎','◇','▣','◉','✎','☷','♜','♟','⚡','✓'];
const sectionPermissions=['workspace.dashboard','workspace.competitors','workspace.matrix','workspace.battlecards','workspace.pricing','workspace.intel','workspace.compare','workspace.roi','workspace.manager','workspace.table'];
const permissionCatalog=[['dashboard.view','الرئيسية — عرض لوحة المعلومات'],['competitors.view','المشاريع والمنافسين — عرض'],['compare.use','المقارنة السريعة — استخدام'],['roi.use','ROI Calculator — استخدام'],['table.view','جدول البيانات الكامل — عرض'],['projects.create','المشاريع — إضافة'],['projects.edit','المشاريع — تعديل'],['projects.delete','المشاريع — حذف'],['data.export','البيانات — تصدير'],['units.view','مخزون الوحدات — عرض'],['units.manage','مخزون الوحدات — إضافة وتعديل وحذف'],['units.import','مخزون الوحدات — استيراد Excel'],['units.price_edit','مخزون الوحدات — تعديل الأسعار وأنظمة السداد'],['units.status_edit','مخزون الوحدات — تغيير حالة الوحدة'],['clients.view_own','العملاء — مشاهدة العملاء المسندين لي'],['clients.view_all','العملاء — مشاهدة كل العملاء'],['clients.create','العملاء — إضافة عميل'],['clients.edit','العملاء — تعديل بيانات العميل'],['clients.delete','العملاء — حذف عميل'],['clients.assign','العملاء — تغيير السيلز المسؤول'],['clients.export','العملاء — تصدير البيانات'],['clients.phone','العملاء — مشاهدة رقم الهاتف'],['matcher.use','Smart Budget Matcher — استخدام'],['activity.view','سجل النشاط — عرض'],['workspace.dashboard','البرنامج الكامل — Dashboard'],['workspace.competitors','البرنامج الكامل — بطاقات المنافسين'],['workspace.matrix','البرنامج الكامل — 6 Pillars Matrix'],['workspace.battlecards','البرنامج الكامل — Sales Battlecards'],['workspace.pricing','البرنامج الكامل — Pricing & Heatmap'],['workspace.intel','البرنامج الكامل — SWOT & Tactical Plan'],['workspace.compare','البرنامج الكامل — المقارنة السريعة'],['workspace.roi','البرنامج الكامل — ROI Calculator'],['workspace.manager','البرنامج الكامل — إدارة وتحديث البيانات'],['workspace.table','البرنامج الكامل — Full Data Table']].map(([key,label])=>({key,label}));
const roleTemplates={admin:['dashboard.view','competitors.view','compare.use','roi.use','table.view','projects.create','projects.edit','projects.delete','data.export','units.view','units.manage','units.import','units.price_edit','units.status_edit','clients.view_own','clients.view_all','clients.create','clients.edit','clients.delete','clients.assign','clients.export','clients.phone','matcher.use','activity.view',...sectionPermissions],sales_manager:['dashboard.view','competitors.view','compare.use','roi.use','table.view','projects.create','projects.edit','data.export','units.view','units.manage','units.import','units.price_edit','units.status_edit','clients.view_own','clients.view_all','clients.create','clients.edit','clients.assign','clients.export','clients.phone','matcher.use','workspace.dashboard','workspace.competitors','workspace.matrix','workspace.battlecards','workspace.pricing','workspace.intel','workspace.compare','workspace.roi','workspace.table'],sales:['dashboard.view','competitors.view','compare.use','roi.use','table.view','units.view','clients.view_own','clients.create','clients.edit','clients.phone','matcher.use','workspace.dashboard','workspace.competitors','workspace.compare','workspace.roi'],custom:[]};
function can(p){if(p==='users.manage')return !!me&&me.id===OWNER_ID;return perms.has('*')||perms.has(p)} function closeModal(id){$(id).classList.add('hidden')} window.closeModal=closeModal;
async function boot(){if(!cfg.SUPABASE_URL||cfg.SUPABASE_URL.startsWith('PASTE')){$('authMsg').textContent='يلزم توصيل Supabase أولاً من config.js';return}db=supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_PUBLISHABLE_KEY);await loadBranding();$('loginBtn').onclick=login;$('logout').onclick=()=>db.auth.signOut();db.auth.onAuthStateChange(()=>session());await session()}
async function login(){let {error}=await db.auth.signInWithPassword({email:$('email').value,password:$('password').value});$('authMsg').textContent=error?(error.message==='Invalid login credentials'?'البريد الإلكتروني أو كلمة المرور غير صحيحة.':error.message):''}
async function session(){let {data:{session}}=await db.auth.getSession();if(!session){$('auth').classList.remove('hidden');$('system').classList.add('hidden');return}let {data:p}=await db.from('profiles').select('*').eq('id',session.user.id).single();if(!p||!p.active){$('authMsg').textContent='الحساب غير مُفعّل أو لم يتم إنشاء Profile له.';await db.auth.signOut();return}me=p;perms=new Set(p.id===OWNER_ID?['*']:[]);let {data:x}=await db.from('user_permissions').select('permission_key,allowed').eq('user_id',p.id);(x||[]).forEach(v=>{if(v.allowed)perms.add(v.permission_key);else perms.delete(v.permission_key)});$('auth').classList.add('hidden');$('system').classList.remove('hidden');$('me').innerHTML='<b>'+p.full_name+'</b><small>'+p.role+'</small>'; $('welcomeTitle').textContent='أهلاً '+(p.full_name||'').split(' ')[0]+' 👋'; const av=$('userAvatar'); if(av){if(p.avatar_url){av.innerHTML='<img src="'+p.avatar_url+'" style="width:100%;height:100%;object-fit:cover;border-radius:12px">'}else av.textContent=(p.full_name||'U').trim().charAt(0).toUpperCase();}document.querySelectorAll('[data-perm]').forEach(e=>e.classList.toggle('hidden',!can(e.dataset.perm)));document.querySelectorAll('[data-owner-only]').forEach(e=>e.classList.toggle('hidden',me.id!==OWNER_ID));applyShellAccess();bind();applyWorkspaceAccess();await refresh()}
function applyShellAccess(){const owner=me&&me.id===OWNER_ID;const navHome=document.querySelector('[data-view="home"]'),navWorkspace=document.querySelector('[data-view="workspace"]'),navProjects=document.querySelector('[data-view="projects"]');if(navHome)navHome.classList.toggle('hidden',!owner&&!can('dashboard.view'));if(navWorkspace)navWorkspace.classList.toggle('hidden',!owner&&!sectionPermissions.some(can));if(navProjects)navProjects.classList.toggle('hidden',!owner&&!can('competitors.view'));}
function bind(){const wf=$('workspaceFrame');if(wf&&!wf.dataset.bound){wf.dataset.bound='1';wf.addEventListener('load',()=>setTimeout(()=>{applyWorkspaceAccess();syncWorkspaceData()},80));window.addEventListener('message',e=>{if(e.data&&e.data.type==='MI_WORKSPACE_READY'){applyWorkspaceAccess();syncWorkspaceData()}})}document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>show(b.dataset.view,b));$('newUser').onclick=()=>userModal();$('saveProject').onclick=saveProject;$('saveUser').onclick=saveUser;$('search').oninput=loadProjects;const nu=$('newUnit');if(nu)nu.onclick=()=>unitModal();const iu=$('importUnits');if(iu)iu.onclick=()=>openImportModal();const dt=$('downloadUnitTemplate');if(dt)dt.onclick=downloadUnitTemplate;const pf=$('unitImportFile');if(pf)pf.onchange=previewUnitImport;const ci=$('confirmUnitImport');if(ci)ci.onclick=confirmUnitImport;const nc=$('newClient');if(nc)nc.onclick=()=>clientModal();const sc=$('saveClient');if(sc)sc.onclick=saveClient;const cs=$('clientSearch');if(cs)cs.oninput=loadClients;const ec=$('exportClients');if(ec)ec.onclick=exportClients;const su=$('saveUnit');if(su)su.onclick=saveUnit;const us=$('unitSearch');if(us)us.oninput=loadUnits;const rmch=$('runMatcher');if(rmch)rmch.onclick=runMatcher;const sms=$('saveMatchSearch');if(sms)sms.onclick=saveClientSearch;const rcs=$('refreshClientSearches');if(rcs)rcs.onclick=loadClientSearches;const sb=$('saveBranding');if(sb)sb.onclick=saveBranding;const rb=$('resetBranding');if(rb)rb.onclick=resetBranding;const bl=$('brandLogoFile');if(bl)bl.onchange=previewBrandLogo;const rm=$('removeBrandLogo');if(rm)rm.onclick=()=>{branding.logo_url='';$('brandLogoFile').value='';renderBrandingForm();applyBranding()};
 const mt=$('marketToggle'),ms=$('marketSub'); if(mt&&!mt.dataset.bound){mt.dataset.bound='1';mt.onclick=()=>{mt.classList.toggle('open');ms.classList.toggle('open')}}
 document.querySelectorAll('[data-market-tab]').forEach(x=>{x.classList.toggle('hidden',!can(x.dataset.marketPerm));x.onclick=()=>openMarketTab(x.dataset.marketTab,x)});
 const mm=$('mobileMenu');if(mm)mm.onclick=()=>$('sidebar').classList.toggle('mobile-open');
 const qa=$('quickAdd');if(qa)qa.onclick=()=>{if(can('clients.create')){show('clients',document.querySelector('[data-view=clients]'));setTimeout(()=>clientModal(),80)}else if(can('units.manage')){show('units',document.querySelector('[data-view=units]'));setTimeout(()=>unitModal(),80)}};
 const gs=$('globalSearch');if(gs)gs.onkeydown=e=>{if(e.key==='Enter'){const q=gs.value.trim();if(!q)return;const cs=$('clientSearch');if(can('clients.view_own')&&cs){show('clients',document.querySelector('[data-view=clients]'));cs.value=q;loadClients()}else{show('projects',document.querySelector('[data-view=projects]'));$('search').value=q;loadProjects()}}}
}
function applyWorkspaceAccess(){const f=$('workspaceFrame');if(!f||!f.contentWindow||!me)return;const allowed={};sectionPermissions.forEach(k=>allowed[k.replace('workspace.','')]=can(k));const msg={type:'MI_PERMISSIONS',allowed,isOwner:me.id===OWNER_ID};f.contentWindow.postMessage(msg,'*');setTimeout(()=>{try{f.contentWindow.postMessage(msg,'*')}catch(e){}},250)}
function openMarketTab(tab,b){show('workspace',null);const mt=$('marketToggle'),ms=$('marketSub');mt&&mt.classList.add('open');ms&&ms.classList.add('open');document.querySelectorAll('[data-market-tab]').forEach(x=>x.classList.remove('active'));b&&b.classList.add('active');const f=$('workspaceFrame');const send=()=>{try{f.contentWindow.postMessage({type:'MI_OPEN_TAB',tab},'*')}catch(e){}};if(f){send();setTimeout(send,180)}if(innerWidth<=900)$('sidebar').classList.remove('mobile-open')}
function show(v,b){document.querySelectorAll('.view').forEach(x=>x.classList.add('hidden'));$(v+'View').classList.remove('hidden');document.querySelectorAll('[data-view]').forEach(x=>x.classList.remove('on'));b&&b.classList.add('on');if(v==='projects')loadProjects();if(v==='units')loadUnits();if(v==='clients')loadClients();if(v==='matcher'){runMatcher(true);loadClientSearches();}if(v==='users')loadUsers();if(v==='activity')loadActivity();if(v==='branding')renderBrandingForm()}
async function refresh(){await Promise.all([loadProjects(),loadUsers(true)]);let {data:p}=await db.from('projects').select('project_name,is_reference');$('projectCount').textContent=(p||[]).length;$('competitorCount').textContent=(p||[]).filter(x=>!x.is_reference).length;$('referenceName').textContent=((p||[]).find(x=>x.is_reference)||{}).project_name||'—';try{let cq=db.from('clients').select('id,next_follow_up',{count:'exact'});if(!can('clients.view_all'))cq=cq.eq('assigned_to',me.id);let {data:c,count}=await cq;$('clientKpi').textContent=count??(c||[]).length;let today=new Date();today.setHours(0,0,0,0);let tomorrow=new Date(today);tomorrow.setDate(tomorrow.getDate()+1);let td=0,late=0;(c||[]).forEach(x=>{if(!x.next_follow_up)return;let d=new Date(x.next_follow_up);if(d>=today&&d<tomorrow)td++;if(d<today)late++});$('todayFollowups').textContent=td;$('lateFollowups').textContent=late;let {count:uc}=await db.from('units').select('id',{count:'exact',head:true}).eq('status','Available');$('unitKpi').textContent=uc??'—'}catch(e){}await syncWorkspaceData()}
async function loadProjects(){if(!db)return;let {data:a}=await db.from('projects').select('*').order('created_at',{ascending:false});let q=($('search').value||'').toLowerCase();a=(a||[]).filter(x=>!q||(x.project_name+x.developer_name).toLowerCase().includes(q));$('projectsBody').innerHTML=a.map(x=>`<tr><td><b>${esc(x.project_name)}</b></td><td>${esc(x.developer_name)}</td><td>${x.project_sector==='residential'?'<span class="pill">Residential</span>':'Commercial / Mixed'}</td><td>${x.is_reference?'<span class="pill">Reference</span>':'Competitor'}</td><td>${esc(x.location)}</td><td>${num(x.administrative_psm)}</td><td>${num(x.commercial_ground_psm)}</td><td>${num(x.medical_psm)}</td><td>${num(x.residential_psm)}</td><td>${can('projects.edit')?`<button class="btn btn2" onclick='projectModal(${JSON.stringify(JSON.stringify(x))})'>تعديل</button>`:''}</td></tr>`).join('')}
function projectModal(raw){editingProject=null;let x={};if(raw){x=JSON.parse(raw);editingProject=x.id}$('pName').value=x.project_name||'';$('pDev').value=x.developer_name||'';$('pLocation').value=x.location||'';$('pAdmin').value=x.administrative_psm||'';$('pComm').value=x.commercial_ground_psm||'';$('pMed').value=x.medical_psm||'';$('pRes').value=x.residential_psm||'';$('pSector').value=x.project_sector||'commercial';$('pYears').value=x.installment_years||'';let pp=Array.isArray(x.payment_plans)?x.payment_plans:[];for(let i=1;i<=4;i++){let z=pp[i-1]||{};$('pPlan'+i+'Name').value=z.name||'';$('pPlan'+i+'Down').value=z.down_pct??'';$('pPlan'+i+'Years').value=z.years??'';$('pPlan'+i+'Freq').value=z.frequency||'monthly'}$('pRef').checked=!!x.is_reference;$('projectModal').classList.remove('hidden')} window.projectModal=projectModal;
async function saveProject(){
 let o={project_name:$('pName').value.trim(),developer_name:$('pDev').value.trim(),location:$('pLocation').value.trim(),administrative_psm:nval('pAdmin'),commercial_ground_psm:nval('pComm'),medical_psm:nval('pMed'),residential_psm:nval('pRes'),project_sector:$('pSector').value||'commercial',installment_years:nval('pYears'),payment_plans:Array.from({length:4},(_,j)=>{let i=j+1;return{name:$('pPlan'+i+'Name').value.trim()||('نظام '+i),down_pct:Number($('pPlan'+i+'Down').value)||0,years:Number($('pPlan'+i+'Years').value)||0,frequency:$('pPlan'+i+'Freq').value}}).filter(x=>x.years>0),is_reference:$('pRef').checked,updated_by:me.id};
 if(!o.project_name)return alert('اكتب اسم المشروع');
 // The DB allows exactly one reference project. Clear the old reference first.
 if(o.is_reference){
   let q=db.from('projects').update({is_reference:false,updated_by:me.id}).eq('is_reference',true);
   if(editingProject)q=q.neq('id',editingProject);
   const cleared=await q;
   if(cleared.error)return alert('تعذر تغيير المشروع المرجعي: '+cleared.error.message);
 }
 let r;
 if(editingProject)r=await db.from('projects').update(o).eq('id',editingProject);
 else{o.created_by=me.id;r=await db.from('projects').insert(o)}
 if(r.error)return alert(r.error.message);
 await log(editingProject?'UPDATE':'CREATE','project',editingProject,o);
 closeModal('projectModal');
 await refresh();
 await syncWorkspaceData();
 loadProjects();
}


window.addEventListener('message',async function(e){
 const m=e.data||{};
 if(!me||!db||!['MI_SAVE_REFERENCE','MI_CLEAR_REFERENCE','MI_SAVE_COMPETITOR','MI_DELETE_COMPETITOR'].includes(m.type))return;
 try{
   const toDb=x=>({
     project_name:(x.projectName||'').trim(),developer_name:x.developerName||'',
     location:x.axisName||'',axis_name:x.axisName||'',location_score:Number(x.locationPowerScore)||0,
     land_area:Number(x.landArea)||0,administrative_psm:Number(x.administrativePsm)||0,
     commercial_ground_psm:Number(x.commercialGroundPsm)||0,medical_psm:Number(x.medicalPsm)||0,
     min_ticket_size:Number(x.minTicketSize)||0,cash_discount_pct:Number(x.cashDiscountPct)||0,
     down_payment_pct:Number(x.downPaymentPct)||0,installment_years:Number(x.installmentYears)||0,
     payment_plans:Array.isArray(x.paymentPlans)?x.paymentPlans.slice(0,4):[],
     finishing_type:x.finishingType||'',construction_progress_pct:Number(x.constructionProgressPct)||0,
     delivery_date:x.deliveryDate||null,operator:x.operator||'',signed_brands:x.signedBrands||[],
     tier:x.tier||'',threat:x.threatLevel||'',strengths:x.strengths||[],weaknesses:x.weaknesses||[],
     counters:x.salesKillPoints||[],updated_by:me.id
   });
   let r;
   if(m.type==='MI_SAVE_REFERENCE'){
     if(!m.data||!m.data.id)throw new Error('لا يوجد مشروع مرجعي مرتبط بقاعدة البيانات');
     r=await db.from('projects').update(toDb(m.data)).eq('id',m.data.id);
   }else if(m.type==='MI_CLEAR_REFERENCE'){
     if(!m.id)throw new Error('لا يوجد مشروع مرجعي مرتبط بقاعدة البيانات');
     const blank={project_name:'',developer_name:'',location:'',axis_name:'',location_score:0,land_area:0,
       administrative_psm:0,commercial_ground_psm:0,medical_psm:0,min_ticket_size:0,cash_discount_pct:0,
       down_payment_pct:0,installment_years:0,finishing_type:'',construction_progress_pct:0,delivery_date:null,
       operator:'',signed_brands:[],payment_plans:[],strengths:[],weaknesses:[],counters:[],updated_by:me.id};
     r=await db.from('projects').update(blank).eq('id',m.id);
   }else if(m.type==='MI_SAVE_COMPETITOR'){
     if(!m.data)throw new Error('بيانات المشروع غير مكتملة');
     if(m.data.id){
       r=await db.from('projects').update(toDb(m.data)).eq('id',m.data.id).select('id').single();
     }else{
       if(!can('projects.create'))throw new Error('ليس لديك صلاحية إضافة مشروع');
       const payload={...toDb(m.data),is_reference:false,created_by:me.id};
       r=await db.from('projects').insert(payload).select('id').single();
     }
   }else if(m.type==='MI_DELETE_COMPETITOR'){
     if(!m.id)throw new Error('المنافس غير مرتبط بقاعدة البيانات');
     r=await db.from('projects').delete().eq('id',m.id).eq('is_reference',false);
   }
   if(r&&r.error)throw r.error;
   await refresh();
   const f=$('workspaceFrame');if(f&&f.contentWindow)f.contentWindow.postMessage({type:'MI_WRITE_RESULT',ok:true,action:m.type,id:(r&&r.data&&r.data.id)||m.data?.id||m.id||''},'*');
   setTimeout(()=>{try{syncWorkspaceData()}catch(_){}},120);
 }catch(err){
   const f=$('workspaceFrame');if(f&&f.contentWindow)f.contentWindow.postMessage({type:'MI_WRITE_RESULT',ok:false,action:m.type,error:err.message||String(err)},'*');
 }
});

async function syncWorkspaceData(){
 if(!db||!me)return;
 const {data,error}=await db.from('projects').select('*').order('created_at',{ascending:true});
 if(error)return;
 const rows=data||[];
 const ref=rows.find(x=>x.is_reference)||null;
 const comps=rows.filter(x=>!x.is_reference);
 const mapProject=x=>x?({
   id:x.id,projectName:x.project_name||'',developerName:x.developer_name||'',
   axisName:x.axis_name||x.location||'',locationPowerScore:Number(x.location_score)||0,
   landArea:Number(x.land_area)||0,administrativePsm:Number(x.administrative_psm)||0,
   commercialGroundPsm:Number(x.commercial_ground_psm)||0,medicalPsm:Number(x.medical_psm)||0,
   minTicketSize:Number(x.min_ticket_size)||0,cashDiscountPct:Number(x.cash_discount_pct)||0,
   downPaymentPct:Number(x.down_payment_pct)||0,installmentYears:Number(x.installment_years)||0,
   paymentPlans:Array.isArray(x.payment_plans)?x.payment_plans:[],
   finishingType:x.finishing_type||'',constructionProgressPct:Number(x.construction_progress_pct)||0,
   deliveryDate:x.delivery_date||'',operator:x.operator||'',signedBrands:x.signed_brands||[],
   strengths:x.strengths||[],weaknesses:x.weaknesses||[],salesKillPoints:x.counters||[],
   tier:x.tier||'',threatLevel:x.threat||''
 }):null;
 const msg={type:'MI_DATA_SYNC',anchor:mapProject(ref),competitors:comps.map(mapProject)};
 const f=$('workspaceFrame');
 if(f&&f.contentWindow){
   f.contentWindow.postMessage(msg,'*');
   setTimeout(()=>{try{f.contentWindow.postMessage(msg,'*')}catch(e){}},250);
   setTimeout(()=>{try{f.contentWindow.postMessage(msg,'*')}catch(e){}},900);
 }
}


function freqMonths(f){return f==='quarterly'?3:f==='semiannual'?6:f==='annual'?12:1}
function projectPlans(project,u){
 let a=Array.isArray(project?.payment_plans)?project.payment_plans.filter(x=>x&&Number(x.years)>0):[];
 if(a.length)return a.slice(0,4);
 const down=Number(project?.down_payment_pct ?? u?.down_payment_pct)||0, years=Number(project?.installment_years ?? u?.installment_years)||0;
 return years>0?[{name:'النظام الأساسي',down_pct:down,years:years,frequency:'monthly',delivery_pct:Number(u?.delivery_payment_pct)||0,maintenance_pct:Number(u?.maintenance_pct)||0}]:[];
}
function calcUnitPayment(u,plan){
 const price=Number(u.total_price)||0,p=plan||{};
 const down=price*(Number(p.down_pct)||0)/100,delivery=price*(Number(p.delivery_pct)||0)/100;
 const months=Math.max(0,(Number(p.years)||0)*12),fm=freqMonths(p.frequency||'monthly');
 const installment=months>0?Math.max(0,price-down-delivery)/(months/fm):0;
 return {price,down,delivery,installment,monthlyEquivalent:installment/fm,maintenance:price*(Number(p.maintenance_pct)||0)/100};
}
async function projectOptions(selected){const {data}=await db.from('projects').select('id,project_name').order('project_name');return (data||[]).map(x=>`<option value="${esc(x.id)}" ${x.id===selected?'selected':''}>${esc(x.project_name||'بدون اسم')}</option>`).join('')}
async function loadUnits(){if(!db||!can('units.view'))return;const {data,error}=await db.from('units').select('*,projects(project_name,payment_plans,down_payment_pct,installment_years)').order('created_at',{ascending:false});if(error){$('unitsBody').innerHTML=`<tr><td colspan="8">${esc(error.message)}</td></tr>`;return}let q=(($('unitSearch')||{}).value||'').toLowerCase();let rows=(data||[]).filter(x=>!q||String(x.unit_code||'').toLowerCase().includes(q)||String(x.projects?.project_name||'').toLowerCase().includes(q));$('unitsBody').innerHTML=rows.map(x=>{let pl=projectPlans(x.projects,x)[0]||{};let c=calcUnitPayment(x,pl);return `<tr><td><b>${esc(x.unit_code||'—')}</b></td><td>${esc(x.projects?.project_name||'—')}</td><td>${esc(x.unit_type||'—')}</td><td>${num(x.area_sqm)} م²</td><td>${num(x.total_price)}</td><td>${num(c.down)}</td><td>${pl.years?num(c.installment)+' / '+(pl.frequency==='quarterly'?'ربع سنة':pl.frequency==='semiannual'?'نصف سنة':pl.frequency==='annual'?'سنة':'شهر'):'—'}</td><td>${can('units.manage')?`<button class="btn btn2" onclick='unitModal(${JSON.stringify(JSON.stringify(x))})'>تعديل</button> <button class="btn danger" onclick="deleteUnit('${x.id}')">حذف</button>`:''}</td></tr>`}).join('')||'<tr><td colspan="8" class="muted">لا توجد وحدات مسجلة بعد.</td></tr>'}
async function unitModal(raw){if(!can('units.manage'))return;editingUnit=null;let x={installment_frequency:'monthly',unit_type:'تجاري',status:'Available'};if(raw){x=JSON.parse(raw);editingUnit=x.id}$('unitModalTitle').textContent=editingUnit?'تعديل الوحدة':'إضافة وحدة';$('uCode').value=x.unit_code||'';$('uProject').innerHTML=await projectOptions(x.project_id);$('uType').value=x.unit_type||'تجاري';$('uArea').value=x.area_sqm??'';$('uPrice').value=x.total_price??'';$('uDownPct').value=x.down_payment_pct??'';$('uYears').value=x.installment_years??'';$('uFreq').value=x.installment_frequency||'monthly';$('uInstallment').value=x.installment_amount??'';$('uDeliveryPct').value=x.delivery_payment_pct??'';$('uMaintenancePct').value=x.maintenance_pct??'';$('uFloor').value=x.floor||'';$('uStatus').value=x.status||'Available';$('uNotes').value=x.notes||'';$('uBedrooms').value=x.bedrooms??'';$('uBathrooms').value=x.bathrooms??'';$('uLandArea').value=x.land_area_sqm??'';$('uGardenArea').value=x.garden_area_sqm??'';$('uFinishing').value=x.finishing||'';$('uDeliveryDate').value=x.delivery_date||'';$('uClubFees').value=x.club_fees??'';$('uUnitCategory').value=x.unit_category||'';$('unitModal').classList.remove('hidden')} window.unitModal=unitModal;
async function saveUnit(){if(!can('units.manage'))return;let o={project_id:$('uProject').value,unit_code:$('uCode').value.trim(),unit_type:$('uType').value,area_sqm:nval('uArea'),total_price:nval('uPrice'),down_payment_pct:nval('uDownPct')||0,installment_years:nval('uYears')||0,installment_frequency:$('uFreq').value,installment_amount:nval('uInstallment'),delivery_payment_pct:nval('uDeliveryPct')||0,maintenance_pct:nval('uMaintenancePct')||0,floor:$('uFloor').value.trim()||null,status:$('uStatus').value.trim()||'Available',notes:$('uNotes').value.trim()||null,bedrooms:nval('uBedrooms'),bathrooms:nval('uBathrooms'),land_area_sqm:nval('uLandArea'),garden_area_sqm:nval('uGardenArea'),finishing:$('uFinishing').value.trim()||null,delivery_date:$('uDeliveryDate').value||null,club_fees:nval('uClubFees')||0,unit_category:$('uUnitCategory').value.trim()||null,updated_by:me.id,updated_at:new Date().toISOString()};if(!o.project_id||!o.unit_code||!o.total_price)return alert('اختار المشروع واكتب كود الوحدة والسعر الإجمالي.');let r;if(editingUnit)r=await db.from('units').update(o).eq('id',editingUnit);else{o.created_by=me.id;r=await db.from('units').insert(o)}if(r.error)return alert(r.error.message);await log(editingUnit?'UPDATE_UNIT':'CREATE_UNIT','unit',editingUnit,o);closeModal('unitModal');await loadUnits();alert('تم حفظ الوحدة بنجاح.')} 
async function deleteUnit(id){if(!can('units.manage')||!confirm('حذف الوحدة؟'))return;const r=await db.from('units').delete().eq('id',id);if(r.error)return alert(r.error.message);await log('DELETE_UNIT','unit',id,{});loadUnits()} window.deleteUnit=deleteUnit;
function pickMatcherRecommendations(scored){
 const pool=(scored||[]).filter(x=>x&&x.u&&x.c);
 if(!pool.length)return [];
 const eligible=pool.some(x=>x.fit)?pool.filter(x=>x.fit):pool;
 const uniqueByUnit=(arr)=>{const seen=new Set();return arr.filter(x=>{const k=x.u.id||`${x.u.project_id||''}:${x.u.unit_code||''}`;if(seen.has(k))return false;seen.add(k);return true})};
 const base=uniqueByUnit([...eligible].sort((a,b)=>(b.score-a.score)||(a.c.price-b.c.price)));
 const picks=[],used=new Set();
 const add=(x,label,reason)=>{if(!x)return;const k=x.u.id||`${x.u.project_id||''}:${x.u.unit_code||''}`;if(used.has(k)||picks.length>=5)return;used.add(k);picks.push({...x,recommendationLabel:label,recommendationReason:reason})};
 add(base[0],'أفضل توافق','أقرب حل متوازن لقدرة العميل والاشتراطات المحددة.');
 add(uniqueByUnit([...eligible].sort((a,b)=>(a.c.down-b.c.down)||(b.score-a.score))).find(x=>!used.has(x.u.id||`${x.u.project_id||''}:${x.u.unit_code||''}`)),'أقل مقدم','يحتاج أقل قيمة مقدم بين الحلول المناسبة.');
 add(uniqueByUnit([...eligible].sort((a,b)=>(a.c.monthlyEquivalent-b.c.monthlyEquivalent)||(b.score-a.score))).find(x=>!used.has(x.u.id||`${x.u.project_id||''}:${x.u.unit_code||''}`)),'أقل ضغط شهري','أقل معادل قسط شهري بين الحلول المناسبة.');
 add(uniqueByUnit([...eligible].sort((a,b)=>(a.c.price-b.c.price)||(b.score-a.score))).find(x=>!used.has(x.u.id||`${x.u.project_id||''}:${x.u.unit_code||''}`)),'أفضل قيمة للميزانية','سعر إجمالي أقل مع الحفاظ على شروط البحث.');
 add(base.find(x=>!used.has(x.u.id||`${x.u.project_id||''}:${x.u.unit_code||''}`)),'بديل مناسب','بديل إضافي قريب من قدرة العميل واشتراطاته.');
 for(const x of base){if(picks.length>=5)break;add(x,'بديل مناسب','بديل إضافي قريب من قدرة العميل واشتراطاته.');}
 return picks.slice(0,5);
}
async function runMatcher(silent){
 if(!db||!can('matcher.use'))return;
 const down=Number(($('mDown')||{}).value)||0,monthly=Number(($('mMonthly')||{}).value)||0,type=(($('mType')||{}).value||''),minYears=Number(($('mYears')||{}).value)||0,maxPrice=Number(($('mMaxPrice')||{}).value)||0,minBedrooms=Number(($('mBedrooms')||{}).value)||0,minArea=Number(($('mMinArea')||{}).value)||0,deliveryBy=(($('mDeliveryBy')||{}).value||'');
 if(!silent&&down<=0&&monthly<=0){$('matcherSummary').textContent='اكتب المقدم المتاح أو أقصى قسط شهري على الأقل.';$('matcherResults').innerHTML='';return}
 const {data,error}=await db.from('units').select('*,projects(project_name,developer_name,payment_plans,down_payment_pct,installment_years)').order('total_price');
 if(error){$('matcherSummary').textContent=error.message;return}
 let all=(data||[]).filter(u=>(!type||u.unit_type===type)&&(!maxPrice||Number(u.total_price)<=maxPrice)&&String(u.status||'Available').toLowerCase()!=='sold'&&(!minBedrooms||Number(u.bedrooms||0)>=minBedrooms)&&(!minArea||Number(u.area_sqm||0)>=minArea)&&(!deliveryBy||!u.delivery_date||u.delivery_date<=deliveryBy));
 let scored=[];
 all.forEach(u=>{projectPlans(u.projects,u).filter(p=>!minYears||Number(p.years)>=minYears).forEach((plan,pi)=>{let c=calcUnitPayment(u,plan),downRatio=down?c.down/down:0,monthlyRatio=monthly?c.monthlyEquivalent/monthly:0,downOk=!down||downRatio<=1,monthlyOk=!monthly||monthlyRatio<=1,score;if(downOk&&monthlyOk){let use=[];if(down)use.push(downRatio);if(monthly)use.push(monthlyRatio);score=Math.round(82+(use.length?use.reduce((a,b)=>a+b,0)/use.length:0)*18)}else{let over=[];if(down&&downRatio>1)over.push(downRatio-1);if(monthly&&monthlyRatio>1)over.push(monthlyRatio-1);score=Math.max(1,Math.round(82-(over.reduce((a,b)=>a+b,0)/Math.max(1,over.length))*100))}score=Math.min(100,score);scored.push({u,plan,c,downOk,monthlyOk,fit:downOk&&monthlyOk,score,category:downOk&&monthlyOk?(score>=95?'أفضل اختيار':'مناسب'):(score>=65?'قريب من الميزانية':'خارج الميزانية')})});});
 scored.sort((a,b)=>(b.fit-a.fit)||(b.score-a.score)||(a.c.price-b.c.price));
 const recommendations=pickMatcherRecommendations(scored);
 window.__lastMatcher={down,monthly,type,minYears,maxPrice,minBedrooms,minArea,deliveryBy,scored,recommendations};
 if(silent&&down<=0&&monthly<=0){$('matcherSummary').textContent=`المخزون الحالي: ${all.length} وحدة مرتبطة بأنظمة سداد المشاريع. أدخل قدرة العميل واضغط بحث.`;$('matcherResults').innerHTML='';return}
 let fit=scored.filter(x=>x.fit).length;$('matcherSummary').innerHTML=`تم فحص <b>${all.length}</b> وحدة عبر <b>${scored.length}</b> سيناريو سداد. ${fit?`تم اختيار <span class="ok"><b>${recommendations.length}</b> حلول مقترحة فقط</span> من ${fit} سيناريو مناسب.`:`لا يوجد حل داخل الحدود بالكامل — يتم عرض <b>${recommendations.length}</b> من أقرب البدائل للميزانية.`}`;
 $('matcherResults').innerHTML=recommendations.map(({u,plan,c,fit,score,downOk,monthlyOk,recommendationLabel,recommendationReason},idx)=>`<div class="result-card ${fit?'fit':'near'}"><div class="result-top"><div><div class="mini" style="color:#38bdf8;font-weight:900;margin-bottom:4px">اقتراح ${idx+1} • ${esc(recommendationLabel)}</div><b>${esc(u.projects?.project_name||'—')} — ${esc(u.unit_code||'—')}</b><div class="mini">${esc(u.unit_type||'—')} • ${num(u.area_sqm)} م²</div></div><div class="score">${score}%<div class="mini">توافق</div></div></div><div class="mini" style="margin:8px 0;color:#a5b4fc;font-weight:800">${esc(recommendationReason)}</div><div class="mini" style="margin:8px 0;color:#7dd3fc;font-weight:800">💳 ${esc(plan.name||'نظام سداد')} — مقدم ${num(plan.down_pct||0)}% • ${num(plan.years||0)} سنوات</div><div class="kpis"><div><span class="mini">السعر</span><b>${num(c.price)} ج</b></div><div><span class="mini">المقدم المطلوب</span><b class="${downOk?'ok':'bad'}">${num(c.down)} ج</b></div><div><span class="mini">المعادِل الشهري</span><b class="${monthlyOk?'ok':'bad'}">${num(Math.round(c.monthlyEquivalent))} ج</b></div><div><span class="mini">القسط الفعلي</span><b>${num(Math.round(c.installment))} ج</b></div></div>${c.delivery||c.maintenance?`<div class="mini" style="margin-top:9px">دفعة استلام: ${num(c.delivery)} ج • صيانة: ${num(c.maintenance)} ج.</div>`:''}</div>`).join('')||'<div class="panel muted">لا توجد وحدات مرتبطة بنظام سداد يطابق الفلاتر الحالية.</div>';
}
async function saveClientSearch(){if(!db||!can('matcher.use'))return;const name=$('mClientName').value.trim(),phone=$('mClientPhone').value.trim();if(!name&&!phone)return alert('اكتب اسم العميل أو رقم الهاتف قبل الحفظ.');await runMatcher(false);const m=window.__lastMatcher||{},top=(m.recommendations||m.scored||[]).slice(0,5).map(x=>({unit_id:x.u.id,unit_code:x.u.unit_code,project:x.u.projects?.project_name||'',score:x.score,category:x.category,price:x.c.price,down:x.c.down,monthly:Math.round(x.c.monthlyEquivalent)}));const row={client_name:name||null,client_phone:phone||null,available_down_payment:m.down||0,max_monthly_installment:m.monthly||0,unit_type:m.type||null,min_installment_years:m.minYears||null,max_total_price:m.maxPrice||null,min_bedrooms:m.minBedrooms||null,min_area_sqm:m.minArea||null,delivery_by:m.deliveryBy||null,result_count:(m.recommendations||m.scored||[]).slice(0,5).length,results:top,created_by:me.id};const {error}=await db.from('client_searches').insert(row);if(error)return alert(error.message);await log('SAVE_CLIENT_SEARCH','client_search',null,{client_name:name,client_phone:phone,result_count:row.result_count});alert('تم حفظ بحث العميل بنجاح.');loadClientSearches()}
async function loadClientSearches(){if(!db||!can('matcher.use')||!$('clientSearchesBody'))return;const {data,error}=await db.from('client_searches').select('*').order('created_at',{ascending:false}).limit(50);if(error){$('clientSearchesBody').innerHTML=`<tr><td colspan="8">${esc(error.message)}</td></tr>`;return}$('clientSearchesBody').innerHTML=(data||[]).map(x=>`<tr><td><b>${esc(x.client_name||'—')}</b></td><td>${esc(x.client_phone||'—')}</td><td>${num(x.available_down_payment)}</td><td>${num(x.max_monthly_installment)}</td><td>${esc(x.unit_type||'كل الأنواع')}</td><td>${num(x.result_count||0)}</td><td>${new Date(x.created_at).toLocaleString('ar-EG')}</td><td><button class="btn btn2" onclick='restoreClientSearch(${JSON.stringify(JSON.stringify(x))})'>فتح</button></td></tr>`).join('')||'<tr><td colspan="8" class="muted">لا توجد عمليات بحث محفوظة.</td></tr>'}
function restoreClientSearch(raw){const x=JSON.parse(raw);$('mClientName').value=x.client_name||'';$('mClientPhone').value=x.client_phone||'';$('mDown').value=x.available_down_payment||'';$('mMonthly').value=x.max_monthly_installment||'';$('mType').value=x.unit_type||'';$('mYears').value=x.min_installment_years||'';$('mMaxPrice').value=x.max_total_price||'';if($('mBedrooms'))$('mBedrooms').value=x.min_bedrooms||'';if($('mMinArea'))$('mMinArea').value=x.min_area_sqm||'';if($('mDeliveryBy'))$('mDeliveryBy').value=x.delivery_by||'';runMatcher(false)} window.restoreClientSearch=restoreClientSearch;


function csvCell(v){v=v==null?'':String(v);return /[\",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}
function downloadUnitTemplate(){
 const a=document.createElement('a');
 a.href='Estate_Metrics_Inventory_Template.xlsx';
 a.download='Estate_Metrics_Inventory_Template.xlsx';
 document.body.appendChild(a);a.click();a.remove();
}
const UNIT_HEADER_ALIASES={
 'اسم المشروع':'project_name','كود الوحدة':'unit_code','نوع الوحدة':'unit_type','المساحة (م²)':'area_sqm','المساحة':'area_sqm','السعر الإجمالي':'total_price',
 'المقدم %':'down_payment_pct','سنوات التقسيط':'installment_years','دورية القسط':'installment_frequency','قيمة القسط':'installment_amount','دفعة الاستلام %':'delivery_payment_pct','الصيانة %':'maintenance_pct',
 'الدور':'floor','الحالة':'status','غرف النوم':'bedrooms','الحمامات':'bathrooms','مساحة الأرض (م²)':'land_area_sqm','مساحة الحديقة (م²)':'garden_area_sqm','التشطيب':'finishing',
 'تاريخ التسليم':'delivery_date','رسوم النادي':'club_fees','فئة الوحدة':'unit_category','ملاحظات':'notes'
};
const UNIT_VALUE_ALIASES={installment_frequency:{'شهري':'monthly','ربع سنوي':'quarterly','نصف سنوي':'semiannual','سنوي':'annual'},status:{'متاحة':'Available','محجوزة':'Reserved','مباعة':'Sold','موقوفة':'On Hold'}};
function normalizeUnitImportRows(rows){let lastProject='';return (rows||[]).map((r,idx)=>{let o={_excelRow:idx+5};Object.entries(r||{}).forEach(([k,v])=>{let key=UNIT_HEADER_ALIASES[String(k).trim()]||String(k).trim();let map=UNIT_VALUE_ALIASES[key];o[key]=map&&map[String(v).trim()]?map[String(v).trim()]:v});if(String(o.project_name||'').trim())lastProject=String(o.project_name).trim();else if(lastProject&&String(o.unit_code||'').trim())o.project_name=lastProject;return o}).filter(r=>String(r.project_name||'').trim()||String(r.unit_code||'').trim()||String(r.total_price||'').trim())}
function normProjectName(v){return String(v||'').normalize('NFKC').toLowerCase().replace(/[⭐★☆()\[\]{}ـ]/g,' ').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+/g,' ')}
function resolveProjectId(name,projects){const n=normProjectName(name);if(!n)return null;let exact=(projects||[]).find(p=>normProjectName(p.project_name)===n);if(exact)return exact.id;let fuzzy=(projects||[]).filter(p=>{const q=normProjectName(p.project_name);return q&&n.length>=4&&(q.includes(n)||n.includes(q))});return fuzzy.length===1?fuzzy[0].id:null}
function excelDateToIso(v){if(v===null||v===undefined||v==='')return null;if(typeof v==='number'&&Number.isFinite(v)){const d=new Date(Math.round((v-25569)*86400*1000));return isNaN(d)?null:d.toISOString().slice(0,10)}const s=String(v).trim();const d=new Date(s);return isNaN(d)?s:d.toISOString().slice(0,10)}

function openImportModal(){if(!can('units.import'))return alert('لا توجد صلاحية استيراد Excel.');importRows=[];$('unitImportFile').value='';$('importPreview').innerHTML='';$('importSummary').textContent='حمّل النموذج، املأ الوحدات، ثم ارفع الملف هنا. يدعم XLSX / XLS / CSV.';$('unitImportModal').classList.remove('hidden')}
function parseCsv(txt){let rows=[],row=[],cell='',q=false;for(let i=0;i<txt.length;i++){let c=txt[i];if(q){if(c==='"'&&txt[i+1]==='"'){cell+='"';i++}else if(c==='"')q=false;else cell+=c}else if(c==='"')q=true;else if(c===','){row.push(cell);cell=''}else if(c==='\n'){row.push(cell.replace(/\r$/,''));rows.push(row);row=[];cell=''}else cell+=c}if(cell||row.length){row.push(cell);rows.push(row)}let h=(rows.shift()||[]).map(x=>x.trim());return rows.filter(r=>r.some(x=>String(x).trim())).map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]??''])))}
async function previewUnitImport(){const f=$('unitImportFile').files[0];if(!f)return;try{let rows=[];if(/\.csv$/i.test(f.name)){rows=parseCsv(await f.text())}else{if(typeof XLSX==='undefined')throw new Error('مكتبة Excel لم يتم تحميلها. تأكد من الاتصال بالإنترنت.');const ab=await f.arrayBuffer(),wb=XLSX.read(ab,{type:'array',cellDates:false}),ws=wb.Sheets[wb.SheetNames[0]];let raw=XLSX.utils.sheet_to_json(ws,{header:1,defval:''});let headerAt=raw.findIndex(r=>r.some(c=>['اسم المشروع','project_name'].includes(String(c).trim())));if(headerAt<0)throw new Error('لم أجد صف عناوين الوحدات. استخدم نموذج Estate Metrics أو تأكد من وجود عمود «اسم المشروع».');let headers=raw[headerAt].map(x=>String(x).trim());rows=raw.slice(headerAt+1).filter(r=>r.some(x=>String(x).trim())).map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i]??''])))}rows=normalizeUnitImportRows(rows);importRows=rows;let validCode=rows.filter(x=>String(x.unit_code||'').trim()).length,validPrice=rows.filter(x=>{let n=cleanNum(x.total_price);return n!=null&&n>0}).length;$('importSummary').innerHTML=`<div class="import-stats"><div class="import-stat info"><b>${rows.length}</b><span>صف مقروء</span></div><div class="import-stat ok"><b>${validCode}</b><span>أكواد وحدات</span></div><div class="import-stat ok"><b>${validPrice}</b><span>أسعار صحيحة</span></div><div class="import-stat"><b>${esc(f.name)}</b><span>الملف</span></div></div>`;let show=rows.slice(0,40);$('importPreview').innerHTML=`<div class="import-table-wrap"><table class="import-table"><thead><tr><th>#</th><th>المشروع</th><th>الكود</th><th>النوع</th><th>المساحة</th><th>السعر</th><th>المقدم</th><th>سنوات</th><th>الحالة</th></tr></thead><tbody>${show.map((x,i)=>`<tr><td>${i+1}</td><td><b>${esc(x.project_name||'—')}</b></td><td>${esc(x.unit_code||'—')}</td><td><span class="import-pill">${esc(x.unit_type||'—')}</span></td><td>${num(x.area_sqm||0)}</td><td class="price"><b>${num(x.total_price||0)}</b></td><td>${num(x.down_payment_pct||0)}%</td><td>${num(x.installment_years||0)}</td><td>${esc(x.status||'Available')}</td></tr>`).join('')}</tbody></table></div>${rows.length>40?`<div class="muted" style="padding:10px 14px">معاينة أول 40 وحدة من ${rows.length}. سيتم استيراد الملف بالكامل.</div>`:''}`;}catch(e){$('importSummary').innerHTML=`<div class="import-errors"><b>تعذر قراءة الملف:</b><br>${esc(e.message||String(e))}</div>`;importRows=[];$('importPreview').innerHTML=''}}
function cleanNum(v){if(v===''||v==null)return null;let n=Number(String(v).replace(/,/g,''));return Number.isFinite(n)?n:null}
async function confirmUnitImport(){if(!can('units.import')||!importRows.length)return;const btn=$('confirmUnitImport');btn.disabled=true;btn.textContent='جارِ فحص واستيراد الوحدات...';try{const {data:projects,error:pe}=await db.from('projects').select('id,project_name');if(pe)throw pe;const {data:existing,error:ee}=await db.from('units').select('id,project_id,unit_code');if(ee)throw ee;const em=new Map((existing||[]).map(x=>[x.project_id+'|'+String(x.unit_code).trim().toLowerCase(),x.id]));let added=0,updated=0,errors=[];for(let i=0;i<importRows.length;i++){let x=importRows[i],pid=resolveProjectId(x.project_name,projects),code=String(x.unit_code||'').trim(),price=cleanNum(x.total_price),rowNo=x._excelRow||i+2;if(!String(x.project_name||'').trim()){errors.push(`صف ${rowNo}: اسم المشروع فارغ`);continue}if(!pid){errors.push(`صف ${rowNo}: المشروع «${String(x.project_name||'').trim()}» غير مطابق لأي مشروع مسجل`);continue}if(!code){errors.push(`صف ${rowNo}: كود الوحدة فارغ`);continue}if(price==null||price<=0){errors.push(`صف ${rowNo} (${code}): السعر الإجمالي غير صحيح`);continue}let o={project_id:pid,unit_code:code,unit_type:String(x.unit_type||'أخرى').trim(),area_sqm:cleanNum(x.area_sqm),total_price:price,down_payment_pct:cleanNum(x.down_payment_pct)||0,installment_years:cleanNum(x.installment_years)||0,installment_frequency:String(x.installment_frequency||'monthly').trim().toLowerCase(),installment_amount:cleanNum(x.installment_amount),delivery_payment_pct:cleanNum(x.delivery_payment_pct)||0,maintenance_pct:cleanNum(x.maintenance_pct)||0,floor:String(x.floor??'').trim()||null,status:String(x.status||'Available').trim()||'Available',bedrooms:cleanNum(x.bedrooms),bathrooms:cleanNum(x.bathrooms),land_area_sqm:cleanNum(x.land_area_sqm),garden_area_sqm:cleanNum(x.garden_area_sqm),finishing:String(x.finishing||'').trim()||null,delivery_date:excelDateToIso(x.delivery_date),club_fees:cleanNum(x.club_fees)||0,unit_category:String(x.unit_category||'').trim()||null,notes:String(x.notes||'').trim()||null,updated_by:me.id,updated_at:new Date().toISOString()};let key=pid+'|'+code.toLowerCase(),id=em.get(key),r;if(id){r=await db.from('units').update(o).eq('id',id);if(!r.error)updated++}else{o.created_by=me.id;r=await db.from('units').insert(o).select('id').single();if(!r.error){added++;if(r.data?.id)em.set(key,r.data.id)}}if(r.error)errors.push(`صف ${rowNo} (${code}): ${r.error.message}`)}await log('IMPORT_UNITS','unit',null,{rows:importRows.length,added,updated,errors:errors.length});$('importSummary').innerHTML=`<div class="import-stats"><div class="import-stat info"><b>${importRows.length}</b><span>إجمالي الصفوف</span></div><div class="import-stat ok"><b>${added}</b><span>وحدة جديدة</span></div><div class="import-stat ok"><b>${updated}</b><span>تم تحديثها</span></div><div class="import-stat ${errors.length?'bad':'ok'}"><b>${errors.length}</b><span>أخطاء</span></div></div>${errors.length?`<div class="import-errors"><b>الصفوف التي تحتاج مراجعة:</b><br>${errors.slice(0,30).map(esc).join('<br>')}${errors.length>30?`<br>... و ${errors.length-30} خطأ إضافي`:''}</div>`:'<div style="margin-top:10px;color:#55d6a5;font-weight:700">✓ تم استيراد الملف بنجاح بدون أخطاء.</div>'}`;await loadUnits()}catch(e){$('importSummary').innerHTML=`<div class="import-errors"><b>حدث خطأ أثناء الاستيراد:</b><br>${esc(e.message||String(e))}</div>`}finally{btn.disabled=false;btn.textContent='✓ تأكيد الاستيراد والتحديث'}}
async function loadClients(){if(!db||(!can('clients.view_own')&&!can('clients.view_all')))return;let q=db.from('clients').select('*,profiles!clients_assigned_to_fkey(full_name)').order('updated_at',{ascending:false});if(!can('clients.view_all'))q=q.eq('assigned_to',me.id);const {data,error}=await q;if(error){$('clientsBody').innerHTML=`<tr><td colspan="9">${esc(error.message)}</td></tr>`;return}let term=(($('clientSearch')||{}).value||'').toLowerCase();let rows=(data||[]).filter(x=>!term||String(x.full_name||'').toLowerCase().includes(term)||String(x.phone||'').includes(term)||String(x.status||'').toLowerCase().includes(term));$('clientsBody').innerHTML=rows.map(x=>`<tr><td><b>${esc(x.full_name||'—')}</b></td><td>${can('clients.phone')?esc(x.phone||'—'):'•••••••••••'}</td><td>${esc(x.interest_sector||'—')}</td><td>${esc(x.unit_type||'—')}</td><td>${num(x.budget||0)}</td><td><span class="pill">${esc(x.status||'New Lead')}</span></td><td>${esc(x.profiles?.full_name||'—')}</td><td>${x.next_follow_up?esc(x.next_follow_up):'—'}</td><td>${can('clients.edit')?`<button class="btn btn2" onclick='clientModal(${JSON.stringify(JSON.stringify(x))})'>فتح</button>`:''} ${can('clients.delete')?`<button class="btn danger" onclick="deleteClient('${x.id}')">حذف</button>`:''}</td></tr>`).join('')||'<tr><td colspan="9" class="muted">لا يوجد عملاء بعد.</td></tr>'}
async function clientModal(raw){if(raw&&!can('clients.edit'))return;if(!raw&&!can('clients.create'))return;let x=raw?JSON.parse(raw):{status:'New Lead',interest_sector:'Residential'};editingClient=x.id||null;$('clientModalTitle').textContent=editingClient?'ملف العميل':'إضافة عميل';$('cName').value=x.full_name||'';$('cPhone').value=x.phone||'';$('cSource').value=x.source||'';$('cStatus').value=x.status||'New Lead';$('cSector').value=x.interest_sector||'Residential';$('cUnitType').value=x.unit_type||'';$('cBudget').value=x.budget??'';$('cDown').value=x.available_down_payment??'';$('cMonthly').value=x.max_monthly_installment??'';$('cArea').value=x.preferred_area??'';$('cBedrooms').value=x.min_bedrooms??'';$('cMinArea').value=x.min_area_sqm??'';$('cProject').value=x.interested_project||'';$('cLastFollow').value=x.last_follow_up||'';$('cNextFollow').value=x.next_follow_up||'';$('cNotes').value=x.notes||'';let {data:users}=await db.from('profiles').select('id,full_name').eq('active',true).order('full_name');$('cAssigned').innerHTML=(users||[]).map(u=>`<option value="${u.id}">${esc(u.full_name)}</option>`).join('');$('cAssigned').value=x.assigned_to||me.id;$('cAssigned').disabled=!can('clients.assign');$('clientModal').classList.remove('hidden')} window.clientModal=clientModal;
function normalizePhone(v){return String(v||'').replace(/\D/g,'').replace(/^0020/,'0').replace(/^20(?=1\d{9}$)/,'0')}
async function clientPhoneExists(phone,excludeId){const n=normalizePhone(phone);if(!n)return false;const {data,error}=await db.from('clients').select('id,phone');if(error)throw error;return (data||[]).some(x=>x.id!==excludeId&&normalizePhone(x.phone)===n)}
async function saveClient(){let creating=!editingClient;if((creating&&!can('clients.create'))||(!creating&&!can('clients.edit')))return;let o={full_name:$('cName').value.trim(),phone:$('cPhone').value.trim()||null,source:$('cSource').value.trim()||null,status:$('cStatus').value,interest_sector:$('cSector').value,unit_type:$('cUnitType').value.trim()||null,budget:nval('cBudget'),available_down_payment:nval('cDown'),max_monthly_installment:nval('cMonthly'),preferred_area:$('cArea').value.trim()||null,min_bedrooms:nval('cBedrooms'),min_area_sqm:nval('cMinArea'),interested_project:$('cProject').value.trim()||null,last_follow_up:$('cLastFollow').value||null,next_follow_up:$('cNextFollow').value||null,notes:$('cNotes').value.trim()||null,assigned_to:can('clients.assign')?$('cAssigned').value:me.id,updated_by:me.id,updated_at:new Date().toISOString()};if(!o.full_name)return alert('اكتب اسم العميل.');if(o.phone&&await clientPhoneExists(o.phone,editingClient))return alert('رقم الهاتف مسجل بالفعل لعميل آخر. لن يتم إنشاء سجل مكرر.');let r;if(editingClient)r=await db.from('clients').update(o).eq('id',editingClient);else{o.created_by=me.id;r=await db.from('clients').insert(o).select('id').single()}if(r.error)return alert(r.error.message);await log(editingClient?'UPDATE_CLIENT':'CREATE_CLIENT','client',editingClient||r.data?.id,{name:o.full_name,status:o.status});closeModal('clientModal');loadClients()}
async function deleteClient(id){if(!can('clients.delete')||!confirm('حذف العميل؟'))return;let r=await db.from('clients').delete().eq('id',id);if(r.error)return alert(r.error.message);await log('DELETE_CLIENT','client',id,{});loadClients()} window.deleteClient=deleteClient;
async function exportClients(){if(!can('clients.export'))return;let q=db.from('clients').select('*').order('updated_at',{ascending:false});if(!can('clients.view_all'))q=q.eq('assigned_to',me.id);let {data,error}=await q;if(error)return alert(error.message);let h=['full_name','phone','source','status','interest_sector','unit_type','budget','available_down_payment','max_monthly_installment','preferred_area','min_bedrooms','min_area_sqm','interested_project','last_follow_up','next_follow_up','notes'];let csv='\ufeff'+h.join(',')+'\n'+(data||[]).map(x=>h.map(k=>csvCell(k==='phone'&&!can('clients.phone')?'':x[k])).join(',')).join('\n');let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download='Estate_Metrics_Clients.csv';a.click();URL.revokeObjectURL(a.href)}

async function loadUsers(silent){if(!me||me.id!==OWNER_ID)return;let {data:a}=await db.from('profiles').select('*').order('created_at');$('userCount').textContent=(a||[]).length;if(!silent)$('usersBody').innerHTML=(a||[]).map(x=>`<tr><td><div style="display:flex;align-items:center;gap:9px"><img src="${esc(x.avatar_url||'')}" onerror="this.style.visibility='hidden'" style="width:38px;height:38px;border-radius:50%;object-fit:cover;background:#18201b"><div><b>${esc(x.full_name)}</b><div class="muted">${esc(x.job_title||'—')}</div></div></div></td><td>${esc(x.employee_code||'—')}</td><td>${esc(x.phone||'—')}</td><td><span class="pill">${x.role}</span></td><td>${x.active?'Active':'Disabled'}</td><td><button class="btn btn2" onclick='userModal(${JSON.stringify(JSON.stringify(x))})'>إدارة الحساب</button></td></tr>`).join('')}
async function userModal(raw){
 if(!me||me.id!==OWNER_ID)return;
 editingUser=null;let x={role:'sales',active:true};
 if(raw){x=JSON.parse(raw);editingUser=x.id}
 $('uName').value=x.full_name||'';$('uPhone').value=x.phone||'';$('uEmployeeCode').value=x.employee_code||'';$('uJobTitle').value=x.job_title||'';$('uAddress').value=x.address||'';
 $('uRole').value=(editingUser===OWNER_ID?'super_admin':(x.role==='super_admin'?'admin':(x.role||'sales')));$('uActive').checked=x.active!==false;
 $('uEmail').value='';$('uPassword').value='';$('uNewEmail').value='';$('uNewPassword').value='';$('uAvatar').value='';$('uAvatarPreview').src=x.avatar_url||'';$('uAvatarPreview').style.visibility=x.avatar_url?'visible':'hidden';
 $('newUserCredentials').classList.toggle('hidden',!!editingUser);$('editUserSecurity').classList.toggle('hidden',!editingUser);
 $('uAvatar').onchange=()=>{let f=$('uAvatar').files[0];if(f){$('uAvatarPreview').src=URL.createObjectURL(f);$('uAvatarPreview').style.visibility='visible'}};
 if(editingUser){try{const au=await adminCall({action:'get_user',user_id:editingUser});$('uNewEmail').value=(au.user&&au.user.email)||'';}catch(e){$('userMsg').textContent='تعذر تحميل البريد الحالي: '+(e.message||e)}}
 $('userModalTitle').textContent=editingUser?'إدارة حساب المستخدم':'إضافة مستخدم جديد';$('saveUser').textContent=editingUser?'حفظ كل التعديلات':'إنشاء المستخدم';$('userMsg').textContent='';
 $('userHelp').textContent=editingUser?'يمكنك تعديل بيانات الحساب والصورة والدور والحالة والصلاحيات وبيانات تسجيل الدخول.':'أدخل بيانات المستخدم وحدد الدور والصلاحيات.';
 let {data:dbPerms,error:permLoadError}=await db.from('permissions').select('*').order('key'),{data:up}=editingUser?await db.from('user_permissions').select('*').eq('user_id',editingUser):{data:[]};
 const byKey=new Map(permissionCatalog.map(p=>[p.key,p]));(dbPerms||[]).forEach(p=>{if(p.key!=='users.manage')byKey.set(p.key,p)});const pp=[...byKey.values()];if(permLoadError)$('userMsg').textContent='تم تحميل قائمة الصلاحيات المحلية.';
 const hasSaved=(up||[]).length>0;let on=new Set(hasSaved?(up||[]).filter(v=>v.allowed).map(v=>v.permission_key):(roleTemplates[x.role]||[]));const isSuper=x.role==='super_admin';
 $('permBox').innerHTML=pp.map(p=>`<label class="perm ${p.key.startsWith('workspace.')?'section-perm':''}"><input type="checkbox" data-p="${esc(p.key)}" ${isSuper||on.has(p.key)?'checked':''} ${isSuper?'disabled':''}> ${esc(p.label||p.key)}<div class="muted" style="font-size:11px">${esc(p.key)}</div></label>`).join('');
 $('permTools').classList.toggle('hidden',isSuper);$('uRole').disabled=editingUser===me.id;$('uActive').disabled=editingUser===me.id;
 $('uRole').onchange=()=>{if(editingUser===me.id)return;let set=new Set(roleTemplates[$('uRole').value]||[]);document.querySelectorAll('#permBox input[data-p]').forEach(c=>c.checked=set.has(c.dataset.p))};$('userModal').classList.remove('hidden')
} window.userModal=userModal;
async function adminCall(payload){if(!cfg.ADMIN_API_URL)throw new Error('ADMIN_API_URL غير موجود في config.js');const {data:{session}}=await db.auth.getSession();if(!session)throw new Error('انتهت جلسة الدخول. سجل الدخول مرة أخرى.');const res=await fetch(cfg.ADMIN_API_URL,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token,'apikey':cfg.SUPABASE_PUBLISHABLE_KEY},body:JSON.stringify(payload)});let out={};try{out=await res.json()}catch(e){}if(!res.ok||!out.ok)throw new Error(out.error||out.details||'تعذر تنفيذ العملية.');return out}
async function uploadAvatar(uid){const f=$('uAvatar').files[0];if(!f)return null;if(f.size>3*1024*1024)throw new Error('حجم الصورة يجب ألا يتجاوز 3MB.');const ext=(f.name.split('.').pop()||'jpg').toLowerCase();const path=`${uid}/avatar.${ext}`;let {error}=await db.storage.from('avatars').upload(path,f,{upsert:true,contentType:f.type||'image/jpeg'});if(error)throw error;return db.storage.from('avatars').getPublicUrl(path).data.publicUrl+'?v='+Date.now()}
async function saveUser(){
 if(!me||me.id!==OWNER_ID)return;const btn=$('saveUser');btn.disabled=true;$('userMsg').textContent='جاري الحفظ...';
 try{let uid=editingUser;const o={full_name:$('uName').value.trim(),phone:$('uPhone').value.trim()||null,employee_code:$('uEmployeeCode').value.trim()||null,job_title:$('uJobTitle').value.trim()||null,address:$('uAddress').value.trim()||null,role:(editingUser===OWNER_ID?'super_admin':$('uRole').value),active:(editingUser===OWNER_ID?true:$('uActive').checked),updated_at:new Date().toISOString()};if(editingUser!==OWNER_ID&&o.role==='super_admin')o.role='admin';if(!o.full_name)throw new Error('اكتب اسم المستخدم.');
  if(!editingUser){const email=$('uEmail').value.trim().toLowerCase(),password=$('uPassword').value;if(!email)throw new Error('اكتب البريد الإلكتروني.');if(password.length<6)throw new Error('كلمة المرور يجب أن تكون 6 أحرف على الأقل.');const out=await adminCall({action:'create_user',email,password,full_name:o.full_name,role:o.role});uid=out.user&&out.user.id;if(!uid)throw new Error('لم يصل رقم المستخدم من الخادم.');}
  else{const email=$('uNewEmail').value.trim().toLowerCase(),password=$('uNewPassword').value;if(password&&password.length<6)throw new Error('كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل.');if(email||password)await adminCall({action:'update_auth',user_id:uid,email:email||undefined,password:password||undefined});}
  const avatar=await uploadAvatar(uid);if(avatar)o.avatar_url=avatar;let {error}=await db.from('profiles').update(o).eq('id',uid);if(error)throw error;
  let rows=[...document.querySelectorAll('#permBox input[data-p]')].map(x=>({permission_key:x.dataset.p,allowed:x.checked,label:(permissionCatalog.find(p=>p.key===x.dataset.p)||{}).label||x.dataset.p}));await adminCall({action:'save_permissions',user_id:uid,permissions:rows});
  await log(editingUser?'UPDATE_USER':'CREATE_USER','user',uid,{full_name:o.full_name,role:o.role,active:o.active});closeModal('userModal');await loadUsers();await refresh();alert(editingUser?'تم حفظ بيانات الحساب بنجاح.':'تم إنشاء المستخدم بنجاح.');
 }catch(e){$('userMsg').textContent=e.message||String(e)}finally{btn.disabled=false}
}

async function loadBranding(){
 try{
  const {data,error}=await db.from('app_settings').select('value').eq('key','branding').maybeSingle();
  if(!error&&data&&data.value)branding={...DEFAULT_BRANDING,...data.value,icons:{...DEFAULT_BRANDING.icons,...(data.value.icons||{})}};
 }catch(e){}
 applyBranding();
}
function applyBranding(){
 const name=(branding.name||DEFAULT_BRANDING.name).trim()||DEFAULT_BRANDING.name;
 const side=$('sideBrandName'),login=$('loginBrandName');if(side)side.textContent=name;if(login)login.textContent=name;
 const logo=branding.logo_url||'';
 const si=$('sideLogoImage'),li=$('loginLogoImage'),lf=$('loginLogoFallback');
 if(si){si.src=logo;si.classList.toggle('brand-logo-hidden',!logo)}
 if(li){li.src=logo;li.classList.toggle('brand-logo-hidden',!logo)}
 if(lf)lf.classList.toggle('brand-logo-hidden',!!logo);
 document.querySelectorAll('[data-nav-icon]').forEach(el=>{el.textContent=(branding.icons&&branding.icons[el.dataset.navIcon])||DEFAULT_BRANDING.icons[el.dataset.navIcon]||'•'});
 document.title=name+' Pro';
}
function renderBrandingForm(){
 if(!me||me.id!==OWNER_ID)return;
 const ni=$('brandNameInput');if(ni){ni.value=branding.name||DEFAULT_BRANDING.name;ni.oninput=()=>{$('brandNamePreview').textContent=ni.value||DEFAULT_BRANDING.name}}
 const p=$('brandLogoPreview');if(p){p.src=branding.logo_url||'';p.style.display=branding.logo_url?'block':'none'}
 const np=$('brandNamePreview');if(np)np.textContent=branding.name||DEFAULT_BRANDING.name;
 const labels={home:'الرئيسية',workspace:'البرنامج الكامل',projects:'المشاريع والمنافسين',users:'المستخدمون والصلاحيات',activity:'سجل النشاط',branding:'تخصيص الواجهة'};
 const box=$('iconEditors');if(!box)return;
 box.innerHTML=Object.keys(labels).map(k=>`<div class="panel" style="margin-top:8px"><b>${labels[k]}</b><div class="icon-picker" data-icon-group="${k}" style="margin-top:8px">${ICON_OPTIONS.map(ic=>`<button type="button" class="icon-choice ${((branding.icons||{})[k]||DEFAULT_BRANDING.icons[k])===ic?'selected':''}" data-icon="${ic}">${ic}</button>`).join('')}</div></div>`).join('');
 box.querySelectorAll('.icon-choice').forEach(b=>b.onclick=()=>{const group=b.closest('[data-icon-group]').dataset.iconGroup;branding.icons={...DEFAULT_BRANDING.icons,...(branding.icons||{}),[group]:b.dataset.icon};renderBrandingForm();applyBranding()});
}
function previewBrandLogo(){
 const f=$('brandLogoFile').files[0];if(!f)return;if(f.size>4*1024*1024){$('brandingMsg').textContent='حجم اللوجو يجب ألا يتجاوز 4MB.';$('brandLogoFile').value='';return}
 const url=URL.createObjectURL(f);const p=$('brandLogoPreview');p.src=url;p.style.display='block';
}
async function uploadBrandLogo(){
 const f=$('brandLogoFile').files[0];if(!f)return branding.logo_url||'';
 const ext=(f.name.split('.').pop()||'png').toLowerCase();const path=`branding/main-logo.${ext}`;
 const {error}=await db.storage.from('avatars').upload(path,f,{upsert:true,contentType:f.type||'image/png'});if(error)throw error;
 return db.storage.from('avatars').getPublicUrl(path).data.publicUrl+'?v='+Date.now();
}
async function saveBranding(){
 if(!me||me.id!==OWNER_ID)return;
 const btn=$('saveBranding');btn.disabled=true;$('brandingMsg').textContent='جاري الحفظ...';
 try{
  branding.name=$('brandNameInput').value.trim()||DEFAULT_BRANDING.name;
  branding.logo_url=await uploadBrandLogo();
  const {error}=await db.from('app_settings').upsert({key:'branding',value:branding,updated_by:me.id,updated_at:new Date().toISOString()},{onConflict:'key'});
  if(error)throw error;applyBranding();renderBrandingForm();$('brandingMsg').textContent='تم حفظ وتطبيق التصميم بنجاح.';await log('UPDATE_BRANDING','settings','branding',branding);
 }catch(e){$('brandingMsg').textContent=e.message||String(e)}finally{btn.disabled=false}
}
async function resetBranding(){
 if(!me||me.id!==OWNER_ID)return;if(!confirm('استعادة اللوجو والأيقونات الافتراضية؟'))return;
 branding=JSON.parse(JSON.stringify(DEFAULT_BRANDING));$('brandLogoFile').value='';
 const {error}=await db.from('app_settings').upsert({key:'branding',value:branding,updated_by:me.id,updated_at:new Date().toISOString()},{onConflict:'key'});
 if(error){$('brandingMsg').textContent=error.message;return}applyBranding();renderBrandingForm();$('brandingMsg').textContent='تمت استعادة الشكل الافتراضي.';
}

async function loadActivity(){let {data:a}=await db.from('activity_log').select('*,profiles(full_name)').order('created_at',{ascending:false}).limit(100);$('activityBody').innerHTML=(a||[]).map(x=>`<tr><td>${new Date(x.created_at).toLocaleString('ar-EG')}</td><td>${esc(x.profiles?.full_name||'—')}</td><td>${esc(x.action)}</td><td>${esc(x.entity_type)}</td></tr>`).join('')}
async function log(action,type,id,details){try{await db.from('activity_log').insert({user_id:me.id,action,entity_type:type,entity_id:id||null,details})}catch(e){}}
function setAllPermissions(value){document.querySelectorAll('#permBox input[data-p]:not(:disabled)').forEach(x=>x.checked=value)} window.setAllPermissions=setAllPermissions;
function esc(v){return String(v??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}function num(v){return v==null?'—':Number(v).toLocaleString('en-US')}function nval(id){let v=$(id).value;return v===''?null:Number(v)}
boot();
// V19: ROI report is rendered in the parent app, outside the sandboxed workspace iframe.
window.addEventListener('message',e=>{
  const m=e.data||{};
  if(m.type==='ESTATE_ROI_REPORT'&&m.payload) openROIReport(m.payload);
});
function reportMoney(v){return Math.round(Number(v)||0).toLocaleString('en-US')+' ج.م'}
function closeROIReport(){const x=document.getElementById('roiReportOverlay');if(x)x.remove();document.body.classList.remove('roi-report-open')}
function openROIReport(d){
  closeROIReport();
  const rows=[
    ['سعر الوحدة الأصلي',reportMoney(d.price)],['الخصم',(Number(d.discount)||0)+'% — '+reportMoney(d.discountValue)],['طريقة الخصم',d.discountLabel||'—'],['السعر التعاقدي',reportMoney(d.netPrice)],
    ['المقدم',reportMoney(d.dp)],['القسط الشهري',reportMoney(d.monthly)],['مدة التقسيط',(d.years||0)+' سنوات'],['بداية الأقساط',d.startLabel||'—'],['موعد الاستلام','بعد '+(d.deliveryYears||0)+' سنة'],
    ['قيمة الوحدة عند الاستلام',reportMoney(d.deliveryValue)],['قيمة الوحدة عند آخر قسط',reportMoney(d.finalValue)],['إجمالي الإيجار',reportMoney(d.totalRent)],['صافي المدفوع من العميل',reportMoney(d.netOutOfPocket)],
    ['سنة الخروج','نهاية السنة '+(d.selected?.y||'—')],['القيمة السوقية المتوقعة',reportMoney(d.selected?.value)],['الأقساط المتبقية',reportMoney(d.selected?.outstanding)],
    ['نقطة التعادل',reportMoney(Math.max(0,Number(d.economicBreakEven)||0))],['سعر الخروج الآمن الحقيقي',reportMoney(d.safeExit)],['Cash مطلوب من المشتري',reportMoney(d.buyerCash)],
    ['صافي الربح المتوقع',(Number(d.selected?.profit)||0)<0?'- '+reportMoney(Math.abs(Number(d.selected?.profit)||0)):reportMoney(d.selected?.profit)],['ROI بالسعر السوقي',(Number(d.selected?.roi)||0).toFixed(1)+'%']
  ];
  const overlay=document.createElement('div');overlay.id='roiReportOverlay';overlay.innerHTML=`<div class="roi-report-toolbar no-print"><button class="btn" id="roiPrintNow">🖨 طباعة / Save PDF</button><button class="btn btn2" id="roiDownloadHtml">⬇ حفظ التقرير HTML</button><button class="btn danger" id="roiCloseReport">✕ إغلاق</button></div><article id="roiPrintableReport" class="roi-print-report" dir="rtl"><header><div><h1>${esc((branding.name||'Estate Metrics'))}</h1><p>Investment Analysis & Safe Exit Report</p></div><div class="roi-report-date">تاريخ التقرير<br><b>${new Date().toLocaleDateString('ar-EG')}</b></div></header><section class="roi-report-hero"><div><span>السعر التعاقدي</span><b>${reportMoney(d.netPrice)}</b></div><div><span>سعر الخروج الآمن</span><b>${reportMoney(d.safeExit)}</b></div><div><span>ROI بالسعر السوقي</span><b>${(Number(d.selected?.roi)||0).toFixed(1)}%</b></div></section><h2>تفاصيل الاستثمار والخروج</h2><section class="roi-report-grid">${rows.map(r=>`<div><span>${esc(r[0])}</span><b>${esc(r[1])}</b></div>`).join('')}</section><footer>هذا التقرير أداة تحليل سيناريوهات استثمارية. نسب نمو القيمة والإيجار تقديرية وليست ضمانًا للعائد. نقطة التعادل تختلف عن سعر الخروج الآمن؛ نقطة التعادل تراعي التدفقات المحصلة، بينما سعر الخروج الآمن يحافظ على الالتزام التعاقدي الكامل ويغطي تكاليف البيع وفق المدخلات.</footer></article>`;
  document.body.appendChild(overlay);document.body.classList.add('roi-report-open');
  document.getElementById('roiCloseReport').onclick=closeROIReport;
  document.getElementById('roiPrintNow').onclick=()=>{window.focus();window.print()};
  document.getElementById('roiDownloadHtml').onclick=()=>{const report=document.getElementById('roiPrintableReport');const html='<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Investment Report</title><style>body{font-family:Arial,Tahoma,sans-serif;margin:30px;color:#111827}header{display:flex;justify-content:space-between;border-bottom:3px solid #1d4ed8;padding-bottom:12px}.roi-report-hero,.roi-report-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:18px 0}.roi-report-grid{grid-template-columns:1fr 1fr}.roi-report-hero div,.roi-report-grid div{border:1px solid #dbe3ef;padding:12px;border-radius:8px}.roi-report-hero span,.roi-report-grid span{display:block;color:#64748b;font-size:12px}.roi-report-hero b,.roi-report-grid b{display:block;margin-top:5px}footer{margin-top:18px;font-size:11px;color:#64748b;line-height:1.7}@media print{@page{size:A4;margin:12mm}}</style></head><body>'+report.outerHTML+'</body></html>';const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));a.download='Estate_Metrics_Investment_Report.html';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
}
