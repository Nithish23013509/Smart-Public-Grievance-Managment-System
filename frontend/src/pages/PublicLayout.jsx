import { useLanguage } from '../i18n/LanguageContext';
import LanguageSelect from '../components/common/LanguageSelect';
import React, { useContext, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Landmark } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import './public.css';

const portalPaths = {
  CITIZEN: '/citizen/dashboard',
  OFFICER: '/officer/dashboard',
  ADMIN: '/admin/dashboard',
};

export const getPortalPath = (role) => portalPaths[role] || '/';

export const usePortalRedirect = () => {
  const { isAuthenticated, user } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated && user && portalPaths[user.role]) {
      navigate(getPortalPath(user.role), { replace: true });
    }
  }, [isAuthenticated, user, navigate]);
};

function PublicBrand() {
  const { t } = useLanguage();
  return (
    <Link to="/" className="civic-brand" aria-label={t('SmartGrievance home')}>
      <span className="civic-brand-icon"><Landmark size={22} aria-hidden="true" /></span>
      <span>SmartGrievance<small>{t('Public Complaint Portal')}</small></span>
    </Link>
  );
}

export function PublicHeader() {
  const { t } = useLanguage();
  return (
    <header className="civic-masthead">
      <div className="civic-container civic-masthead-inner">
        <PublicBrand />

        <div className="public-header-actions">
          <LanguageSelect />
          <Link to="/" className="civic-back">
            <ArrowLeft size={17} aria-hidden="true" /> {t('Back to home')}
          </Link>
        </div>
      </div>
    </header>
  );
}

export function AuthLayout({ title, description, children, footer }) {
  const { t } = useLanguage();
  return (
    <div className="civic-public">
      <PublicHeader />
      <main className="civic-container civic-auth">
        <aside className="civic-auth-photo" aria-hidden="true">
          <div>
            <span className="civic-brand-icon"><Landmark size={23} /></span>
            <p>{t('Civic issues, handled in one place.')}</p>
          </div>
        </aside>
        <section className="civic-auth-content" aria-labelledby="auth-title">
          <header>
            <h1 id="auth-title">{title}</h1>
            <p>{description}</p>
          </header>
          {children}
          {footer && <p className="civic-auth-footer">{footer}</p>}
        </section>
      </main>
    </div>
  );
}

export function PasswordField({ label, id, hint, ...inputProps }) {
  const { t } = useLanguage();
  const [visible, setVisible] = React.useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <div className="civic-field">
      <label htmlFor={id}>{label}</label>
      <div className="civic-password">
        <input id={id} type={visible ? 'text' : 'password'} aria-describedby={hint ? `${id}-hint` : undefined} {...inputProps} />
        <button type="button" onClick={() => setVisible(value => !value)} aria-label={t(visible ? 'Hide {field}' : 'Show {field}', { field: label.toLowerCase() })}>
          <Icon size={19} aria-hidden="true" />
        </button>
      </div>
      {hint && <small id={`${id}-hint`}>{hint}</small>}
    </div>
  );
}
