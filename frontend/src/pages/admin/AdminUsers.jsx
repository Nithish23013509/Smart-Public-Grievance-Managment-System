import { useLanguage } from '../../i18n/LanguageContext';
import React, { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import userService from '../../services/userService';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import './admin.css';

const roleLabels = { ADMIN: 'Administrator', OFFICER: 'Officer', CITIZEN: 'Citizen' };

const AdminUsers = () => {
  const { t } = useLanguage();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    userService.getAllUsers()
      .then(response => {
        if (!response.success) throw new Error('Could not load users');
        if (active) setUsers(response.data);
      })
      .catch(() => { if (active) setError('Could not load user accounts.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <div className="admin-view">
      <header className="page-heading">
        <div className="page-heading-copy">
          <h1>{t('Users & officers')}</h1>
          <p>{t('Browse the sample accounts and their portal roles.')}</p>
        </div>
      </header>
      <ErrorMessage message={error} />
      <section className="card admin-table-card" aria-labelledby="admin-users-title" aria-busy={loading}>
        <div className="admin-section-heading">
          <h2 className="section-title" id="admin-users-title">{t('Account directory')}</h2>
          {!loading && !error && <span className="admin-count">{users.length} {users.length === 1 ? t('account') : t('accounts')}</span>}
        </div>
        {loading ? <LoadingSpinner /> : !error && (
          users.length ? (
            <div className="data-table-scroll" role="region" aria-label={t('Account directory table')} tabIndex={0}>
              <table className="admin-table admin-directory-table">
                <thead><tr><th scope="col">{t('Name')}</th><th scope="col">{t('Email')}</th><th scope="col">{t('Mobile')}</th><th scope="col">{t('Role')}</th></tr></thead>
                <tbody>
                  {users.map(user => (
                    <tr key={user.id}>
                      <th scope="row">
                        <span className="admin-directory-name">
                          <span className="admin-icon-tile" aria-hidden="true">{user.fullName?.trim().charAt(0).toUpperCase() || '?'}</span>
                          <span><strong>{user.fullName}</strong><small>#{user.id}</small></span>
                        </span>
                      </th>
                      <td>{user.email}</td>
                      <td>{user.mobileNumber}</td>
                      <td><span className={`badge admin-role admin-role--${user.role?.toLowerCase()}`}>{t(roleLabels[user.role] || user.role)}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <div className="empty-state"><Users size={25} aria-hidden="true" /><p>{t('No accounts to display.')}</p></div>
        )}
      </section>
    </div>
  );
};

export default AdminUsers;
