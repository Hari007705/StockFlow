import axiosClient from '../api/axiosClient';

const dashboardService = {
  getStats: (days) => axiosClient.get('/dashboard/stats', { params: { days } }).then((res) => res.data.data),
};

export default dashboardService;
