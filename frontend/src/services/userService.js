import api from './api.js';

/**
 * Expected backend response shapes:
 *
 * GET /users
 *   Response body: { users: User[] } or User[] directly
 *
 * GET /users/:id
 *   Response body: { user: User } or User object directly
 *
 * Where User is:
 *   { _id: string, fullName?: string, name?: string, email?: string, username?: string, profilePicture?: string, avatar?: string }
 */
export const userService = {
  async getUsers() {
    const response = await api.get('/user');
    if (Array.isArray(response.data)) {
      return response.data?.data;
    }
    if (Array.isArray(response.data?.data?.users)) {
      return response?.data?.data.users;
    }
    return [];
  },

  async getUserById(userId) {
    const response = await api.get(`/user/${userId}`);
    return response.data?.data?.user ?? response.data?.data;
  },
};
