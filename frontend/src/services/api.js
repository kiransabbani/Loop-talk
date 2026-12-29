import axios from 'axios';

const apiBaseUrl = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
const api = axios.create({ baseURL: apiBaseUrl, withCredentials: true });

export function errorMessage(error) {
  return error.response?.data?.message || error.message || 'Something went wrong.';
}

export function fileUrl(file) {
  const id = typeof file === 'string' ? file : file?._id || file?.id;
  return id ? `${apiBaseUrl}/files/${encodeURIComponent(id)}` : '';
}

export default api;
