const LoadingSpinner = ({ label = 'Loading…' }) => (
  <div className="loading-state" role="status">
    <span className="loading-state-ring" aria-hidden="true" />
    <span>{label}</span>
  </div>
);

export default LoadingSpinner;
