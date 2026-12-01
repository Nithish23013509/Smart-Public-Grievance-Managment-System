import { useLanguage } from '../../i18n/LanguageContext';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderOpen, Plus } from 'lucide-react';
import complaintService from '../../services/complaintService';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import { ComplaintEmptyState, ComplaintList, ComplaintPagination } from './ComplaintWorkspace';

const MyComplaints = () => {
  const { t } = useLanguage();
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);

  useEffect(() => {
    let active = true;
    complaintService.getMyComplaints(page, 10).then(response => {
      if (!active) return;
      if (response.success) {
        setResults(response.data);
        setError('');
      } else {
        setError(response.message || 'Failed to load complaints.');
      }
    }).catch(() => {
      if (active) setError('Failed to load complaints.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [page]);

  const changePage = nextPage => {
    setLoading(true);
    setError('');
    setPage(nextPage);
  };

  const complaints = results?.content || [];

  return (
    <div className="case-workspace">
      <header className="page-heading">
        <div className="page-heading-copy">
          <h1>{t('My complaints')}</h1>
          <p>{t('View your complaint history and check the status of each report.')}</p>
        </div>
        <div className="page-actions">
          <Link to="/citizen/complaints/new" className="btn btn-primary">
            <Plus size={17} aria-hidden="true" /> {t('New complaint')}
          </Link>
        </div>
      </header>

      <ErrorMessage message={error} />
      <section className="card case-list-panel" aria-labelledby="my-complaints-heading" aria-busy={loading}>
        <header className="case-panel-heading">
          <div>
            <h2 id="my-complaints-heading">{t('Complaint history')}</h2>
            {results && <p>{t('{count} submitted', { count: results.totalElements ?? complaints.length })}</p>}
          </div>
        </header>
        {loading && <LoadingSpinner />}
        {!loading && !error && complaints.length > 0 && <ComplaintList complaints={complaints} basePath="/citizen" />}
        {!loading && !error && complaints.length === 0 && (
          <ComplaintEmptyState icon={FolderOpen} title={t('No complaints yet')}>
            {t('Submit a report to see it here.')}
          </ComplaintEmptyState>
        )}
        {results && (
          <ComplaintPagination
            page={page}
            totalPages={results.totalPages || 1}
            onChange={changePage}
            disabled={loading}
          />
        )}
      </section>
    </div>
  );
};

export default MyComplaints;
