import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  Briefcase,
  Calendar,
  CheckCheck,
  FolderKanban,
  MessageSquare,
} from "lucide-react";

import { ROUTES } from "../../../routes";
import {
  getMyNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "../services/notificationService";
// Socket.IO disabled for Vercel serverless compatibility (kept commented for future use)
// import { subscribeToRealtimeNotifications } from "../services/socketClient";
import "./CandidateNotificationBell.css";

function formatRelativeTime(value) {
  if (!value) return "";
  const date = new Date(value);
  const diffMs = Date.now() - date.getTime();
  if (Number.isNaN(diffMs)) return "";

  const diffSec = Math.max(0, Math.floor(diffMs / 1000));
  if (diffSec < 60) return "Just now";

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;

  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;

  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
  });
}

function getNotificationTargetRoute(notification) {
  switch (notification?.type) {
    case "project_feedback":
    case "project_assigned":
      return ROUTES.candidateCompanyProjects;
    case "interview_invitation":
    case "interview_response":
      return ROUTES.candidateMockInterviews;
    case "application_update":
      return ROUTES.candidateApplications;
    case "job_recommendation":
      return ROUTES.candidateRecommendations;
    case "company_message":
      return ROUTES.candidateMessages;
    default:
      if (notification?.relatedEntity?.entityType === "project") {
        return ROUTES.candidateCompanyProjects;
      }
      return null;
  }
}

function renderNotificationIcon(type) {
  switch (type) {
    case "project_feedback":
      return <CheckCheck size={16} />;
    case "project_assigned":
      return <FolderKanban size={16} />;
    case "interview_invitation":
    case "interview_response":
      return <Calendar size={16} />;
    case "application_update":
    case "job_recommendation":
      return <Briefcase size={16} />;
    case "company_message":
      return <MessageSquare size={16} />;
    default:
      return <Bell size={16} />;
  }
}

function CandidateNotificationBell() {
  const navigate = useNavigate();
  const wrapperRef = useRef(null);

  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [isRinging, setIsRinging] = useState(false);
  const [liveToast, setLiveToast] = useState(null);

  const loadNotifications = useCallback(async () => {
    if (!sessionStorage.getItem("token")) return;

    try {
      setLoading(true);
      const data = await getMyNotifications(1, 20);
      const list = Array.isArray(data?.notifications) ? data.notifications : [];
      setNotifications(list);
      setUnreadCount(
        typeof data?.unreadCount === "number"
          ? data.unreadCount
          : list.filter((n) => !n.isRead).length
      );
    } catch {
      // Fail silently in header if unauthenticated or offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  // REST API polling fallback
  useEffect(() => {
    const POLL_INTERVAL_MS = 15000;
    const intervalId = setInterval(() => {
      if (document.visibilityState === "visible") {
        loadNotifications();
      }
    }, POLL_INTERVAL_MS);

    return () => clearInterval(intervalId);
  }, [loadNotifications]);

  /* Socket.IO realtime listener disabled for Vercel serverless compatibility (kept for future use)
  useEffect(() => {
    const unsubscribe = subscribeToRealtimeNotifications((incoming) => {
      if (!incoming || !incoming._id) return;

      setNotifications((prev) => {
        const exists = prev.some((item) => item._id === incoming._id);
        if (exists) return prev;
        return [incoming, ...prev].slice(0, 30);
      });

      if (!incoming.isRead) {
        setUnreadCount((prev) => prev + 1);
      }

      setIsRinging(true);
      setTimeout(() => setIsRinging(false), 950);

      setLiveToast(incoming);
    });

    return unsubscribe;
  }, []);
  */

  useEffect(() => {
    if (!liveToast) return undefined;
    const timer = setTimeout(() => {
      setLiveToast(null);
    }, 5500);
    return () => clearTimeout(timer);
  }, [liveToast]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleOutsideClick = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  const handleToggleOpen = () => {
    setLiveToast(null);
    setIsOpen((prev) => {
      const next = !prev;
      if (next) {
        loadNotifications();
      }
      return next;
    });
  };

  const handleNotificationClick = async (notification) => {
    if (!notification) return;

    setLiveToast(null);
    setIsOpen(false);

    if (!notification.isRead && notification._id) {
      setNotifications((prev) =>
        prev.map((item) =>
          item._id === notification._id ? { ...item, isRead: true } : item
        )
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));

      try {
        await markNotificationAsRead(notification._id);
      } catch {
        // Keep optimistic state
      }
    }

    const targetRoute = getNotificationTargetRoute(notification);
    if (targetRoute) {
      navigate(targetRoute);
    }
  };

  const handleMarkAllRead = async () => {
    if (markingAll || unreadCount === 0) return;

    try {
      setMarkingAll(true);
      await markAllNotificationsAsRead();
      setNotifications((prev) =>
        prev.map((item) => ({ ...item, isRead: true }))
      );
      setUnreadCount(0);
    } catch {
      // Ignore error
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div className="candidate-notif-wrapper" ref={wrapperRef}>
      <button
        type="button"
        className={`candidate-notif-btn${isOpen ? " is-open" : ""}${
          isRinging ? " is-ringing" : ""
        }`}
        aria-label="Notifications"
        aria-expanded={isOpen}
        onClick={handleToggleOpen}
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="candidate-notif-badge">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {!isOpen && liveToast && (
        <div
          role="status"
          className="candidate-notif-toast"
          onClick={() => handleNotificationClick(liveToast)}
        >
          <div className="candidate-notif-item-icon">
            {renderNotificationIcon(liveToast.type)}
          </div>
          <div className="candidate-notif-toast-body">
            <strong>{liveToast.title || "New Notification"}</strong>
            <p>{liveToast.message}</p>
          </div>
          <button
            type="button"
            className="candidate-notif-toast-close"
            aria-label="Dismiss notification"
            onClick={(e) => {
              e.stopPropagation();
              setLiveToast(null);
            }}
          >
            ×
          </button>
        </div>
      )}

      {isOpen && (
        <div
          className="candidate-notif-dropdown"
          role="dialog"
          aria-label="Notifications list"
        >
          <div className="candidate-notif-header">
            <div className="candidate-notif-header-title">
              <strong>Notifications</strong>
              {unreadCount > 0 && (
                <span className="candidate-notif-count-pill">
                  {unreadCount} New
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                className="candidate-notif-mark-all"
                disabled={markingAll}
                onClick={handleMarkAllRead}
              >
                {markingAll ? "Marking..." : "Mark all read"}
              </button>
            )}
          </div>

          <div className="candidate-notif-list">
            {loading && notifications.length === 0 ? (
              <div className="candidate-notif-empty">
                <span>Loading notifications...</span>
              </div>
            ) : notifications.length === 0 ? (
              <div className="candidate-notif-empty">
                <Bell size={22} />
                <p>No notifications yet</p>
                <span>
                  Project feedback and updates from Admin will appear here.
                </span>
              </div>
            ) : (
              notifications.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  className={`candidate-notif-item${
                    !item.isRead ? " is-unread" : ""
                  }`}
                  onClick={() => handleNotificationClick(item)}
                >
                  <span className="candidate-notif-item-icon">
                    {renderNotificationIcon(item.type)}
                  </span>

                  <div className="candidate-notif-item-body">
                    <div className="candidate-notif-item-top">
                      <p className="candidate-notif-item-title">
                        {item.title || "Notification"}
                      </p>
                      <span className="candidate-notif-item-time">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>
                    <p className="candidate-notif-item-msg">{item.message}</p>
                  </div>

                  {!item.isRead && (
                    <span
                      className="candidate-notif-unread-dot"
                      aria-label="Unread"
                    />
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default CandidateNotificationBell;
