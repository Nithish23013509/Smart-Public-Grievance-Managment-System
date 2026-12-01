import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Bell, Check, ChevronLeft, ChevronRight, Inbox, RefreshCw } from 'lucide-react';
import notificationService from '../services/notificationService';
import ErrorMessage from '../components/common/ErrorMessage';
import LoadingSpinner from '../components/common/LoadingSpinner';

const notificationDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

const Notifications = () => {
  const { markNotificationRead, refreshUnreadCount } = useOutletContext();
  const [snapshot, setSnapshot] = useState(null);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [readError, setReadError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [pendingReadId, setPendingReadId] = useState(null);

  useEffect(() => {
    const request = new AbortController();
    notificationService.getMyNotifications(page, request.signal)
      .then((result) => {
        if (!request.signal.aborted) {
          setSnapshot(result);
          refreshUnreadCount();
        }
      })
      .catch(() => {
        if (!request.signal.aborted) setError('Could not load notifications. Try refreshing the inbox.');
      })
      .finally(() => {
        if (!request.signal.aborted) setLoading(false);
      });
    return () => request.abort();
  }, [page, attempt, refreshUnreadCount]);

  const notifications = snapshot?.content ?? [];
  const currentPage = snapshot?.number ?? 0;
  const totalPages = snapshot?.totalPages ?? 0;
  const busy = loading || pendingReadId !== null;

  const loadPage = (nextPage) => {
    if (busy || nextPage < 0 || (totalPages > 0 && nextPage >= totalPages)) return;
    setLoading(true);
    setError('');
    setReadError('');
    if (nextPage === page) setAttempt(value => value + 1);
    else setPage(nextPage);
  };

  const markAsRead = async (event, notification) => {
    if (busy) return;

    const action = event.currentTarget;
    setPendingReadId(notification.id);
    setReadError('');
    try {
      const updated = await markNotificationRead(notification.id);
      if (document.activeElement === action) {
        document.getElementById(`notification-title-${notification.id}`)?.focus({ preventScroll: true });
      }
      setSnapshot((previous) => ({
        ...previous,
        content: previous.content.map((item) => item.id === updated.id ? updated : item),
      }));
    } catch {
      setReadError('Could not mark the notification as read. Try again.');
    } finally {
      setPendingReadId(null);
    }
  };

  return (
    <div className="account-page notification-page">
      <header className="page-heading">
        <div className="page-heading-copy">
          <h1>Notifications</h1>
          <p>System alerts and account updates.</p>
        </div>
        <button className="btn btn-outline" type="button" onClick={() => loadPage(page)} aria-disabled={busy}>
          <RefreshCw size={17} aria-hidden="true" /> Refresh
        </button>
      </header>
      <ErrorMessage message={error} />
      <ErrorMessage message={readError} />
      {loading && <LoadingSpinner label="Loading notifications…" />}
      {snapshot && (
        <section className="card account-card" aria-label="Notification inbox" aria-busy={loading}>
          {notifications.length ? (
            <ul className="notification-list">
              {notifications.map(notification => {
                const titleId = `notification-title-${notification.id}`;
                const date = notification.createdAt ? new Date(notification.createdAt) : null;
                return (
                  <li className={`notification-item${notification.isRead ? '' : ' notification-unread'}`} key={notification.id}>
                    <span className="surface-icon" aria-hidden="true"><Bell size={18} /></span>
                    <div className="notification-copy">
                      <div className="notification-heading">
                        <h2 id={titleId} tabIndex={-1}>{notification.title}</h2>
                        {date && !Number.isNaN(date.getTime()) && (
                          <time dateTime={notification.createdAt}>{notificationDate.format(date)}</time>
                        )}
                      </div>
                      <p>{notification.message}</p>
                    </div>
                    {!notification.isRead && (
                      <div className="notification-actions">
                        <span className="badge notification-unread-label">Unread</span>
                        <button type="button" className="btn btn-outline notification-mark-read" aria-disabled={busy}
                          aria-describedby={titleId} onClick={(event) => markAsRead(event, notification)}>
                          <Check size={15} aria-hidden="true" />
                          {pendingReadId === notification.id ? 'Marking as read…' : 'Mark as read'}
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="empty-state">
              <Inbox size={28} aria-hidden="true" />
              <h2 className="section-title">No notifications yet</h2>
              <p>New notifications will appear here.</p>
            </div>
          )}
          {totalPages > 1 && (
            <nav className="notification-pagination" aria-label="Notification pages">
              <button type="button" className="btn btn-outline" aria-disabled={busy || currentPage === 0}
                onClick={() => loadPage(currentPage - 1)}>
                <ChevronLeft size={16} aria-hidden="true" /> Previous
              </button>
              <span aria-live="polite">Page {currentPage + 1} of {totalPages}</span>
              <button type="button" className="btn btn-outline" aria-disabled={busy || currentPage + 1 >= totalPages}
                onClick={() => loadPage(currentPage + 1)}>
                Next <ChevronRight size={16} aria-hidden="true" />
              </button>
            </nav>
          )}
        </section>
      )}
    </div>
  );
};

export default Notifications;
