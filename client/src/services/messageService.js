import api from './api.js';

export const messageService = {
  async getMessages(userId) {
    const response = await api.get(`/messages/${userId}`);
    return Array.isArray(response.data?.messages) ? response.data.messages : [];
  },
};
