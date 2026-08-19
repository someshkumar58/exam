import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { studentService } from "../../services/studentService";
import apiClient from "../../services/apiClient";
import { API_ENDPOINTS } from "../../constants/apiEndpoints";
import { fetchAuthoritativeExamContext } from "../../services/examService";
import styles from "./ExamInstructions.module.css";

function ExamInstructions() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [fetchingData, setFetchingData] = useState(true);
  const [error, setError] = useState(null);

  const [profileComplete, setProfileComplete] = useState(true);
  const [activeApplication, setActiveApplication] = useState(null);
  const [activeCourseTrack, setActiveCourseTrack] = useState(null); // { id, name }
  const [latestSchedule, setLatestSchedule] = useState(null);
  const [latestExam, setLatestExam] = useState(null);
  const [isNewScheduleActive, setIsNewScheduleActive] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [isQualifiedCandidate, setIsQualifiedCandidate] = useState(false);
  const [isDisqualified, setIsDisqualified] = useState(false);
  const [examConfig, setExamConfig] = useState({ number_of_questions: 30, duration_minutes: 30, pass_percentage: 40.00 });

  useEffect(() => {
    let isMounted = true;

    const loadExamContext = async () => {
      try {
        setFetchingData(true);

        // 1. Fetch Profile & Check Completion
        if (user?.email) {
          const profile = await studentService.getProfile(user.email);
          const isComplete = profile ? studentService.isProfileComplete(profile) : true;
          if (isMounted) setProfileComplete(isComplete);
        }

        // 2. Fetch Authoritative Backend Context (Applications, Schedules, Exams)
        const authContext = await fetchAuthoritativeExamContext();

        if (isMounted && authContext) {
          if (authContext.hasApplication && authContext.activeApp) {
            setActiveApplication(authContext.activeApp);
            setActiveCourseTrack({
              id: authContext.courseId,
              name: authContext.courseName,
            });
            setLatestSchedule(authContext.latestSchedule);
            setLatestExam(authContext.latestExam);
            setIsNewScheduleActive(authContext.isNewScheduleActive);
            setIsCompleted(authContext.isCompleted);
            setIsQualifiedCandidate(authContext.isQualified);
            setExamConfig(authContext.examConfig);

            // Check anti-cheating disqualification
            const appCheatCount = authContext.activeApp.cheat_count || authContext.latestExam?.cheat_count || 0;
            const isDisq = !authContext.isQualified && authContext.activeApp.status === "REJECTED" && appCheatCount >= 5;
            setIsDisqualified(isDisq);
          } else {
            setActiveApplication(null);
            setActiveCourseTrack(null);
            setLatestSchedule(null);
            setLatestExam(null);
            setIsNewScheduleActive(false);
            setIsCompleted(false);
            setIsQualifiedCandidate(false);
          }
        }
      } catch (err) {
        console.error("Failed to load authoritative exam context:", err);
      } finally {
        if (isMounted) setFetchingData(false);
      }
    };

    loadExamContext();
    return () => {
      isMounted = false;
    };
  }, [user]);

  const handleStartExam = async () => {
    if (!profileComplete) {
      alert("⚠️ Please complete your profile first before attempting the screening exam.");
      navigate("/student/profile");
      return;
    }

    if (isDisqualified) {
      alert("🚨 You have been disqualified for anti-cheating violations on this exam. Re-attempts are disabled.");
      return;
    }

    if (!activeCourseTrack) {
      alert("⚠️ No active course application found. Please apply for a course track first.");
      navigate("/student/apply-course");
      return;
    }

    setLoading(true);
    setError(null);

    // Request fullscreen mode
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      } else if (document.documentElement.webkitRequestFullscreen) {
        await document.documentElement.webkitRequestFullscreen();
      } else if (document.documentElement.msRequestFullscreen) {
        await document.documentElement.msRequestFullscreen();
      }
    } catch (e) {
      console.warn("Fullscreen permission denied or not supported:", e);
    }

    try {
      // 1. Initialize live Exam record on backend (/api/exams/)
      let backendExam = null;
      if (activeApplication?.id) {
        const createRes = await apiClient.post(API_ENDPOINTS.EXAMS.BASE, {
          application: activeApplication.id,
          level: "MIXED",
          duration_minutes: Number(examConfig.duration_minutes) || 30,
          pass_percentage: Number(examConfig.pass_percentage || 40).toFixed(2),
          status: "IN_PROGRESS",
          started_at: new Date().toISOString(),
          proctor_name: latestSchedule?.interviewer || "SureTrust Proctor",
        }).catch((err) => {
          console.warn("Could not create initial Exam record on backend:", err);
          return null;
        });
        backendExam = createRes?.data;
      }

      const examSession = backendExam || {
        id: `SESSION-${Date.now()}`,
        course_name: activeCourseTrack.name,
        duration_minutes: examConfig.duration_minutes || 30,
        started_at: new Date().toISOString(),
      };

      navigate("/student/exam", {
        state: {
          examSession: {
            ...examSession,
            application_id: activeApplication?.id,
            schedule_id: latestSchedule?.id,
            course_id: activeCourseTrack.id,
            course_name: activeCourseTrack.name,
            domain: activeCourseTrack.name,
            duration_minutes: examConfig.duration_minutes || 30,
            pass_percentage: examConfig.pass_percentage || 40.0,
            started_at: examSession.started_at || new Date().toISOString(),
          },
          selectedCourse: activeCourseTrack.id,
          courseName: activeCourseTrack.name,
          applicationId: activeApplication?.id,
          scheduleId: latestSchedule?.id,
        },
      });
    } catch (err) {
      console.error("Error starting exam:", err);
      setError(err.response?.data?.error || "Failed to start examination. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <h1>Screening Examination Portal</h1>
        <p className={styles.subtitle}>
          Standardized Online Assessment Mode. Please read rules carefully before starting.
        </p>

        {/* 🚨 PROFILE INCOMPLETE ALERT BANNER 🚨 */}
        {!profileComplete && (
          <div style={{ backgroundColor: "#fef2f2", border: "1px solid #fca5a5", padding: "1rem 1.25rem", borderRadius: "10px", marginBottom: "1.5rem", color: "#991b1b", fontWeight: "bold" }}>
            ⚠️ Profile Incomplete: Please complete your profile details (First Name, Email, Phone/College) before attempting the screening test.
            <div style={{ marginTop: "10px" }}>
              <Link to="/student/profile" style={{ padding: "8px 16px", backgroundColor: "#dc2626", color: "white", borderRadius: "6px", textDecoration: "none", fontSize: "14px" }}>
                Complete Profile Now
              </Link>
            </div>
          </div>
        )}

        {/* 🏆 QUALIFIED BANNER 🏆 */}
        {isQualifiedCandidate && (
          <div style={{ backgroundColor: "#f0fdf4", border: "2px solid #22c55e", padding: "1.5rem", borderRadius: "12px", marginBottom: "1.5rem", textAlign: "center" }}>
            <div style={{ fontSize: "2.5rem", marginBottom: "8px" }}>🏆</div>
            <h3 style={{ color: "#15803d", margin: "0 0 8px 0", fontSize: "1.3rem" }}>You Have Qualified!</h3>
            <p style={{ color: "#166534", fontSize: "15px", marginBottom: "1.25rem" }}>
              Congratulations! You have successfully passed the screening examination for <strong>{activeCourseTrack?.name || "your course track"}</strong> and qualified for the internship.
            </p>
            <div style={{ display: "flex", gap: "10px", justifyContent: "center", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => navigate("/student/exam-result")}
                style={{ padding: "10px 22px", backgroundColor: "#059669", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", fontSize: "14px", cursor: "pointer" }}
              >
                📊 View Exam Result & Scorecard
              </button>
              <button
                type="button"
                onClick={() => navigate("/student/cohort")}
                style={{ padding: "10px 22px", backgroundColor: "#2563eb", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", fontSize: "14px", cursor: "pointer" }}
              >
                🚀 Go to My Cohort
              </button>
            </div>
          </div>
        )}

        {/* 📋 COMPLETED / EVALUATED BANNER 📋 */}
        {!isQualifiedCandidate && isCompleted && !isDisqualified && (
          <div style={{ backgroundColor: "#f8fafc", border: "2px solid #94a3b8", padding: "1.5rem", borderRadius: "12px", marginBottom: "1.5rem", textAlign: "center" }}>
            <div style={{ fontSize: "2.5rem", marginBottom: "8px" }}>📋</div>
            <h3 style={{ color: "#334155", margin: "0 0 8px 0", fontSize: "1.3rem" }}>Examination Completed</h3>
            <p style={{ color: "#475569", fontSize: "15px", marginBottom: "1.25rem" }}>
              You have already completed and submitted your screening examination for <strong>{activeCourseTrack?.name || "your course track"}</strong>. Your marks and status have been evaluated and recorded.
            </p>
            <div style={{ display: "flex", gap: "10px", justifyContent: "center", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => navigate("/student/exam-result")}
                style={{ padding: "10px 22px", backgroundColor: "#2563eb", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", fontSize: "14px", cursor: "pointer" }}
              >
                📊 View Exam Result & Scorecard
              </button>
            </div>
          </div>
        )}

        {/* 🚨 NO ACTIVE APPLICATION WARNING BANNER 🚨 */}
        {!fetchingData && !activeCourseTrack && !isQualifiedCandidate && !isCompleted && (
          <div style={{ backgroundColor: "#fffbeb", border: "2px solid #f59e0b", padding: "1.5rem", borderRadius: "12px", marginBottom: "1.5rem", textAlign: "center" }}>
            <div style={{ fontSize: "2.5rem", marginBottom: "8px" }}>📋</div>
            <h3 style={{ color: "#92400e", margin: "0 0 8px 0" }}>No Active Exam Pending</h3>
            <p style={{ color: "#b45309", fontSize: "15px", marginBottom: "1rem" }}>
              You currently do not have an active screening exam pending. Please register or apply for an internship course track first.
            </p>
            <Link to="/student/apply-course" style={{ padding: "10px 20px", backgroundColor: "#d97706", color: "white", borderRadius: "8px", textDecoration: "none", fontWeight: "bold", fontSize: "15px" }}>
              Register / Apply for a Course Track →
            </Link>
          </div>
        )}

        {/* 🚨 DISQUALIFIED ALERT BANNER 🚨 */}
        {isDisqualified && (
          <div style={{ backgroundColor: "#fef2f2", border: "2px solid #ef4444", padding: "1.25rem", borderRadius: "10px", marginBottom: "1.5rem", color: "#991b1b" }}>
            <p style={{ margin: "0 0 10px 0", fontWeight: "bold" }}>
              🚨 DISQUALIFIED & FLAGGED: You recorded 5 anti-cheating violations (tab switching / window focus loss) during your previous attempt. Re-attempts for this course are strictly prohibited.
            </p>
            <button
              type="button"
              onClick={() => navigate("/student/exam-result")}
              style={{ padding: "8px 18px", backgroundColor: "#dc2626", color: "white", border: "none", borderRadius: "6px", fontWeight: "bold", fontSize: "13px", cursor: "pointer" }}
            >
              View Examination Audit Report
            </button>
          </div>
        )}

        {error && <div className={styles.errorMessage}>{error}</div>}

        {/* 📚 AUTOMATIC ACTIVE COURSE TRACK BADGE (NO DROPDOWN) 📚 */}
        {activeCourseTrack && (
          <div className={styles.section} style={{ backgroundColor: "#f0f9ff", padding: "1.25rem", borderRadius: "12px", border: "1px solid #bae6fd", marginBottom: "1.5rem" }}>
            <h2 style={{ marginTop: 0, fontSize: "1.1rem", color: "#0369a1" }}>1. Active Course Track (Auto-Loaded)</h2>
            <div style={{ fontSize: "18px", fontWeight: "bold", color: "#0f172a", marginTop: "6px" }}>
              🎯 {activeCourseTrack.name}
            </div>
            <span style={{ fontSize: "12px", color: "#0284c7", fontWeight: "600" }}>Active Course Application Detected</span>
          </div>
        )}

        {/* 📅 BACKEND SCREENING EXAM SCHEDULE BANNER 📅 */}
        {latestSchedule && (
          <div style={{
            backgroundColor: isNewScheduleActive ? "#f0fdf4" : "#f8fafc",
            border: `1px solid ${isNewScheduleActive ? "#86efac" : "#cbd5e1"}`,
            padding: "1.25rem",
            borderRadius: "12px",
            marginBottom: "1.5rem"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
              <h3 style={{ margin: 0, color: isNewScheduleActive ? "#15803d" : "#334155", fontSize: "1.1rem" }}>
                📅 Screening Exam Schedule
              </h3>
              <span style={{
                padding: "4px 10px",
                borderRadius: "20px",
                fontSize: "12px",
                fontWeight: "bold",
                backgroundColor: isNewScheduleActive ? "#dcfce7" : "#e2e8f0",
                color: isNewScheduleActive ? "#166534" : "#475569",
              }}>
                {isCompleted ? "COMPLETED" : (latestSchedule.status || "SCHEDULED")}
              </span>
            </div>
            <div style={{ fontSize: "14px", color: "#334155", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "10px", marginTop: "10px" }}>
              <div><strong>Application:</strong> {activeApplication?.application_number || activeApplication?.id || "N/A"}</div>
              <div><strong>Scheduled At:</strong> {latestSchedule.scheduled_at ? new Date(latestSchedule.scheduled_at).toLocaleString() : "Available On-Demand"}</div>
              <div><strong>Examiner:</strong> {latestSchedule.interviewer || "SureTrust Examination Team"}</div>
              {latestSchedule.meeting_link && (
                <div><strong>Meeting:</strong> <a href={latestSchedule.meeting_link} target="_blank" rel="noreferrer" style={{ color: "#2563eb" }}>Join Meeting</a></div>
              )}
            </div>
          </div>
        )}

        <div className={styles.section}>
          <h2>Exam Parameters (Admin Configured)</h2>
          <ul>
            <li>Total Questions: <strong>{examConfig.number_of_questions} Multiple Choice Questions (MCQ)</strong></li>
            <li>Duration: <strong>{examConfig.duration_minutes} Minutes</strong></li>
            <li>Passing Score: <strong>{examConfig.pass_percentage}% Marks (Admin Threshold)</strong></li>
            <li>Target Domain: <strong>{activeCourseTrack?.name || "Pending Application Track"}</strong></li>
          </ul>
        </div>

        <div className={styles.section}>
          <h2>Security & Anti-Cheating Rules</h2>
          <ul>
            <li>🔒 <strong>Full-Screen Mode:</strong> The exam operates in forced full-screen. Exiting full-screen is logged as a violation.</li>
            <li>🚫 <strong>Max 5 Violations Allowed:</strong> Tab switching, minimizing browser, or window blur will log violations. <strong>On 5 violations, the exam auto-submits & flags you as Disqualified!</strong></li>
            <li>❌ <strong>Copy/Paste Disabled:</strong> Context menu, copy/paste, and dev tool shortcuts are strictly blocked.</li>
            <li>⏱️ <strong>Auto-Submit:</strong> When the 30-minute timer expires, your exam automatically submits.</li>
          </ul>
        </div>

        <div style={{ display: "flex", gap: "1rem", marginTop: "1.5rem", flexWrap: "wrap" }}>
          {isQualifiedCandidate ? (
            <>
              <button
                type="button"
                onClick={() => navigate("/student/exam-result")}
                style={{ flex: 1, minWidth: "200px", padding: "14px", backgroundColor: "#059669", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", fontSize: "15px", cursor: "pointer" }}
              >
                📊 View Exam Result & Scorecard
              </button>
              <button
                type="button"
                onClick={() => navigate("/student/cohort")}
                style={{ flex: 1, minWidth: "200px", padding: "14px", backgroundColor: "#2563eb", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", fontSize: "15px", cursor: "pointer" }}
              >
                🚀 Continue to My Cohort →
              </button>
            </>
          ) : isCompleted ? (
            <button
              type="button"
              onClick={() => navigate("/student/exam-result")}
              style={{ flex: 1, padding: "14px", backgroundColor: "#2563eb", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", fontSize: "16px", cursor: "pointer" }}
            >
              📊 View Exam Result & Scorecard
            </button>
          ) : !profileComplete ? (
            <Link to="/student/profile" style={{ flex: 1, padding: "14px", textAlign: "center", backgroundColor: "#d97706", color: "white", borderRadius: "8px", textDecoration: "none", fontWeight: "bold", fontSize: "16px" }}>
              Complete Profile First
            </Link>
          ) : !activeCourseTrack ? (
            <Link to="/student/apply-course" style={{ flex: 1, padding: "14px", textAlign: "center", backgroundColor: "#2563eb", color: "white", borderRadius: "8px", textDecoration: "none", fontWeight: "bold", fontSize: "16px" }}>
              Register / Apply for a Course →
            </Link>
          ) : isDisqualified ? (
            <button
              type="button"
              onClick={() => navigate("/student/exam-result")}
              style={{ flex: 1, padding: "14px", backgroundColor: "#dc2626", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", fontSize: "16px", cursor: "pointer" }}
            >
              📊 View Exam Audit & Result
            </button>
          ) : (
            <button
              type="button"
              className={styles.startButton}
              onClick={handleStartExam}
              disabled={loading || fetchingData}
              style={{ flex: 1, opacity: fetchingData ? 0.6 : 1, cursor: fetchingData ? "not-allowed" : "pointer" }}
            >
              {loading ? "Initializing Session..." : "Start Examination Now"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default ExamInstructions;