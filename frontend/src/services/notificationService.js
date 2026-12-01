import api from './api';

const timeout = 8_000;

const notificationData = ({ data: response }) => {
  if (!response?.success) throw new Error(response?.message || 'Notification request failed');
  return response.data;
};

const notificationService = {
  getMyNotifications: async (page, signal) => {
    const response = await api.get('/notifications', { params: { page, size: 15 }, signal, timeout });
    return notificationData(response);
  },

  getUnreadCount: async (signal) => {
    const response = await api.get('/notifications/unread-count', { signal, timeout });
    return notificationData(response);
  },

  markAsRead: async (id) => {
    const response = await api.put(`/notifications/${id}/read`, null, { timeout });
    return notificationData(response);
  },
};

export default notificationService;
