import axiosClient from '../api/axiosClient';

const settingsService = {
  get: () => axiosClient.get('/settings').then((res) => res.data.data),
  update: (data) => axiosClient.put('/settings', data).then((res) => res.data),
};

export default settingsService;
