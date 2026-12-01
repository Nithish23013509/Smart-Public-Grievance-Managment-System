import { useLanguage } from '../i18n/LanguageContext';
import LanguageSelect from '../components/common/LanguageSelect';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown, ArrowRight, ArrowUpRight, ClipboardList, FileText, Landmark, Mail, MapPin,
  Phone, Search,
} from 'lucide-react';
import { usePortalRedirect } from './PublicLayout';
import './landing-chrome.css';

const services = [
  { icon: FileText, title: 'File a complaint', description: 'Report issues with roads, water supply, waste collection, streetlights, and other local services.' },
  { icon: MapPin, title: 'Share the location', description: 'Pin the location and add a photo to help officers identify the problem.' },
  { icon: ClipboardList, title: 'Follow the response', description: 'Check your complaint history to see department updates and how the issue was resolved.' },
];

const steps = [
  { title: 'Create an account', description: 'Register with your name and contact details.', to: '/register' },
  { title: 'Submit the details', description: 'Describe the issue in your own words or use voice input.' },
  { title: 'Check for updates', description: 'Sign in to view your complaints and their latest status.', to: '/login' },
];

const spotlightMedia = typeof window !== 'undefined'
  ? window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)')
  : null;

function moveSpotlight({ currentTarget, pointerType, clientX, clientY }) {
  if (pointerType !== 'mouse' || !spotlightMedia?.matches) return;

  const { left, top } = currentTarget.getBoundingClientRect();
  currentTarget.style.setProperty('--spotlight-x', `${clientX - left}px`);
  currentTarget.style.setProperty('--spotlight-y', `${clientY - top}px`);
  if (!currentTarget.hasAttribute('data-spotlight-active')) {
    currentTarget.setAttribute('data-spotlight-active', '');
  }
}

function clearSpotlight({ currentTarget }) {
  currentTarget.removeAttribute('data-spotlight-active');
}

const spotlightEvents = {
  onPointerMove: moveSpotlight,
  onPointerLeave: clearSpotlight,
  onPointerCancel: clearSpotlight,
};

function FlagStripe() {
  return (
    <div className="flag-stripe" aria-hidden="true">
      <div className="band-red" />
      <div className="band-gold" />
      <div className="band-red" />
    </div>
  );
}

function LandingHeader() {
  const { t } = useLanguage();
  return (
    <>
      <div className="top-gov-banner">
        <div className="container top-gov-banner__inner">
          <span>{t('Government of Tamil Nadu | Official Public Grievance Redressal Portal')}</span>
          <div className="top-gov-banner__contact">
            <LanguageSelect />
            <span><Phone size={12} aria-hidden="true" /> 1800-XXX-XXXX</span>
            <span><Mail size={12} aria-hidden="true" /> grievance@tn.gov.in</span>
          </div>
        </div>
      </div>
      <FlagStripe />
      <header className="public-header">
        <div className="container public-header__inner">
          <Link to="/" className="gov-brand" aria-label={t('Smart Public Grievance home')}>
            <div className="official-seal">
              <Landmark size={25} strokeWidth={2.2} aria-hidden="true" />
            </div>
            <div>
              <div className="gov-brand__title">{t('Smart Public Grievance')}</div>
              <div className="gov-brand__subtitle">{t('Management System')}</div>
            </div>
          </Link>
          <nav className="public-nav" aria-label={t('Primary navigation')}>
            <Link to="/">{t('Home')}</Link>
            <a href="#services">{t('Services')}</a>
            <a href="#process">{t('Process')}</a>
            <Link to="/login" className="btn btn-outline">{t('Login')}</Link>
            <Link to="/register" className="btn btn-primary">{t('Register')}</Link>
          </nav>
        </div>
      </header>
    </>
  );
}

function LandingFooter() {
  const { t } = useLanguage();
  return (
    <footer className="public-footer">
      <FlagStripe />
      <div className="container public-footer__grid">
        <div>
          <div className="public-footer__brand">
            <Landmark size={18} aria-hidden="true" /> {t('Smart Public Grievance')}
          </div>
          <p>
            {t('An official public grievance redressal service for transparent, efficient, and accountable civic administration.')}
          </p>
        </div>
        <div>
          <h4>{t('Quick Links')}</h4>
          <Link to="/login">{t('Citizen Login')}</Link>
          <Link to="/register">{t('New Registration')}</Link>
          <a href="#process">{t('Process')}</a>
        </div>
        <div>
          <h4>{t('Contact')}</h4>
          <span><Phone size={13} aria-hidden="true" /> 1800-XXX-XXXX</span>
          <span><Mail size={13} aria-hidden="true" /> grievance@tn.gov.in</span>
          <span><MapPin size={13} aria-hidden="true" /> {t('Secretariat, Chennai')}</span>
        </div>
      </div>
      <div className="public-footer__bottom">
        <div className="container">{t('Copyright 2026 Smart Public Grievance Management System. All rights reserved.')}</div>
      </div>
    </footer>
  );
}

const Home = () => {
  const { t } = useLanguage();
  usePortalRedirect();
  const landingRef = useRef(null);

  useEffect(() => {
    const landing = landingRef.current;
    if (!landing || typeof IntersectionObserver !== 'function') return;

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.setAttribute('data-landing-revealed', '');
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.15 });

    for (const target of landing.querySelectorAll('[data-landing-reveal]')) {
      if (target.getBoundingClientRect().top >= window.innerHeight) observer.observe(target);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <div className="civic-public civic-landing" ref={landingRef}>
      <a className="civic-skip" href="#civic-main">{t('Skip to main content')}</a>
      <LandingHeader />
      <main id="civic-main" tabIndex={-1}>
        <section className="civic-container civic-hero-area" aria-labelledby="civic-title">
          <div className="civic-hero">
            <div className="civic-hero-copy">
              <h1 id="civic-title"><span>{t('Report an issue.')}</span>{' '}<em>{t('Track the response.')}</em></h1>
              <p>{t('Tell your local authorities what needs attention and follow your complaint from submission to resolution.')}</p>
              <div className="civic-hero-actions">
                <Link to="/register" className="civic-button civic-button-solid">
                  {t('Report a complaint')} <ArrowRight size={19} aria-hidden="true" />
                </Link>
                <Link to="/login" className="civic-button civic-button-outline">
                  <Search size={18} aria-hidden="true" /> {t('Track a complaint')}
                </Link>
              </div>
            </div>
            <div className="civic-hero-photo">
              <img src="/civic-street.webp" alt={t('Residents walking along a tree-lined street in Tamil Nadu.')} width={1280} height={960} fetchPriority="high" />
            </div>
          </div>
        </section>

        <section className="civic-services" id="services" aria-labelledby="civic-services-title">
          <div className="civic-container">
            <header className="civic-section-heading" data-landing-reveal>
              <h2 id="civic-services-title">{t('What you can do')}</h2>
              <a href="#process" className="civic-text-link">{t('How it works')} <ArrowDown size={17} aria-hidden="true" /></a>
            </header>
            <div className="civic-services-grid">
              {services.map(({ icon: Icon, title, description }) => (
                <article className="civic-service" key={title} data-landing-reveal {...spotlightEvents}>
                  <span className="civic-service-icon" aria-hidden="true"><Icon size={22} /></span>
                  <div>
                    <h3>{t(title)}</h3>
                    <p>{t(description)}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="civic-process" id="process" aria-labelledby="civic-process-title">
          <div className="civic-container civic-process-inner">
            <div data-landing-reveal>
              <h2 id="civic-process-title">{t('How it works')}</h2>
              <p>{t('Submit and track complaints from your citizen account.')}</p>
            </div>
            <ol role="list">
              {steps.map(({ title, description, to }, index) => (
                <li key={title} data-landing-reveal {...spotlightEvents}>
                  <span className="civic-step-number" aria-hidden="true">{index + 1}</span>
                  <div><h3>{t(title)}</h3><p>{t(description)}</p></div>
                  {to && <Link to={to} aria-label={t(title)} className="civic-step-link"><ArrowUpRight size={18} aria-hidden="true" /></Link>}
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
};

export default Home;
