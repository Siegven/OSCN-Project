import axios from 'axios';
import { getIdToken } from 'firebase/auth';
import { auth } from './firebase';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000',
});

api.interceptors.request.use(async (config) => {
  const user = auth.currentUser;
  if (user) {
    const token = await getIdToken(user);
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const uploadFile = (file, onUploadProgress) => {
  const formData = new FormData();
  formData.append('file', file);

  return api.post('/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    onUploadProgress,
  });
};

export const fetchFiles = () => api.get('/files');
export const fetchMyFiles = () => api.get('/my-files');
export const fetchDownloads = () => api.get('/activity');
export const fetchDownloadLink = (fileId) => api.get(`/download/${fileId}`);

export default api;
