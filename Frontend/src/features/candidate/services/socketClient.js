// Socket.IO client disabled for Vercel serverless compatibility.
// Kept commented below so it can be re-enabled in the future if needed.

/*
import { io } from "socket.io-client";

const SOCKET_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

let socketInstance = null;
let activeToken = null;
const notificationListeners = new Set();
const messageListeners = new Set();

function ensureSocketConnected() {
  const token = sessionStorage.getItem("token");
  if (!token) {
    disconnectNotificationSocket();
    return null;
  }

  if (socketInstance && activeToken === token) {
    return socketInstance;
  }

  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }

  activeToken = token;
  socketInstance = io(SOCKET_URL, {
    auth: { token },
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1500,
  });

  socketInstance.on("notification:new", (notification) => {
    notificationListeners.forEach((listener) => {
      try {
        listener(notification);
      } catch (err) {
        console.error("Notification listener error:", err);
      }
    });

    window.dispatchEvent(
      new CustomEvent("hhs:notification", { detail: notification })
    );
  });

  socketInstance.on("message:new", (payload) => {
    messageListeners.forEach((listener) => {
      try {
        listener(payload);
      } catch (err) {
        console.error("Message listener error:", err);
      }
    });
  });

  return socketInstance;
}
*/

export function subscribeToRealtimeNotifications(listener) {
  // Socket.IO disabled for Vercel serverless compatibility (kept commented for future use)
  // notificationListeners.add(listener);
  // ensureSocketConnected();
  //
  // return () => {
  //   notificationListeners.delete(listener);
  // };
  void listener;
  return () => {};
}

export function subscribeToRealtimeMessages(listener) {
  // Socket.IO disabled for Vercel serverless compatibility (kept commented for future use)
  // messageListeners.add(listener);
  // ensureSocketConnected();
  //
  // return () => {
  //   messageListeners.delete(listener);
  // };
  void listener;
  return () => {};
}

export function disconnectNotificationSocket() {
  // Socket.IO disabled for Vercel serverless compatibility (kept commented for future use)
  // if (socketInstance) {
  //   socketInstance.disconnect();
  //   socketInstance = null;
  // }
  // activeToken = null;
}
