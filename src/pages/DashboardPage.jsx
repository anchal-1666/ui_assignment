import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatCountdown, formatDateTime, formatDuration } from '../utils/formatters';

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [activeAttempt, setActiveAttempt] = useState(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [autoSubmittedId, setAutoSubmittedId] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setError('');
    try {
      const [activeData, historyData] = await Promise.all([
        apiRequest('/tests/active'),
        apiRequest('/tests/history'),
      ]);

      if (activeData.activeAttempt) {
        const serverOffset = new Date(activeData.serverTime).getTime() - Date.now();
        const expiresMs = new Date(activeData.activeAttempt.expiresAt).getTime();
        const secs = Math.max(0, Math.ceil((expiresMs - (Date.now() + serverOffset)) / 1000));
        setActiveAttempt(activeData.activeAttempt);
        setRemainingSeconds(secs);
      } else {
        setActiveAttempt(null);
        setRemainingSeconds(0);
      }

      if (activeData.autoSubmittedAttemptId) {
        setAutoSubmittedId(activeData.autoSubmittedAttemptId);
      }

      setHistory(historyData.attempts || []);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (!activeAttempt) return undefined;
    const expiresMs = new Date(activeAttempt.expiresAt).getTime();

    const timer = setInterval(() => {
      const secs = Math.max(0, Math.ceil((expiresMs - Date.now()) / 1000));
      setRemainingSeconds(secs);
      if (secs === 0) {
        clearInterval(timer);
        loadDashboard();
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [activeAttempt, loadDashboard]);

  const handleStartTest = async () => {
    setError('');
    setStarting(true);
    try {
      const data = await apiRequest('/tests/start', { method: 'POST' });
      navigate(`/test/${data.attempt._id}`);
    } catch (err) {
      setError(err.message || 'Could not start the test.');
    } finally {
      setStarting(false);
    }
  };

  if (loading) {
    return (
      <div className="container page-content">
        <div className="card loading-card">Loading your dashboard...</div>
      </div>
    );
  }

  const answeredInActive = activeAttempt ? Object.keys(activeAttempt.answers || {}).length : 0;

  return (
    <div className="container page-content dashboard-stack">
      <section className="dashboard-header">
        <div>
          <h1 className="page-title">Welcome, {user?.name}</h1>
          <p className="page-subtitle">
            Take a 10-question timed assessment or review your past results.
          </p>
        </div>
      </section>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {autoSubmittedId && (
        <div className="alert alert-info alert-row">
          <span>Your previous test timer expired and was automatically submitted.</span>
          <Link to={`/result/${autoSubmittedId}`} className="btn btn-blue btn-sm">
            View Result
          </Link>
        </div>
      )}

      {activeAttempt ? (
        <section className="card test-cta-card test-cta-active">
          <div className="cta-info">
            <span className="status-pill status-progress">Test In Progress</span>
            <h2>Resume Your Active Assessment</h2>
            <p>
              You have answered <strong>{answeredInActive}</strong> of{' '}
              <strong>{activeAttempt.totalQuestions}</strong> questions. Time remaining:{' '}
              <strong>{formatCountdown(remainingSeconds)}</strong>.
            </p>
          </div>
          <div className="cta-action">
            <Link to={`/test/${activeAttempt._id}`} className="btn btn-blue">
              Resume Test
            </Link>
          </div>
        </section>
      ) : (
        <section className="card test-cta-card">
          <div className="cta-info">
            <span className="status-pill status-ready">Ready to Start</span>
            <h2>Online MCQ Assessment</h2>
            <ul className="test-rules-list">
              <li>10 multiple-choice questions loaded from the database (one per screen)</li>
              <li>10-minute countdown timer that auto-submits when time expires</li>
              <li>Refreshing or reopening the browser does not reset your timer</li>
            </ul>
          </div>
          <div className="cta-action">
            <button
              type="button"
              className="btn btn-green"
              onClick={handleStartTest}
              disabled={starting}
            >
              {starting ? 'Starting Test...' : 'Start 10-Minute Test'}
            </button>
          </div>
        </section>
      )}

      <section className="card">
        <div className="section-head">
          <h2>Past Test Attempts</h2>
          <span className="muted-count">{history.length} total</span>
        </div>

        {history.length === 0 ? (
          <div className="empty-state">
            No completed tests yet. Click <strong>Start 10-Minute Test</strong> above to take your
            first assessment.
          </div>
        ) : (
          <>
            <div className="table-wrap desktop-only">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date &amp; Time</th>
                    <th>Score</th>
                    <th>Right / Wrong</th>
                    <th>Time Taken</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((item) => {
                    const pct = Math.round((item.score / item.totalQuestions) * 100);
                    return (
                      <tr key={item._id}>
                        <td>{formatDateTime(item.submittedAt)}</td>
                        <td>
                          <strong>
                            {item.score} / {item.totalQuestions}
                          </strong>{' '}
                          <span className="muted-inline">({pct}%)</span>
                        </td>
                        <td>
                          <span className="text-green">{item.correctCount} right</span>
                          {' · '}
                          <span className="text-red">{item.wrongCount} wrong</span>
                        </td>
                        <td>{formatDuration(item.timeTakenSeconds)}</td>
                        <td>
                          <Link to={`/result/${item._id}`} className="btn btn-gray btn-sm">
                            View Result
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mobile-only history-cards">
              {history.map((item) => {
                const pct = Math.round((item.score / item.totalQuestions) * 100);
                return (
                  <div key={item._id} className="history-mobile-card">
                    <div className="history-mobile-top">
                      <span className="history-date">{formatDateTime(item.submittedAt)}</span>
                      <span className="score-chip">
                        {item.score}/{item.totalQuestions} ({pct}%)
                      </span>
                    </div>
                    <div className="history-mobile-meta">
                      <span className="text-green">{item.correctCount} right</span>
                      <span>·</span>
                      <span className="text-red">{item.wrongCount} wrong</span>
                      <span>·</span>
                      <span>{formatDuration(item.timeTakenSeconds)}</span>
                    </div>
                    <Link to={`/result/${item._id}`} className="btn btn-gray btn-sm btn-block">
                      View Detailed Result
                    </Link>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
