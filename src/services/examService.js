import apiClient from "./apiClient";
import { API_ENDPOINTS } from "../constants/apiEndpoints";
import { preScreeningService } from "./preScreeningService";

export const examService = {
  // Exams
  async getExams(params = {}) {
    const response = await apiClient.get(API_ENDPOINTS.EXAMS.BASE, { params });
    return response.data;
  },

  async getExamById(id) {
    const response = await apiClient.get(API_ENDPOINTS.EXAMS.BY_ID(id));
    return response.data;
  },

  async createExam(examData) {
    const response = await apiClient.post(API_ENDPOINTS.EXAMS.BASE, examData);
    return response.data;
  },

  async updateExam(id, examData) {
    const response = await apiClient.put(API_ENDPOINTS.EXAMS.BY_ID(id), examData);
    return response.data;
  },

  async patchExam(id, examData) {
    const response = await apiClient.patch(API_ENDPOINTS.EXAMS.BY_ID(id), examData);
    return response.data;
  },

  async deleteExam(id) {
    const response = await apiClient.delete(API_ENDPOINTS.EXAMS.BY_ID(id));
    return response.data;
  },

  async submitExam(id, answers) {
    const response = await apiClient.post(API_ENDPOINTS.EXAMS.SUBMIT(id), answers);
    return response.data;
  },

  // Questions
  async getQuestions(params = {}) {
    const response = await apiClient.get(API_ENDPOINTS.QUESTIONS.BASE, { params });
    return response.data;
  },

  async getQuestionById(id) {
    const response = await apiClient.get(API_ENDPOINTS.QUESTIONS.BY_ID(id));
    return response.data;
  },

  async createQuestion(questionData) {
    const response = await apiClient.post(API_ENDPOINTS.QUESTIONS.BASE, questionData);
    return response.data;
  },

  async updateQuestion(id, questionData) {
    const response = await apiClient.put(API_ENDPOINTS.QUESTIONS.BY_ID(id), questionData);
    return response.data;
  },

  async patchQuestion(id, questionData) {
    const response = await apiClient.patch(API_ENDPOINTS.QUESTIONS.BY_ID(id), questionData);
    return response.data;
  },

  async deleteQuestion(id) {
    const response = await apiClient.delete(API_ENDPOINTS.QUESTIONS.BY_ID(id));
    return response.data;
  },
};

const isUUID = (str) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(str || ""));

/**
 * Authoritative Backend Exam Context Loader:
 * Fetches applications, pre-screening schedules, and exam attempt records directly from the live API.
 * Accurately derives whether an exam is Scheduled (new attempt/reschedule), Completed/Passed, or Failed,
 * preventing stale local storage from permanently locking exam access.
 */
export const fetchAuthoritativeExamContext = async () => {
  try {
    const parseList = (res) => {
      const d = res?.data;
      if (!d) return [];
      if (Array.isArray(d)) return d;
      if (Array.isArray(d.results)) return d.results;
      return [];
    };

    const [appsRes, schedulesRes, examsRes, coursesRes, configsRes] = await Promise.all([
      apiClient.get(API_ENDPOINTS.APPLICATIONS.BASE).catch(() => null),
      apiClient.get(API_ENDPOINTS.PRE_SCREENINGS.BASE).catch(() => null),
      apiClient.get(API_ENDPOINTS.EXAMS.BASE).catch(() => null),
      apiClient.get(API_ENDPOINTS.COURSES.BASE).catch(() => null),
      apiClient.get(API_ENDPOINTS.EXAMS.CONFIG).catch(() => null),
    ]);

    const apps = parseList(appsRes);
    const schedules = parseList(schedulesRes);
    const exams = parseList(examsRes);
    const courses = parseList(coursesRes);
    const configs = parseList(configsRes);

    const coursesMap = {};
    courses.forEach((c) => {
      if (c?.id) coursesMap[c.id] = c;
    });

    // Sort applications newest first
    apps.sort((x, y) => new Date(y.created_at || y.applied_at || 0) - new Date(x.created_at || x.applied_at || 0));

    // Resolve primary active application
    const activeApp = apps[0] || null;

    if (!activeApp) {
      return {
        hasApplication: false,
        activeApp: null,
        course: null,
        schedules: [],
        latestSchedule: null,
        examAttempts: [],
        latestExam: null,
        isNewScheduleActive: false,
        isExamAvailable: false,
        isQualified: false,
        isFailed: false,
        examConfig: { number_of_questions: 30, duration_minutes: 30, pass_percentage: 40.0 },
      };
    }

    const courseId = activeApp.course?.id || (typeof activeApp.course === "string" ? activeApp.course : activeApp.course_id);
    const courseObj = coursesMap[courseId] || activeApp.course || null;
    const courseName = courseObj?.name || courseObj?.title || activeApp.course_name || activeApp.course_display || "Screening Track";

    // Filter schedules linked to this application, sorted newest first
    const appSchedules = schedules.filter((s) => s.application === activeApp.id || s.application?.id === activeApp.id);
    appSchedules.sort((a, b) => new Date(b.scheduled_at || b.updated_at || b.created_at || 0) - new Date(a.scheduled_at || a.updated_at || a.created_at || 0));
    const latestSchedule = appSchedules[0] || null;

    // Filter exams linked to this application, sorted newest first
    const appExams = exams.filter((e) => e.application === activeApp.id || e.application?.id === activeApp.id);
    appExams.sort((a, b) => new Date(b.submitted_at || b.created_at || 0) - new Date(a.submitted_at || a.created_at || 0));
    const latestExam = appExams[0] || null;

    // Match Config
    const matchedCfg =
      configs.find((c) => c.domain && courseName.toLowerCase().includes(c.domain.toLowerCase())) ||
      configs.find((c) => c.domain && c.domain.toUpperCase() === "DEFAULT") ||
      configs[0];

    const examConfig = {
      number_of_questions: matchedCfg?.number_of_questions || 30,
      duration_minutes: matchedCfg?.duration_minutes || 30,
      pass_percentage: Number(matchedCfg?.pass_percentage) || 40.0,
    };

    // Determine if candidate has already submitted an exam attempt
    const isExamAttemptEvaluated = Boolean(
      latestExam && (
        latestExam.status === "EVALUATED" ||
        latestExam.status === "SUBMITTED" ||
        latestExam.submitted_at ||
        latestExam.marks_obtained != null ||
        latestExam.percentage != null
      )
    );

    // Check if a genuinely NEW or RESCHEDULED schedule was granted AFTER the last submitted exam
    let isNewScheduleActive = false;
    if (latestSchedule) {
      const schedStatus = (latestSchedule.status || "").toUpperCase();
      const isSchedStatusActive = schedStatus === "SCHEDULED" || schedStatus === "RESCHEDULED";

      if (isSchedStatusActive) {
        if (!isExamAttemptEvaluated) {
          // Never submitted an exam yet: this schedule is active for first attempt
          isNewScheduleActive = true;
        } else {
          // Candidate previously completed an exam: check if this schedule was created/updated AFTER the last submission
          const lastSubmitTime = new Date(latestExam.submitted_at || latestExam.created_at || 0).getTime();
          const schedTime = new Date(latestSchedule.scheduled_at || latestSchedule.updated_at || latestSchedule.created_at || 0).getTime();
          // If schedule timestamp is newer than the last submission by more than 1 minute, admin explicitly rescheduled a new attempt
          if (schedTime > lastSubmitTime + 60000) {
            isNewScheduleActive = true;
          }
        }
      }
    }

    const appStatusUpper = (activeApp.status || "").toUpperCase();
    const isSchedulePassed = (latestSchedule?.status || "").toUpperCase() === "PASSED";
    const isScheduleFailed = (latestSchedule?.status || "").toUpperCase() === "FAILED";

    const isExamScoreQualified = (
      latestExam?.qualified === true ||
      (latestExam?.percentage != null && Number(latestExam.percentage) >= examConfig.pass_percentage) ||
      (activeApp.qualification_score != null && Number(activeApp.qualification_score) >= examConfig.pass_percentage)
    );
    const isAppQualified = activeApp.qualified === true || appStatusUpper === "QUALIFIED" || appStatusUpper === "COHORT_ASSIGNED";

    const isQualified = !isNewScheduleActive && (isSchedulePassed || isExamScoreQualified || isAppQualified);
    const isFailed = !isNewScheduleActive && !isQualified && (isScheduleFailed || appStatusUpper === "REJECTED" || (latestExam && latestExam.qualified === false));

    const isCompleted = isExamAttemptEvaluated && !isNewScheduleActive;
    const isExamAvailable = isNewScheduleActive || (!isCompleted && !isQualified && !isFailed && (appStatusUpper === "APPLIED" || appStatusUpper === "EXAM_PENDING"));

    return {
      hasApplication: true,
      activeApp,
      courseId,
      courseName,
      courseObj,
      schedules: appSchedules,
      latestSchedule,
      examAttempts: appExams,
      latestExam,
      isNewScheduleActive,
      isCompleted,
      isExamAvailable,
      isQualified,
      isFailed,
      examConfig,
    };
  } catch (err) {
    console.error("Failed to fetch authoritative exam context from backend:", err);
    return null;
  }
};

/**
 * Universal Backend Exam Submission Handler:
 * Evaluates candidate scores, updates/creates the Exam record, updates PreScreening Schedule status,
 * and updates Application status on the live backend database.
 */
export const submitExamEvaluation = async ({
  applicationId,
  scheduleId,
  examId,
  marksObtained,
  totalMarks,
  percentage,
  passPercentage,
  isQualified,
  cheatCount = 0,
  cheatLogs = [],
  answers = {},
  domainName,
  courseId,
}) => {
  try {
    const pctStr = Number(percentage || 0).toFixed(2);
    const marksObtainedStr = Number(marksObtained || 0).toFixed(2);
    const totalMarksStr = Number(totalMarks || 10).toFixed(2);
    const passPctStr = Number(passPercentage || 40).toFixed(2);

    // 1. Resolve Application ID if not valid UUID
    let targetAppId = applicationId;
    if (!isUUID(targetAppId)) {
      const appRes = await apiClient.get(API_ENDPOINTS.APPLICATIONS.BASE).catch(() => null);
      const apps = Array.isArray(appRes?.data) ? appRes.data : (appRes?.data?.results || []);
      const matchedApp = apps.find(
        (a) => (courseId && (a.course === courseId || a.course?.id === courseId)) ||
               (domainName && (a.course_name?.toLowerCase().includes(domainName.toLowerCase()) || a.course?.name?.toLowerCase().includes(domainName.toLowerCase())))
      ) || apps[0];

      if (matchedApp?.id) {
        targetAppId = matchedApp.id;
      } else if (courseId && isUUID(courseId)) {
        const newApp = await apiClient.post(API_ENDPOINTS.APPLICATIONS.BASE, { course: courseId }).catch(() => null);
        if (newApp?.data?.id) targetAppId = newApp.data.id;
      }
    }

    // 2. Submit or update Exam Record in backend (/api/exams/)
    let backendExamId = isUUID(examId) ? examId : null;
    let savedExam = null;

    if (backendExamId) {
      // First try PATCH /api/exams/{id}/
      try {
        const patchRes = await apiClient.patch(API_ENDPOINTS.EXAMS.BY_ID(backendExamId), {
          status: "EVALUATED",
          marks_obtained: marksObtainedStr,
          total_marks: totalMarksStr,
          percentage: pctStr,
          qualified: isQualified,
          submitted_at: new Date().toISOString(),
        });
        savedExam = patchRes?.data;
      } catch (patchErr) {
        // Fallback to submit endpoint
        try {
          const subRes = await apiClient.post(API_ENDPOINTS.EXAMS.SUBMIT(backendExamId), {
            application: targetAppId,
            status: "EVALUATED",
            marks_obtained: marksObtainedStr,
            total_marks: totalMarksStr,
            percentage: pctStr,
            qualified: isQualified,
            submitted_at: new Date().toISOString(),
          });
          savedExam = subRes?.data;
        } catch (subErr) {
          console.warn("[Exam Submit] Submit/Patch failed on exam ID:", subErr);
        }
      }
    }

    if (!savedExam && targetAppId && isUUID(targetAppId)) {
      const createRes = await apiClient.post(API_ENDPOINTS.EXAMS.BASE, {
        application: targetAppId,
        level: "MIXED",
        duration_minutes: 30,
        pass_percentage: passPctStr,
        status: "EVALUATED",
        started_at: new Date().toISOString(),
        submitted_at: new Date().toISOString(),
        marks_obtained: marksObtainedStr,
        total_marks: totalMarksStr,
        percentage: pctStr,
        qualified: isQualified,
      }).catch((err) => {
        console.warn("[Exam Submit] POST /api/exams/ failed:", err?.response?.data || err);
        return null;
      });
      savedExam = createRes?.data;
      if (savedExam?.id) backendExamId = savedExam.id;
    }

    // 3. Update PreScreening Schedule Status in backend (/api/pre-screenings/{id}/ or /update-status/)
    const schedStatus = isQualified ? "PASSED" : "FAILED";
    if (scheduleId && isUUID(scheduleId)) {
      try {
        await preScreeningService.updateScheduleStatus(scheduleId, schedStatus, targetAppId);
        console.log(`[Exam Submit] Updated PreScreening Schedule ${scheduleId} -> Status: ${schedStatus}`);
      } catch (schedErr) {
        console.warn("[Exam Submit] PreScreening update error:", schedErr);
      }
    } else if (targetAppId) {
      // Find active schedule for application and update it
      try {
        const schedRes = await apiClient.get(`${API_ENDPOINTS.PRE_SCREENINGS.BASE}?application=${targetAppId}`).catch(() => null);
        const schedList = Array.isArray(schedRes?.data) ? schedRes.data : (schedRes?.data?.results || []);
        if (schedList.length > 0) {
          const latestSched = schedList[0];
          await preScreeningService.updateScheduleStatus(latestSched.id, schedStatus, targetAppId);
          console.log(`[Exam Submit] Auto-Updated PreScreening Schedule ${latestSched.id} -> Status: ${schedStatus}`);
        }
      } catch (e) {
        console.warn("Could not auto-update schedule status:", e);
      }
    }

    // 4. Update Application Status in backend (/api/applications/{id}/)
    if (targetAppId && isUUID(targetAppId)) {
      const appStatus = isQualified ? "QUALIFIED" : "REJECTED";
      try {
        await apiClient.patch(API_ENDPOINTS.APPLICATIONS.BY_ID(targetAppId), {
          status: appStatus,
          qualified: isQualified,
          qualification_score: pctStr,
          final_score: pctStr,
        });
        console.log(`[Exam Submit] Updated Application ${targetAppId} -> Status: ${appStatus}, Score: ${pctStr}%`);
      } catch (appErr) {
        console.warn("[Exam Submit] Application patch error:", appErr);
      }
    }

    // 5. Fetch verified backend exam record if possible
    if (backendExamId) {
      const getRes = await apiClient.get(API_ENDPOINTS.EXAMS.BY_ID(backendExamId)).catch(() => null);
      if (getRes?.data) savedExam = getRes.data;
    }

    return {
      success: true,
      exam: savedExam || {
        id: backendExamId || `SESSION-${Date.now()}`,
        application: targetAppId,
        marks_obtained: marksObtainedStr,
        total_marks: totalMarksStr,
        percentage: pctStr,
        qualified: isQualified,
        status: "EVALUATED",
        domain: domainName,
      },
    };
  } catch (err) {
    console.error("Exception during backend exam evaluation submit:", err);
    return { success: false, error: err.message };
  }
};

/**
 * Universal Auto-Sync Helper for backward compatibility
 */
export const syncExamResultToBackend = async (resultData) => {
  if (!resultData) return null;
  return submitExamEvaluation({
    applicationId: resultData.application_id || resultData.application,
    scheduleId: resultData.schedule_id || resultData.scheduleId,
    examId: resultData.id,
    marksObtained: resultData.marks_obtained,
    totalMarks: resultData.total_marks,
    percentage: resultData.percentage,
    passPercentage: resultData.pass_percentage,
    isQualified: resultData.qualified,
    cheatCount: resultData.cheat_count || 0,
    cheatLogs: resultData.cheat_logs || [],
    domainName: resultData.domain || resultData.course_name,
    courseId: resultData.course_id,
  });
};


