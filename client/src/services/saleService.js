import axiosClient from '../api/axiosClient';

const saleService = {
  getAll: (params) => axiosClient.get('/sales', { params }).then((res) => res.data),
  getById: (id) => axiosClient.get(`/sales/${id}`).then((res) => res.data.data),
  create: (data) => axiosClient.post('/sales', data).then((res) => res.data),
  cancel: (id) => axiosClient.patch(`/sales/${id}/cancel`).then((res) => res.data),
};

export default saleService;
