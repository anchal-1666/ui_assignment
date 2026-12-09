import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../api/client';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

const EMPTY_FORM = {
  questionText: '',
  category: 'General',
  options: ['', '', '', ''],
  correctOptionIndex: 0,
};

export default function AdminPage() {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadQuestions = useCallback(async () => {
    setError('');
    try {
      const data = await apiRequest('/admin/questions');
      setQuestions(data.questions || []);
    } catch (err) {
      setError(err.message || 'Failed to load questions.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  const filteredQuestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return questions;
    return questions.filter(
      (item) =>
        item.questionText.toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q)
    );
  }, [questions, searchQuery]);

  const handleOptionChange = (index, value) => {
    setForm((prev) => {
      const nextOptions = [...prev.options];
      nextOptions[index] = value;
      return { ...prev, options: nextOptions };
    });
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const handleEdit = (question) => {
    setError('');
    setSuccess('');
    setEditingId(question._id);
    setForm({
      questionText: question.questionText,
      category: question.category || 'General',
      options: [...question.options],
      correctOptionIndex: question.correctOptionIndex,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const trimmedQuestion = form.questionText.trim();
    const cleanedOptions = form.options.map((opt) => opt.trim());

    if (trimmedQuestion.length < 5) {
      setError('Question text must be at least 5 characters.');
      return;
    }

    if (cleanedOptions.some((opt) => opt.length === 0)) {
      setError('All 4 options must be filled in.');
      return;
    }

    const payload = {
      questionText: trimmedQuestion,
      category: form.category.trim() || 'General',
      options: cleanedOptions,
      correctOptionIndex: Number(form.correctOptionIndex),
    };

    setSaving(true);
    try {
      if (editingId) {
        const data = await apiRequest(`/admin/questions/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setQuestions((prev) =>
          prev.map((q) => (q._id === editingId ? data.question : q))
        );
        setSuccess('Question updated successfully.');
      } else {
        const data = await apiRequest('/admin/questions', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setQuestions((prev) => [data.question, ...prev]);
        setSuccess('Question added successfully.');
      }
      resetForm();
    } catch (err) {
      setError(err.message || 'Could not save question.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    setError('');
    setSuccess('');
    setDeletingId(id);

    try {
      await apiRequest(`/admin/questions/${id}`, { method: 'DELETE' });
      setQuestions((prev) => prev.filter((q) => q._id !== id));
      if (editingId === id) {
        resetForm();
      }
      setConfirmDeleteId(null);
      setSuccess('Question deleted successfully.');
    } catch (err) {
      setError(err.message || 'Could not delete question.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="container page-content dashboard-stack">
      <section className="admin-header">
        <div>
          <h1 className="page-title">Admin Question Bank</h1>
          <p className="page-subtitle">
            Add, edit, and delete MCQs used in the 10-question student tests.
          </p>
        </div>
        <div className="admin-count-pill">
          Total Questions: <strong>{questions.length}</strong>
        </div>
      </section>

      {questions.length < 10 && !loading && (
        <div className="alert alert-error" role="alert">
          At least <strong>10 questions</strong> are required in the database for students to start
          a test (currently {questions.length}).
        </div>
      )}

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="alert alert-success" role="status">
          {success}
        </div>
      )}

      <div className="admin-layout">
        <section className="card admin-form-card">
          <div className="section-head">
            <h2>{editingId ? 'Edit Question' : 'Add New Question'}</h2>
            {editingId && (
              <button type="button" className="btn btn-gray btn-sm" onClick={resetForm}>
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="form-stack">
            <div className="form-group">
              <label htmlFor="q-text">Question Text</label>
              <textarea
                id="q-text"
                rows={3}
                required
                placeholder="Enter the multiple-choice question..."
                value={form.questionText}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, questionText: e.target.value }))
                }
              />
            </div>

            <div className="form-group">
              <label htmlFor="q-category">Category</label>
              <input
                id="q-category"
                type="text"
                placeholder="e.g. React, MongoDB, JavaScript"
                value={form.category}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, category: e.target.value }))
                }
              />
            </div>

            <div className="admin-options-inputs">
              {form.options.map((optVal, idx) => (
                <div key={idx} className="form-group">
                  <label htmlFor={`q-opt-${idx}`}>Option {OPTION_LETTERS[idx]}</label>
                  <input
                    id={`q-opt-${idx}`}
                    type="text"
                    required
                    placeholder={`Enter option ${OPTION_LETTERS[idx]}`}
                    value={optVal}
                    onChange={(e) => handleOptionChange(idx, e.target.value)}
                  />
                </div>
              ))}
            </div>

            <div className="form-group">
              <label htmlFor="q-correct">Correct Answer</label>
              <select
                id="q-correct"
                value={form.correctOptionIndex}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    correctOptionIndex: Number(e.target.value),
                  }))
                }
              >
                {OPTION_LETTERS.map((letter, idx) => (
                  <option key={letter} value={idx}>
                    Option {letter}
                    {form.options[idx]?.trim() ? ` — ${form.options[idx].trim()}` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="admin-form-actions">
              <button
                type="submit"
                className={`btn ${editingId ? 'btn-blue' : 'btn-green'} btn-block`}
                disabled={saving}
              >
                {saving
                  ? 'Saving...'
                  : editingId
                  ? 'Update Question'
                  : 'Add Question'}
              </button>
            </div>
          </form>
        </section>

        <section className="card admin-list-card">
          <div className="admin-list-toolbar">
            <h2>All Questions ({filteredQuestions.length})</h2>
            <input
              type="search"
              className="admin-search-input"
              placeholder="Search by question or category..."
              aria-label="Search questions"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {loading ? (
            <div className="loading-card">Loading questions...</div>
          ) : filteredQuestions.length === 0 ? (
            <div className="empty-state">
              {questions.length === 0
                ? 'No questions in the database yet. Add your first question using the form.'
                : 'No questions match your search filter.'}
            </div>
          ) : (
            <div className="admin-question-list">
              {filteredQuestions.map((q, idx) => (
                <article
                  key={q._id}
                  className={`admin-q-item ${editingId === q._id ? 'editing' : ''}`}
                >
                  <div className="admin-q-top">
                    <div className="admin-q-badges">
                      <span className="question-number-pill">#{idx + 1}</span>
                      <span className="category-pill">{q.category || 'General'}</span>
                    </div>

                    <div className="admin-q-actions">
                      <button
                        type="button"
                        className="btn btn-gray btn-sm"
                        onClick={() => handleEdit(q)}
                      >
                        Edit
                      </button>

                      {confirmDeleteId === q._id ? (
                        <div className="confirm-delete-row">
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={deletingId === q._id}
                            onClick={() => handleDelete(q._id)}
                          >
                            {deletingId === q._id ? 'Deleting...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-gray btn-sm"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-danger-soft btn-sm"
                          onClick={() => setConfirmDeleteId(q._id)}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>

                  <h3 className="admin-q-text">{q.questionText}</h3>

                  <div className="admin-q-options">
                    {q.options.map((opt, optIdx) => {
                      const isCorrect = optIdx === q.correctOptionIndex;
                      return (
                        <div
                          key={optIdx}
                          className={`admin-q-opt ${isCorrect ? 'is-correct' : ''}`}
                        >
                          <span className="admin-opt-letter">{OPTION_LETTERS[optIdx]}.</span>
                          <span>{opt}</span>
                          {isCorrect && <span className="opt-tag opt-tag-correct">Correct</span>}
                        </div>
                      );
                    })}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
