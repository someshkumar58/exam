import apiClient from "./apiClient";
import { API_ENDPOINTS } from "../constants/apiEndpoints";

export const preScreeningService = {
  // Screening Exam Schedules (/api/pre-screenings/)
  async getSchedules(params = {}) {
    const response = await apiClient.get(API_ENDPOINTS.PRE_SCREENINGS.BASE, { params });
    return response.data;
  },

  async getScheduleById(id) {
    const response = await apiClient.get(API_ENDPOINTS.PRE_SCREENINGS.BY_ID(id));
    return response.data;
  },

  async createSchedule(data) {
    const response = await apiClient.post(API_ENDPOINTS.PRE_SCREENINGS.BASE, data);
    return response.data;
  },

  async updateSchedule(id, data) {
    const response = await apiClient.put(API_ENDPOINTS.PRE_SCREENINGS.BY_ID(id), data);
    return response.data;
  },

  async patchSchedule(id, data) {
    const response = await apiClient.patch(API_ENDPOINTS.PRE_SCREENINGS.BY_ID(id), data);
    return response.data;
  },

  async updateScheduleStatus(id, status, applicationId = null) {
    // 1. Try PATCH /api/pre-screenings/{id}/ (PatchedPreScreening allows partial updates)
    try {
      const response = await apiClient.patch(API_ENDPOINTS.PRE_SCREENINGS.BY_ID(id), { status });
      return response.data;
    } catch (patchErr) {
      // 2. Fallback to POST /api/pre-screenings/{id}/update-status/
      try {
        const payload = { status };
        if (applicationId) payload.application = applicationId;
        const response = await apiClient.post(API_ENDPOINTS.PRE_SCREENINGS.UPDATE_STATUS(id), payload);
        return response.data;
      } catch (postErr) {
        console.warn(`[preScreeningService] Could not update schedule ${id} status:`, patchErr, postErr);
        throw postErr;
      }
    }
  },

  // Candidate Interviews (/api/pre-screening-interviews/)
  async getInterviews(params = {}) {
    const response = await apiClient.get(API_ENDPOINTS.PRE_SCREENINGS.INTERVIEWS, { params });
    return response.data;
  },

  async getInterviewById(id) {
    const response = await apiClient.get(API_ENDPOINTS.PRE_SCREENINGS.INTERVIEW_BY_ID(id));
    return response.data;
  },

  async updateInterviewStatus(id, status) {
    try {
      const response = await apiClient.post(API_ENDPOINTS.PRE_SCREENINGS.INTERVIEW_UPDATE_STATUS(id), { status });
      return response.data;
    } catch (err) {
      const fallback = await apiClient.patch(API_ENDPOINTS.PRE_SCREENINGS.INTERVIEW_BY_ID(id), { status });
      return fallback.data;
    }
  },
};

export default preScreeningService;
