import { useLanguage } from '../../i18n/LanguageContext';
import React, { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RotateCw, Sparkles } from 'lucide-react';
import complaintService from '../../services/complaintService';
import AiDecisionBadge from '../../components/common/AiDecisionBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import { AuthContext } from '../../context/AuthContext';
import { ComplaintEmptyState, ComplaintPagination } from '../citizen/ComplaintWorkspace';

const AiReviewQueue = () => {
  const { t, formatDate } = useLanguage();
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);
  const [refresh, setRefresh] = useState(0);
  const { user } = useContext(AuthContext);
  const basePath = user?.role === 'ADMIN' ? '/admin' : '/officer';

  useEffect(() => {
    let active = true;
    complaintService.getAiReviewQueue(page, 10).then(response => {
      if (!active) return;
      if (response.success) {
        setResults(response.data);
      } else {
        setError(response.message || 'Failed to load the AI review queue.');
      }
    }).catch(err => {
      if (active) setError(err.response?.data?.message || 'Failed to load the AI review queue.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [page, refresh]);

  const loadPage = next => {
    setLoading(true);
    setError('');
    if (next === page) setRefresh(count => count + 1);
    else setPage(next);
  };

  const complaints = results?.content || [];

  return (
    <div className="case-workspace">
      <header className="page-heading">
        <div className="page-heading-copy">
          <h1>{t('AI review queue')}</h1>
          <p>{t('Confirm or correct the suggested category and department for complaints awaiting review.')}</p>
        </div>
        <div className="page-actions">
          <button type="button" className="btn btn-outline" onClick={() => loadPage(page)} disabled={loading}>
            <RotateCw size={16} aria-hidden="true" /> {t('Refresh')}
          </button>
        </div>
      </header>
      <ErrorMessage message={error} />
      <section className="card case-list-panel" aria-labelledby="ai-queue-heading" aria-busy={loading}>
        <header className="case-panel-heading">
          <div>
            <h2 id="ai-queue-heading">{t('Pending recommendations')}</h2>
            {results && !error && <p>{t('{count} awaiting review', { count: results.totalElements ?? complaints.length })}</p>}
          </div>
        </header>
        {loading && <LoadingSpinner />}
        {!loading && !error && complaints.length === 0 && (
          <ComplaintEmptyState icon={Sparkles} title={t('No pending reviews')}>
            {t('Complaints that need a routing decision will appear here.')}
          </ComplaintEmptyState>
        )}
        {!loading && !error && complaints.length > 0 && (
          <ul className="case-list review-queue-list">
            {complaints.map(complaint => (
              <li key={complaint.id}>
                <div className="review-queue-record">
                  <div className="review-queue-complaint">
                    <strong>{complaint.title}</strong>
                    <span>{complaint.complaintNumber} · {formatDate(complaint.createdAt)}</span>
                  </div>
                  <div className="review-queue-routing">
                    <strong>{t(complaint.categoryName || 'Uncategorized')}</strong>
                    <span>{t(complaint.departmentName || 'Unassigned')}</span>
                  </div>
                  <div className="review-queue-decision">
                    <AiDecisionBadge decision={complaint.aiDecision} />
                    {complaint.aiConfidence != null && <span>{t('{percent}% confidence', { percent: Math.round(complaint.aiConfidence * 100) })}</span>}
                  </div>
                  <Link to={`${basePath}/ai-review/${complaint.id}`} className="btn btn-outline" aria-label={t('Review {title}', { title: complaint.title })}>
                    {t('Review')} <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
        {results && <ComplaintPagination page={page} totalPages={results.totalPages || 0} onChange={loadPage} disabled={loading} />}
      </section>
    </div>
  );
};

export default AiReviewQueue;
