import axios, { type AxiosInstance, type AxiosRequestConfig } from "axios";
import { API_BASE } from "../env";
import { useAuthStore } from "../stores/auth";


export const api: AxiosInstance = axios.create({
  baseURL: API_BASE,
  headers: { "Content-Type": "application/json" },
  // Don't throw on 4xx — let consumers handle 401/422/etc explicitly.
  validateStatus: (status) => status >= 200 && status < 500,
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.set("Authorization", `Bearer ${token}`);
  }
  return config;
});

/** Tiny convenience wrappers — keeps callsites short. */
export const apiGet = <T>(path: string, config?: AxiosRequestConfig) =>
  api.get<T>(path, config);
export const apiPost = <T>(path: string, body?: unknown, config?: AxiosRequestConfig) =>
  api.post<T>(path, body, config);
export const apiPatch = <T>(path: string, body?: unknown, config?: AxiosRequestConfig) =>
  api.patch<T>(path, body, config);
export const apiDelete = <T>(path: string, config?: AxiosRequestConfig) =>
  api.delete<T>(path, config);
