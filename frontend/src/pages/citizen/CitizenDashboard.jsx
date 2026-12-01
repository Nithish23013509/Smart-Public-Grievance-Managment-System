import { useLanguage } from '../../i18n/LanguageContext';
import React, { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCircle2, ChevronRight, ClipboardList, Clock, Files, Landmark, Plus } from 'lucide-react';
import complaintService from '../../services/complaintService';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import { AuthContext } from '../../context/AuthContext';
import { ComplaintEmptyState, ComplaintList, ComplaintMetrics } from './ComplaintWorkspace';

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

const CitizenDashboard = () => {
  const { t } = useLanguage();
  const { user } = useContext(AuthContext);
  const [snapshot, setSnapshot] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    complaintService.getMyComplaints(0, 5).then(response => {
      if (!active) return;
      if (response.success) {
        setSnapshot(response.data);
      } else {
        setError(response.message || 'Failed to load dashboard data.');
      }
    }).catch(() => {
      if (active) setError('Failed to load dashboard data.');
    });
    return () => { active = false; };
  }, []);

  const firstName = user?.fullName?.trim().split(/\s+/)[0] || t('Citizen');
  const complaints = snapshot?.content || [];
  const count = status => complaints.filter(complaint => complaint.status === status).length;
  const metricNote = snapshot?.totalElements > complaints.length ? 'of latest 5' : undefined;
  const metrics = [
    { icon: Files, name: 'Total complaints', value: snapshot?.totalElements ?? complaints.length },
    { icon: Clock, name: 'In progress', value: count('IN_PROGRESS'), note: metricNote, tone: 'progress' },
    { icon: CheckCircle2, name: 'Resolved', value: count('RESOLVED'), note: metricNote, tone: 'done' },
    { icon: ClipboardList, name: 'Closed', value: count('CLOSED'), note: metricNote },
  ];

  return (
    <div className="case-workspace">
      <header className="case-hero">
        <div>
          <span className="case-hero-label"><Landmark size={15} aria-hidden="true" /> {t('Citizen dashboard')}</span>
          <h1>{t(getGreeting())}, {firstName}.</h1>
          <p>{t('Report a local issue and follow the response in one place.')}</p>
        </div>
        <Link to="/citizen/complaints/new" className="btn case-hero-link">
          <Plus size={17} aria-hidden="true" /> {t('New complaint')}
        </Link>
      </header>

      <ErrorMessage message={error} />
      {!snapshot && !error && <LoadingSpinner />}
      {snapshot && <ComplaintMetrics metrics={metrics} label="Complaint summary" />}

      <div className="case-dashboard-grid">
        <section className="card case-list-panel" aria-labelledby="citizen-recent-heading">
          <header className="case-panel-heading">
            <div>
              <h2 id="citizen-recent-heading">{t('Recent complaints')}</h2>
              <p>{t('Track the latest status of your submissions.')}</p>
            </div>
            <Link to="/citizen/complaints" className="btn btn-outline">
              {t('View all')} <ChevronRight size={16} aria-hidden="true" />
            </Link>
          </header>
          {complaints.length > 0 && <ComplaintList complaints={complaints} basePath="/citizen" />}
          {snapshot && complaints.length === 0 && (
            <ComplaintEmptyState title={t('No complaints yet')}>
              {t('Your submissions will appear here once you file a complaint.')}
            </ComplaintEmptyState>
          )}
        </section>

        <aside className="card case-side-panel" aria-labelledby="citizen-shortcuts-heading">
          <h2 id="citizen-shortcuts-heading">{t('Quick links')}</h2>
          <Link to="/citizen/complaints" className="case-side-link">
            <span className="case-icon"><ClipboardList size={18} aria-hidden="true" /></span>
            {t('My complaints')}
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
          <Link to="/citizen/notifications" className="case-side-link">
            <span className="case-icon"><Bell size={18} aria-hidden="true" /></span>
            {t('Notifications')}
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        </aside>
      </div>
    </div>
  );
};

export default CitizenDashboard;
