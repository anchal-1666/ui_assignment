import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { formatCountdown } from '../utils/formatters';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export default function TestPage() {
  const { attemptId } = useParams();
  const navigate = useNavigate();

  const [attempt, setAttempt] = useState(null);
  const [answers, setAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(() => {
    const saved = sessionStorage.getItem(`onlinetest_qidx_${attemptId}`);
    const parsed = Number(saved);
    return Number.isInteger(parsed) && parsed >= 0 ? parsed : 0;
  });
  const [remainingSeconds, setRemainingSeconds] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');
  const [error, setError] = useState('');

  const serverOffsetRef = useRef(0);
  const submitStartedRef = useRef(false);
  const answersRef = useRef({});

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    sessionStorage.setItem(`onlinetest_qidx_${attemptId}`, String(currentIndex));
  }, [attemptId, currentIndex]);

  const handleSubmitTest = useCallback(
    async (isAuto = false) => {
      if (submitStartedRef.current) return;
      submitStartedRef.current = true;
      setSubmitting(true);
      setShowConfirmModal(false);
      setError('');

      try {
        await apiRequest(`/tests/${attemptId}/submit`, {
          method: 'POST',
          body: JSON.stringify({ answers: answersRef.current }),
        });
        sessionStorage.removeItem(`onlinetest_qidx_${attemptId}`);
        navigate(`/result/${attemptId}`, { replace: true });
      } catch (err) {
        if (err.status === 409) {
          sessionStorage.removeItem(`onlinetest_qidx_${attemptId}`);
          navigate(`/result/${attemptId}`, { replace: true });
          return;
        }
        submitStartedRef.current = false;
        setSubmitting(false);
        setError(
          isAuto
            ? 'Auto-submit encountered an error. Please click Submit Test.'
            : err.message || 'Failed to submit test.'
        );
      }
    },
    [attemptId, navigate]
  );

  useEffect(() => {
    let active = true;

    const loadAttempt = async () => {
      try {
        const data = await apiRequest(`/tests/${attemptId}`);
        if (!active) return;

        if (data.status === 'submitted') {
          sessionStorage.removeItem(`onlinetest_qidx_${attemptId}`);
          navigate(`/result/${attemptId}`, { replace: true });
          return;
        }

        const loadedAttempt = data.attempt;
        serverOffsetRef.current = new Date(data.serverTime).getTime() - Date.now();
        const expiresMs = new Date(loadedAttempt.expiresAt).getTime();
        const initialSecs = Math.max(
          0,
          Math.ceil((expiresMs - (Date.now() + serverOffsetRef.current)) / 1000)
        );

        setAttempt(loadedAttempt);
        setAnswers(loadedAttempt.answers || {});
        setCurrentIndex((prev) =>
          prev < loadedAttempt.questions.length ? prev : 0
        );
        setRemainingSeconds(initialSecs);
      } catch (err) {
        if (active) {
          setError(err.message || 'Unable to load test.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadAttempt();
    return () => {
      active = false;
    };
  }, [attemptId, navigate]);

  useEffect(() => {
    if (!attempt) return undefined;
    const expiresMs = new Date(attempt.expiresAt).getTime();

    const tick = () => {
      const serverNow = Date.now() + serverOffsetRef.current;
      const secs = Math.max(0, Math.ceil((expiresMs - serverNow) / 1000));
      setRemainingSeconds(secs);
      if (secs <= 0 && !submitStartedRef.current) {
        handleSubmitTest(true);
      }
    };

    tick();
    const interval = setInterval(tick, 500);
    return () => clearInterval(interval);
  }, [attempt, handleSubmitTest]);

  const handleSelectOption = async (questionId, optionIndex) => {
    if (submitting || submitStartedRef.current) return;

    setAnswers((prev) => ({
      ...prev,
      [questionId]: optionIndex,
    }));
    setSaveNotice('Saving...');

    try {
      await apiRequest(`/tests/${attemptId}/answer`, {
        method: 'PUT',
        body: JSON.stringify({ questionId, selectedOptionIndex: optionIndex }),
      });
      setSaveNotice('Saved');
    } catch (err) {
      if (err.status === 409) {
        navigate(`/result/${attemptId}`, { replace: true });
        return;
      }
      setSaveNotice('Will sync on submit');
    }
  };

  if (loading) {
    return (
      <div className="container page-content">
        <div className="card loading-card">Loading your test questions...</div>
      </div>
    );
  }

  if (error && !attempt) {
    return (
      <div className="container page-content">
        <div className="alert alert-error">{error}</div>
        <button
          type="button"
          className="btn btn-gray"
          onClick={() => navigate('/dashboard')}
        >
          Back to Dashboard
        </button>
      </div>
    );
  }

  if (!attempt) return null;

  const questions = attempt.questions || [];
  const totalQuestions = questions.length;
  const currentQuestion = questions[currentIndex];
  const answeredCount = questions.filter((q) =>
    Object.prototype.hasOwnProperty.call(answers, q._id)
  ).length;
  const unansweredCount = totalQuestions - answeredCount;
  const isLowTime = remainingSeconds !== null && remainingSeconds <= 60;

  return (
    <div className="container page-content test-page-wrap">
      <div className="card test-topbar">
        <div className="test-topbar-left">
          <h1 className="test-title">Online Assessment</h1>
          <span className="test-progress-text">
            Question {currentIndex + 1} of {totalQuestions} · {answeredCount} answered
          </span>
        </div>

        <div className="test-topbar-right">
          <div className={`timer-box ${isLowTime ? 'timer-low' : ''}`} aria-live="polite">
            <span className="timer-label">Time Left</span>
            <span className="timer-value">{formatCountdown(remainingSeconds ?? 0)}</span>
          </div>

          <button
            type="button"
            className="btn btn-green"
            onClick={() => setShowConfirmModal(true)}
            disabled={submitting}
          >
            {submitting ? 'Submitting...' : 'Submit Test'}
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="test-layout">
        <section className="card question-card" aria-label="Current question">
          <div className="question-meta">
            <span className="question-number-pill">
              Question {currentIndex + 1} / {totalQuestions}
            </span>
            <span className="category-pill">{currentQuestion.category || 'General'}</span>
            {saveNotice && <span className="save-status">{saveNotice}</span>}
          </div>

          <h2 className="question-text">{currentQuestion.questionText}</h2>

          <div className="options-list" role="radiogroup" aria-label="Answer options">
            {currentQuestion.options.map((optText, idx) => {
              const isSelected = answers[currentQuestion._id] === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  className={`option-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => handleSelectOption(currentQuestion._id, idx)}
                >
                  <span className="option-letter">{OPTION_LETTERS[idx]}</span>
                  <span className="option-text">{optText}</span>
                </button>
              );
            })}
          </div>

          <div className="question-nav-actions">
            <button
              type="button"
              className="btn btn-gray"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
            >
              Previous
            </button>

            {currentIndex < totalQuestions - 1 ? (
              <button
                type="button"
                className="btn btn-blue"
                onClick={() =>
                  setCurrentIndex((prev) => Math.min(totalQuestions - 1, prev + 1))
                }
              >
                Next
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-green"
                onClick={() => setShowConfirmModal(true)}
                disabled={submitting}
              >
                Review &amp; Submit
              </button>
            )}
          </div>
        </section>

        <aside className="card navigator-card" aria-label="Question navigator">
          <h3 className="navigator-title">Question Panel</h3>

          <div className="navigator-stats">
            <span className="stat-badge stat-answered">Answered: {answeredCount}</span>
            <span className="stat-badge stat-unanswered">Unanswered: {unansweredCount}</span>
          </div>

          <div className="navigator-grid">
            {questions.map((q, idx) => {
              const isAnswered = Object.prototype.hasOwnProperty.call(answers, q._id);
              const isCurrent = idx === currentIndex;
              return (
                <button
                  key={q._id}
                  type="button"
                  className={`nav-num-btn ${isAnswered ? 'answered' : 'unanswered'} ${
                    isCurrent ? 'current' : ''
                  }`}
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Question ${idx + 1} (${isAnswered ? 'answered' : 'unanswered'})`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="navigator-legend">
            <span className="legend-item">
              <span className="legend-dot dot-current" /> Current
            </span>
            <span className="legend-item">
              <span className="legend-dot dot-answered" /> Answered
            </span>
            <span className="legend-item">
              <span className="legend-dot dot-unanswered" /> Unanswered
            </span>
          </div>
        </aside>
      </div>

      {showConfirmModal && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="submit-modal-title">
          <div className="card modal-card">
            <h2 id="submit-modal-title">Submit Test?</h2>
            <p className="modal-text">
              You have answered <strong>{answeredCount}</strong> out of{' '}
              <strong>{totalQuestions}</strong> questions.
              {unansweredCount > 0
                ? ` ${unansweredCount} question(s) are still unanswered.`
                : ' All questions have been answered.'}
            </p>
            <p className="modal-subtext">
              Once submitted, answers cannot be edited and this test cannot be submitted again.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-gray"
                onClick={() => setShowConfirmModal(false)}
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-green"
                onClick={() => handleSubmitTest(false)}
                disabled={submitting}
              >
                {submitting ? 'Submitting...' : 'Confirm Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
