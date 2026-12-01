import { useLanguage } from '../../i18n/LanguageContext';
import React, {
  useState,
  useEffect,
  useRef,
  useCallback
} from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import complaintService from '../../services/complaintService';
import locationService from '../../services/locationService';
import speechService from '../../services/speechService';
import ErrorMessage from '../../components/common/ErrorMessage';
import AiDecisionBadge from '../../components/common/AiDecisionBadge';
import ConfidenceMeter from '../../components/common/ConfidenceMeter';
import { ArrowRight, ClipboardList, Upload, Sparkles, CheckCircle2, Mic, MicOff, Loader2, AlertTriangle, ExternalLink, Layers, MapPin } from 'lucide-react';
import ComplaintLocationMap from '../../components/complaint/ComplaintLocationMap';
import StatusBadge from '../../components/common/StatusBadge';
import { ComplaintFields, ComplaintHeading } from './ComplaintWorkspace';

const CreateComplaint = () => {
  const { t } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    districtId: '',
    revenueDivisionName: '',
    talukName: '',
    localBodyName: '',
    locationAddress: '',
    latitude: '',
    longitude: '',
  });
  const [image, setImage] = useState(null);
  const [districts, setDistricts] = useState([]);
  const [successData, setSuccessData] = useState(null);
  const [speechLang, setSpeechLang] = useState('ta');
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [duplicateCheckResult, setDuplicateCheckResult] = useState(null);
  const [isCheckingDuplicates, setIsCheckingDuplicates] = useState(false);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [duplicateCheckError, setDuplicateCheckError] = useState('');
  const mediaRecorderRef = useRef(null);
  const formRef = useRef(null);
  const receiptHeadingRef = useRef(null);
  const audioChunksRef = useRef([]);

  useEffect(() => {
    const loadReferenceData = async () => {
      try {
        const distRes = await locationService.getDistricts();
        if (distRes.success) setDistricts(distRes.data);
        else setError('Failed to load districts. Refresh the page to try again.');
      } catch {
        setError('Failed to load districts. Refresh the page to try again.');
      }
    };
    loadReferenceData();
  }, []);

  useEffect(() => {
    if (successData) receiptHeadingRef.current?.focus();
  }, [successData]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (file && file.size > 5 * 1024 * 1024) {
      setImage(null);
      setError('Choose an image no larger than 5 MB.');
      e.target.value = '';
      return;
    }
    setImage(file);
    setError('');
  };

  const handleMicClick = async () => {
    if (isRecording) {
      // Stop recording
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }

    // Start recording
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        // Stop all tracks to release mic
        stream.getTracks().forEach(t => t.stop());
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        if (audioBlob.size === 0) return;

        setIsTranscribing(true);
        setError('');
        try {
          const result = await speechService.transcribe(audioBlob, speechLang);
          if (result.text) {
            setFormData(prev => ({
              ...prev,
              description: prev.description
                ? prev.description + ' ' + result.text
                : result.text
            }));
          }
        } catch (err) {
          setError('Voice transcription failed. Please try again or type manually.');
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      setError('Microphone access denied. Please allow microphone permissions.');
    }
  };

  const performDuplicateCheck = async (complaintData, triggerModal = true) => {
    if (!complaintData.description || complaintData.description.trim().length < 5) return false;
    setIsCheckingDuplicates(true);
    setDuplicateCheckError('');
    try {
      const res = await complaintService.checkDuplicates({
        title: complaintData.title || 'Complaint Draft',
        description: complaintData.description,
        districtId: complaintData.districtId ? Number(complaintData.districtId) : null,
        latitude: complaintData.latitude ? Number(complaintData.latitude) : null,
        longitude: complaintData.longitude ? Number(complaintData.longitude) : null,
      });
      if (res.success && res.data) {
        setDuplicateCheckResult(res.data);
        if (res.data.hasDuplicates && res.data.candidates?.length > 0) {
          if (triggerModal) {
            setShowDuplicateModal(true);
          }
          return true;
        }
      }
      return false;
    } catch (err) {
      console.warn('Duplicate detection service check failed:', err);
      setDuplicateCheckError('Duplicate check service temporarily unavailable. You can proceed with registration.');
      return false;
    } finally {
      setIsCheckingDuplicates(false);
    }
  };

  const handleSubmit = async (e, forceSubmit = false, linkedDuplicateOfId = null) => {
    if (e) e.preventDefault();
    setError('');
    if (forceSubmit && formRef.current && !formRef.current.checkValidity()) {
      setShowDuplicateModal(false);
      requestAnimationFrame(() => formRef.current?.reportValidity());
      return;
    }

    const complaintData = {
      title: formData.title,
      description: formData.description,
      districtId: Number(formData.districtId),
      locationAddress: formData.locationAddress,
      revenueDivisionName: formData.revenueDivisionName || null,
      talukName: formData.talukName || null,
      localBodyName: formData.localBodyName || null,
      latitude: formData.latitude ? Number(formData.latitude) : null,
      longitude: formData.longitude ? Number(formData.longitude) : null,
      duplicateOfId: linkedDuplicateOfId || null
    };

    // Pre-submission duplicate check
    if (!forceSubmit) {
      setLoading(true);
      const foundDuplicates = await performDuplicateCheck(complaintData, true);
      setLoading(false);
      if (foundDuplicates) {
        return; // Modal opened for user review
      }
    }

    setLoading(true);
    try {
      let response;
      if (image) {
        const data = new FormData();
        data.append('complaint', new Blob([JSON.stringify(complaintData)], { type: "application/json" }));
        data.append('image', image);
        response = await complaintService.createComplaintWithImage(data);
      } else {
        response = await complaintService.createComplaint(complaintData);
      }
      if (response.success) {
        setShowDuplicateModal(false);
        setSuccessData(response.data);
      } else {
        setError(response.message || 'Failed to submit complaint.');
      }
    } catch (err) {
      const message = err.response?.data?.message || err.response?.data?.fieldErrors || 'Failed to submit complaint';
      setError(typeof message === 'object' ? Object.values(message) : message);
    } finally { setLoading(false); }
  };

  const handleLocationDetailsDetected = useCallback(async ({ district: districtName, taluk, localBody, revenueDivision }) => {
    try {
      let detectedDistrictId = formData.districtId;

      if (districtName) {
        const response = await api.get(
          `/reference/districts/by-name?name=${encodeURIComponent(districtName)}`
        );
        const district = response.data?.data;
        if (district) {
          detectedDistrictId = String(district.id);
        }
      }
  
      setFormData(prev => ({
        ...prev,
        districtId: detectedDistrictId,
        revenueDivisionName: revenueDivision || '',
        talukName: taluk || '',
        localBodyName: localBody || '',
      }));
  
    } catch (error) {
      console.error('Automatic location detection failed:', error);
    }
  }, [formData.districtId]);

  const handleMapLocationChange = useCallback(({ lat, lng }) => {
    setFormData(prev => ({
      ...prev,
      latitude: lat,
      longitude: lng
    }));
  }, []);

  const handleMapAddressChange = useCallback((address) => {
    setFormData(prev => ({
      ...prev,
      locationAddress: address
    }));
  }, []);

  if (successData) {
    return (
      <div className="case-workspace complaint-confirmation">
        <section className="card case-detail-card" aria-labelledby="complaint-confirmation-title">
          <span className="case-icon"><CheckCircle2 size={24} aria-hidden="true" /></span>
          <h1 id="complaint-confirmation-title" ref={receiptHeadingRef} tabIndex={-1}>{t('Complaint submitted')}</h1>
          <p className="case-muted">{t('Save your complaint number to find the report and follow its progress.')}</p>
          <div className="complaint-receipt">
            <ComplaintFields fields={[
              ['Complaint number', successData.complaintNumber],
              ['Status', <StatusBadge status={successData.status} />],
              ['Category', t(successData.categoryName)],
              ['Department', t(successData.departmentName)],
            ]} />
            {successData.aiDecision && (
              <div className="complaint-receipt-ai">
                <AiDecisionBadge decision={successData.aiDecision} />
                <ConfidenceMeter confidence={successData.aiConfidence} />
              </div>
            )}
          </div>
          <div className="page-actions">
            <Link to="/citizen/complaints" className="btn btn-outline">{t('My complaints')}</Link>
            <Link to={`/citizen/complaints/${successData.id}`} className="btn btn-primary">
              {t('View complaint')} <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const checkSimilar = () => {
    if (formData.description.trim().length < 10) {
      setError('Enter at least 10 characters in the description before checking.');
      return;
    }
    setError('');
    performDuplicateCheck(formData, true);
  };

  return (
    <div className="case-workspace">
      <ComplaintHeading
        back="/citizen/dashboard"
        backLabel={t('Citizen dashboard')}
        title={t('Submit a complaint')}
        subtitle={t('Describe the issue and identify where it happened so it can be routed for review.')}
      />

      <ErrorMessage message={error} />
      <div className="complaint-create-grid">
        <form ref={formRef} onSubmit={handleSubmit} className="case-detail-stack">
          <section className="card case-detail-card" aria-labelledby="complaint-issue-heading">
            <h2 id="complaint-issue-heading"><ClipboardList size={19} aria-hidden="true" /> {t('Issue details')}</h2>
            <div className="form-group">
              <label className="form-label" htmlFor="complaint-title">{t('Complaint title')}</label>
              <input id="complaint-title" type="text" name="title" className="form-control" placeholder={t('For example, a streetlight is out on Lake Road')}
                value={formData.title} onChange={handleChange} required minLength={5} maxLength={150} />
            </div>
            <div className="form-group complaint-description-field">
              <label className="form-label" htmlFor="complaint-description">{t('Description')}</label>
              <textarea id="complaint-description" name="description" className="form-control" rows={5}
                placeholder={t('What happened, when did it start, and who is affected?')}
                value={formData.description} onChange={handleChange} required minLength={10} />
              <div className="complaint-compose-tools">
                <div className="complaint-voice-tools">
                  <select className="form-control" aria-label={t('Voice input language')} value={speechLang}
                    onChange={event => setSpeechLang(event.target.value)} disabled={isRecording || isTranscribing}>
                    <option value="ta">தமிழ் (Tamil)</option>
                    <option value="en">English</option>
                  </select>
                  <button type="button" className={`btn ${isRecording ? 'btn-primary' : 'btn-outline'}`} onClick={handleMicClick} disabled={isTranscribing}>
                    {isTranscribing ? <Loader2 className="case-spin" size={16} aria-hidden="true" /> : isRecording ? <MicOff size={16} aria-hidden="true" /> : <Mic size={16} aria-hidden="true" />}
                    {isTranscribing ? t('Transcribing…') : isRecording ? t('Stop recording') : t('Record voice')}
                  </button>
                </div>
                <button type="button" className="btn btn-ghost" onClick={checkSimilar} disabled={loading || isCheckingDuplicates || !formData.description}>
                  {isCheckingDuplicates ? <Loader2 className="case-spin" size={16} aria-hidden="true" /> : <Layers size={16} aria-hidden="true" />}
                  {t('Check similar complaints')}
                </button>
              </div>
              {isRecording && <p className="complaint-field-message" role="status">{t('Recording. Select Stop recording when you finish.')}</p>}
              {duplicateCheckResult?.hasDuplicates && (
                <p className="complaint-field-message" role="status">
                  {t(duplicateCheckResult.candidates.length === 1 ? '{count} similar report found.' : '{count} similar reports found.', { count: duplicateCheckResult.candidates.length })}
                </p>
              )}
              {duplicateCheckResult && !duplicateCheckResult.hasDuplicates && <p className="complaint-field-message" role="status">{t('No similar reports found.')}</p>}
              {duplicateCheckError && <p className="complaint-field-message" role="status">{t(duplicateCheckError)}</p>}
            </div>
          </section>

          <section className="card case-detail-card" aria-labelledby="complaint-location-heading">
            <h2 id="complaint-location-heading"><MapPin size={19} aria-hidden="true" /> {t('Location')}</h2>
            <div className="form-group">
              <p className="case-muted complaint-map-note">{t('Choose the location on the map, then confirm the district and address below.')}</p>
              <ComplaintLocationMap
                latitude={formData.latitude}
                longitude={formData.longitude}
                onLocationChange={handleMapLocationChange}
                onAddressChange={handleMapAddressChange}
                onLocationDetailsDetected={handleLocationDetailsDetected}
              />
            </div>
            <div className="complaint-field-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="complaint-district">{t('District')}</label>
                <select id="complaint-district" name="districtId" className="form-control" value={formData.districtId} onChange={handleChange} required>
                  <option value="">{t('Select district')}</option>
                  {districts.map(district => <option key={district.id} value={district.id}>{t(district.name)}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="complaint-address">{t('Exact address')}</label>
                <input id="complaint-address" type="text" name="locationAddress" className="form-control"
                  placeholder={t('Street, landmark, or neighbourhood')}
                  value={formData.locationAddress} onChange={handleChange} required />
              </div>
            </div>
            <div className="complaint-field-grid complaint-location-fields">
              {[
                ['revenueDivisionName', 'Revenue division'],
                ['talukName', 'Taluk'],
                ['localBodyName', 'Local body'],
              ].map(([name, label]) => (
                <div className="form-group" key={name}>
                  <label className="form-label" htmlFor={name}>{t(label)}</label>
                  <input id={name} type="text" name={name} className="form-control"
                    placeholder={t('Optional')} value={formData[name]} onChange={handleChange} />
                </div>
              ))}
            </div>
          </section>

          <section className="card case-detail-card" aria-labelledby="complaint-image-heading">
            <h2 id="complaint-image-heading"><Upload size={19} aria-hidden="true" /> {t('Supporting photo')}</h2>
            <div className="complaint-file-field">
              <label className="form-label" htmlFor="complaint-photo">{t('Upload an image')} <span className="case-muted">{t('(optional)')}</span></label>
              <input id="complaint-photo" className="form-control" type="file" accept="image/jpeg,image/png,image/webp"
                onChange={handleImageChange} aria-describedby="complaint-photo-help" />
              <p id="complaint-photo-help" className="case-muted">{t('JPG, PNG, or WebP, up to 5 MB.')}</p>
            </div>
            <div className="page-actions complaint-submit-actions">
              <Link to="/citizen/dashboard" className="btn btn-outline">{t('Cancel')}</Link>
              <button type="submit" className="btn btn-primary" disabled={loading || isCheckingDuplicates || isRecording || isTranscribing}>
                {loading ? t('Submitting…') : t('Submit complaint')} <ArrowRight size={17} aria-hidden="true" />
              </button>
            </div>
          </section>
        </form>

        <aside className="card case-side-panel complaint-form-guide">
          <span className="case-icon"><Sparkles size={19} aria-hidden="true" /></span>
          <h2>{t('How your report is routed')}</h2>
          <p>{t('Your description helps suggest a category and department. When the suggested route needs review, a reviewer can confirm or correct it.')}</p>
          <p><Link to="/citizen/complaints">{t('Check the status of your submitted complaints.')}</Link></p>
        </aside>
      </div>

      {showDuplicateModal && duplicateCheckResult?.candidates?.length > 0 && (
        <DuplicateReview
          candidates={duplicateCheckResult.candidates}
          error={error}
          loading={loading}
          onClose={() => setShowDuplicateModal(false)}
          onContinue={() => handleSubmit(null, true)}
        />
      )}
    </div>
  );
};

const DuplicateReview = ({ candidates, error, loading, onClose, onContinue }) => {
  const { t } = useLanguage();
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog ref={dialogRef} className="case-duplicate-dialog" aria-labelledby="similar-complaints-title"
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="case-duplicate-body">
        <span className="case-icon"><AlertTriangle size={20} aria-hidden="true" /></span>
        <h2 id="similar-complaints-title">{t('Similar complaints found')}</h2>
        <p className="case-muted">{t('Review the nearby reports before deciding whether to submit a new one.')}</p>
        <ErrorMessage message={error} />
        <ul className="case-match-list">
          {candidates.map(candidate => (
            <li key={candidate.complaintId}>
              <div className="case-match-heading">
                <strong>{candidate.complaintNumber}</strong>
                <StatusBadge status={candidate.status} />
                <span className="case-match-score">{t('{percent}% match', { percent: candidate.similarityPercentage })}</span>
              </div>
              <p className="case-match-description">
                {candidate.description?.length > 180 ? `${candidate.description.slice(0, 180)}…` : candidate.description}
              </p>
              <div className="case-match-footer">
                <span>{t(candidate.categoryName)}{candidate.categoryName && ' · '}{candidate.distanceKm != null ? t('Approx. {distance} km away', { distance: candidate.distanceKm }) : candidate.locationAddress || t('Same district')}</span>
                <Link to={`/citizen/complaints/${candidate.complaintId}`} target="_blank" rel="noopener noreferrer">
                  {t('View complaint')} <ExternalLink size={13} aria-hidden="true" />
                </Link>
              </div>
            </li>
          ))}
        </ul>
        <div className="page-actions">
          <button type="button" className="btn btn-outline" onClick={onClose}>{t('Return to form')}</button>
          <button type="button" className="btn btn-primary" onClick={onContinue} disabled={loading}>
            {loading ? t('Submitting…') : t('Submit as new')}
          </button>
        </div>
      </div>
    </dialog>
  );
};

export default CreateComplaint;
