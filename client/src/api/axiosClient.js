import axios from 'axios';

export const TOKEN_KEY = 'stockflow_token';

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach the JWT to every request.
axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the token is invalid/expired, log the user out everywhere.
axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthCall = error.config?.url?.startsWith('/auth/login') || error.config?.url?.startsWith('/auth/register');
    if (error.response?.status === 401 && !isAuthCall) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event('auth:logout'));
    }
    return Promise.reject(error);
  }
);

// Converts any axios error into a readable message + field errors.
export const getErrorMessage = (error) =>
  error.response?.data?.message ||
  (error.code === 'ECONNABORTED' ? 'Request timed out' : null) ||
  (!error.response ? 'Cannot reach the server. Is the backend running?' : 'Something went wrong');

export const getFieldErrors = (error) => error.response?.data?.errors || {};

export default axiosClient;
