import api from './api.js';

/**
 * Expected backend response shapes:
 *
 * GET /messages/:userId
 *   Response body: { messages: Message[] } or Message[] directly
 *
 * POST /messages
 *   Request body:  { receiverId: string, text: string }
 *   Response body: { message: Message } or Message object directly
 *
 * Where Message is:
 *   { _id: string, senderId: string, receiverId: string, text: string, createdAt: string }
 */
export const messageService = {
  async getMessages(userId) {
    const response = await api.get(`/message/${userId}`);
    if (Array.isArray(response.data?.data)) {
      return response.data?.data;
    }
    if (Array.isArray(response?.data.data?.messages)) {
      return response.data?.data.messages;
    }
    return [];
  },

  async sendMessage({ receiverId, text }) {
    const response = await api.post('/message', {
      receiverId,
      text,
    });
    return response?.data.data?.messages ?? response.data?.data;
  },
};
