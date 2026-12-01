import { useLanguage } from '../../i18n/LanguageContext';
import React, { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ClipboardList, Clock, Shield, Sparkles } from 'lucide-react';
import complaintService from '../../services/complaintService';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import { AuthContext } from '../../context/AuthContext';
import { ComplaintEmptyState, ComplaintList, ComplaintMetrics } from '../citizen/ComplaintWorkspace';

const filters = [
  { key: 'all', label: 'All cases' },
  { key: 'ASSIGNED', label: 'New assignments' },
  { key: 'IN_PROGRESS', label: 'In progress' },
  { key: 'resolved', label: 'Resolved or closed' },
];

const isResolved = complaint => complaint.status === 'RESOLVED' || complaint.status === 'CLOSED';

const OfficerDashboard = () => {
  const { t } = useLanguage();
  const { user } = useContext(AuthContext);
  const [snapshot, setSnapshot] = useState(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    let active = true;
    complaintService.getOfficerComplaints(null, 0, 10).then(response => {
      if (!active) return;
      if (response.success) {
        setSnapshot(response.data);
      } else {
        setError(response.message || 'Failed to load assigned complaints.');
      }
    }).catch(() => {
      if (active) setError('Failed to load assigned complaints.');
    });
    return () => { active = false; };
  }, []);

  const firstName = user?.fullName?.trim().split(/\s+/)[0] || t('Officer');
  const complaints = snapshot?.content || [];
  const assigned = complaints.filter(complaint => complaint.status === 'ASSIGNED');
  const other = complaints.filter(complaint => complaint.status !== 'ASSIGNED');
  const visible = filter === 'all'
    ? [...assigned, ...other]
    : complaints.filter(complaint => filter === 'resolved' ? isResolved(complaint) : complaint.status === filter);
  const resolved = complaints.filter(isResolved).length;
  const inProgress = complaints.filter(complaint => complaint.status === 'IN_PROGRESS').length;
  const note = snapshot?.totalElements > complaints.length ? 'of cases shown' : undefined;

  return (
    <div className="case-workspace">
      <header className="case-hero">
        <div>
          <span className="case-hero-label"><Shield size={15} aria-hidden="true" /> {t('Officer dashboard')}</span>
          <h1>{t('Welcome, {name}.', { name: firstName })}</h1>
          <p>{t('Review new assignments and keep citizens informed as work progresses.')}</p>
        </div>
        <Link to="/officer/ai-review" className="btn case-hero-link">
          <Sparkles size={17} aria-hidden="true" /> {t('AI review queue')} <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </header>

      <ErrorMessage message={error} />
      {!snapshot && !error && <LoadingSpinner />}
      {snapshot && (
        <ComplaintMetrics label="Assigned complaint summary" metrics={[
          { icon: ClipboardList, name: 'New assignments', value: assigned.length, note, tone: 'attention' },
          { icon: Clock, name: 'In progress', value: inProgress, note, tone: 'progress' },
          { icon: CheckCircle2, name: 'Resolved or closed', value: resolved, note, tone: 'done' },
        ]} />
      )}

      <section className="card case-list-panel" aria-labelledby="officer-cases-heading">
        <header className="case-panel-heading">
          <div>
            <h2 id="officer-cases-heading">{t('Assigned complaints')}</h2>
            {snapshot && <p>{t('Showing {count} of {total} assigned cases.', { count: complaints.length, total: snapshot.totalElements ?? complaints.length })}</p>}
          </div>
        </header>
        {snapshot && complaints.length > 0 && (
          <div className="case-status-controls" role="group" aria-label={t('Filter displayed complaints by status')}>
            {filters.map(({ key, label }) => (
              <button type="button" key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>
                {t(label)}
              </button>
            ))}
          </div>
        )}
        {visible.length > 0 && <ComplaintList complaints={visible} basePath="/officer" />}
        {snapshot && visible.length === 0 && (
          <ComplaintEmptyState title={filter === 'all' ? t('No complaints assigned') : t('No matching complaints')}>
            {filter === 'all' ? t('New assignments will appear here.') : t('Choose another status to see other cases.')}
          </ComplaintEmptyState>
        )}
      </section>
    </div>
  );
};

export default OfficerDashboard;
