import { useLanguage } from '../../i18n/LanguageContext';
import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldAlert } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import { getPortalPath, PublicHeader } from '../PublicLayout';

const Unauthorized = () => {
  const { t } = useLanguage();
  const { isAuthenticated, logout, user } = useContext(AuthContext);
  return (
    <div className="civic-public">
      <PublicHeader />
      <main className="civic-container civic-access">
        <section aria-labelledby="access-title">
          <span className="civic-service-icon"><ShieldAlert size={26} aria-hidden="true" /></span>
          <h1 id="access-title">{t('Access restricted')}</h1>
          <p>{t('This page requires an account with a different role.')}</p>
          <div className="civic-access-actions">
            {isAuthenticated ? (
              <>
                <Link to={getPortalPath(user?.role)} className="civic-button civic-button-solid">
                  {t('Go to dashboard')} <ArrowRight size={18} aria-hidden="true" />
                </Link>
                <button type="button" onClick={logout} className="civic-button civic-button-outline">
                  {t('Switch account')}
                </button>
              </>
            ) : (
              <Link to="/login" className="civic-button civic-button-solid">
                {t('Go to sign in')} <ArrowRight size={18} aria-hidden="true" />
              </Link>
            )}
          </div>
        </section>
      </main>
    </div>
  );
};

export default Unauthorized;
