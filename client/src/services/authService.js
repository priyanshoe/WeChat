import api from './api.js';

export const authService = {
  async signup({ fullName, email, password }) {
    const response = await api.post('/auth/signup', {
      fullName,
      email,
      password,
    });
    return response.data?.user;
  },

  async login({ email, password }) {
    const response = await api.post('/auth/login', {
      email,
      password,
    });
    return response.data?.user;
  },

  async getCurrentUser() {
    const response = await api.get('/auth/me');
    return response.data?.user ?? null;
  },

  async logout() {
    const response = await api.post('/auth/logout');
    return response.data;
  },
};
