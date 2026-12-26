import axios from 'axios';

const api = axios.create({ baseURL: '/api', withCredentials: true });

export function errorMessage(error) {
  return error.response?.data?.message || error.message || 'Something went wrong.';
}

export function fileUrl(file) {
  const id = typeof file === 'string' ? file : file?._id || file?.id;
  return id ? `/api/files/${id}` : '';
}

export default api;
