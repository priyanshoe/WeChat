import api from './api.js';

export const userService = {
  async getUsers() {
    const response = await api.get('/users');
    return Array.isArray(response.data?.users) ? response.data.users : [];
  },

  async getUserById(userId) {
    const response = await api.get(`/users/${userId}`);
    return response.data?.user ?? null;
  },

  async updateProfile({ fullName, profilePicture }) {
    const response = await api.patch('/users/me', {
      fullName,
      profilePicture,
    });
    return response.data?.user;
  },
};
