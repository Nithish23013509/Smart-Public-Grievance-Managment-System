import { useLanguage } from '../../i18n/LanguageContext';
import React, { useContext, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, FileText, Sparkles } from 'lucide-react';
import complaintService from '../../services/complaintService';
import departmentService from '../../services/departmentService';
import AiDecisionBadge from '../../components/common/AiDecisionBadge';
import ConfidenceMeter from '../../components/common/ConfidenceMeter';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import { AuthContext } from '../../context/AuthContext';
import { ComplaintFields, ComplaintHeading } from '../citizen/ComplaintWorkspace';

const parseAlternatives = value => {
  if (!value) return [];
  try {
    const alternatives = JSON.parse(value);
    return Array.isArray(alternatives) ? alternatives : [];
  } catch {
    return [];
  }
};

const AiReviewDetail = () => {
  const { t, formatDate } = useLanguage();
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const queuePath = user?.role === 'ADMIN' ? '/admin/ai-review' : '/officer/ai-review';
  const [complaint, setComplaint] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [acceptAi, setAcceptAi] = useState(true);
  const [overrideReason, setOverrideReason] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [departmentId, setDepartmentId] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      complaintService.getComplaintById(id),
      departmentService.getDepartments(),
      departmentService.getCategories(),
    ]).then(([record, departmentList, categoryList]) => {
      if (!active) return;
      if (record.success) setComplaint(record.data);
      if (departmentList.success) setDepartments(departmentList.data || []);
      if (categoryList.success) setCategories(categoryList.data || []);
    }).catch(() => {
      if (active) setError('Failed to load complaint data.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => navigate(queuePath), 1500);
    return () => window.clearTimeout(timer);
  }, [success, navigate, queuePath]);

  const handleSubmitReview = async event => {
    event.preventDefault();
    if (!acceptAi && !overrideReason.trim()) {
      setError('Enter a reason for changing the recommendation.');
      return;
    }
    if (!acceptAi && (!categoryId || !departmentId)) {
      setError('Choose a category and department to change the recommendation.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const response = await complaintService.submitAiReview(id, {
        acceptAiRecommendation: acceptAi,
        overrideReason: acceptAi ? null : overrideReason,
        categoryId: acceptAi ? null : categoryId,
        departmentId: acceptAi ? null : departmentId,
      });
      if (response.success) {
        setComplaint(response.data);
        setSuccess(acceptAi ? 'Recommendation accepted.' : 'Recommendation updated.');
      } else {
        setError(response.message || 'Failed to submit review.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  const alternatives = parseAlternatives(complaint?.aiAlternativesJson);
  const alreadyReviewed = typeof complaint?.aiReviewAccepted === 'boolean';

  return (
    <div className="case-workspace">
      <ComplaintHeading
        back={queuePath}
        backLabel={t('AI review queue')}
        title={t('Review AI recommendation')}
        status={complaint?.status}
        subtitle={complaint?.complaintNumber}
      />
      {success && <p role="status" className="case-review-success"><CheckCircle2 size={18} aria-hidden="true" /> {t(success)}</p>}
      <ErrorMessage message={error || (!complaint ? 'Complaint not found.' : '')} />
      {complaint && (
        <div className="case-detail-grid">
          <div className="case-detail-stack">
            <section className="card case-detail-card">
              <h2><FileText size={19} aria-hidden="true" /> {complaint.title}</h2>
              <p className="case-description">{complaint.description}</p>
              <p className="case-muted review-case-meta">{t(complaint.districtName)}{complaint.districtName && ' · '}{formatDate(complaint.createdAt)}</p>
            </section>
            <section className="card case-detail-card case-action-panel">
              <h2><CheckCircle2 size={19} aria-hidden="true" /> {t('Review decision')}</h2>
              {alreadyReviewed ? (
                <div className="case-review-summary">
                  <strong>{complaint.aiReviewAccepted ? t('Recommendation accepted') : t('Recommendation overridden')}</strong>
                  {complaint.aiOverrideReason && <p>{complaint.aiOverrideReason}</p>}
                </div>
              ) : (
                <form onSubmit={handleSubmitReview}>
                  <fieldset className="review-choice-group">
                    <legend>{t('How should this complaint be routed?')}</legend>
                    <label className="review-choice">
                      <input type="radio" name="decision" checked={acceptAi} onChange={() => setAcceptAi(true)} />
                      <span><strong>{t('Accept recommendation')}</strong><small>{t(complaint.categoryName)} · {t(complaint.departmentName)}</small></span>
                    </label>
                    <label className="review-choice">
                      <input type="radio" name="decision" checked={!acceptAi} onChange={() => setAcceptAi(false)} />
                      <span><strong>{t('Change the routing')}</strong><small>{t('Select a different category and department.')}</small></span>
                    </label>
                  </fieldset>
                  {!acceptAi && (
                    <>
                      <div className="complaint-field-grid">
                        <div className="form-group">
                          <label className="form-label" htmlFor="review-category">{t('Category')}</label>
                          <select id="review-category" className="form-control" value={categoryId} onChange={event => setCategoryId(event.target.value)} required>
                            <option value="">{t('Select a category')}</option>
                            {categories.map(category => <option key={category.id} value={category.id}>{t(category.name)}</option>)}
                          </select>
                        </div>
                        <div className="form-group">
                          <label className="form-label" htmlFor="review-department">{t('Department')}</label>
                          <select id="review-department" className="form-control" value={departmentId} onChange={event => setDepartmentId(event.target.value)} required>
                            <option value="">{t('Select a department')}</option>
                            {departments.map(department => <option key={department.id} value={department.id}>{t(department.name)}</option>)}
                          </select>
                        </div>
                      </div>
                      <div className="form-group">
                        <label className="form-label" htmlFor="review-reason">{t('Reason for changing the routing')}</label>
                        <textarea id="review-reason" className="form-control" rows={4} value={overrideReason}
                          onChange={event => setOverrideReason(event.target.value)} required />
                      </div>
                    </>
                  )}
                  <div className="page-actions">
                    <Link to={queuePath} className="btn btn-outline">{t('Cancel')}</Link>
                    <button type="submit" className="btn btn-primary" disabled={submitting}>
                      {submitting ? t('Saving…') : acceptAi ? t('Accept and route') : t('Update and route')}
                    </button>
                  </div>
                </form>
              )}
            </section>
          </div>
          <aside className="case-detail-stack" aria-label={t('Routing information')}>
            <section className="card case-detail-card">
              <h2><Sparkles size={19} aria-hidden="true" /> {t('Suggested routing')}</h2>
              <div className="case-recommendation-badge"><AiDecisionBadge decision={complaint.aiDecision} /></div>
              <ConfidenceMeter confidence={complaint.aiConfidence} />
              <div className="review-case-meta">
                <ComplaintFields fields={[
                  ['Category', t(complaint.categoryName)],
                  ['Department', t(complaint.departmentName)],
                ]} />
              </div>
            </section>
            {alternatives.length > 0 && (
              <section className="card case-detail-card">
                <h2>{t('Other suggestions')}</h2>
                <ul className="review-alternatives">
                  {alternatives.map((alternative, index) => (
                    <li key={index}>
                      <div>
                        <strong>{t(alternative.category || alternative.department || '—')}</strong>
                        {alternative.category && alternative.department && <span>{t(alternative.department)}</span>}
                      </div>
                      {alternative.confidence != null && <b>{Math.round(alternative.confidence * 100)}%</b>}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </aside>
        </div>
      )}
    </div>
  );
};

export default AiReviewDetail;
