import { useLanguage } from '../../i18n/LanguageContext';
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, FileText, MapPin, PlayCircle, User } from 'lucide-react';
import complaintService from '../../services/complaintService';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import { ComplaintEvidence, ComplaintFields, ComplaintHeading, ComplaintTimeline } from '../citizen/ComplaintWorkspace';

const OfficerComplaintDetails = () => {
  const { t, formatDate } = useLanguage();
  const { id } = useParams();
  const [complaint, setComplaint] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState(false);
  const [remarks, setRemarks] = useState('');
  const [resolutionProof, setResolutionProof] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([complaintService.getComplaintById(id), complaintService.getComplaintHistory(id)])
      .then(([record, timeline]) => {
        if (!active) return;
        if (record.success) setComplaint(record.data);
        if (timeline.success) setHistory(timeline.data || []);
      })
      .catch(() => { if (active) setError('Failed to load complaint details.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  const handleStatusUpdate = async event => {
    event.preventDefault();
    const newStatus = complaint.status === 'ASSIGNED' ? 'IN_PROGRESS' : 'RESOLVED';
    if (!remarks.trim()) {
      setError('Enter a remark before updating the complaint.');
      return;
    }
    setUpdating(true);
    setError('');
    try {
      if (newStatus === 'RESOLVED' && resolutionProof) {
        await complaintService.uploadResolutionProof(id, resolutionProof);
      }
      const response = await complaintService.updateComplaintStatus(id, { status: newStatus, remarks });
      if (!response.success) {
        setError(response.message || 'Failed to update status.');
        return;
      }
      setRemarks('');
      setResolutionProof(null);
      setComplaint(response.data);
      const timeline = await complaintService.getComplaintHistory(id);
      if (timeline.success) setHistory(timeline.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update the complaint.');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  const readyToStart = complaint?.status === 'ASSIGNED';
  const canUpdate = readyToStart || complaint?.status === 'IN_PROGRESS';

  return (
    <div className="case-workspace">
      <ComplaintHeading
        back="/officer/dashboard"
        backLabel={t('Assigned complaints')}
        title={complaint?.title || t('Complaint details')}
        status={complaint?.status}
        subtitle={complaint?.complaintNumber}
      />
      <ErrorMessage message={error || (!complaint ? 'Complaint not found.' : '')} />
      {complaint && (
        <div className="case-detail-grid">
          <div className="case-detail-stack">
            <section className="card case-detail-card">
              <h2><FileText size={19} aria-hidden="true" /> {t('Complaint description')}</h2>
              <p className="case-description">{complaint.description}</p>
              <ComplaintEvidence pictures={[
                ['Citizen attachment', complaint.imageUrl],
                ['Resolution proof', complaint.resolutionImageUrl],
              ]} />
            </section>
            {canUpdate && (
              <section className="card case-detail-card case-action-panel">
                <h2><PlayCircle size={19} aria-hidden="true" /> {t('Update status')}</h2>
                <form onSubmit={handleStatusUpdate}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="officer-remarks">{t('Remarks or action taken')}</label>
                    <textarea id="officer-remarks" className="form-control" rows={4} value={remarks}
                      onChange={event => setRemarks(event.target.value)} required />
                  </div>
                  {!readyToStart && (
                    <div className="form-group">
                      <label className="form-label" htmlFor="officer-resolution-proof">{t('Resolution photo')} <span className="case-muted">{t('(optional)')}</span></label>
                      <input id="officer-resolution-proof" type="file" className="form-control" accept="image/*"
                        onChange={event => setResolutionProof(event.target.files[0] || null)} />
                    </div>
                  )}
                  <button className="btn btn-primary" type="submit" disabled={updating}>
                    {readyToStart ? <PlayCircle size={17} aria-hidden="true" /> : <CheckCircle2 size={17} aria-hidden="true" />}
                    {updating ? t('Updating…') : readyToStart ? t('Start work') : t('Mark resolved')}
                  </button>
                </form>
              </section>
            )}
            <section className="card case-detail-card">
              <h2><CheckCircle2 size={19} aria-hidden="true" /> {t('Status timeline')}</h2>
              <ComplaintTimeline history={history} />
            </section>
          </div>
          <aside className="case-detail-stack" aria-label={t('Case details')}>
            <section className="card case-detail-card">
              <h2><User size={18} aria-hidden="true" /> {t('Report information')}</h2>
              <ComplaintFields fields={[
                ['Citizen', complaint.citizenName],
                ['Submitted', formatDate(complaint.createdAt)],
                ['Category', t(complaint.categoryName)],
              ]} />
            </section>
            <section className="card case-detail-card">
              <h2><MapPin size={18} aria-hidden="true" /> {t('Location')}</h2>
              <ComplaintFields fields={[
                ['Address', complaint.locationAddress],
                ['District', t(complaint.districtName)],
              ]} />
            </section>
          </aside>
        </div>
      )}
    </div>
  );
};

export default OfficerComplaintDetails;
