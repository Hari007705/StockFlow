import axiosClient from '../api/axiosClient';

const purchaseService = {
  getAll: (params) => axiosClient.get('/purchases', { params }).then((res) => res.data),
  getById: (id) => axiosClient.get(`/purchases/${id}`).then((res) => res.data.data),
  create: (data) => axiosClient.post('/purchases', data).then((res) => res.data),
  receive: (id) => axiosClient.patch(`/purchases/${id}/receive`).then((res) => res.data),
  cancel: (id) => axiosClient.patch(`/purchases/${id}/cancel`).then((res) => res.data),
};

export default purchaseService;
