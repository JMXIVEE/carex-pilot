import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { INITIAL_CARETAKERS } from '../data/initialData';
import { VerificationItemSkeleton } from '../components/SkeletonLoaders';
import {
  FileCheck2,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  FileText,
  ShieldCheck,
  Award,
  Sparkles,
  ArrowRight,
  Info,
  Clock,
} from 'lucide-react';

export const AIDocumentVerification: React.FC<{ isRefreshing?: boolean }> = ({ isRefreshing = false }) => {
  const { verifyDocumentAI, caretakers, currentUser, loading } = useApp();

  const [documentName, setDocumentName] = useState<string>('State Nursing Council RN Registration');
  const [documentType, setDocumentType] = useState<string>('Nursing Degree & Council Registration');
  const [sampleText, setSampleText] = useState<string>(
    'Certificate of Registration as Registered Nurse and Registered Midwife, Karnataka State Nursing Council, Bengaluru. Reg No: KSNC-RN-2018-99412. Candidate: Sarah Johnson. Date: 2018-06-20.'
  );

  const [uploadState, setUploadState] = useState<'idle' | 'uploaded' | 'analyzing' | 'complete'>('idle');
  const [extractedData, setExtractedData] = useState<any>(null);

  const currentCaretaker = caretakers.find((c) => c.userId === currentUser?.id) || caretakers[0] || INITIAL_CARETAKERS[0];

  const demoPresets = [
    {
      name: 'State Nursing Council RN Registration',
      type: 'Nursing Degree & Council Registration',
      text: 'Karnataka State Nursing Council. Certificate of Registration as Registered Nurse and Registered Midwife. Candidate: Sarah Johnson. B.Sc Nursing. Issued at Bengaluru.',
    },
    {
      name: 'American Heart Association ACLS/BLS Card',
      type: 'Life Support Certification',
      text: `American Heart Association Advanced Cardiovascular Life Support (ACLS) & Basic Life Support Provider. Certificate Number: AHA-BLS-88319-IND. Valid through ${new Date().getFullYear() + 1}.`,
    },
    {
      name: 'Physiotherapy Board License (BPT)',
      type: 'Allied Health License',
      text: 'Tamil Nadu Dr. M.G.R. Medical University. Bachelor of Physiotherapy (BPT) Clinical License. Candidate: David Muthu. Reg No: BPT-REG-44910.',
    },
  ];

  const handleStartAnalysis = async () => {
    setUploadState('uploaded');

    // Show AI extraction progression
    setTimeout(() => {
      setUploadState('analyzing');
    }, 700);

    try {
      const result = await verifyDocumentAI({
        documentName,
        documentType,
        candidateName: currentCaretaker.name,
        sampleText,
      });

      setExtractedData(result.certificate.aiAnalysisResult);
      setUploadState('complete');
    } catch (err) {
      console.error(err);
      setUploadState('idle');
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
      {/* Header */}
      <div className="border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200">
            Gemini AI Credentials Engine
          </span>
          <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
            ✓ Admin Authority Enforced
          </span>
        </div>
        <h2 className="text-xl font-black text-slate-900">Verify Your Professional Credentials</h2>
        <p className="text-xs text-slate-500 mt-0.5 max-w-xl leading-relaxed">
          Upload nursing registrations, degrees, or BLS certificates. Our AI engine extracts official serials, council watermarks, and validity dates to accelerate your official verification.
        </p>
      </div>

      {/* Important Medical Governance Disclaimer */}
      <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Clinical Verification Governance:</strong> AI assists automated data extraction and preliminary integrity analysis, but is <strong>NOT</strong> treated as the final authority. A licensed CareX Medical Administrator personally audits all documents against government boards before issuing the green <strong>✓ VERIFIED</strong> badge.
        </p>
      </div>

      {/* Preset demo selector for fast interactive testing */}
      <div>
        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
          Select or Load a Sample Clinical Document:
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {demoPresets.map((preset, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setDocumentName(preset.name);
                setDocumentType(preset.type);
                setSampleText(preset.text);
              }}
              className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                documentName === preset.name
                  ? 'bg-indigo-50 border-indigo-500 text-indigo-950 font-bold'
                  : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
              }`}
            >
              <FileText className="w-3.5 h-3.5 text-indigo-600 mb-1" />
              <p className="truncate">{preset.name}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Upload area */}
      <div className="p-6 border-2 border-dashed border-slate-300 hover:border-indigo-500 rounded-2xl bg-slate-50/60 text-center transition-colors">
        <div className="max-w-md mx-auto space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 text-indigo-600 mx-auto flex items-center justify-center shadow-2xs">
            <Upload className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900">Drag & Drop Certificate</h4>
            <p className="text-xs text-slate-500">Supports PDF, PNG, JPG (Council certificates, Degree transcripts)</p>
          </div>
          <div className="flex items-center justify-center gap-2">
            <span className="text-xs text-slate-400">or</span>
            <span className="text-xs font-bold text-indigo-700 underline cursor-pointer">
              Browse Files from Computer
            </span>
          </div>
        </div>
      </div>

      {/* Action Trigger */}
      {uploadState === 'idle' && (
        <div className="flex justify-end">
          <button
            onClick={handleStartAnalysis}
            className="px-6 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-900 text-white font-bold text-xs shadow-sm flex items-center gap-2 transition-colors"
          >
            <Sparkles className="w-4 h-4 text-indigo-400" />
            Upload & Run AI Credential Analysis
          </button>
        </div>
      )}

      {/* Analysis in Progress */}
      {(uploadState === 'uploaded' || uploadState === 'analyzing') && (
        <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-3">
          <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
          <h4 className="text-sm font-bold text-slate-900">
            {uploadState === 'uploaded' ? 'Document Uploaded Successfully' : 'AI Analysis & Entity Extraction in Progress...'}
          </h4>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Extracting candidate name, registration serials, state council seal, and cross-referencing public registries.
          </p>
        </div>
      )}

      {/* Extraction Complete Results */}
      {uploadState === 'complete' && extractedData && (
        <div className="space-y-4 animate-in fade-in">
          <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-indigo-700" />
              <div>
                <h4 className="font-bold text-xs sm:text-sm text-indigo-950">AI Analysis Complete</h4>
                <p className="text-[11px] text-indigo-800">
                  Data structured and validated. Verification Status: <strong>Pending Admin Review</strong>
                </p>
              </div>
            </div>
            <span className="text-xs font-black text-indigo-900 bg-white px-2.5 py-1 rounded-full border border-indigo-300">
              {extractedData.authenticityScore}% Authenticity
            </span>
          </div>

          {/* Extracted Fields Table */}
          <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
            <h4 className="font-bold text-xs text-slate-900 uppercase tracking-wider">
              AI Extracted Credential Fields
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-50">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Candidate Name</span>
                <span className="font-bold text-slate-900">{extractedData.candidateName}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Qualification</span>
                <span className="font-bold text-slate-900">{extractedData.qualification}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Institution / Board</span>
                <span className="font-bold text-slate-900">{extractedData.institution}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Certificate / Reg Number</span>
                <span className="font-bold text-slate-900">{extractedData.certificateNumber}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 sm:col-span-2">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Issue Date</span>
                <span className="font-bold text-slate-900">{extractedData.issueDate}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 sm:col-span-2">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">AI Integrity Assessment</span>
                <p className="text-slate-700 italic mt-0.5">{extractedData.remarks}</p>
              </div>
            </div>
          </div>

          <div className="flex justify-between items-center text-xs text-slate-500 pt-2">
            <span>Submitted for final sign-off to Dr. Alok Mehta (Chief Medical Admin).</span>
            <button
              onClick={() => setUploadState('idle')}
              className="text-indigo-700 font-bold hover:underline"
            >
              Upload Another Document
            </button>
          </div>
        </div>
      )}

      {/* Currently Verified Badges List */}
      <div className="pt-4 border-t border-slate-100 space-y-3">
        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
          Currently Verified Documents on Profile
        </h4>
        {loading || isRefreshing ? (
          <div className="space-y-2.5 animate-in fade-in duration-200">
            <VerificationItemSkeleton />
            <VerificationItemSkeleton />
          </div>
        ) : (
          <div className="space-y-2">
            {(currentCaretaker?.certificates || []).map((cert) => (
              <div
                key={cert.id}
                className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-3">
                  <Award className="w-4 h-4 text-indigo-600" />
                  <div>
                    <h5 className="font-bold text-slate-900">{cert.title}</h5>
                    <p className="text-slate-500 text-[11px]">{cert.institution} · Reg #{cert.certificateNumber}</p>
                  </div>
                </div>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded flex items-center gap-1 ${
                    cert.adminStatus === 'verified'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  {cert.adminStatus === 'verified' ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                  {cert.adminStatus.toUpperCase()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
