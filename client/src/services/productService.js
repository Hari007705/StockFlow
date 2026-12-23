import axiosClient from '../api/axiosClient';

const productService = {
  getAll: (params) => axiosClient.get('/products', { params }).then((res) => res.data),
  getById: (id) => axiosClient.get(`/products/${id}`).then((res) => res.data),
  getCategories: () => axiosClient.get('/products/categories').then((res) => res.data.data),
  getOptions: () => axiosClient.get('/products/options').then((res) => res.data.data),
  create: (data) => axiosClient.post('/products', data).then((res) => res.data),
  update: (id, data) => axiosClient.put(`/products/${id}`, data).then((res) => res.data),
  remove: (id) => axiosClient.delete(`/products/${id}`).then((res) => res.data),
  uploadImage: (id, file) => {
    const formData = new FormData();
    formData.append('image', file);
    return axiosClient
      .post(`/products/${id}/image`, formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((res) => res.data);
  },
  removeImage: (id) => axiosClient.delete(`/products/${id}/image`).then((res) => res.data),
};

export default productService;
