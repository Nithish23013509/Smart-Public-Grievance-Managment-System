import { useLanguage } from '../../i18n/LanguageContext';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, ArrowUpRight, BarChart3, BellRing, Building2, ClipboardList, Users } from 'lucide-react';
import complaintService from '../../services/complaintService';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import './admin.css';

const management = [
  { label: 'Early warnings', description: 'Review district complaint surges', target: '/admin/early-warnings', icon: BellRing },
  { label: 'AI analytics', description: 'Check recommendation performance', target: '/admin/ai-analytics', icon: BarChart3 },
  { label: 'Users & officers', description: 'View accounts and roles', target: '/admin/users', icon: Users },
  { label: 'Departments', description: 'Browse the department directory', target: '/admin/departments', icon: Building2 },
];

const AdminDashboard = () => {
  const { t, formatCount } = useLanguage();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    complaintService.getAllComplaints(0, 10)
      .then(response => {
        if (!response.success) throw new Error('Could not load complaints');
        if (active) setSummary(response.data);
      })
      .catch(() => { if (active) setError('Could not load complaint data.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const complaints = summary?.content ?? [];
  const statuses = [
    { label: 'Unassigned', tone: 'amber', values: ['SUBMITTED'] },
    { label: 'With officers', tone: 'blue', values: ['ASSIGNED', 'IN_PROGRESS'] },
    { label: 'Resolved or closed', tone: 'green', values: ['RESOLVED', 'CLOSED'] },
  ];

  return (
    <div className="admin-view">
      <header className="page-heading">
        <div className="page-heading-copy">
          <h1>{t('Admin overview')}</h1>
          <p>{t('Monitor complaint intake and manage how reports are handled.')}</p>
        </div>
      </header>

      <ErrorMessage message={error} />
      <div className="admin-overview-grid">
        <section className="admin-overview-hero" aria-labelledby="admin-registry-title">
          <ClipboardList aria-hidden="true" className="admin-hero-decoration" />
          <span className="admin-hero-label"><Activity size={16} aria-hidden="true" /> {t('Complaint registry')}</span>
          {summary ? (
            <h2 id="admin-registry-title"><span>{formatCount(summary.totalElements ?? complaints.length)}</span> {t('total complaints')}</h2>
          ) : <h2 id="admin-registry-title">{t('Manage complaints')}</h2>}
          <p>{t('Review citizen reports and assign them to the appropriate departments and officers.')}</p>
          <Link to="/admin/complaints" className="btn admin-hero-button">
            {t('Open complaint registry')} <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </section>

        <section className="card admin-status-summary" aria-labelledby="admin-stage-title">
          <div>
            <h2 className="section-title" id="admin-stage-title">{t('Complaint status')}</h2>
            {summary && <p className="admin-muted">{t('Based on {count} reports in the snapshot below.', { count: complaints.length })}</p>}
          </div>
          {loading ? <LoadingSpinner /> : summary ? (
            <ul className="admin-status-list">
              {statuses.map(({ label, tone, values }) => {
                const count = complaints.filter(complaint => values.includes(complaint.status)).length;
                return (
                  <li className={`admin-status-row admin-status-row--${tone}`} key={label}>
                    <div><span>{t(label)}</span><strong>{count}</strong></div>
                    <div className="admin-bar-track" aria-hidden="true"><span style={{ width: `${complaints.length ? count / complaints.length * 100 : 0}%` }} /></div>
                  </li>
                );
              })}
            </ul>
          ) : <p className="admin-muted">{t('Complaint status is unavailable.')}</p>}
        </section>
      </div>

      <div className="admin-workspace-grid">
        <section className="card admin-snapshot" aria-labelledby="admin-snapshot-title">
          <div className="admin-section-heading">
            <h2 className="section-title" id="admin-snapshot-title">{t('Complaint snapshot')}</h2>
            <Link className="admin-text-link" to="/admin/complaints">{t('View all')} <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          {loading ? <LoadingSpinner /> : complaints.length ? (
            <ul className="admin-activity-list">
              {complaints.map(complaint => (
                <li key={complaint.id}>
                  <Link to={`/admin/complaints/${complaint.id}`}>
                    <span className="admin-activity-copy">
                      <strong>{complaint.title}</strong>
                      <span>{complaint.complaintNumber}{complaint.departmentName && ` · ${t(complaint.departmentName)}`}</span>
                    </span>
                    <StatusBadge status={complaint.status} />
                    <ArrowUpRight className="admin-row-arrow" size={16} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : <div className="empty-state">{error ? t('Complaint data is unavailable.') : t('No complaints have been submitted yet.')}</div>}
        </section>

        <section className="card admin-tools" aria-labelledby="admin-tools-title">
          <h2 className="section-title" id="admin-tools-title">{t('Management tools')}</h2>
          <ul>
            {management.map(({ label, description, target, icon: Icon }) => (
              <li key={target}>
                <Link to={target}>
                  <span className="admin-icon-tile"><Icon size={19} aria-hidden="true" /></span>
                  <span><strong>{t(label)}</strong><small>{t(description)}</small></span>
                  <ArrowUpRight size={16} className="admin-row-arrow" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
};

export default AdminDashboard;
