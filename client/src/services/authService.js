import axiosClient from '../api/axiosClient';

const authService = {
  register: (data) => axiosClient.post('/auth/register', data).then((res) => res.data),
  login: (data) => axiosClient.post('/auth/login', data).then((res) => res.data),
  getMe: () => axiosClient.get('/auth/me').then((res) => res.data),
  updateProfile: (data) => axiosClient.put('/auth/profile', data).then((res) => res.data),
  changePassword: (data) => axiosClient.put('/auth/password', data).then((res) => res.data),
};

export default authService;
