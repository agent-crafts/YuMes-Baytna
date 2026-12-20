import { useEffect, useState } from 'react';
import { NavLink, Route, Routes, Link, useLocation } from 'react-router-dom';
import { Brand } from '../components/Brand';
import { VERSION } from '../shared/version';
import { initialLocale, messages, type Locale } from './i18n';
import { routes } from './routes';
import { EmptyState, Metric } from './components/ui';

export function App() {
 const [locale,setLocale] = useState<Locale>(initialLocale);
 const [expanded,setExpanded] = useState(false);
 const location = useLocation();
 const t = messages[locale];
 useEffect(() => { document.documentElement.lang=locale; document.documentElement.dir=locale==='ar'?'rtl':'ltr'; try {localStorage.setItem('baytna.locale',locale);} catch {} },[locale]);
 useEffect(() => {setExpanded(false);},[location.pathname]);
 useEffect(() => {const close=(event:KeyboardEvent)=>{if(event.key==='Escape')setExpanded(false);};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close);},[]);
 const current=routes.find(route=>route.path===location.pathname);
 useEffect(()=>{document.title=(current?t[current.label]:t.notFound)+' | YuMes '+(locale==='ar'?'بيتنا':'Baytna');},[current,t,locale]);
 return <div className="app">
 <a className="skip" href="#content">{t.skip}</a>
 <aside className={'sidebar'+(expanded?' expanded':'')} id="navigation">
 <Link to="/" className="brand-link" aria-label={locale === 'ar' ? 'YuMes بيتنا' : 'YuMes Baytna'}><Brand locale={locale}/></Link>
 <p className="workspace">{t.workspace}</p>
 <nav aria-label={t.navigation}>{routes.map(route=><NavLink key={route.path} to={route.path} end>{t[route.label]}</NavLink>)}</nav>
 <small className="sidebar-footer">v{VERSION}</small>
 </aside>
 <div className="shell">
 <header className="topbar"><button className="menu-button" type="button" aria-controls="navigation" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{expanded?t.close:t.menu}</button><span className="breadcrumb">{current?t[current.label]:t.notFound}</span><label className="language">{t.language}<select value={locale} onChange={e=>setLocale(e.target.value as Locale)}><option value="ar" lang="ar">العربية</option><option value="en" lang="en">English</option></select></label></header>
 <main id="content" tabIndex={-1}><Routes>
 <Route path="/" element={<><p className="kicker">{t.workspace}</p><h1>{t.overview}</h1><section className="hero"><h2>{t.welcome}</h2><p>{t.description}</p></section><div className="metrics">{[t.requests,t.expenses,t.payments,t.balance].map(label=><Metric key={label} label={label}/>)}</div><EmptyState title={t.activity} description={t.activityDescription}/></>}/>
 {routes.filter(route=>route.path!=='/').map(route=><Route key={route.path} path={route.path} element={<><h1>{t[route.label]}</h1><EmptyState title={t.pending} description={t.empty}/></>}/>)}
 <Route path="*" element={<><h1>{t.notFound}</h1><Link to="/">{t.home}</Link></>}/>
 </Routes></main></div></div>;
}
