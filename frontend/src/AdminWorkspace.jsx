import {useState} from "react";
import "./admin-workspace.css";

const sections=["Overview","People & roles","Finance & records","Governance"];
const roleGroups=[
 {title:"Leadership",roles:["Admin","Principal","Vice principal"],detail:"The CMS portal routes vice principals through the principal workspace."},
 {title:"Operations",roles:["Accountant","Teacher","Staff"],detail:"Accountant and teacher have separate portal destinations; staff has a limited dashboard destination."},
 {title:"Learner community",roles:["Student","Parent"],detail:"Student and parent have distinct portal destinations and should not inherit staff permissions."}
];
const adminNavigation=[
 {title:"Dashboard",path:"/portal/admin",scope:"Admin portal home"},
 {title:"Students",path:"/portal/admin/students",scope:"Student administration"},
 {title:"Invoices",path:"/portal/admin/invoices",scope:"Invoice operations"},
 {title:"Payments",path:"/portal/admin/payments",scope:"Payment operations"},
 {title:"Expenses",path:"/portal/admin/expenses",scope:"Expense oversight"}
];

export default function AdminWorkspace(){
 const [active,setActive]=useState("Overview");
 return <div className="admin-preview">
  <header className="admin-head">
   <div><div className="eyebrow">COACHING OPERATIONS · PHASE 5</div><h1>Admin workspace</h1><p>Existing CMS portal structure ka React discovery preview — no live records or privileged actions.</p></div>
   <span className="admin-preview-tag"><i/> Discovery preview</span>
  </header>
  <div className="admin-notice"><strong>Separate systems stay separate</strong><span>CMS/ERP administration belongs to its own CMS backend. LMS student learning data and its permissions are not reused here.</span></div>
  <nav className="admin-tabs" aria-label="Admin workspace sections">{sections.map(item=><button type="button" key={item} className={active===item?"active":""} aria-current={active===item?"page":undefined} onClick={()=>setActive(item)}>{item}</button>)}</nav>
  {active==="Overview"&&<section className="admin-panel">
   <div className="eyebrow">SOURCE-OBSERVED PORTAL MAP</div><h2>Admin workspace at a glance</h2>
   <p className="admin-intro">The existing CMS route map exposes an admin dashboard and four operational areas. This preview documents those destinations without inventing counts, balances or activity.</p>
   <div className="admin-nav-grid">{adminNavigation.map(item=><article className="admin-nav-card" key={item.path}><span className="admin-path">{item.path}</span><h3>{item.title}</h3><p>{item.scope}</p><span className="admin-observed">Route observed</span></article>)}</div>
  </section>}
  {active==="People & roles"&&<section className="admin-panel">
   <div className="eyebrow">CURRENT CMS ROLE MAP</div><h2>People and role boundaries</h2>
   <p className="admin-intro">These role names are read from the existing CMS role-routing map. Displaying a role label is not proof of authorization; server-side checks and database policies remain authoritative.</p>
   <div className="admin-role-grid">{roleGroups.map(group=><article className="admin-role-card" key={group.title}><h3>{group.title}</h3><div className="admin-role-chips">{group.roles.map(role=><span key={role}>{role}</span>)}</div><p>{group.detail}</p></article>)}</div>
   <div className="admin-security"><strong>Protected operation</strong><p>Role assignment, revocation and permission changes are intentionally absent from this preview. They require trusted server-side authorization and an auditable approval workflow.</p></div>
  </section>}
  {active==="Finance & records"&&<section className="admin-panel">
   <div className="eyebrow">EXISTING NAVIGATION EVIDENCE</div><h2>Finance and student records</h2>
   <p className="admin-intro">The CMS navigation lists student, invoice, payment and expense areas for the admin role. No financial values, student details or record actions are loaded in this React preview.</p>
   <ul className="admin-record-list">{adminNavigation.slice(1).map(item=><li key={item.path}><span><b>{item.title}</b><small>{item.scope}</small></span><code>{item.path}</code></li>)}</ul>
  </section>}
  {active==="Governance"&&<section className="admin-panel">
   <div className="eyebrow">MIGRATION ACTIVATION GATES</div><h2>Governance before activation</h2>
   <ul className="admin-gates"><li>Confirm each route's server-side role guard and owning CMS Supabase project.</li><li>Verify row-level policies with positive and negative role tests.</li><li>Preserve invoice, payment and expense audit trails and approval rules.</li><li>Test student/parent visibility boundaries and cross-account isolation.</li><li>Keep CMS and LMS authentication, data and storage boundaries separate.</li></ul>
   <div className="admin-security"><strong>No privileged actions connected</strong><p>No authentication, student data, financial records, role changes, database writes or production services are connected to this preview.</p></div>
  </section>}
  <footer className="admin-foot">Preview only · Existing CMS portal remains the source of truth · No production change</footer>
 </div>;
}
