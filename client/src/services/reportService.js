import axiosClient from '../api/axiosClient';

const reportService = {
  getSalesReport: (params) => axiosClient.get('/reports/sales', { params }).then((res) => res.data.data),
};

export default reportService;
