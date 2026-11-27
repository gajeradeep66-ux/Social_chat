import axios from 'axios';

const envBackendUrl = (import.meta.env.VITE_BACKEND_URL || '').trim().replace(/\/+$/, '');

export const axiosInstance = axios.create({
    baseURL: envBackendUrl
        ? `${envBackendUrl}/api`
        : (import.meta.env.MODE === 'development'
            ? 'http://localhost:9056/api'
            : '/api'),
    withCredentials: true,
});

axiosInstance.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);