import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import apiClient from "../../services/apiClient";
import { API_ENDPOINTS } from "../../constants/apiEndpoints";
import { syncExamResultToBackend } from "../../services/examService";
import styles from "./ExamResult.module.css";

function ExamResult() {
  const navigate = useNavigate();
  const location = useLocation();

  const [result, setResult] = useState(location.state?.examResult || null);
  const [loading, setLoading] = useState(!location.state?.examResult);

  // Background sync to ensure backend database contains the marks and pass/fail status
  useEffect(() => {
    if (result) {
      syncExamResultToBackend(result);
    }
  }, [result]);

  useEffect(() => {
    let isMounted = true;

    const fetchLatestBackendResult = async () => {
      try {
        setLoading(true);

        // 1. Primary Source of Truth: Fetch from backend /api/exams/
        const res = await apiClient.get(API_ENDPOINTS.EXAMS.BASE).catch(() => null);
        const exams = Array.isArray(res?.data) ? res.data : (res?.data?.results || []);

        if (exams.length > 0) {
          // Sort newest first
          exams.sort((a, b) => new Date(b.submitted_at || b.created_at || 0) - new Date(a.submitted_at || a.created_at || 0));
          const latestExam = exams[0];
          if (isMounted && latestExam) {
            setResult(latestExam);
            setLoading(false);
            return;
          }
        }

        // 2. Secondary Backend Source: Check /api/applications/
        const appRes = await apiClient.get(API_ENDPOINTS.APPLICATIONS.BASE).catch(() => null);
        const apps = Array.isArray(appRes?.data) ? appRes.data : (appRes?.data?.results || []);

        const evaluatedApp = apps.find(
          (a) => (a.status || "").toUpperCase() === "QUALIFIED" || a.qualified === true || (a.status || "").toUpperCase() === "REJECTED" || a.qualification_score != null
        );

        if (evaluatedApp && isMounted) {
          const pct = Number(parseFloat(evaluatedApp.qualification_score || evaluatedApp.score || evaluatedApp.final_score)) || 0;
          const isQual = evaluatedApp.qualified === true || (evaluatedApp.status || "").toUpperCase() === "QUALIFIED" || pct >= 40;
          setResult({
            domain: evaluatedApp.course_name || evaluatedApp.course?.name || "Screening Track",
            percentage: pct,
            marks_obtained: evaluatedApp.marks_obtained || Math.round((pct / 100) * 30),
            total_marks: evaluatedApp.total_marks || 30,
            qualified: isQual,
            status: "EVALUATED",
          });
        }
      } catch (err) {
        console.error("Failed to load backend exam result:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    if (!location.state?.examResult) {
      fetchLatestBackendResult();
    } else {
      setLoading(false);
    }

    return () => {
      isMounted = false;
    };
  }, [location.state]);

  if (loading) {
    return (
      <div className={styles.page}>
        <div className={styles.card}>
          <p>Evaluating examination results...</p>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className={styles.page}>
        <div className={styles.card}>
          <h2>No Exam Results Found</h2>
          <p>Please complete your screening examination first.</p>
          <button className={styles.button} onClick={() => navigate("/student/dashboard")}>
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  // Safe numerical parsing to prevent string concatenation bugs
  const marksObtained = Math.round(Number(parseFloat(result.marks_obtained)) || 0);
  const totalMarks = Math.round(Number(parseFloat(result.total_marks)) || (location.state?.questions?.length || 30));
  const percentage = Math.round(Number(parseFloat(result.percentage)) || 0);
  const passThreshold = Number(parseFloat(result.pass_percentage)) || 40;
  const isPass = result.qualified != null ? Boolean(result.qualified) : (percentage >= passThreshold);
  const cheatCount = result.cheat_count || 0;
  const submittedAt = result.submitted_at ? new Date(result.submitted_at).toLocaleString() : new Date().toLocaleString();

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <h1>Screening Examination Results</h1>

        <div className={styles.resultBox}>
          <h2>{isPass ? "🎉 Congratulations!" : "Examination Completed"}</h2>
          <p>Your Authoritative Backend Scorecard</p>
          <div className={styles.score}>
            {marksObtained} / {totalMarks}
          </div>
          <div className={styles.percentage}>{percentage}%</div>
          <div className={isPass ? styles.qualified : styles.notQualified}>
            {isPass ? "PASS / QUALIFIED" : "FAIL / NOT QUALIFIED"}
          </div>
        </div>

        {/* Metadata Details Card */}
        <div style={{
          backgroundColor: "#f8fafc",
          border: "1px solid #e2e8f0",
          borderRadius: "10px",
          padding: "1rem 1.25rem",
          margin: "1.25rem 0",
          fontSize: "14px",
          color: "#334155",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "10px",
          textAlign: "left"
        }}>
          <div><strong>Course Track:</strong> {result.course_name || result.domain || "Screening Assessment Track"}</div>
          <div><strong>Passing Threshold:</strong> {passThreshold}% Marks</div>
          <div><strong>Submitted At:</strong> {submittedAt}</div>
          <div><strong>Attempt Status:</strong> {result.status || "EVALUATED"}</div>
        </div>

        {/* Security Audit Badge */}
        <div className={cheatCount > 0 ? styles.auditWarning : styles.auditClean}>
          {cheatCount === 0 ? (
            <span>🛡️ Anti-Cheating Status: <strong>Clean Exam Session (0 Violations)</strong></span>
          ) : (
            <span>⚠️ Anti-Cheating Audit: <strong>{cheatCount} Suspicious Activity Violations Flagged</strong></span>
          )}
        </div>

        <div className={styles.note}>
          {isPass ? (
            <p>
              Congratulations! You have successfully passed the screening examination for{" "}
              <strong>{result.course_name || result.domain || "your domain"}</strong> and qualified for the internship!
            </p>
          ) : (
            <p>
              Unfortunately, your score of {percentage}% was below the passing criteria of {passThreshold}%.
              You can re-apply when the next screening test opens.
            </p>
          )}
        </div>

        <div className={styles.actionButtons}>
          {isPass ? (
            <button className={styles.button} onClick={() => navigate("/student/cohort")}>
              Go to My Cohort
            </button>
          ) : (
            <button className={styles.button} onClick={() => navigate("/student/applications")}>
              View My Applications
            </button>
          )}
          <button className={styles.secondaryButton} onClick={() => navigate("/student/dashboard")}>
            Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}

export default ExamResult;