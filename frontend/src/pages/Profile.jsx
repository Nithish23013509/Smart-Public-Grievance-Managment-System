import { useLanguage } from '../i18n/LanguageContext';
import { useContext } from 'react';
import { Hash, LogOut, Mail, Phone } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';

const roleLabels = { CITIZEN: 'Citizen', OFFICER: 'Officer', ADMIN: 'Administrator' };

const Profile = () => {
  const { t } = useLanguage();
  const { user, logout } = useContext(AuthContext);
  if (!user) return null;

  const fields = [
    { icon: Mail, label: 'Email address', value: user.email },
    { icon: Phone, label: 'Mobile number', value: user.mobileNumber || t('Not provided') },
    { icon: Hash, label: 'Account ID', value: user.id },
  ];

  return (
    <div className="account-page">
      <header className="page-heading">
        <div className="page-heading-copy">
          <h1>{t('My profile')}</h1>
          <p>{t('View your account and contact information.')}</p>
        </div>
        <button className="btn btn-outline" type="button" onClick={logout}>
          <LogOut size={17} aria-hidden="true" /> {t('Sign out')}
        </button>
      </header>
      <section className="card account-card" aria-labelledby="account-name">
        <div className="account-summary">
          <span className="portal-avatar" aria-hidden="true">{user.fullName?.charAt(0) || 'U'}</span>
          <div>
            <h2 id="account-name">{user.fullName}</h2>
            <p>{t(roleLabels[user.role])}</p>
          </div>
        </div>
        <dl className="account-details">
          {fields.map(({ icon: Icon, label, value }) => (
            <div className="account-detail" key={label}>
              <span className="surface-icon" aria-hidden="true"><Icon size={18} /></span>
              <div>
                <dt>{t(label)}</dt>
                <dd>{value}</dd>
              </div>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
};

export default Profile;
