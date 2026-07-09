import { useState, useEffect } from 'react';
import { notificationAPI } from '../services/api';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const NotificationBell = () => {
  const { user } = useAuth();
  const [count, setCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [show, setShow] = useState(false);

  const fetchNotifications = async () => {
    try {
      const res = await notificationAPI.getAll({ is_read: 0, limit: 5 });
      setNotifications(res.data.data || []);
      setCount(res.data.unreadCount || 0);
    } catch {}
  };

  useEffect(() => {
    if (user) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 30000);
      return () => clearInterval(interval);
    }
  }, [user]);

  const markRead = async (id) => {
    try {
      await notificationAPI.markRead(id);
      fetchNotifications();
    } catch {}
  };

  const roleBase = `/${user?.role === 'lab_staff' ? 'lab' : user?.role === 'receptionist' ? 'reception' : user?.role}`;

  return (
    <div className="position-relative">
      <button className="btn btn-link text-muted p-1" onClick={() => setShow(!show)}>
        <i className="bi bi-bell" style={{ fontSize: 20 }}></i>
        {count > 0 && (
          <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger" style={{ fontSize: '0.6rem' }}>
            {count > 9 ? '9+' : count}
          </span>
        )}
      </button>

      {show && (
        <>
          <div className="position-fixed" style={{ inset: 0, zIndex: 999 }} onClick={() => setShow(false)} />
          <div className="position-absolute end-0 mt-1 bg-white rounded shadow-lg border" style={{ width: 320, zIndex: 1000 }}>
            <div className="d-flex justify-content-between align-items-center p-3 border-bottom">
              <strong style={{ fontSize: 14 }}>Notifications</strong>
              {count > 0 && (
                <button className="btn btn-link btn-sm p-0 text-primary" style={{ fontSize: 12 }}
                  onClick={async () => { await notificationAPI.markAllRead(); fetchNotifications(); }}>
                  Mark all read
                </button>
              )}
            </div>
            {notifications.length === 0 ? (
              <div className="text-center py-4 text-muted" style={{ fontSize: 13 }}>No new notifications</div>
            ) : (
              notifications.map((n) => (
                <div key={n.id} className="p-3 border-bottom hover-bg d-flex gap-2"
                  style={{ cursor: 'pointer', background: n.is_read ? '#fff' : '#f0f9ff' }}
                  onClick={() => markRead(n.id)}>
                  <div className="rounded-circle bg-primary d-flex align-items-center justify-content-center flex-shrink-0"
                    style={{ width: 32, height: 32 }}>
                    <i className="bi bi-bell text-white" style={{ fontSize: 14 }}></i>
                  </div>
                  <div>
                    <div className="fw-semibold" style={{ fontSize: 13 }}>{n.title}</div>
                    <div className="text-muted" style={{ fontSize: 12 }}>{n.message}</div>
                  </div>
                </div>
              ))
            )}
            <div className="p-2 text-center border-top">
              <Link to={`${roleBase}/notifications`} className="text-primary" style={{ fontSize: 13 }} onClick={() => setShow(false)}>
                View all notifications
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default NotificationBell;
