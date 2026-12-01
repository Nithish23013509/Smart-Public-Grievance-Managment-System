import { useLanguage } from '../../i18n/LanguageContext';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ChartNoAxesColumn, RefreshCw } from 'lucide-react';
import complaintService from '../../services/complaintService';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import './admin.css';

const Distribution = ({ title, entries }) => {
  const { t, formatCount } = useLanguage();
  const ordered = Object.entries(entries ?? {}).sort(([, a], [, b]) => b - a);
  const largest = ordered[0]?.[1] || 1;
  return (
    <section className="card admin-distribution">
      <h2 className="section-title">{title}</h2>
      {ordered.length ? (
        <ol className="admin-status-list">
          {ordered.map(([name, value]) => (
            <li className="admin-status-row" key={name}>
              <div><span>{t(name)}</span><strong>{formatCount(value)}</strong></div>
              <div className="admin-bar-track" aria-hidden="true"><span style={{ width: `${value / largest * 100}%` }} /></div>
            </li>
          ))}
        </ol>
      ) : <p className="admin-muted">{t('No reports to show.')}</p>}
    </section>
  );
};

const AiAnalyticsDashboard = () => {
  const { t, formatCount } = useLanguage();
  const [data, setData] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    complaintService.getAiAnalytics()
      .then(response => {
        if (!response.success) throw new Error('Could not load analytics');
        if (active) setData(response.data);
      })
      .catch(error => {
        if (active) setError(error.response?.data?.message || 'Could not load AI analytics.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [refresh]);

  const refreshAnalytics = () => {
    setError('');
    setLoading(true);
    setRefresh(value => value + 1);
  };

  const accepted = data?.aiAcceptedCount ?? 0;
  const overrides = data?.manualOverridesCount ?? 0;
  const reviewed = accepted + overrides;
  const decisions = [
    { label: 'Automatically recommended', value: data?.autoRecommendedCount ?? 0, tone: 'green' },
    { label: 'Review required', value: data?.reviewRequiredCount ?? 0, tone: 'amber' },
    { label: 'Low confidence', value: data?.lowConfidenceCount ?? 0, tone: 'red' },
  ];
  const decisionTotal = decisions.reduce((total, decision) => total + decision.value, 0);
  const metrics = [
    { label: 'AI-routed complaints', value: formatCount(data?.totalAiRoutedComplaints ?? 0) },
    { label: 'Average confidence', value: data?.averageConfidence == null ? '—' : `${Math.round(data.averageConfidence * 100)}%` },
    { label: 'Acceptance rate', value: reviewed ? `${Math.round(accepted / reviewed * 100)}%` : '—' },
    { label: 'Manual overrides', value: formatCount(overrides) },
  ];

  return (
    <div className="admin-view">
      <header className="page-heading">
        <div className="page-heading-copy">
          <h1>{t('AI analytics')}</h1>
          <p>{t('Monitor routing decisions and the results of human review.')}</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-outline" onClick={refreshAnalytics} disabled={loading}><RefreshCw size={16} aria-hidden="true" /> {t('Refresh')}</button>
          <Link className="btn btn-primary" to="/admin/ai-review">{t('AI review queue')} <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div>
      </header>
      <ErrorMessage message={error} />
      {loading && <LoadingSpinner />}
      {!loading && !error && !data && <div className="card empty-state"><ChartNoAxesColumn size={25} aria-hidden="true" /><p>{t('No analytics data available.')}</p></div>}
      {!loading && !error && data && (
        <>
          <dl className="admin-metrics">
            {metrics.map(metric => (
              <div className="card admin-metric" key={metric.label}>
                <dt>{t(metric.label)}</dt><dd>{metric.value}</dd>
              </div>
            ))}
          </dl>
          <section className="card admin-decision-card" aria-labelledby="admin-decisions-title">
            <div className="admin-section-heading">
              <h2 id="admin-decisions-title" className="section-title">{t('Routing decisions')}</h2>
              <span className="admin-count">{formatCount(decisionTotal)} {t('decisions')}</span>
            </div>
            {decisionTotal > 0 && (
              <div className="admin-segmented-track" aria-hidden="true">
                {decisions.map(({ label, value, tone }) => (
                  <span key={label} className={`admin-tone--${tone}`} style={{ flexGrow: value }} />
                ))}
              </div>
            )}
            <ul className="admin-decision-legend">
              {decisions.map(({ label, value, tone }) => (
                <li key={label} className={`admin-tone--${tone}`}><span>{t(label)}</span><strong>{formatCount(value)}</strong></li>
              ))}
            </ul>
          </section>
          <div className="admin-distribution-grid">
            <Distribution title={t('Complaints by department')} entries={data.departmentWiseDistribution} />
            <Distribution title={t('Complaints by category')} entries={data.categoryWiseDistribution} />
          </div>
        </>
      )}
    </div>
  );
};

export default AiAnalyticsDashboard;
