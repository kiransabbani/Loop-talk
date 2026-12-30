import axios from 'axios';

const defaultApiBaseUrl = import.meta.env.PROD
  ? 'https://loop-talk-1.onrender.com/api'
  : '/api';
const apiBaseUrl = (import.meta.env.VITE_API_URL || defaultApiBaseUrl).replace(/\/+$/, '');
export const apiOrigin = new URL(apiBaseUrl, window.location.origin).origin;
const api = axios.create({ baseURL: apiBaseUrl, withCredentials: true });

export function errorMessage(error) {
  return error.response?.data?.message || error.message || 'Something went wrong.';
}

export function fileUrl(file) {
  const id = typeof file === 'string' ? file : file?._id || file?.id;
  return id ? `${apiBaseUrl}/files/${encodeURIComponent(id)}` : '';
}

export default api;
