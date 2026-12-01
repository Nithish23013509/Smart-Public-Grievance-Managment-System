import { Link } from 'react-router-dom';

const BottomNav = ({ links, activePath }) => (
  <nav className="bottom-nav" aria-label="Mobile shortcuts">
    {links.map(({ path, icon: Icon, mobileLabel, emphasis }) => (
      <Link className={`bottom-nav-item${emphasis ? ' bottom-nav-primary' : ''}`}
        key={path} to={path} aria-current={path === activePath ? 'page' : undefined}>
        <span className="bottom-nav-icon"><Icon size={19} aria-hidden="true" /></span>
        {mobileLabel}
      </Link>
    ))}
  </nav>
);

export default BottomNav;
