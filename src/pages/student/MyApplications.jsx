import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import apiClient from "../../services/apiClient";
import { API_ENDPOINTS } from "../../constants/apiEndpoints";
import styles from "./MyApplications.module.css";

function MyApplications() {
  const navigate = useNavigate();
  const [activeApplications, setActiveApplications] = useState([]);
  const [pastApplications, setPastApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [message, setMessage] = useState(null);
  const [selectedAppModal, setSelectedAppModal] = useState(null);

  // Tab State: 'ACTIVE' (default) vs 'PAST'
  const [viewMode, setViewMode] = useState("ACTIVE");

  const loadApplications = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get(API_ENDPOINTS.APPLICATIONS.BASE).catch(() => null);
      const apps = Array.isArray(res?.data) ? res.data : (res?.data?.results || []);

      const localApps = JSON.parse(localStorage.getItem("sure_student_applications") || "[]");

      const appMap = {};
      localApps.forEach((la) => {
        if (la.id) appMap[la.id] = la;
      });

      // Live Backend Applications MUST override local drafts for the same course track
      apps.forEach((a) => {
        if (a.id) appMap[a.id] = a;
        const cId = a.course?.id || a.course_id || (typeof a.course === "string" ? a.course : null);
        if (cId) {
          Object.keys(appMap).forEach((k) => {
            const draftCId = appMap[k]?.course?.id || appMap[k]?.course_id || (typeof appMap[k]?.course === "string" ? appMap[k]?.course : null);
            if (k !== a.id && draftCId === cId) {
              delete appMap[k];
            }
          });
        }
      });

      const masterAppsList = Object.values(appMap);
      // Sort newest first
      masterAppsList.sort((x, y) => new Date(y.created_at || y.applied_at || 0) - new Date(x.created_at || x.applied_at || 0));

      const activeList = [];
      const pastList = [];

      masterAppsList.forEach((app) => {
        const st = (app.status || "").toUpperCase();
        const isDisqualified = (app.cheat_count && app.cheat_count >= 5) || st === "DISQUALIFIED" || localStorage.getItem(`sure_exam_disqualified_${app.course?.id || app.course_id}`) === "true";

        if (isDisqualified || ["REJECTED", "EXAM_FAILED", "COMPLETED"].includes(st)) {
          pastList.push(app);
        } else if (["QUALIFIED", "COHORT_ASSIGNED", "APPLIED", "SUBMITTED", "PRESCREENING_PENDING", "PRESCREENING_COMPLETED", "EXAM_PENDING", "WAITLISTED"].includes(st)) {
          activeList.push(app);
        } else {
          pastList.push(app);
        }
      });

      setActiveApplications(activeList);
      setPastApplications(pastList);
    } catch (err) {
      console.error("Failed to load applications:", err);
      setActiveApplications([]);
      setPastApplications([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadApplications();
  }, []);

  // Handle Cancel / Delete Application
  const handleDeleteApplication = async (appId, courseId) => {
    if (!window.confirm("Are you sure you want to cancel and delete this application? You will be free to apply for a different course track immediately.")) {
      return;
    }

    try {
      setDeletingId(appId);

      // Call API Delete endpoint
      await apiClient.delete(`${API_ENDPOINTS.APPLICATIONS.BASE}${appId}/`).catch(() => null);

      // Clean LocalStorage
      const localApps = JSON.parse(localStorage.getItem("sure_student_applications") || "[]");
      const updatedLocalApps = localApps.filter((a) => a.id !== appId);
      localStorage.setItem("sure_student_applications", JSON.stringify(updatedLocalApps));

      if (courseId) {
        const appliedCourseIds = new Set(JSON.parse(localStorage.getItem("sure_applied_course_ids") || "[]"));
        appliedCourseIds.delete(courseId);
        localStorage.setItem("sure_applied_course_ids", JSON.stringify(Array.from(appliedCourseIds)));
      }

      setMessage("✅ Application cancelled and deleted successfully. You can now choose a new course track!");
      await loadApplications();
    } catch (err) {
      console.error("Failed to delete application:", err);
      alert("Could not delete application. Please try again.");
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (value) => {
    if (!value) return "N/A";
    return new Date(value).toLocaleDateString("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  if (loading) {
    return (
      <div className={styles.page}>
        <div className={styles.header}>
          <h1>My Applications</h1>
          <p>Loading your active and previous applications...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1>My Internship Applications</h1>
          <p>Track your active applications, exam screening status, and course history.</p>
        </div>

        {/* View Mode Toggle Controls */}
        <div style={{ marginTop: "1rem", display: "flex", gap: "10px", alignItems: "center" }}>
          <button
            type="button"
            onClick={() => setViewMode("ACTIVE")}
            style={{
              padding: "10px 18px",
              borderRadius: "8px",
              fontWeight: "bold",
              fontSize: "14px",
              cursor: "pointer",
              backgroundColor: viewMode === "ACTIVE" ? "#2563eb" : "#f1f5f9",
              color: viewMode === "ACTIVE" ? "#ffffff" : "#475569",
              border: "1px solid #cbd5e1",
            }}
          >
            🟢 Active Applications ({activeApplications.length})
          </button>

          <button
            type="button"
            onClick={() => setViewMode("PAST")}
            style={{
              padding: "10px 18px",
              borderRadius: "8px",
              fontWeight: "bold",
              fontSize: "14px",
              cursor: "pointer",
              backgroundColor: viewMode === "PAST" ? "#475569" : "#f1f5f9",
              color: viewMode === "PAST" ? "#ffffff" : "#475569",
              border: "1px solid #cbd5e1",
            }}
          >
            📁 Previous / Past Courses ({pastApplications.length})
          </button>
        </div>
      </div>

      {message && (
        <div style={{ backgroundColor: "#dcfce7", color: "#166534", padding: "12px 16px", borderRadius: "8px", marginBottom: "1.5rem", fontWeight: "bold" }}>
          {message}
        </div>
      )}

      <div className={styles.list}>
        {viewMode === "ACTIVE" ? (
          /* 🟢 ACTIVE APPLICATIONS MODE 🟢 */
          activeApplications.length === 0 ? (
            <div style={{ backgroundColor: "#fffbeb", border: "1px solid #fef3c7", padding: "2.5rem", borderRadius: "12px", textAlign: "center" }}>
              <h2 style={{ color: "#92400e", margin: "0 0 8px 0" }}>No Pending Exam or Active Application</h2>
              <p style={{ color: "#b45309", fontSize: "15px", marginBottom: "1.5rem" }}>
                You currently do not have an active pending application. Browse our course catalog to apply!
              </p>
              <Link to="/student/apply-course" style={{ padding: "12px 24px", backgroundColor: "#2563eb", color: "white", borderRadius: "8px", textDecoration: "none", fontWeight: "bold", fontSize: "15px" }}>
                Browse & Apply for Courses →
              </Link>
            </div>
          ) : (
            activeApplications.map((activeApp) => {
              const isQualified = ["QUALIFIED", "COHORT_ASSIGNED"].includes((activeApp.status || "").toUpperCase()) || activeApp.qualified === true;
              const isExamTaken = activeApp.exam_taken || isQualified || ["EXAM_COMPLETED", "EVALUATED", "REJECTED", "EXAM_GIVEN"].includes((activeApp.status || "").toUpperCase()) || activeApp.qualification_score != null || activeApp.score != null;

              const scoreVal = activeApp.qualification_score != null ? activeApp.qualification_score : (activeApp.score != null ? activeApp.score : (activeApp.percentage != null ? activeApp.percentage : null));
              const formattedScoreStr = scoreVal != null ? `${scoreVal}% Marks` : "EVALUATED";

              return (
                <div key={activeApp.id} className={styles.card} style={{ borderLeft: isQualified ? "5px solid #10b981" : "5px solid #2563eb", marginBottom: "1.5rem" }}>
                  <div className={styles.row}>
                    <strong>Application Number</strong>
                    <span style={{ fontWeight: "bold", fontSize: "16px" }}>{activeApp.application_number || activeApp.id}</span>
                  </div>

                  <div className={styles.row}>
                    <strong>Course Track</strong>
                    <span style={{ color: "#2563eb", fontWeight: "bold", fontSize: "16px" }}>{activeApp.course_display || activeApp.course_name || activeApp.course?.name || "Course Track"}</span>
                  </div>

                  <div className={styles.row}>
                    <strong>Status</strong>
                    <span
                      style={{
                        backgroundColor: isQualified ? "#dcfce7" : (isExamTaken ? "#fef3c7" : "#dbeafe"),
                        color: isQualified ? "#166534" : (isExamTaken ? "#92400e" : "#1e40af"),
                        fontWeight: "bold",
                        padding: "4px 12px",
                        borderRadius: "12px",
                        fontSize: "13px",
                      }}
                    >
                      {isQualified ? `🏆 QUALIFIED (${formattedScoreStr})` : (isExamTaken ? `EXAM GIVEN (${formattedScoreStr})` : (activeApp.status || "PENDING SCREENING EXAM"))}
                    </span>
                  </div>

                  <div className={styles.row}>
                    <strong>Applied On</strong>
                    <span>{formatDate(activeApp.applied_at || activeApp.created_at)}</span>
                  </div>

                  <div style={{ display: "flex", gap: "1rem", marginTop: "1.5rem" }}>
                    <button
                      type="button"
                      onClick={() => setSelectedAppModal(activeApp)}
                      className={styles.button}
                      style={{ flex: 2, textAlign: "center" }}
                    >
                      View Status & Marks 📊
                    </button>

                    {isQualified ? (
                      <Link
                        to="/student/cohort"
                        className={styles.button}
                        style={{ flex: 2, backgroundColor: "#10b981", textAlign: "center" }}
                      >
                        Go to My Cohort 🚀
                      </Link>
                    ) : isExamTaken ? (
                      <button
                        type="button"
                        onClick={() => setSelectedAppModal(activeApp)}
                        className={styles.button}
                        style={{ flex: 2, backgroundColor: "#d97706", textAlign: "center" }}
                      >
                        Exam Already Given ✓
                      </button>
                    ) : (
                      <Link
                        to="/student/exams"
                        className={styles.button}
                        style={{ flex: 2, backgroundColor: "#059669", textAlign: "center" }}
                      >
                        Take Screening Exam →
                      </Link>
                    )}

                    {/* Delete button appears ONLY if exam has NOT been taken yet */}
                    {!isExamTaken && (
                      <button
                        type="button"
                        onClick={() => handleDeleteApplication(activeApp.id, activeApp.course?.id || activeApp.course_id)}
                        disabled={deletingId === activeApp.id}
                        style={{ flex: 1, backgroundColor: "#fee2e2", color: "#dc2626", border: "1px solid #fca5a5", borderRadius: "8px", fontWeight: "bold", fontSize: "14px", cursor: "pointer" }}
                      >
                        {deletingId === activeApp.id ? "Cancelling..." : "🗑️ Cancel / Delete"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )
        ) : (
          /* 📁 PAST APPLICATIONS (INACTIVE) MODE 📁 */
          pastApplications.length === 0 ? (
            <div style={{ backgroundColor: "#f8fafc", padding: "2rem", borderRadius: "12px", textAlign: "center", color: "#64748b" }}>
              No previous courses or past attempt records found.
            </div>
          ) : (
            pastApplications.map((app) => {
              const isRejected = ["REJECTED", "DISQUALIFIED", "EXAM_FAILED"].includes((app.status || "").toUpperCase());

              return (
                <div key={app.id} className={styles.card} style={{ borderLeft: isRejected ? "5px solid #ef4444" : "5px solid #64748b", opacity: 0.9, marginBottom: "1rem" }}>
                  <div className={styles.row}>
                    <strong>Application Number</strong>
                    <span>{app.application_number || app.id}</span>
                  </div>

                  <div className={styles.row}>
                    <strong>Course Track</strong>
                    <span style={{ fontWeight: "bold" }}>{app.course_display || app.course_name || app.course?.name || "Course Track"}</span>
                  </div>

                  <div className={styles.row}>
                    <strong>Status</strong>
                    <span
                      style={{
                        backgroundColor: isRejected ? "#fee2e2" : "#f1f5f9",
                        color: isRejected ? "#991b1b" : "#475569",
                        padding: "4px 12px",
                        borderRadius: "12px",
                        fontWeight: "bold",
                        fontSize: "12px",
                      }}
                    >
                      {isRejected ? `REJECTED (15-Day Cooldown Active)` : app.status}
                    </span>
                  </div>

                  <div className={styles.row}>
                    <strong>Applied / Attempted On</strong>
                    <span>{formatDate(app.applied_at || app.created_at)}</span>
                  </div>

                  <div style={{ marginTop: "1rem", display: "flex", gap: "10px" }}>
                    <button
                      type="button"
                      onClick={() => setSelectedAppModal(app)}
                      style={{ padding: "8px 16px", backgroundColor: "#475569", color: "white", borderRadius: "6px", border: "none", fontWeight: "bold", fontSize: "13px", cursor: "pointer" }}
                    >
                      View Result Marks & Info 📊
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteApplication(app.id, app.course?.id || app.course_id)}
                      disabled={deletingId === app.id}
                      style={{ padding: "8px 16px", backgroundColor: "#fee2e2", color: "#dc2626", border: "1px solid #fca5a5", borderRadius: "6px", fontWeight: "bold", fontSize: "13px", cursor: "pointer" }}
                    >
                      {deletingId === app.id ? "Deleting..." : "🗑️ Delete Past Record"}
                    </button>
                  </div>
                </div>
              );
            })
          )
        )}
      </div>

      {/* 📊 APPLICATION STATUS & MARKS MODAL 📊 */}
      {selectedAppModal && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.6)", display: "flex", justifyContent: "center", alignItems: "center", zIndex: 1000 }}>
          <div style={{ backgroundColor: "white", padding: "2rem", borderRadius: "16px", maxWidth: "500px", width: "90%", boxShadow: "0 20px 25px -5px rgba(0,0,0,0.2)" }}>
            <h2 style={{ margin: "0 0 1rem 0", color: "#1e3a8a", borderBottom: "2px solid #e2e8f0", paddingBottom: "0.5rem" }}>
              Application Details & Result Info
            </h2>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "15px" }}>
              {(() => {
                const mScore = selectedAppModal.qualification_score != null ? selectedAppModal.qualification_score : (selectedAppModal.score != null ? selectedAppModal.score : (selectedAppModal.percentage != null ? selectedAppModal.percentage : null));
                const isQual = selectedAppModal.qualified || ["QUALIFIED", "COHORT_ASSIGNED"].includes((selectedAppModal.status || "").toUpperCase());
                return (
                  <>
                    <div><strong>Application No:</strong> {selectedAppModal.application_number || selectedAppModal.id}</div>
                    <div><strong>Course Track:</strong> <span style={{ color: "#2563eb", fontWeight: "bold" }}>{selectedAppModal.course_display || selectedAppModal.course_name || selectedAppModal.course?.name || "General Track"}</span></div>
                    <div><strong>Current Status:</strong> <span style={{ fontWeight: "bold", color: isQual ? "#166534" : "#991b1b" }}>{selectedAppModal.status || "PENDING"}</span></div>
                    <div><strong>Marks Score:</strong> {mScore != null ? `${mScore}%` : (isQual ? "Passed Exam" : "Exam Submitted")}</div>
                    <div><strong>Qualification:</strong> {isQual ? "🏆 QUALIFIED" : (selectedAppModal.status === "REJECTED" ? "❌ NOT QUALIFIED (15-Day Cooldown)" : "EVALUATED")}</div>
                    <div><strong>Anti-Cheat Violations:</strong> {selectedAppModal.cheat_count || 0} / 5 Security Violations</div>
                    <div><strong>Applied Date:</strong> {formatDate(selectedAppModal.applied_at || selectedAppModal.created_at)}</div>
                  </>
                );
              })()}
            </div>

            <div style={{ marginTop: "1.5rem", textAlign: "right" }}>
              <button
                type="button"
                onClick={() => setSelectedAppModal(null)}
                style={{ padding: "10px 20px", backgroundColor: "#2563eb", color: "white", border: "none", borderRadius: "8px", fontWeight: "bold", cursor: "pointer" }}
              >
                Close Window
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default MyApplications;