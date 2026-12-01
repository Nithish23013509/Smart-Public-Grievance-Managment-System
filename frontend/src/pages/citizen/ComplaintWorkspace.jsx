import { useLanguage } from '../../i18n/LanguageContext';
import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, ClipboardList } from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge';
import { SERVER_BASE_URL } from '../../services/api';
import './ComplaintWorkspace.css';

export function ComplaintList({ complaints, basePath }) {
  const { t, formatDate } = useLanguage();
  return (
    <ul className="case-list">
      {complaints.map(complaint => (
        <li key={complaint.id}>
          <Link className="case-row" to={`${basePath}/complaints/${complaint.id}`}>
            <span className="case-icon"><ClipboardList size={19} aria-hidden="true" /></span>
            <span className="case-row-body">
              <strong>{complaint.title}</strong>
              <span className="case-row-meta">
                <span>{complaint.complaintNumber}</span>
                {complaint.categoryName && <span>{t(complaint.categoryName)}</span>}
              </span>
            </span>
            <time className="case-row-date" dateTime={complaint.createdAt}>{formatDate(complaint.createdAt)}</time>
            <StatusBadge status={complaint.status} />
            <ChevronRight className="case-row-arrow" size={16} aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ComplaintEmptyState({ icon: Icon = ClipboardList, title, children, action }) {
  return (
    <div className="case-empty">
      <span className="case-icon"><Icon size={22} aria-hidden="true" /></span>
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function ComplaintPagination({ page, totalPages, onChange, disabled }) {
  const { t } = useLanguage();
  if (totalPages <= 1) return null;
  return (
    <nav className="case-pagination" aria-label={t('Complaint pages')}>
      <button type="button" className="btn btn-outline" disabled={disabled || page === 0} onClick={() => onChange(page - 1)}>
        <ChevronLeft size={16} aria-hidden="true" /> {t('Previous')}
      </button>
      <span>{t('Page {page} of {total}', { page: page + 1, total: totalPages })}</span>
      <button type="button" className="btn btn-outline" disabled={disabled || page >= totalPages - 1} onClick={() => onChange(page + 1)}>
        {t('Next')} <ChevronRight size={16} aria-hidden="true" />
      </button>
    </nav>
  );
}

export function ComplaintMetrics({ metrics, label }) {
  const { t } = useLanguage();
  return (
    <dl className="case-metrics" aria-label={t(label)}>
      {metrics.map(({ icon: Icon, name, value, note, tone }) => (
        <div key={name} className="case-metric" data-tone={tone}>
          <dt><span className="case-icon"><Icon size={17} aria-hidden="true" /></span>{t(name)}</dt>
          <dd>{value}{note && <small>{t(note)}</small>}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ComplaintTimeline({ history, showAuthor = false }) {
  const { t, formatDate, historyRemark } = useLanguage();
  if (history.length === 0) return <p className="case-muted">{t('Status updates will appear here.')}</p>;
  return (
    <ol className="case-timeline">
      {history.map(entry => (
        <li key={entry.id}>
          <div className="case-timeline-heading">
            <StatusBadge status={entry.newStatus} />
            <time dateTime={entry.changedAt}>{formatDate(entry.changedAt, true)}</time>
          </div>
          {entry.remarks && <p>{historyRemark(entry)}</p>}
          {showAuthor && entry.changedByName && <p className="case-muted">{entry.changedByName}</p>}
        </li>
      ))}
    </ol>
  );
}

export function ComplaintHeading({ back, backLabel, title, status, subtitle, action }) {
  return (
    <>
      <Link to={back} className="case-back"><ArrowLeft size={16} aria-hidden="true" /> {backLabel}</Link>
      <header className="page-heading">
        <div className="page-heading-copy">
          <div className="case-detail-title"><h1>{title}</h1>{status && <StatusBadge status={status} />}</div>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {action && <div className="page-actions">{action}</div>}
      </header>
    </>
  );
}

export function ComplaintFields({ fields }) {
  const { t } = useLanguage();
  return (
    <dl className="case-fields">
      {fields.map(([label, value]) => (
        <div key={label}><dt>{t(label)}</dt><dd>{value || '—'}</dd></div>
      ))}
    </dl>
  );
}

export function ComplaintEvidence({ pictures }) {
  const { t } = useLanguage();
  const available = pictures.filter(([, path]) => path);
  if (available.length === 0) return null;
  return (
    <div className="case-evidence">
      {available.map(([label, path]) => (
        <figure key={label}>
          <img src={`${SERVER_BASE_URL}${path}`} alt={t(label)} loading="lazy" />
          <figcaption>{t(label)}</figcaption>
        </figure>
      ))}
    </div>
  );
}
