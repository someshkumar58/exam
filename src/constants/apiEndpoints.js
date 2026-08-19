export const API_ENDPOINTS = {
  // Auth
  AUTH: {
    TOKEN: "/api/auth/token/",
    REFRESH: "/api/auth/token/refresh/",
    LINKEDIN_CONNECT: "/api/auth/linkedin/connect/",
    LINKEDIN_CALLBACK: "/api/auth/linkedin/callback/",
    LINKEDIN_DISCONNECT: "/api/auth/linkedin/disconnect/",
    GITHUB_CONNECT: "/api/auth/github/connect/",
    GITHUB_CALLBACK: "/api/auth/github/callback/",
    GITHUB_DISCONNECT: "/api/auth/github/disconnect/",
    SEND_OTP: "/api/auth/send-verification-otp/",
    VERIFY_OTP: "/api/auth/verify-email-otp/",
  },

  // Users
  USERS: {
    BASE: "/api/users/",
    BY_ID: (id) => `/api/users/${id}/`,
    ME: "/api/users/me/",
    FORGOT_PASSWORD_REQUEST: "/api/users/forgot_password_request/",
    FORGOT_PASSWORD_CONFIRM: "/api/users/forgot_password_confirm/",
    RESET_PASSWORD: "/api/users/forgot_password_request/",
  },

  // Students / Student Profiles
  STUDENTS: {
    BASE: "/api/students/",
    BY_ID: (id) => `/api/students/${id}/`,
    STATISTICS: "/api/students/statistics/",
  },

  // Courses
  COURSES: {
    BASE: "/api/courses/",
    BY_ID: (id) => `/api/courses/${id}/`,
  },

  // Applications
  APPLICATIONS: {
    BASE: "/api/applications/",
    BY_ID: (id) => `/api/applications/${id}/`,
    COURSE_SELECTION: "/api/applications/course-selection/",
    ASSIGN_COHORT: (id) => `/api/applications/${id}/assign-cohort/`,
    CHECK_COMPLETION: (id) => `/api/applications/${id}/check-completion/`,
    JOURNEY: (id) => `/api/applications/${id}/journey/`,
    SUSPEND: (id) => `/api/applications/${id}/suspend/`,
    UNSUSPEND: (id) => `/api/applications/${id}/unsuspend/`,
    DISCONTINUE: (id) => `/api/applications/${id}/discontinue/`,
    TRANSFER_COHORT: (id) => `/api/applications/${id}/transfer-cohort/`,
  },

  // Cohorts
  COHORTS: {
    BASE: "/api/cohorts/",
    BY_ID: (id) => `/api/cohorts/${id}/`,
    ASSIGN_VOLUNTEER: (id) => `/api/cohorts/${id}/assign_volunteer/`,
    REASSIGN_VOLUNTEER: (id) => `/api/cohorts/${id}/reassign_volunteer/`,
    REVOKE_VOLUNTEER: (id) => `/api/cohorts/${id}/revoke_volunteer/`,
    GRANT_ALL_ACCESS: "/api/cohorts/grant_all_cohorts_access/",
    REVOKE_ALL_ACCESS: "/api/cohorts/revoke_all_cohorts_access/",
  },

  // Exams & Tests
  EXAMS: {
    BASE: "/api/exams/",
    BY_ID: (id) => `/api/exams/${id}/`,
    SUBMIT: (id) => `/api/exams/${id}/submit/`,
    EXTERNAL_LAUNCH: "/api/exams/external-launch/",
    EXTERNAL_RESULT: "/api/exams/external-result/",
    EXTERNAL_SESSION: "/api/exams/external-session/",
    ACTIVE: "/api/exams/",
    START: "/api/exams/",
    SYNC: (id) => `/api/exams/${id}/`,
    CONFIG: "/api/exams/",
    REPORTS: "/api/exams/",
    EXPORT_CSV: "/api/exams/",
  },
  MODULE_TESTS: {
    BASE: "/api/module-tests/",
    BY_ID: (id) => `/api/module-tests/${id}/`,
    SUBMISSIONS: "/api/module-test-submissions/",
    SUBMISSION_BY_ID: (id) => `/api/module-test-submissions/${id}/`,
  },

  // Legacy Questions fallback
  QUESTIONS: {
    BASE: "/api/exams/",
    BY_ID: (id) => `/api/exams/${id}/`,
  },

  // Assignments & Submissions
  ASSIGNMENTS: {
    BASE: "/api/assignments/",
    BY_ID: (id) => `/api/assignments/${id}/`,
  },
  SUBMISSIONS: {
    BASE: "/api/submissions/",
    BY_ID: (id) => `/api/submissions/${id}/`,
  },

  // Attendance
  ATTENDANCE: {
    BASE: "/api/attendance/",
    BY_ID: (id) => `/api/attendance/${id}/`,
    ADD_ATTENDEES: (id) => `/api/attendance/${id}/add-attendees/`,
    OFFICIAL_ATTENDANCE: (id) => `/api/attendance/${id}/official-attendance/`,
    OFFICIAL_ATTENDANCE_DOWNLOAD: (id) => `/api/attendance/${id}/official-attendance/download/`,
    ADMIN_QUERIES: "/api/attendance/admin_queries/",
    ADMIN_UPDATE_QUERY: "/api/attendance/admin_update_query/",
    CHAT_HISTORY: "/api/attendance/chat_history/",
    EXPORT_EXCEL: "/api/attendance/export_excel/",
    GENERATE_LST: "/api/attendance/generate-lst/",
    GET_LST_AUTOMATION: "/api/attendance/get-lst-automation/",
    RESOLVE_WARNING: "/api/attendance/resolve_warning/",
    TOGGLE_LST_AUTOMATION: "/api/attendance/toggle-lst-automation/",
    WARNINGS: "/api/attendance/warnings/",
  },

  // Training & Sessions
  TRAININGS: {
    BASE: "/api/trainings/",
    BY_ID: (id) => `/api/trainings/${id}/`,
  },
  TRAINING_SESSIONS: {
    BASE: "/api/training-sessions/",
    BY_ID: (id) => `/api/training-sessions/${id}/`,
  },
  TRAINING_ATTENDANCE: {
    BASE: "/api/training-attendances/",
    BY_ID: (id) => `/api/training-attendances/${id}/`,
  },

  // Certificates
  CERTIFICATES: {
    BASE: "/api/certificates/",
    BY_ID: (id) => `/api/certificates/${id}/`,
    VERIFY: "/api/certificates/verify/",
  },

  // Companies
  COMPANIES: {
    BASE: "/api/companies/",
    BY_ID: (id) => `/api/companies/${id}/`,
    SHORTLIST_STUDENT: (id) => `/api/companies/${id}/shortlist_student/`,
  },

  // Volunteers & Mentors
  VOLUNTEERS: {
    PROFILES: "/api/volunteers/profiles/",
    PROFILE_BY_ID: (id) => `/api/volunteers/profiles/${id}/`,
    MENTOR_PROFILES: "/api/volunteers/mentor-profiles/",
    MENTOR_PROFILE_BY_ID: (id) => `/api/volunteers/mentor-profiles/${id}/`,
    TASKS: "/api/volunteers/tasks/",
    TASK_BY_ID: (id) => `/api/volunteers/tasks/${id}/`,
    HELP_REQUESTS: "/api/volunteers/help-requests/",
    HELP_REQUEST_BY_ID: (id) => `/api/volunteers/help-requests/${id}/`,
    OFFER_HELP: (id) => `/api/volunteers/help-requests/${id}/offer_help/`,
  },
  MENTORS: {
    BASE: "/api/volunteers/mentor-profiles/",
    BY_ID: (id) => `/api/volunteers/mentor-profiles/${id}/`,
  },

  // Announcements
  ANNOUNCEMENTS: {
    BASE: "/api/announcements/",
    BY_ID: (id) => `/api/announcements/${id}/`,
  },

  // Notifications
  NOTIFICATIONS: {
    BASE: "/api/notifications/",
    BY_ID: (id) => `/api/notifications/${id}/`,
    MARK_READ: (id) => `/api/notifications/${id}/mark-read/`,
    MARK_ALL_READ: "/api/notifications/mark-all-read/",
  },

  // Jobs
  JOBS: {
    POSTINGS: "/api/job-postings/",
    POSTING_BY_ID: (id) => `/api/job-postings/${id}/`,
    APPLY: (id) => `/api/job-postings/${id}/apply/`,
    REFERENCES: "/api/job-references/",
    REFERENCE_BY_ID: (id) => `/api/job-references/${id}/`,
  },

  // Community
  COMMUNITY_ACTIVITIES: {
    BASE: "/api/community-activities/",
    BY_ID: (id) => `/api/community-activities/${id}/`,
    VERIFY: (id) => `/api/community-activities/${id}/verify/`,
  },

  // Pre-Screenings
  PRE_SCREENINGS: {
    BASE: "/api/pre-screenings/",
    BY_ID: (id) => `/api/pre-screenings/${id}/`,
    UPDATE_STATUS: (id) => `/api/pre-screenings/${id}/update-status/`,
    INTERVIEWS: "/api/pre-screening-interviews/",
    INTERVIEW_BY_ID: (id) => `/api/pre-screening-interviews/${id}/`,
    INTERVIEW_UPDATE_STATUS: (id) => `/api/pre-screening-interviews/${id}/update-status/`,
  },

  // General & System
  FAQS: {
    BASE: "/api/faqs/",
    BY_ID: (id) => `/api/faqs/${id}/`,
  },
  FEEDBACK: {
    BASE: "/api/feedback/",
    BY_ID: (id) => `/api/feedback/${id}/`,
  },
  REQUESTS: {
    BASE: "/api/requests/",
    BY_ID: (id) => `/api/requests/${id}/`,
  },
  SYSTEM_INFO: {
    BASE: "/api/system-information/",
    BY_KEY: (key) => `/api/system-information/${key}/`,
  },

  // Trustee Operations
  TRUSTEE: {
    TODAY_SESSIONS: "/api/training-sessions/",
    RECENT_SESSIONS: "/api/training-sessions/",
    JOIN_SESSION: (id) => `/api/training-sessions/${id}/`,
    END_SESSION: (id) => `/api/training-sessions/${id}/`,
    CREATE_SESSION: "/api/training-sessions/",
    WHITELIST_GUEST: (id) => `/api/attendance/${id}/add-attendees/`,
    LOW_ATTENDANCE_ALERTS: "/api/attendance/warnings/",
    ATTENDANCE_HIERARCHY: "/api/attendance/",
    DOWNLOAD_CSV: (id) => `/api/attendance/${id}/official-attendance/download/`,
    STREAMS: "/api/courses/",
    STUDENTS: "/api/students/",
    REMOVE_STUDENT: (id) => `/api/students/${id}/`,

    ANNOUNCEMENTS: "/api/announcements/",
    ANNOUNCEMENT_BY_ID: (id) => `/api/announcements/${id}/`,
    ACHIEVEMENTS: "/api/announcements/",
    ACHIEVEMENT_BY_ID: (id) => `/api/announcements/${id}/`,
    UPDATES: "/api/announcements/",
    UPDATE_BY_ID: (id) => `/api/announcements/${id}/`,
  },
};
