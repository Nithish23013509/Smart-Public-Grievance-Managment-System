import { useLanguage } from '../i18n/LanguageContext';
import LanguageSelect from '../components/common/LanguageSelect';
import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import {
  Activity, Bell, Building2, ChartNoAxesCombined, ChevronRight, ClipboardList, House,
  Landmark, LogOut, Menu, Plus, Sparkles, UserRound, Users, X,
} from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import BottomNav from '../components/common/BottomNav';
import notificationService from '../services/notificationService';

const NOTIFICATION_REFRESH_MS = 45_000;

const portals = {
  CITIZEN: {
    label: 'Citizen portal',
    workspace: [
      { path: '/citizen/dashboard', label: 'Overview', icon: House, mobileLabel: 'Home' },
      { path: '/citizen/complaints', label: 'My complaints', icon: ClipboardList, mobileLabel: 'Complaints' },
      { path: '/citizen/complaints/new', label: 'Submit a complaint', icon: Plus, mobileLabel: 'New', emphasis: true },
    ],
  },
  OFFICER: {
    label: 'Officer workspace',
    workspace: [
      { path: '/officer/dashboard', label: 'Overview', icon: House, mobileLabel: 'Home' },
      { path: '/officer/ai-review', label: 'AI review queue', icon: Sparkles, mobileLabel: 'AI review' },
    ],
  },
  ADMIN: {
    label: 'Administrator workspace',
    workspace: [
      { path: '/admin/dashboard', label: 'Overview', icon: House },
      { path: '/admin/complaints', label: 'All complaints', icon: ClipboardList },
      { path: '/admin/early-warnings', label: 'Early warnings', icon: Activity },
      { path: '/admin/ai-analytics', label: 'AI analytics', icon: ChartNoAxesCombined },
      { path: '/admin/ai-review', label: 'AI review queue', icon: Sparkles },
      { path: '/admin/departments', label: 'Departments', icon: Building2 },
      { path: '/admin/users', label: 'Users and officers', icon: Users },
    ],
  },
};

function PortalSidebar({ portal, account, activePath, user, onNavigate, onLogout, closeControl }) {
  const { t } = useLanguage();
  const groups = [
    { name: 'Workspace', items: portal.workspace },
    { name: 'Account', items: account },
  ];

  return (
    <>
      <div className="portal-sidebar-header">
        <Link className="portal-brand" to="/" onClick={onNavigate}>
          <span className="portal-brand-mark"><Landmark size={21} aria-hidden="true" /></span>
          <span>SmartGrievance</span>
        </Link>
        {closeControl}
      </div>
      <nav className="portal-nav" aria-label={t('Portal navigation')}>
        {groups.map(({ name, items }) => (
          <div className="portal-nav-group" key={name}>
            <p className="portal-nav-heading">{t(name)}</p>
            {items.map(({ path, label, icon: Icon }) => (
              <Link key={path} to={path} onClick={onNavigate} className="portal-nav-link"
                aria-current={path === activePath ? 'page' : undefined}>
                <Icon size={18} aria-hidden="true" />
                {t(label)}
              </Link>
            ))}
          </div>
        ))}
      </nav>
      <div className="portal-sidebar-footer">
        <div className="portal-sidebar-account">
          <span className="portal-avatar" aria-hidden="true">{user.fullName?.charAt(0) || 'U'}</span>
          <div>
            <strong>{user.fullName}</strong>
            <span>{t(portal.label)}</span>
          </div>
        </div>
        <button className="portal-nav-link portal-signout" type="button" onClick={onLogout}>
          <LogOut size={18} aria-hidden="true" /> {t('Sign out')}
        </button>
      </div>
    </>
  );
}

const DashboardLayout = () => {
  const { t } = useLanguage();
  const { user, logout } = useContext(AuthContext);
  const { pathname } = useLocation();
  const drawer = useRef(null);
  const unreadRequest = useRef(null);
  const readsInFlight = useRef(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const portal = portals[user.role];
  const basePath = `/${user.role.toLowerCase()}`;
  const account = [
    { path: `${basePath}/notifications`, label: 'Notifications', icon: Bell, mobileLabel: 'Alerts' },
    { path: `${basePath}/profile`, label: 'My profile', icon: UserRound, mobileLabel: 'Profile' },
  ];
  const links = [...portal.workspace, ...account];
  const activeLink = links.reduce((selected, item) => {
    const matches = pathname === item.path || pathname.startsWith(`${item.path}/`);
    return matches && item.path.length > (selected?.path.length || 0) ? item : selected;
  }, null);
  const officerComplaint = user.role === 'OFFICER' && pathname.startsWith('/officer/complaints/');
  const activePath = officerComplaint ? portal.workspace[0].path : activeLink?.path;
  const section = officerComplaint ? 'Complaint details' : activeLink?.label || 'Overview';

  const refreshUnreadCount = useCallback(async () => {
    if (document.hidden || unreadRequest.current || readsInFlight.current) return;

    const request = new AbortController();
    unreadRequest.current = request;
    try {
      const count = await notificationService.getUnreadCount(request.signal);
      if (!request.signal.aborted) setUnreadCount(count);
    } catch {
      // Keep the last known count until the next refresh.
    } finally {
      if (unreadRequest.current === request) unreadRequest.current = null;
    }
  }, []);

  const cancelUnreadRequest = useCallback(() => {
    unreadRequest.current?.abort();
    unreadRequest.current = null;
  }, []);

  const markNotificationRead = async (id) => {
    readsInFlight.current += 1;
    cancelUnreadRequest();
    try {
      const notification = await notificationService.markAsRead(id);
      setUnreadCount(count => Math.max(0, count - 1));
      return notification;
    } finally {
      readsInFlight.current -= 1;
      refreshUnreadCount();
    }
  };

  useEffect(() => {
    refreshUnreadCount();
    const interval = window.setInterval(refreshUnreadCount, NOTIFICATION_REFRESH_MS);
    window.addEventListener('focus', refreshUnreadCount);
    document.addEventListener('visibilitychange', refreshUnreadCount);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refreshUnreadCount);
      document.removeEventListener('visibilitychange', refreshUnreadCount);
      cancelUnreadRequest();
    };
  }, [cancelUnreadRequest, refreshUnreadCount]);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 901px)');
    const closeOnDesktop = (event) => {
      if (event.matches) drawer.current?.close();
    };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, []);

  useEffect(() => {
    if (drawer.current?.open) drawer.current.close();
  }, [pathname]);

  const closeDrawer = () => drawer.current?.close();
  const sidebarProps = { portal, account, activePath, user, onLogout: logout };
  const mobileLinks = user.role === 'ADMIN' ? [] : links;

  return (
    <div className="portal-layout">
      <a className="skip-link" href="#portal-main">{t('Skip to content')}</a>
      <aside className="portal-sidebar">
        <PortalSidebar {...sidebarProps} />
      </aside>

      <dialog className="portal-drawer" ref={drawer} aria-label={t('Portal menu')} id="portal-menu">
        <PortalSidebar {...sidebarProps} onNavigate={closeDrawer}
          closeControl={
            <button className="portal-icon-button portal-drawer-close" onClick={closeDrawer} type="button" aria-label={t('Close portal menu')}>
              <X size={20} aria-hidden="true" />
            </button>
          } />
      </dialog>

      <div className="portal-main">
        <header className="portal-topbar">
          <div className="portal-topbar-start">
            <button className="portal-icon-button portal-menu-button" type="button" aria-label={t('Open portal menu')}
              aria-haspopup="dialog" aria-controls="portal-menu" onClick={() => drawer.current?.showModal()}>
              <Menu size={21} aria-hidden="true" />
            </button>
            <div className="portal-location">
              <span>{t(portal.label)}</span>
              <ChevronRight size={14} aria-hidden="true" />
              <strong>{t(section)}</strong>
            </div>
          </div>
          <div className="portal-topbar-actions">
            <LanguageSelect />
            <Link className="portal-icon-button portal-notification-link" to={account[0].path}
              aria-label={unreadCount > 0 ? t('Notifications, {count} unread', { count: unreadCount }) : t('Notifications')}
              aria-current={pathname === account[0].path ? 'page' : undefined}>
              <Bell size={19} aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="portal-notification-badge" aria-hidden="true">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Link>
            <Link className="portal-profile-link" to={account[1].path} aria-label={t('My profile')}>
              <span className="portal-avatar" aria-hidden="true">{user.fullName?.charAt(0) || 'U'}</span>
              <strong>{user.fullName}</strong>
            </Link>
          </div>
        </header>
        <main className={`content-area${mobileLinks.length ? ' has-mobile-nav' : ''}`} id="portal-main" tabIndex={-1}>
          <Outlet context={{ markNotificationRead, refreshUnreadCount }} />
        </main>
      </div>

      {mobileLinks.length > 0 && <BottomNav links={mobileLinks} activePath={activePath} />}
    </div>
  );
};

export default DashboardLayout;
