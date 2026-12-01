import { useLanguage } from '../../i18n/LanguageContext';
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ClipboardList, FileText, History, MapPin } from 'lucide-react';
import complaintService from '../../services/complaintService';
import { SERVER_BASE_URL } from '../../services/api';
import departmentService from '../../services/departmentService';
import userService from '../../services/userService';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import './admin.css';

const AdminComplaintDetails = () => {
  const { t, formatDate, historyRemark } = useLanguage();
  const { id } = useParams();
  const navigate = useNavigate();
  const [complaint, setComplaint] = useState(null);
  const [history, setHistory] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [officerDirectory, setOfficerDirectory] = useState(null);
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedOfficer, setSelectedOfficer] = useState('');
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState(false);
  const [error, setError] = useState('');
  const [assignmentError, setAssignmentError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setNotice('');
    setAssignmentError('');
    Promise.all([
      complaintService.getComplaintById(id),
      complaintService.getComplaintHistory(id),
      departmentService.getDepartments(),
    ])
      .then(([record, timeline, directory]) => {
        if (!record.success) throw new Error('Could not load complaint details');
        if (!active) return;
        setComplaint(record.data);
        setHistory(timeline.success ? timeline.data : []);
        setDepartments(directory.success ? directory.data : []);
        setSelectedDepartment(record.data.departmentId?.toString() || '');
        setSelectedOfficer('');
        if (!directory.success) setAssignmentError('Could not load the department directory.');
      })
      .catch(() => {
        if (!active) return;
        setComplaint(null);
        setError('Could not load complaint details.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  useEffect(() => {
    if (!selectedDepartment) return;
    let active = true;
    userService.getOfficersByDepartment(selectedDepartment)
      .then(response => {
        if (!response.success) throw new Error('Could not load officers');
        if (active) setOfficerDirectory({ departmentId: selectedDepartment, officers: response.data });
      })
      .catch(() => {
        if (active) setOfficerDirectory({ departmentId: selectedDepartment, error: 'Could not load officers for this department.' });
      });
    return () => { active = false; };
  }, [selectedDepartment]);

  const handleAssign = async event => {
    event.preventDefault();
    if (!selectedDepartment || !selectedOfficer || assigning) return;
    setAssigning(true);
    setAssignmentError('');
    setNotice('');
    try {
      const response = await complaintService.assignComplaint(id, selectedDepartment, selectedOfficer);
      if (!response.success) throw new Error(response.message || 'Could not assign this complaint.');
      setComplaint(response.data);
      setSelectedOfficer('');
      setNotice('Complaint assignment updated.');
      const timeline = await complaintService.getComplaintHistory(id).catch(() => null);
      if (timeline?.success) setHistory(timeline.data);
    } catch (error) {
      setAssignmentError(error.response?.data?.message || error.message || 'Could not assign this complaint.');
    } finally {
      setAssigning(false);
    }
  };

  const currentDirectory = officerDirectory?.departmentId === selectedDepartment ? officerDirectory : null;
  const officers = currentDirectory?.officers ?? [];
  const officerError = currentDirectory?.error;
  const officersLoading = Boolean(selectedDepartment && !currentDirectory);
  const officerPlaceholder = !selectedDepartment
    ? 'Select a department first'
    : officersLoading ? 'Loading officers…' : officers.length ? 'Select an officer' : 'No officers available';
  const fields = complaint ? [
    ['Complaint ID', complaint.complaintNumber],
    ['Citizen', complaint.citizenName],
    ['Category', t(complaint.categoryName)],
    ['Department', t(complaint.departmentName)],
    ['Assigned officer', complaint.assignedOfficerName || t('Unassigned')],
  ] : [];

  return (
    <div className="admin-view">
      <button type="button" className="btn btn-ghost admin-back" onClick={() => navigate(-1)}><ArrowLeft size={16} aria-hidden="true" /> {t('Back')}</button>
      {loading ? <LoadingSpinner /> : !complaint ? <ErrorMessage message={error || 'Complaint not found.'} /> : (
        <>
          <header className="page-heading">
            <div className="page-heading-copy">
              <h1>{complaint.title}</h1>
              <p>{complaint.complaintNumber}{complaint.createdAt && ` · ${t('Submitted {date}', { date: formatDate(complaint.createdAt, true) })}`}</p>
            </div>
            <StatusBadge status={complaint.status} />
          </header>

          <div className="admin-detail-grid">
            <div className="admin-detail-column">
              <section className="card admin-detail-panel">
                <h2 className="section-title"><FileText size={19} aria-hidden="true" /> {t('Citizen report')}</h2>
                <p className="admin-report-copy">{complaint.description}</p>
                {complaint.imageUrl && (
                  <figure className="admin-report-photo">
                    <img src={`${SERVER_BASE_URL}${complaint.imageUrl}`} alt={t('Photo attached to the complaint')} />
                    <figcaption>{t('Citizen attachment')}</figcaption>
                  </figure>
                )}
              </section>
              <section className="card admin-detail-panel">
                <h2 className="section-title"><History size={19} aria-hidden="true" /> {t('Status timeline')}</h2>
                {history.length ? (
                  <ol className="admin-timeline">
                    {history.map(change => (
                      <li key={change.id}>
                        <div className="admin-timeline-heading">
                          <StatusBadge status={change.newStatus} />
                          <time dateTime={change.changedAt}>{formatDate(change.changedAt, true)}</time>
                        </div>
                        {change.remarks && <p>{historyRemark(change)}</p>}
                        {change.changedByName && <small>{t('Updated by {name}', { name: change.changedByName })}</small>}
                      </li>
                    ))}
                  </ol>
                ) : <p className="admin-muted">{t('No status changes have been recorded.')}</p>}
              </section>
            </div>

            <div className="admin-detail-column">
              <section className="card admin-detail-panel admin-assignment">
                <h2 className="section-title"><ClipboardList size={19} aria-hidden="true" /> {t('Assignment')}</h2>
                <p className="admin-muted">{t('Choose the department and officer responsible for this report.')}</p>
                <ErrorMessage message={assignmentError} />
                {notice && <p className="admin-notice" role="status"><CheckCircle2 size={17} aria-hidden="true" /> {t(notice)}</p>}
                <form onSubmit={handleAssign}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="admin-assignment-department">{t('Department')}</label>
                    <select id="admin-assignment-department" className="form-control" value={selectedDepartment} onChange={event => {
                      setSelectedDepartment(event.target.value);
                      setSelectedOfficer('');
                      setOfficerDirectory(null);
                    }} disabled={assigning} required>
                      <option value="">{t('Select a department')}</option>
                      {departments.map(department => <option key={department.id} value={department.id}>{t(department.name)}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="admin-assignment-officer">{t('Officer')}</label>
                    <select id="admin-assignment-officer" className="form-control" value={selectedOfficer} onChange={event => setSelectedOfficer(event.target.value)} disabled={assigning || officersLoading || !officers.length} required>
                      <option value="">{t(officerPlaceholder)}</option>
                      {officers.map(officer => <option key={officer.id} value={officer.id}>{officer.fullName}</option>)}
                    </select>
                    <ErrorMessage message={officerError} />
                    {!officerError && selectedDepartment && !officersLoading && !officers.length && <p className="admin-muted admin-assignment-hint">{t('Choose a department with an available officer.')}</p>}
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={assigning || !selectedDepartment || !selectedOfficer}>
                    {assigning ? t('Saving assignment…') : t('Save assignment')}
                  </button>
                </form>
              </section>

              <section className="card admin-detail-panel">
                <h2 className="section-title">{t('Report details')}</h2>
                <dl className="admin-properties">
                  {fields.map(([label, value]) => <div key={label}><dt>{t(label)}</dt><dd>{value || '—'}</dd></div>)}
                </dl>
              </section>

              <section className="card admin-detail-panel">
                <h2 className="section-title"><MapPin size={19} aria-hidden="true" /> {t('Location')}</h2>
                <dl className="admin-properties">
                  <div><dt>{t('District')}</dt><dd>{t(complaint.districtName || '—')}</dd></div>
                  <div><dt>{t('Address')}</dt><dd>{complaint.locationAddress || '—'}</dd></div>
                </dl>
              </section>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminComplaintDetails;
