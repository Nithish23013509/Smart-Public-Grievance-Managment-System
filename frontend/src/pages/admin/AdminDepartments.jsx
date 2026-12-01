import { useLanguage } from '../../i18n/LanguageContext';
import React, { useEffect, useState } from 'react';
import { Building2 } from 'lucide-react';
import departmentService from '../../services/departmentService';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import './admin.css';

const AdminDepartments = () => {
  const { t } = useLanguage();
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    departmentService.getDepartments()
      .then(response => {
        if (!response.success) throw new Error('Could not load departments');
        if (active) setDepartments(response.data);
      })
      .catch(() => { if (active) setError('Could not load departments.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <div className="admin-view">
      <header className="page-heading">
        <div className="page-heading-copy">
          <h1>{t('Departments')}</h1>
          <p>{t('Browse government departments in the complaint assignment directory.')}</p>
        </div>
      </header>
      <ErrorMessage message={error} />
      <section className="card admin-table-card" aria-labelledby="admin-departments-title" aria-busy={loading}>
        <div className="admin-section-heading">
          <h2 className="section-title" id="admin-departments-title">{t('Department directory')}</h2>
          {!loading && !error && <span className="admin-count">{departments.length} {departments.length === 1 ? t('department') : t('departments')}</span>}
        </div>
        {loading ? <LoadingSpinner /> : !error && (
          departments.length ? (
            <div className="data-table-scroll" role="region" aria-label={t('Department directory table')} tabIndex={0}>
              <table className="admin-table admin-directory-table">
                <thead><tr><th scope="col">{t('Department')}</th><th scope="col">{t('Code')}</th></tr></thead>
                <tbody>
                  {departments.map(department => (
                    <tr key={department.id}>
                      <th scope="row">
                        <span className="admin-directory-name">
                          <span className="admin-icon-tile"><Building2 size={19} aria-hidden="true" /></span>
                          <span><strong>{t(department.name)}</strong><small>#{department.id}</small></span>
                        </span>
                      </th>
                      <td>{department.code ? <span className="admin-count">{department.code}</span> : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <div className="empty-state"><Building2 size={25} aria-hidden="true" /><p>{t('No departments are listed.')}</p></div>
        )}
      </section>
    </div>
  );
};

export default AdminDepartments;
