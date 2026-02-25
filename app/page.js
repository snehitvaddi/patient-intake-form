'use client';

import { useState, useRef, useCallback } from 'react';

/* ─── Icons (inline SVGs to avoid extra deps) ─── */
const IconUpload = () => (
  <svg className="w-10 h-10 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0 3 3m-3-3-3 3M6.75 19.5a4.5 4.5 0 0 1-1.41-8.775 5.25 5.25 0 0 1 10.233-2.33 3 3 0 0 1 3.758 3.848A3.752 3.752 0 0 1 18 19.5H6.75Z" />
  </svg>
);

const IconPDF = () => (
  <svg className="w-5 h-5 text-red-500 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm-1 2 5 5h-5V4zM9.998 14.768c.282-.256.576-.468.874-.624a7.1 7.1 0 0 1-.348-1.396c-.074-.528-.026-.994.132-1.278.15-.27.39-.392.696-.392.192 0 .37.088.484.24.148.198.182.476.128.834-.08.54-.322 1.19-.654 1.842.276.652.648 1.26 1.072 1.716a5.3 5.3 0 0 1 1.618-.16c.504.032.884.174 1.104.418.122.134.182.308.162.498-.028.26-.21.476-.466.564-.338.114-.834.034-1.39-.318-.422-.266-.87-.652-1.318-1.13a9.7 9.7 0 0 0-2.07.63c-.436.772-.862 1.33-1.236 1.612-.232.174-.454.26-.66.26a.557.557 0 0 1-.37-.136c-.224-.198-.286-.524-.092-.888.198-.372.656-.766 1.334-1.292z" />
  </svg>
);

const IconX = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
  </svg>
);

const IconCheck = () => (
  <svg className="w-16 h-16 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
  </svg>
);

const IconShield = () => (
  <svg className="w-6 h-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z" />
  </svg>
);

/* ─── Reusable Input Component ─── */
function FormInput({ label, name, type = 'text', required = false, placeholder, value, onChange, pattern, maxLength }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={name} className="block text-sm font-medium text-slate-700">
        {label} {required && <span className="text-red-400">*</span>}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        pattern={pattern}
        maxLength={maxLength}
        className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-white/70 backdrop-blur-sm
                   text-slate-800 placeholder:text-slate-400
                   focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400
                   hover:border-slate-300 transition-all duration-200"
      />
    </div>
  );
}

/* ─── Section Header ─── */
function SectionHeader({ icon, title, subtitle }) {
  return (
    <div className="flex items-start gap-3 mb-5">
      <div className="p-2 bg-blue-50 rounded-lg mt-0.5">{icon}</div>
      <div>
        <h2 className="text-lg font-semibold text-slate-800">{title}</h2>
        {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
    </div>
  );
}

/* ─── Main Form Component ─── */
export default function Home() {
  const [formData, setFormData] = useState({
    patientName: '',
    patientPhone: '',
    insuranceProvider: '',
    policyNumber: '',
    groupNumber: '',
  });
  const [files, setFiles] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [errors, setErrors] = useState({});
  const fileInputRef = useRef(null);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
  };

  const validateFiles = useCallback((newFiles) => {
    const valid = [];
    const rejected = [];
    Array.from(newFiles).forEach((f) => {
      if (f.type === 'application/pdf') {
        if (f.size > 10 * 1024 * 1024) {
          rejected.push(`${f.name} (exceeds 10 MB)`);
        } else {
          valid.push(f);
        }
      } else {
        rejected.push(`${f.name} (not a PDF)`);
      }
    });
    return { valid, rejected };
  }, []);

  const handleFiles = useCallback(
    (newFiles) => {
      const { valid, rejected } = validateFiles(newFiles);
      if (rejected.length > 0) {
        alert(`The following files were skipped:\n\n${rejected.join('\n')}\n\nOnly PDF files under 10 MB are accepted.`);
      }
      setFiles((prev) => [...prev, ...valid]);
    },
    [validateFiles]
  );

  /* Drag & drop handlers */
  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    else if (e.type === 'dragleave') setDragActive(false);
  }, []);

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);
      if (e.dataTransfer.files?.length) handleFiles(e.dataTransfer.files);
    },
    [handleFiles]
  );

  const removeFile = (index) => setFiles((prev) => prev.filter((_, i) => i !== index));

  const formatSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
  };

  /* Validation */
  const validate = () => {
    const errs = {};
    if (!formData.patientName.trim()) errs.patientName = 'Required';
    if (!formData.patientPhone.trim()) errs.patientPhone = 'Required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  /* Submit */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setSubmitResult(null);

    try {
      const data = new FormData();
      Object.entries(formData).forEach(([key, value]) => data.append(key, value));
      files.forEach((file) => data.append('documents', file));

      const res = await fetch('/api/submit', { method: 'POST', body: data });
      const result = await res.json();

      if (res.ok) {
        setSubmitResult({ type: 'success', message: result.message || 'Form submitted successfully!' });
        setFormData({ patientName: '', patientPhone: '', insuranceProvider: '', policyNumber: '', groupNumber: '' });
        setFiles([]);
      } else {
        setSubmitResult({ type: 'error', message: result.error || 'Submission failed. Please try again.' });
      }
    } catch {
      setSubmitResult({ type: 'error', message: 'Network error. Please check your connection and try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  /* ─── Success screen ─── */
  if (submitResult?.type === 'success') {
    return (
      <main className="min-h-screen flex items-center justify-center p-4">
        <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-xl shadow-slate-200/50 p-10 max-w-md w-full text-center animate-scale-in">
          <div className="flex justify-center mb-4">
            <IconCheck />
          </div>
          <h1 className="text-2xl font-bold text-slate-800 mb-2">Submission Received!</h1>
          <p className="text-slate-500 mb-8">
            Your information and documents have been securely uploaded. We will review them shortly.
          </p>
          <button
            onClick={() => setSubmitResult(null)}
            className="px-8 py-3 bg-gradient-to-r from-blue-600 to-blue-500 text-white font-semibold rounded-xl
                       hover:from-blue-700 hover:to-blue-600 transition-all duration-200 shadow-lg shadow-blue-500/25"
          >
            Submit Another Form
          </button>
        </div>
      </main>
    );
  }

  /* ─── Form ─── */
  return (
    <main className="min-h-screen flex items-start justify-center px-4 py-8 sm:py-12">
      <div className="w-full max-w-2xl animate-fade-in-up">
        {/* Logo + Header */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <img src="/logo.svg" alt="MedBetter" className="h-12 sm:h-14" />
          </div>
          <div className="inline-flex items-center gap-2 bg-blue-50 text-blue-700 text-sm font-medium px-4 py-1.5 rounded-full mb-4">
            <IconShield />
            Secure Patient Intake
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-800 tracking-tight">
            Patient Intake Form
          </h1>
          <p className="text-slate-500 mt-2 max-w-md mx-auto">
            Please fill in the details below and upload any supporting documents.
          </p>
        </div>

        {/* Error banner */}
        {submitResult?.type === 'error' && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-sm flex items-start gap-3 animate-fade-in-up">
            <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
            </svg>
            <span>{submitResult.message}</span>
          </div>
        )}

        {/* Form Card */}
        <form onSubmit={handleSubmit} className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-xl shadow-slate-200/50 overflow-hidden">
          {/* Section 1: Patient Info */}
          <div className="p-6 sm:p-8 border-b border-slate-100">
            <SectionHeader
              icon={
                <svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
                </svg>
              }
              title="Patient Information"
              subtitle="Details about the patient"
            />
            <div className="space-y-4">
              <div>
                <FormInput
                  label="Patient Full Name"
                  name="patientName"
                  required
                  placeholder="Jane Doe"
                  value={formData.patientName}
                  onChange={handleInputChange}
                />
                {errors.patientName && <p className="text-red-500 text-xs mt-1">{errors.patientName}</p>}
              </div>
              <div>
                <FormInput
                  label="Patient Phone Number"
                  name="patientPhone"
                  type="tel"
                  required
                  placeholder="(555) 123-4567"
                  value={formData.patientPhone}
                  onChange={handleInputChange}
                />
                {errors.patientPhone && <p className="text-red-500 text-xs mt-1">{errors.patientPhone}</p>}
              </div>
            </div>
          </div>

          {/* Section 3: Insurance */}
          <div className="p-6 sm:p-8 border-b border-slate-100">
            <SectionHeader
              icon={<IconShield />}
              title="Insurance Information"
              subtitle="Patient's health insurance details (optional)"
            />
            <div className="space-y-4">
              <FormInput
                label="Insurance Provider"
                name="insuranceProvider"
                placeholder="e.g. Blue Cross Blue Shield"
                value={formData.insuranceProvider}
                onChange={handleInputChange}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormInput
                  label="Policy Number"
                  name="policyNumber"
                  placeholder="e.g. ABC123456"
                  value={formData.policyNumber}
                  onChange={handleInputChange}
                />
                <FormInput
                  label="Group Number"
                  name="groupNumber"
                  placeholder="e.g. GRP-7890"
                  value={formData.groupNumber}
                  onChange={handleInputChange}
                />
              </div>
            </div>
          </div>

          {/* Section 4: Documents */}
          <div className="p-6 sm:p-8 border-b border-slate-100">
            <SectionHeader
              icon={
                <svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                </svg>
              }
              title="Supporting Documents"
              subtitle="Upload PDF documents (insurance cards, referrals, medical records, etc.)"
            />

            {/* Dropzone */}
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`
                relative cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition-all duration-200
                ${dragActive
                  ? 'dropzone-active border-blue-400 bg-blue-50/50'
                  : 'border-slate-200 hover:border-blue-300 hover:bg-blue-50/30'
                }
              `}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,application/pdf"
                multiple
                onChange={(e) => { handleFiles(e.target.files); e.target.value = ''; }}
                className="hidden"
              />
              <div className="flex flex-col items-center gap-3">
                <IconUpload />
                <div>
                  <p className="text-sm font-medium text-slate-700">
                    {dragActive ? 'Drop your PDFs here' : 'Drag & drop PDF files here'}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    or <span className="text-blue-500 underline underline-offset-2">browse files</span> &middot; PDF only &middot; Max 10 MB each
                  </p>
                </div>
              </div>
            </div>

            {/* File list */}
            {files.length > 0 && (
              <div className="mt-4 space-y-2">
                {files.map((file, i) => (
                  <div
                    key={`${file.name}-${i}`}
                    className="flex items-center gap-3 px-4 py-3 bg-slate-50 rounded-xl group hover:bg-slate-100 transition-colors"
                  >
                    <IconPDF />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-700 truncate">{file.name}</p>
                      <p className="text-xs text-slate-400">{formatSize(file.size)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); removeFile(i); }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                      title="Remove file"
                    >
                      <IconX />
                    </button>
                  </div>
                ))}
                <p className="text-xs text-slate-400 text-right">
                  {files.length} file{files.length !== 1 ? 's' : ''} &middot;{' '}
                  {formatSize(files.reduce((sum, f) => sum + f.size, 0))} total
                </p>
              </div>
            )}
          </div>

          {/* Submit */}
          <div className="p-6 sm:p-8 bg-slate-50/50">
            <button
              type="submit"
              disabled={isSubmitting}
              className={`
                w-full py-4 rounded-xl text-white font-semibold text-base
                transition-all duration-200 shadow-lg
                ${isSubmitting
                  ? 'bg-slate-400 cursor-not-allowed shadow-none'
                  : 'bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 shadow-blue-500/25 hover:shadow-blue-500/40 active:scale-[0.99]'
                }
              `}
            >
              {isSubmitting ? (
                <span className="flex items-center justify-center gap-3">
                  <svg className="w-5 h-5 spinner" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Uploading &amp; Submitting...
                </span>
              ) : (
                'Submit Form'
              )}
            </button>
            <p className="text-xs text-slate-400 text-center mt-4">
              Your data is transmitted securely and stored on Microsoft OneDrive.
            </p>
          </div>
        </form>

        {/* Footer */}
        <p className="text-center text-xs text-slate-400 mt-6 pb-4">
          &copy; {new Date().getFullYear()} &middot; Patient Intake Portal
        </p>
      </div>
    </main>
  );
}
