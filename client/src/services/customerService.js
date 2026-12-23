import axiosClient from '../api/axiosClient';

const customerService = {
  getAll: (params) => axiosClient.get('/customers', { params }).then((res) => res.data),
  getOptions: () => axiosClient.get('/customers/all').then((res) => res.data.data),
  getById: (id) => axiosClient.get(`/customers/${id}`).then((res) => res.data),
  create: (data) => axiosClient.post('/customers', data).then((res) => res.data),
  update: (id, data) => axiosClient.put(`/customers/${id}`, data).then((res) => res.data),
  remove: (id) => axiosClient.delete(`/customers/${id}`).then((res) => res.data),
};

export default customerService;
