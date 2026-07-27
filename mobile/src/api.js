import Constants from "expo-constants";
import { Platform } from "react-native";

function defaultApiUrl() {
  if (Platform.OS === "android") return "http://10.0.2.2:5050/api";
  return Constants.expoConfig?.extra?.apiUrl || "http://localhost:5050/api";
}

export const API_URL = (process.env.EXPO_PUBLIC_API_URL || defaultApiUrl()).replace(/\/$/, "");

export async function api(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });
  const contentType = response.headers.get("content-type") || "";
  const body = contentType.includes("application/json") ? await response.json() : await response.text();
  if (!response.ok) {
    const error = new Error(body?.error || `Request failed (${response.status})`);
    error.status = response.status;
    error.payload = body;
    throw error;
  }
  return body;
}

export function assetUrl(path) {
  if (!path || /^https?:\/\//.test(path)) return path;
  return `${API_URL.replace(/\/api$/, "")}${path}`;
}

export function downloadUrl(path) {
  return `${API_URL}${path}`;
}

export function requestOptions(method, body, extraHeaders = {}) {
  return {
    method,
    headers: extraHeaders,
    body: body === undefined ? undefined : JSON.stringify(body)
  };
}
