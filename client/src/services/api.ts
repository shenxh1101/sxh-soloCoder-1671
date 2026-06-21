import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import { message } from 'antd';
import { useAuthStore } from '../store/authStore';
import { ApiResponse } from '../types';

const api: AxiosInstance = axios.create({
  baseURL: '/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => {
    const data = response.data as ApiResponse;
    if (data.success) {
      return data.data;
    } else {
      message.error(data.error || data.message || '请求失败');
      return Promise.reject(new Error(data.error || data.message || '请求失败'));
    }
  },
  (error) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().logout();
      message.error('登录已过期，请重新登录');
      window.location.href = '/login';
    } else {
      message.error(error.response?.data?.error || error.message || '网络错误');
    }
    return Promise.reject(error);
  }
);

export const request = <T = any>(config: AxiosRequestConfig): Promise<T> => {
  return api.request<ApiResponse<T>, T>(config);
};

export const get = <T = any>(url: string, params?: any): Promise<T> => {
  return request<T>({ method: 'GET', url, params });
};

export const post = <T = any>(url: string, data?: any): Promise<T> => {
  return request<T>({ method: 'POST', url, data });
};

export const put = <T = any>(url: string, data?: any): Promise<T> => {
  return request<T>({ method: 'PUT', url, data });
};

export const del = <T = any>(url: string): Promise<T> => {
  return request<T>({ method: 'DELETE', url });
};

export const download = (url: string, filename: string, params?: any) => {
  const token = useAuthStore.getState().token;
  const queryString = params 
    ? '?' + new URLSearchParams(params).toString() 
    : '';
  
  const link = document.createElement('a');
  link.href = `/api${url}${queryString}`;
  link.target = '_blank';
  link.download = filename;
  
  if (token) {
    fetch(`/api${url}${queryString}`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    }).then(response => {
      return response.blob();
    }).then(blob => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    });
  } else {
    link.click();
  }
};

export default api;
