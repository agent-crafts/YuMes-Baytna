import { NavLink, Link } from 'react-router-dom';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { Brand } from '../../components/Brand';
import { VERSION } from '../../shared/version';
import { messages, type Locale } from '../i18n';
import { routes, navGroups } from '../routes';

export function Sidebar({locale,expanded,collapsed,onToggle,onNavigate}: {locale:Locale;expanded:boolean;collapsed:boolean;onToggle:()=>void;onNavigate:()=>void}) {
 const t=messages[locale];
 const ToggleIcon=collapsed?PanelLeftOpen:PanelLeftClose;
 const toggleLabel=collapsed?t.expandSidebar:t.collapseSidebar;
 return <aside className={'sidebar'+(expanded?' expanded':'')} id="navigation">
 <Link to="/" onClick={onNavigate} className="brand-link" aria-label={locale==='ar'?'YuMes بيتنا':'YuMes Baytna'}><Brand locale={locale}/></Link>
 <nav aria-label={t.navigation}>{navGroups.map(group=><div className="nav-group" key={group??'overview'} role={group?'group':undefined} aria-label={group?t[group]:undefined}>
 {group&&<p className="nav-group-label" aria-hidden="true">{t[group]}</p>}
 {routes.filter(route=>route.group===group).map(route=><NavLink key={route.path} to={route.path} end onClick={onNavigate} aria-label={t[route.label]} title={t[route.label]}><route.icon className="nav-icon" aria-hidden="true" focusable="false"/><span className="nav-label">{t[route.label]}</span></NavLink>)}
 </div>)}</nav>
 <div className="sidebar-footer"><small className="sidebar-version">v{VERSION}</small><button type="button" className="sidebar-toggle" onClick={onToggle} aria-label={toggleLabel} title={toggleLabel} aria-expanded={!collapsed} aria-controls="navigation"><ToggleIcon className="nav-icon directional-icon" aria-hidden="true"/></button></div>
 </aside>;
}
