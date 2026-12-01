import React, { useEffect, useState } from 'react';
import { Activity, BellRing, Download, RefreshCw } from 'lucide-react';
import complaintService from '../../services/complaintService';
import ErrorMessage from '../../components/common/ErrorMessage';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import './admin.css';

const emptyMessages = {
  INSUFFICIENT_HISTORY: 'Early warnings need at least 28 days of complaint history.',
  NO_ACTIVITY: 'No complaints were submitted in the last 28 complete days.',
  RECENT_SPIKE: 'No recent spikes met the alert threshold.',
  XGBOOST: 'No groups met the forecast alert threshold.',
};

const formatDate = (date) =>
  new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(date));

const warningMetrics = [
  { label: 'Reports in last 7 days', value: alert => alert.recentReports },
  { label: 'Weekly baseline', value: alert => alert.baseline.toFixed(1) },
  { label: 'Surge threshold', value: alert => alert.surgeThreshold },
];
const scoreMetric = { label: 'Model score', value: alert => `${Math.round(alert.modelScore * 100)}%` };

const EarlyWarnings = () => {
  const [warnings, setWarnings] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [exportError, setExportError] = useState('');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    complaintService.getEarlyWarnings(controller.signal)
      .then(setWarnings)
      .catch(() => {
        if (!controller.signal.aborted) setLoadError('Could not load early warnings.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [refresh]);

  const refreshWarnings = () => {
    setLoading(true);
    setLoadError('');
    setRefresh(value => value + 1);
  };

  const downloadHistory = async () => {
    setExporting(true);
    setExportError('');
    try {
      const csv = await complaintService.exportEarlyWarningHistory();
      const url = URL.createObjectURL(csv);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'complaint-counts.csv';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setExportError('Could not download complaint counts.');
    } finally {
      setExporting(false);
    }
  };

  const isForecast = warnings?.mode === 'XGBOOST';
  const isRecentSpike = warnings?.mode === 'RECENT_SPIKE';
  const metrics = isForecast ? [...warningMetrics, scoreMetric] : warningMetrics;

  return (
    <div className="admin-view">
      <header className="page-heading">
        <div className="page-heading-copy">
          <h1>Early warnings</h1>
          <p>Monitor complaint surges by district and category.</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-outline" onClick={refreshWarnings} disabled={loading}>
            <RefreshCw size={16} aria-hidden="true" /> Refresh
          </button>
          <button className="btn btn-primary" onClick={downloadHistory} disabled={exporting}>
            <Download size={16} aria-hidden="true" /> {exporting ? 'Exporting…' : 'Export daily counts'}
          </button>
        </div>
      </header>

      <ErrorMessage message={loadError} />
      <ErrorMessage message={exportError} />
      {loading && <LoadingSpinner />}
      {!loading && !loadError && warnings && (
        <div className="admin-alert-layout">
          {(isForecast || isRecentSpike) && (
            <section className={`admin-warning-summary${isRecentSpike ? ' admin-warning-summary--observed' : ''}`} aria-labelledby="warning-mode-title">
              <div>
                <h2 id="warning-mode-title"><Activity size={20} aria-hidden="true" />{isForecast ? 'Seven-day XGBoost forecast' : 'Recent complaint spikes'}</h2>
                {isForecast ? (
                  <p>{formatDate(warnings.asOf)} to {formatDate(warnings.forecastThrough)}</p>
                ) : (
                  <p>The XGBoost forecast is unavailable. These alerts compare the last complete week with the preceding three weeks.</p>
                )}
              </div>
              <dl className="admin-warning-totals">
                <div><dt>Alerts</dt><dd>{warnings.alerts.length}</dd></div>
                <div><dt>Groups evaluated</dt><dd>{warnings.groupsEvaluated}</dd></div>
              </dl>
            </section>
          )}
          <section className="card admin-table-card" aria-labelledby="complaint-surge-title">
            <div className="admin-section-heading"><h2 className="section-title" id="complaint-surge-title">Complaint surge alerts</h2></div>
            {warnings.alerts.length === 0 ? (
              <div className="empty-state"><BellRing size={25} aria-hidden="true" /><p>{emptyMessages[warnings.mode]}</p></div>
            ) : (
              <>
                <div className="data-table-scroll admin-warning-desktop" role="region" aria-label="Complaint surge alerts table" tabIndex={0}>
                  <table className="admin-table admin-alert-table">
                    <thead>
                      <tr>
                        <th scope="col">District</th>
                        <th scope="col">Category</th>
                        {metrics.map(({ label }) => <th scope="col" key={label}>{label}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {warnings.alerts.map(alert => (
                        <tr key={`${alert.districtId}-${alert.categoryId}`}>
                          <th scope="row">{alert.districtName}</th>
                          <td>{alert.categoryName}</td>
                          {metrics.map(metric => (
                            <td key={metric.label}>
                              {metric === scoreMetric ? <span className="admin-count">{metric.value(alert)}</span> : metric.value(alert)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <ul className="admin-warning-cards">
                  {warnings.alerts.map(alert => (
                    <li key={`${alert.districtId}-${alert.categoryId}`}>
                      <h3>{alert.districtName}</h3>
                      <p>{alert.categoryName}</p>
                      <dl>
                        {metrics.map(({ label, value }) => (
                          <div key={label}><dt>{label}</dt><dd>{value(alert)}</dd></div>
                        ))}
                      </dl>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
};

export default EarlyWarnings;
