import { useCallback, useEffect, useState } from 'react';
import { Toaster } from 'react-hot-toast';
import { API_BASE_URL } from './api';
import {
  fetchAuthMe,
  fetchNotifications,
  markNotificationRead,
} from './adminApi';
import { Dashboard } from './Dashboard';
import { LoginPage } from './LoginPage';
import { LandingPage } from './LandingPage';
import { startAdminSignalR, stopAdminSignalR, subscribeNotifications } from './notificationHub';
import { applyAdminNotificationRoute, resolveWebNotificationPath } from './notificationRouting';
import type { AdminNotification } from './NotificationsPage';
import { DeleteAccountPage, isDeleteAccountPath } from './DeleteAccountPage';
import { isPrivacyPath, PrivacyPolicyPage } from './PrivacyPolicyPage';
import { isRefundPath, RefundPolicyPage } from './RefundPolicyPage';
import { isTermsPath, TermsPage } from './TermsPage';
import {
  ADMIN_BASE_PATH,
  isAdminPath,
  resolveLegacyAdminRedirect,
} from './adminRoutes';
import './style.css';

function isPublicLegalPath(pathname = window.location.pathname): boolean {
  return isPrivacyPath(pathname) || isDeleteAccountPath(pathname) || isRefundPath(pathname) || isTermsPath(pathname);
}

function readRouteFlags() {
  return {
    publicLegal: isPublicLegalPath(),
    admin: isAdminPath(),
  };
}

function AdminToaster() {
  return (
    <Toaster
      position="top-center"
      reverseOrder={false}
      toastOptions={{
        duration: 3000,
        style: {
          direction: 'rtl',
          fontFamily: 'inherit',
          fontWeight: 700,
          fontSize: 13,
          maxWidth: 420,
        },
        success: {
          duration: 3000,
        },
        error: {
          duration: 3000,
        },
      }}
    />
  );
}

export default function App() {
  const [route, setRoute] = useState(() => readRouteFlags());
  const [authed, setAuthed] = useState(false);
  const [booting, setBooting] = useState(
    () => isAdminPath() && !!localStorage.getItem('yallahesa_admin_token')
  );
  const [inbox, setInbox] = useState<AdminNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [notifUnreadOnly, setNotifUnreadOnly] = useState(false);

  const refreshRoute = useCallback(() => {
    setRoute(readRouteFlags());
  }, []);

  // Migrate legacy `/?tab=…` bookmarks → `/admin?tab=…`
  useEffect(() => {
    const next = resolveLegacyAdminRedirect();
    if (!next) return;
    window.history.replaceState({}, '', next);
    refreshRoute();
  }, [refreshRoute]);

  // Soft path changes (popstate) + same-tab navigations via anchors to /admin
  useEffect(() => {
    const onPop = () => refreshRoute();
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [refreshRoute]);

  const loadInbox = useCallback(async (unreadOnly = notifUnreadOnly) => {
    const token = localStorage.getItem('yallahesa_admin_token');
    if (!token) {
      setInbox([]);
      setUnread(0);
      return;
    }
    try {
      const data = await fetchNotifications(1, 50, unreadOnly);
      setInbox(data.items || []);
      setUnread(data.unreadCount || 0);
    } catch {
      /* ignore — account may have logged out */
    }
  }, [notifUnreadOnly]);

  useEffect(() => {
    const onAuthLost = () => {
      stopAdminSignalR().catch(() => undefined);
      setInbox([]);
      setUnread(0);
      setAuthed(false);
      if (!isAdminPath()) {
        window.history.replaceState({}, '', ADMIN_BASE_PATH);
        refreshRoute();
      }
    };
    window.addEventListener('yallahesa:admin-auth-lost', onAuthLost);
    return () => window.removeEventListener('yallahesa:admin-auth-lost', onAuthLost);
  }, [refreshRoute]);

  useEffect(() => {
    if (route.publicLegal || !route.admin) {
      setBooting(false);
      if (!route.admin) {
        setAuthed(false);
      }
      return;
    }

    let cancelled = false;
    const token = localStorage.getItem('yallahesa_admin_token');
    if (!token) {
      setBooting(false);
      setAuthed(false);
      return;
    }

    setBooting(true);
    fetchAuthMe()
      .then((me) => {
        if (cancelled) return;
        if (String(me.role) !== 'Admin') {
          localStorage.removeItem('yallahesa_admin_token');
          setAuthed(false);
          return;
        }
        setAuthed(true);
      })
      .catch(() => {
        if (cancelled) return;
        localStorage.removeItem('yallahesa_admin_token');
        setAuthed(false);
      })
      .finally(() => {
        if (!cancelled) setBooting(false);
      });

    return () => {
      cancelled = true;
    };
  }, [route.publicLegal, route.admin]);

  useEffect(() => {
    if (!route.admin || !authed) {
      if (!authed) {
        setInbox([]);
        setUnread(0);
        stopAdminSignalR().catch(() => undefined);
      }
      return;
    }
    const token = localStorage.getItem('yallahesa_admin_token') || '';
    startAdminSignalR(token, API_BASE_URL).catch((e) => console.warn('[admin] signalr', e));
    loadInbox();

    const unsub = subscribeNotifications((n) => {
      const id = Number(n.id) || Date.now();
      setInbox((prev) => {
        const exists = prev.some((x) => x.id === id);
        const nextItem: AdminNotification = {
          id,
          title: n.title,
          message: n.message,
          type: n.type,
          isRead: false,
          createdAt: n.createdAt || new Date().toISOString(),
          metadata: n.metadata ? JSON.stringify(n.metadata) : JSON.stringify(n),
        };
        if (!exists) {
          setUnread((c) => c + 1);
        }
        return [nextItem, ...prev.filter((x) => x.id !== id)];
      });

      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        const note = new Notification(n.title || 'يلا حصة', { body: n.message || '' });
        note.onclick = () => {
          const path = resolveWebNotificationPath(n) || '?tab=notifications';
          applyAdminNotificationRoute(path);
          markNotificationRead(Number(n.id))
            .then(() => loadInbox())
            .catch(() => undefined);
          window.focus();
        };
      }
    });

    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => undefined);
    }

    return () => {
      unsub();
      stopAdminSignalR().catch(() => undefined);
    };
  }, [route.admin, authed, loadInbox]);

  if (isPrivacyPath()) {
    return <PrivacyPolicyPage />;
  }

  if (isRefundPath()) {
    return <RefundPolicyPage />;
  }

  if (isTermsPath()) {
    return <TermsPage />;
  }

  if (isDeleteAccountPath()) {
    return <DeleteAccountPage />;
  }

  // Public marketing landing (and non-admin unknown paths)
  if (!route.admin) {
    return <LandingPage />;
  }

  if (booting) {
    return (
      <div className="login-wrap">
        <div className="card login-card" style={{ textAlign: 'center' }}>
          <img src="/logo.jpg" alt="يلا حصة" className="login-logo" />
          <p style={{ color: 'var(--muted)', fontWeight: 700 }}>جاري التحقق من الجلسة…</p>
        </div>
      </div>
    );
  }

  if (!authed) {
    return (
      <>
        <AdminToaster />
        <LoginPage
          onSuccess={() => {
            if (!isAdminPath()) {
              window.history.replaceState({}, '', ADMIN_BASE_PATH);
              refreshRoute();
            }
            setAuthed(true);
          }}
        />
      </>
    );
  }

  return (
    <>
      <AdminToaster />
      <Dashboard
        notifications={inbox}
        unreadCount={unread}
        onRefreshNotifications={() => void loadInbox()}
        onNotificationsUnreadFilter={(unreadOnly) => {
          setNotifUnreadOnly(unreadOnly);
          void loadInbox(unreadOnly);
        }}
        onLogout={() => {
          stopAdminSignalR().catch(() => undefined);
          localStorage.removeItem('yallahesa_admin_token');
          setInbox([]);
          setUnread(0);
          setAuthed(false);
          window.history.replaceState({}, '', ADMIN_BASE_PATH);
          refreshRoute();
        }}
      />
    </>
  );
}
