import axiosClient from '../api/axiosClient';

const stockService = {
  stockIn: (data) => axiosClient.post('/stock/in', data).then((res) => res.data),
  stockOut: (data) => axiosClient.post('/stock/out', data).then((res) => res.data),
  getTransactions: (params) => axiosClient.get('/stock/transactions', { params }).then((res) => res.data),
};

export default stockService;
