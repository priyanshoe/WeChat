import api from './api.js';

/**
 * Expected backend response shapes:
 *
 * POST /auth/signup
 *   Request body:  { fullName: string, email: string, password: string }
 *   Response body: { user: User } (or User object directly)
 *
 * POST /auth/login
 *   Request body:  { email: string, password: string }
 *   Response body: { user: User } (or User object directly)
 *
 * GET /auth/me
 *   Response body: { user: User } (or User object directly)
 *
 * POST /auth/logout
 *   Response body: { message: string }
 *
 * Where User is:
 *   { _id: string, fullName: string, email: string, username?: string, profilePicture?: string, avatar?: string }
 */
export const authService = {
  async signup({ fullName, email, password }) {
    const response = await api.post('/auth/signup', {
      name:fullName,
      email,
      password,
    });
    return response?.data.data?.user ?? response.data?.data;
  },

  async login({ email, password }) {
    const response = await api.post('/auth/signin', {
      email,
      password,
    });
    return response.data?.data?.user ?? response.data?.data;
  },

  async getCurrentUser() {
    const response = await api.get('/auth/me');
    return response?.data.data?.user ?? response.data?.data;
  },

  async logout() {
    const response = await api.post('/auth/signout');
    return response.data;
  },
};
