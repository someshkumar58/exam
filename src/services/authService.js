import apiClient from "./apiClient";
import { API_ENDPOINTS } from "../constants/apiEndpoints";
import {
  setAccessToken,
  setRefreshToken,
  setUserInfo,
  clearAuthStorage,
  parseJwt,
} from "../utils/tokenStorage";

export const authService = {
  // Login with email/username and password
  async login(identifier, password) {
    const response = await apiClient.post(API_ENDPOINTS.AUTH.TOKEN, {
      email: identifier,
      password,
    });
    const { access, refresh } = response.data;
    if (access) setAccessToken(access);
    if (refresh) setRefreshToken(refresh);

    // Decode token payload for basic info
    const decoded = parseJwt(access);
    if (decoded) {
      setUserInfo(decoded);
    }

    return response.data;
  },

  // Refresh token
  async refreshToken(refresh) {
    const response = await apiClient.post(API_ENDPOINTS.AUTH.REFRESH, {
      refresh,
    });
    if (response.data?.access) {
      setAccessToken(response.data.access);
    }
    return response.data;
  },

  // Send Email OTP for registration / verification
  async sendVerificationOtp(data) {
    const response = await apiClient.post(API_ENDPOINTS.AUTH.SEND_OTP, data);
    return response.data;
  },

  // Verify Email OTP
  async verifyEmailOtp(email, otp) {
    const response = await apiClient.post(API_ENDPOINTS.AUTH.VERIFY_OTP, {
      email,
      otp,
    });
    const { access, refresh } = response.data;
    if (access) setAccessToken(access);
    if (refresh) setRefreshToken(refresh);
    return response.data;
  },

  // LinkedIn OAuth Connect URL
  async getLinkedInConnectUrl() {
    const response = await apiClient.get(API_ENDPOINTS.AUTH.LINKEDIN_CONNECT);
    return response.data;
  },

  // LinkedIn OAuth Callback
  async handleLinkedInCallback(code, state) {
    const response = await apiClient.post(API_ENDPOINTS.AUTH.LINKEDIN_CALLBACK, {
      code,
      state,
    });
    return response.data;
  },

  // Disconnect LinkedIn
  async disconnectLinkedIn() {
    const response = await apiClient.post(API_ENDPOINTS.AUTH.LINKEDIN_DISCONNECT);
    return response.data;
  },

  // GitHub OAuth Connect URL
  async getGitHubConnectUrl() {
    const response = await apiClient.get(API_ENDPOINTS.AUTH.GITHUB_CONNECT);
    return response.data;
  },

  // GitHub OAuth Callback
  async handleGitHubCallback(code, state) {
    const response = await apiClient.post(API_ENDPOINTS.AUTH.GITHUB_CALLBACK, {
      code,
      state,
    });
    return response.data;
  },

  // Disconnect GitHub
  async disconnectGitHub() {
    const response = await apiClient.post(API_ENDPOINTS.AUTH.GITHUB_DISCONNECT);
    return response.data;
  },

  // Forgot password request
  async requestPasswordReset(email) {
    const response = await apiClient.post(API_ENDPOINTS.USERS.FORGOT_PASSWORD_REQUEST, {
      email,
    });
    return response.data;
  },

  // Forgot password confirm
  async confirmPasswordReset(data) {
    const response = await apiClient.post(API_ENDPOINTS.USERS.FORGOT_PASSWORD_CONFIRM, data);
    return response.data;
  },

  // Logout
  logout() {
    clearAuthStorage();
  },
};
