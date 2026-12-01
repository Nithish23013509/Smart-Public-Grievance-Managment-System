import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronLeft, ChevronRight, ClipboardList } from 'lucide-react';
import complaintService from '../../services/complaintService';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ErrorMessage from '../../components/common/ErrorMessage';
import './admin.css';

const PAGE_SIZE = 15;
const formatDate = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' });

const AdminComplaints = () => {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);

  useEffect(() => {
    let active = true;
    complaintService.getAllComplaints(page, PAGE_SIZE)
      .then(response => {
        if (!response.success) throw new Error('Could not load complaints');
        if (active) setResult(response.data);
      })
      .catch(() => { if (active) setError('Could not load complaints.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page]);

  const changePage = nextPage => {
    setLoading(true);
    setError('');
    setPage(nextPage);
  };

  const complaints = result?.content ?? [];
  const total = result?.totalElements ?? complaints.length;
  const totalPages = result?.totalPages ?? 0;

  return (
    <div className="admin-view">
      <header className="page-heading">
        <div className="page-heading-copy">
          <h1>All complaints</h1>
          <p>Review submitted reports, track their status, and manage assignments.</p>
        </div>
      </header>

      <ErrorMessage message={error} />
      <section className="card admin-table-card" aria-labelledby="complaint-registry-title" aria-busy={loading}>
        <div className="admin-section-heading">
          <h2 className="section-title" id="complaint-registry-title">Complaint registry</h2>
          {result && <span className="admin-count">{total.toLocaleString('en-IN')} {total === 1 ? 'report' : 'reports'}</span>}
        </div>
        {loading ? <LoadingSpinner /> : !error && (
          complaints.length ? (
            <div className="data-table-scroll" tabIndex={0} role="region" aria-label="Complaint registry table">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th scope="col">Complaint</th><th scope="col">Citizen</th><th scope="col">Category</th>
                    <th scope="col">Assignment</th><th scope="col">Status</th><th scope="col">Submitted</th><th scope="col">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {complaints.map(complaint => (
                    <tr key={complaint.id}>
                      <th scope="row" className="admin-table-identity"><strong>{complaint.title || complaint.complaintNumber}</strong><small>{complaint.complaintNumber}</small></th>
                      <td>{complaint.citizenName}</td>
                      <td>{complaint.categoryName}</td>
                      <td><strong>{complaint.departmentName || 'Pending department'}</strong><small>{complaint.assignedOfficerName || 'Unassigned'}</small></td>
                      <td><StatusBadge status={complaint.status} /></td>
                      <td className="admin-no-wrap">{complaint.createdAt ? formatDate.format(new Date(complaint.createdAt)) : '—'}</td>
                      <td><Link className="admin-text-link" to={`/admin/complaints/${complaint.id}`} aria-label={`Manage ${complaint.complaintNumber}`}>Manage <ArrowUpRight size={14} aria-hidden="true" /></Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <div className="empty-state"><ClipboardList size={25} aria-hidden="true" /><p>No complaints have been submitted yet.</p></div>
        )}
        {totalPages > 1 && (
          <nav className="admin-pagination" aria-label="Complaint pages">
            <button className="btn btn-outline" disabled={loading || page === 0} onClick={() => changePage(page - 1)}><ChevronLeft size={16} aria-hidden="true" /> Previous</button>
            <span>Page {page + 1} of {totalPages}</span>
            <button className="btn btn-outline" disabled={loading || page >= totalPages - 1} onClick={() => changePage(page + 1)}>Next <ChevronRight size={16} aria-hidden="true" /></button>
          </nav>
        )}
      </section>
    </div>
  );
};

export default AdminComplaints;
