import axiosClient from '../api/axiosClient';

const supplierService = {
  getAll: (params) => axiosClient.get('/suppliers', { params }).then((res) => res.data),
  getOptions: () => axiosClient.get('/suppliers/all').then((res) => res.data.data),
  create: (data) => axiosClient.post('/suppliers', data).then((res) => res.data),
  update: (id, data) => axiosClient.put(`/suppliers/${id}`, data).then((res) => res.data),
  remove: (id) => axiosClient.delete(`/suppliers/${id}`).then((res) => res.data),
};

export default supplierService;
