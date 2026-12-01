import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, ClipboardList, FileText, MapPin, Sparkles } from 'lucide-react';
import complaintService from '../../services/complaintService';
import AiDecisionBadge from '../../components/common/AiDecisionBadge';
import ConfidenceMeter from '../../components/common/ConfidenceMeter';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import { ComplaintEvidence, ComplaintFields, ComplaintHeading, ComplaintTimeline, formatComplaintDate } from './ComplaintWorkspace';

const ComplaintDetails = () => {
  const { id } = useParams();
  const [complaint, setComplaint] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([complaintService.getComplaintById(id), complaintService.getComplaintHistory(id)])
      .then(([record, timeline]) => {
        if (!active) return;
        if (record.success) setComplaint(record.data);
        if (timeline.success) setHistory(timeline.data || []);
      })
      .catch(() => {
        if (active) setError('Failed to load complaint details.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  const handleClose = async () => {
    if (!window.confirm('Are you sure you want to close this complaint?')) return;
    setClosing(true);
    setError('');
    try {
      const response = await complaintService.closeComplaint(id);
      if (!response.success) {
        setError(response.message || 'Failed to close complaint.');
        return;
      }
      setComplaint(response.data);
      const timeline = await complaintService.getComplaintHistory(id);
      if (timeline.success) setHistory(timeline.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update the complaint.');
    } finally {
      setClosing(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="case-workspace">
      <ComplaintHeading
        back="/citizen/complaints"
        backLabel="My complaints"
        title={complaint?.title || 'Complaint details'}
        status={complaint?.status}
        subtitle={complaint?.complaintNumber}
        action={complaint?.status === 'RESOLVED' && (
          <button type="button" className="btn btn-primary" disabled={closing} onClick={handleClose}>
            <CheckCircle2 size={17} aria-hidden="true" /> {closing ? 'Closing…' : 'Close complaint'}
          </button>
        )}
      />
      <ErrorMessage message={error || (!complaint ? 'Complaint not found.' : '')} />
      {complaint && (
        <div className="case-detail-grid">
          <div className="case-detail-stack">
            <section className="card case-detail-card">
              <h2><FileText size={19} aria-hidden="true" /> Complaint description</h2>
              <p className="case-description">{complaint.description}</p>
              <ComplaintEvidence pictures={[[ 'Complaint attachment', complaint.imageUrl ]]} />
            </section>
            <section className="card case-detail-card">
              <h2><CheckCircle2 size={19} aria-hidden="true" /> Status timeline</h2>
              <ComplaintTimeline history={history} showAuthor />
            </section>
          </div>
          <aside className="case-detail-stack" aria-label="Complaint information">
            <section className="card case-detail-card">
              <h2><ClipboardList size={19} aria-hidden="true" /> Complaint details</h2>
              <ComplaintFields fields={[
                ['Submitted', formatComplaintDate(complaint.createdAt)],
                ['Department', complaint.departmentName],
                ['Category', complaint.categoryName],
                ['Assigned officer', complaint.assignedOfficerName || 'Awaiting assignment'],
              ]} />
            </section>
            <section className="card case-detail-card">
              <h2><MapPin size={19} aria-hidden="true" /> Location</h2>
              <ComplaintFields fields={[
                ['Address', complaint.locationAddress],
                ['District', complaint.districtName],
                ...(complaint.revenueDivisionName ? [['Revenue division', complaint.revenueDivisionName]] : []),
              ]} />
            </section>
            {complaint.aiDecision && (
              <section className="card case-detail-card">
                <h2><Sparkles size={19} aria-hidden="true" /> AI recommendation</h2>
                <div className="case-recommendation-badge"><AiDecisionBadge decision={complaint.aiDecision} /></div>
                <ConfidenceMeter confidence={complaint.aiConfidence} />
                {typeof complaint.aiReviewAccepted === 'boolean' && (
                  <div className="case-review-summary">
                    <strong>{complaint.aiReviewAccepted ? 'Recommendation accepted' : 'Recommendation overridden'}</strong>
                    {complaint.aiOverrideReason && <p>{complaint.aiOverrideReason}</p>}
                    {complaint.aiReviewerName && (
                      <p className="case-muted">
                        {complaint.aiReviewerName}{complaint.aiReviewedAt && ` · ${formatComplaintDate(complaint.aiReviewedAt)}`}
                      </p>
                    )}
                  </div>
                )}
              </section>
            )}
          </aside>
        </div>
      )}
    </div>
  );
};

export default ComplaintDetails;
