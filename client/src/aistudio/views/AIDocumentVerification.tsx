import React, { useState, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { VerificationItemSkeleton } from '../components/SkeletonLoaders';
import {
  Upload,
  CheckCircle2,
  Loader2,
  FileText,
  Award,
  Sparkles,
  AlertTriangle,
  Clock,
  Download,
  ShieldCheck,
  XCircle,
} from 'lucide-react';

export const AIDocumentVerification: React.FC<{ isRefreshing?: boolean }> = ({ isRefreshing = false }) => {
  const { verifyDocumentAI, currentUser, myDocuments, loading, addToast } = useApp();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [documentName, setDocumentName] = useState<string>('Caregiving Certificate');
  const [documentTypeKey, setDocumentTypeKey] = useState<string>('caregiving_certificate');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadState, setUploadState] = useState<'idle' | 'uploaded' | 'analyzing' | 'complete'>('idle');
  const [resultInfo, setResultInfo] = useState<any>(null);

  const docTypes = [
    { key: 'caregiving_certificate', name: 'Caregiving Certificate' },
    { key: 'degree_certificate', name: 'Nursing / Degree Certificate' },
    { key: 'training_certificate', name: 'First Aid / BLS Training' },
    { key: 'experience_certificate', name: 'Hospital / Clinical Experience' },
    { key: 'id_proof', name: 'Government ID Proof' },
  ];

  const handleStartAnalysis = async () => {
    // COMPULSORY real file upload check
    if (!selectedFile) {
      addToast(
        'error',
        'Certificate File Required',
        'You must select a real PDF, JPG, or PNG certificate file to be verified by Gemini AI.'
      );
      return;
    }

    setUploadState('uploaded');
    setTimeout(() => setUploadState('analyzing'), 350);
    try {
      const result = await verifyDocumentAI({
        documentName: selectedFile.name,
        documentType: documentName,
        documentTypeKey,
        file: selectedFile,
        candidateName: currentUser?.name,
      });
      setResultInfo(result.certificate.aiAnalysisResult);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setUploadState('complete');
    } catch {
      setUploadState('idle');
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
      <div className="border-b border-slate-100 pb-4">
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200">
            Compulsory Gemini AI Certification
          </span>
          <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
            Real File Magic-Byte Checked
          </span>
        </div>
        <h2 className="text-xl font-black text-slate-900">Upload Your Caretaker Certificate (Mandatory)</h2>
        <p className="text-xs text-slate-500 mt-0.5 max-w-2xl leading-relaxed">
          All caretakers must upload a real qualification certificate (PDF, JPG, or PNG, max 5 MB). Step 1: Gemini AI inspects your certificate first. Step 2: Your verification request and Gemini&apos;s report are sent to the Administrator for final Approve / Reject confirmation.
        </p>
      </div>

      <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>2-Stage Approval Workflow:</strong> Unverified caretakers do not appear in patient smart matching until their certificate is checked by <strong>Gemini AI</strong> and <strong>approved by an Administrator</strong>.
        </p>
      </div>

      <div>
        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
          1. Select Certificate Category *
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {docTypes.map((dt) => (
            <button
              key={dt.key}
              type="button"
              onClick={() => {
                setDocumentTypeKey(dt.key);
                setDocumentName(dt.name);
              }}
              className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                documentTypeKey === dt.key
                  ? 'bg-indigo-50 border-indigo-500 text-indigo-950 font-bold'
                  : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
              }`}
            >
              <FileText className="w-3.5 h-3.5 text-indigo-600 mb-1" />
              <p className="leading-tight">{dt.name}</p>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
          2. Choose Your Certificate File (Required: PDF, JPG, or PNG) *
        </label>
        <div
          onClick={() => fileInputRef.current?.click()}
          className={`cursor-pointer p-6 border-2 border-dashed rounded-2xl text-center transition-colors ${
            selectedFile
              ? 'border-emerald-500 bg-emerald-50/40'
              : 'border-slate-300 hover:border-indigo-500 bg-slate-50/60'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            required
            accept=".pdf,.jpg,.jpeg,.png"
            data-testid="cert-file-input"
            className="hidden"
            onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
          />
          <div className="max-w-md mx-auto space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 text-indigo-600 mx-auto flex items-center justify-center shadow-2xs">
              <Upload className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-bold text-slate-900">
              {selectedFile
                ? `Selected: ${selectedFile.name} (${(selectedFile.size / 1024).toFixed(1)} KB)`
                : 'Click here to select your real certificate file'}
            </h4>
            <p className="text-xs text-slate-500">
              Accepted formats: PDF, JPG, JPEG, PNG (max 5 MB). Stored in private server storage.
            </p>
          </div>
        </div>
      </div>

      {uploadState === 'idle' && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-500">
            {selectedFile ? 'Ready to send to Gemini AI for qualification verification.' : 'Select a file above to enable verification.'}
          </span>
          <button
            type="button"
            onClick={handleStartAnalysis}
            disabled={!selectedFile}
            data-testid="cert-upload-submit"
            className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold text-xs shadow-sm flex items-center gap-2 transition-colors"
          >
            <Sparkles className="w-4 h-4" />
            Upload &amp; Verify Qualification with Gemini AI
          </button>
        </div>
      )}

      {(uploadState === 'uploaded' || uploadState === 'analyzing') && (
        <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-3">
          <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
          <h4 className="text-sm font-bold text-slate-900">
            {uploadState === 'uploaded' ? 'Validating file magic bytes...' : 'Gemini AI is verifying your qualification certificate...'}
          </h4>
        </div>
      )}

      {uploadState === 'complete' && resultInfo && (
        <div className="space-y-4">
          <div
            className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
              resultInfo.aiRecommendedApprove
                ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                : 'bg-amber-50 border-amber-300 text-amber-950'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {resultInfo.aiRecommendedApprove ? (
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div>
                <h4 className="font-bold text-sm">
                  {resultInfo.aiRecommendedApprove
                    ? 'Gemini AI Check Passed — Approval Request Sent to Admin!'
                    : 'Gemini AI Review Complete — Sent to Admin for Decision'}
                </h4>
                <p className="text-xs opacity-90 mt-0.5">{resultInfo.remarks}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {resultInfo.authenticityScore > 0 && (
                <span className="text-xs font-black bg-white px-2.5 py-1 rounded-full border">
                  Score: {resultInfo.authenticityScore}%
                </span>
              )}
              <button
                type="button"
                onClick={() => setUploadState('idle')}
                className="text-xs font-bold underline"
              >
                Upload Another
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs p-4 rounded-xl border border-slate-200 bg-slate-50/60">
            <div><span className="text-slate-400 block text-[10px] uppercase font-bold">Candidate</span><strong>{resultInfo.candidateName || 'Not detected'}</strong></div>
            <div><span className="text-slate-400 block text-[10px] uppercase font-bold">Qualification</span><strong>{resultInfo.qualification || 'Not detected'}</strong></div>
            <div><span className="text-slate-400 block text-[10px] uppercase font-bold">Institution</span><strong>{resultInfo.institution || 'Not detected'}</strong></div>
            <div><span className="text-slate-400 block text-[10px] uppercase font-bold">Certificate #</span><strong>{resultInfo.certificateNumber || 'Not detected'}</strong></div>
          </div>
        </div>
      )}

      <div className="pt-4 border-t border-slate-100 space-y-3">
        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
          Your Uploaded Certificates (MySQL)
        </h4>
        {loading || isRefreshing ? (
          <VerificationItemSkeleton />
        ) : myDocuments.length === 0 ? (
          <p className="text-xs text-rose-600 font-semibold">
            No certificate uploaded yet — please upload at least one valid qualification certificate above.
          </p>
        ) : (
          <div className="space-y-2">
            {myDocuments.map((doc: any) => {
              const analysis =
                typeof doc.analysis_json === 'string'
                  ? JSON.parse(doc.analysis_json || '{}')
                  : doc.analysis_json || {};
              return (
                <div key={doc.id} className="p-3.5 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between text-xs gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <Award className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <h5 className="font-bold text-slate-900 capitalize truncate">
                        {String(doc.document_type || '').replaceAll('_', ' ')}
                      </h5>
                      <p className="text-slate-500 text-[11px] truncate">
                        {doc.original_filename}
                        {analysis.geminiCertified ? ' · Gemini AI Certified' : ''}
                        {doc.is_mock_ai ? ' · [MOCK AI]' : ''}
                      </p>
                      {analysis.summary && (
                        <p className="text-[11px] text-slate-600 mt-0.5">{analysis.summary}</p>
                      )}
                      {doc.admin_notes && (
                        <p className="text-[11px] text-indigo-700 font-medium mt-0.5">Note: {doc.admin_notes}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={`/api/documents/${doc.id}/download`}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 hover:underline"
                    >
                      <Download className="w-3.5 h-3.5" /> File
                    </a>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded flex items-center gap-1 ${
                        doc.status === 'verified'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : doc.status === 'rejected'
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {doc.status === 'verified' ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : doc.status === 'rejected' ? (
                        <XCircle className="w-3 h-3" />
                      ) : (
                        <Clock className="w-3 h-3" />
                      )}
                      {String(doc.status || 'pending').replaceAll('_', ' ').toUpperCase()}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
