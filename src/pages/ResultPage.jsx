import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { formatDateTime, formatDuration } from '../utils/formatters';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export default function ResultPage() {
  const { attemptId } = useParams();
  const navigate = useNavigate();

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [startingNew, setStartingNew] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const loadResult = async () => {
      try {
        const data = await apiRequest(`/tests/${attemptId}/result`);
        if (active) setResult(data.result);
      } catch (err) {
        if (active) setError(err.message || 'Unable to load test result.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadResult();
    return () => {
      active = false;
    };
  }, [attemptId]);

  const handleStartAnother = async () => {
    setStartingNew(true);
    try {
      const data = await apiRequest('/tests/start', { method: 'POST' });
      navigate(`/test/${data.attempt._id}`);
    } catch (err) {
      setError(err.message || 'Could not start a new test.');
      setStartingNew(false);
    }
  };

  if (loading) {
    return (
      <div className="container page-content">
        <div className="card loading-card">Loading your test result...</div>
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="container page-content">
        <div className="alert alert-error">{error || 'Result not found.'}</div>
        <Link to="/dashboard" className="btn btn-blue">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const percentage = Math.round((result.score / result.totalQuestions) * 100);

  return (
    <div className="container page-content dashboard-stack">
      <section className="card result-summary-card">
        <div className="result-header">
          <div>
            <span className="status-pill status-submitted">Submitted</span>
            <h1 className="page-title">Test Result Summary</h1>
            <p className="page-subtitle">
              Completed on {formatDateTime(result.submittedAt)} · Time taken:{' '}
              <strong>{formatDuration(result.timeTakenSeconds)}</strong>
            </p>
          </div>
          <div className="result-actions">
            <Link to="/dashboard" className="btn btn-gray">
              Dashboard
            </Link>
            <button
              type="button"
              className="btn btn-green"
              onClick={handleStartAnother}
              disabled={startingNew}
            >
              {startingNew ? 'Starting...' : 'Take Another Test'}
            </button>
          </div>
        </div>

        <div className="stats-grid">
          <div className="stat-card stat-card-blue">
            <span className="stat-card-label">Final Score</span>
            <strong className="stat-card-value">
              {result.score} / {result.totalQuestions}
            </strong>
            <span className="stat-card-sub">{percentage}% accuracy</span>
          </div>

          <div className="stat-card stat-card-green">
            <span className="stat-card-label">Right Answers</span>
            <strong className="stat-card-value">{result.correctCount}</strong>
            <span className="stat-card-sub">Correctly answered</span>
          </div>

          <div className="stat-card stat-card-red">
            <span className="stat-card-label">Wrong Answers</span>
            <strong className="stat-card-value">{result.wrongCount}</strong>
            <span className="stat-card-sub">Incorrect choices</span>
          </div>

          <div className="stat-card stat-card-gray">
            <span className="stat-card-label">Unanswered</span>
            <strong className="stat-card-value">{result.unansweredCount}</strong>
            <span className="stat-card-sub">Skipped questions</span>
          </div>
        </div>
      </section>

      <section className="review-list">
        <h2 className="review-section-title">Answer Review</h2>

        {(result.resultDetails || []).map((item, idx) => {
          const isUnanswered = item.selectedOptionIndex === null;
          const badgeClass = item.isCorrect
            ? 'review-badge-correct'
            : isUnanswered
            ? 'review-badge-unanswered'
            : 'review-badge-wrong';
          const badgeLabel = item.isCorrect
            ? 'Correct'
            : isUnanswered
            ? 'Unanswered'
            : 'Wrong';

          return (
            <article key={item.question || idx} className="card review-card">
              <div className="review-card-head">
                <span className="question-number-pill">Question {idx + 1}</span>
                <span className={`review-badge ${badgeClass}`}>{badgeLabel}</span>
              </div>

              <h3 className="review-question-text">{item.questionText}</h3>

              <div className="review-options">
                {item.options.map((opt, optIdx) => {
                  const isCorrectOpt = optIdx === item.correctOptionIndex;
                  const isUserChoice = optIdx === item.selectedOptionIndex;

                  let optClass = 'review-option';
                  if (isCorrectOpt) {
                    optClass += ' review-option-correct';
                  } else if (isUserChoice && !item.isCorrect) {
                    optClass += ' review-option-wrong';
                  }

                  return (
                    <div key={optIdx} className={optClass}>
                      <span className="option-letter">{OPTION_LETTERS[optIdx]}</span>
                      <span className="option-text">{opt}</span>
                      <span className="review-option-tags">
                        {isCorrectOpt && (
                          <span className="opt-tag opt-tag-correct">Correct Answer</span>
                        )}
                        {isUserChoice && (
                          <span
                            className={`opt-tag ${
                              isCorrectOpt ? 'opt-tag-correct' : 'opt-tag-wrong'
                            }`}
                          >
                            Your Choice
                          </span>
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
