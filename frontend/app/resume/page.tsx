'use client';

import React, { useState, useEffect } from 'react';
import {
  Upload,
  FileText,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Code,
  GraduationCap,
  Briefcase,
  FolderGit2,
  RefreshCw,
  Copy,
  Check,
} from 'lucide-react';
import { resumeApi, skillsApi, ApiError } from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';
import AuthGuard from '@/components/AuthGuard';
import SkillBadge from '@/components/SkillBadge';

export default function ResumeParserPage() {
  return (
    <AuthGuard
      title="Intelligent Resume & Project Parser"
      description="Sign in to upload PDF/DOCX resumes, extract NLP tokenized skills, parse academic history, and synchronize with your candidate profile."
      featureBadge="Resume Parser"
    >
      <ResumeParserContent />
    </AuthGuard>
  );
}

function ResumeParserContent() {
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState<'upload' | 'paste' | 'projects'>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [pastedText, setPastedText] = useState('');
  const [loading, setLoading] = useState(false);
  const [parsedData, setParsedData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Load latest resume on mount
  useEffect(() => {
    let isMounted = true;
    async function loadLatest() {
      if (!isAuthenticated) return;
      try {
        const res = await resumeApi.getLatestResume();
        if (res && isMounted) {
          setParsedData({
            fileName: res.file_name,
            structured: res.parsedData,
            extractedSkills: (res.parsedData?.skills || []).map((s: string) => ({
              skill: { name: s, category: 'Technical' },
              confidence: 0.9,
            })),
            rawText: res.extracted_text,
          });
          setPastedText(res.extracted_text || '');
        }
      } catch (err: any) {
        // No resume yet or auth expired handled gracefully
      }
    }
    loadLatest();
    return () => {
      isMounted = false;
    };
  }, [isAuthenticated]);

  const handleFileUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append('resume', file);

    try {
      const res = await resumeApi.uploadResume(formData);
      setParsedData(res.parsed);
    } catch (err: any) {
      if (err instanceof ApiError && err.status === 401) {
        setError('Your session has expired. Please sign in again.');
      } else {
        setError(err.message || 'Failed to upload and parse resume');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleTextParse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pastedText.trim()) return;

    setLoading(true);
    setError(null);

    try {
      const res = await resumeApi.pasteResumeText(pastedText);
      setParsedData(res.parsed);
    } catch (err: any) {
      setError(err.message || 'Failed to parse resume text');
    } finally {
      setLoading(false);
    }
  };

  const handleLoadDemoResume = () => {
    const demo = `PIYUSH KUMAR JHA
B.Tech Computer Science and Engineering | Delhi Technological University
Email: piyush@example.com | GitHub: github.com/piyushkumarjha

TECHNICAL SKILLS:
Languages: JavaScript, TypeScript, C++, Java, Python, SQL
Frameworks & Libraries: Node.js, Express.js, React, Next.js, Tailwind CSS
Databases & Cloud: SQL, PostgreSQL, MongoDB, Redis, Docker, AWS, Git
Core Concepts: REST APIs, Data Structures & Algorithms, Authentication & Security, Microservices

WORK EXPERIENCE:
Backend Engineering Intern | TechSphere Labs (May 2025 - Aug 2025)
- Architected high-throughput RESTful microservices using Node.js and Express.js.
- Optimized PostgreSQL relational queries, indexing, and JWT authentication flows.

PROJECTS:
1. AI Career Intelligence Engine (Node.js, Express, TypeScript, Next.js, PostgreSQL, REST API)
- Developed an AI career assistant analyzing resumes, skill knowledge graphs, and What-If career trajectories.
2. Distributed E-Commerce Microservices (JavaScript, Node.js, Express, SQL)
- Built backend APIs for high-throughput order processing and inventory persistence.
3. Algorithmic Trading & Stock Visualizer (C++, Python, React)
- Implemented core mathematical algorithms with interactive UI visualizations.`;

    setPastedText(demo);
    setActiveTab('paste');
  };

  const handleCopyJson = () => {
    if (parsedData?.structured) {
      navigator.clipboard.writeText(JSON.stringify(parsedData.structured, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="p-8 pl-72 space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2 md:pt-0">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-500/40 text-indigo-700 dark:text-indigo-200 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />
            <span>AI Resume & Projects NLP Parser</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Resume & Portfolio Intelligence
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-normal leading-relaxed">
            Upload PDF/DOCX or paste resume text to automatically extract skills, education, experience, and project evidence.
          </p>
        </div>

        <button
          onClick={handleLoadDemoResume}
          className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition-all flex items-center gap-1.5 self-start md:self-auto shadow-xs active:scale-95 shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
          <span>Load Sample Resume Text</span>
        </button>
      </div>

      {/* Main Grid: Upload/Input Box & Parsed Results */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Input Forms */}
        <div className="lg:col-span-5 space-y-6">
          <div className="p-6 rounded-2xl glass-panel border border-slate-200 dark:border-slate-800 space-y-5">
            {/* Tabs */}
            <div className="flex rounded-xl bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200 dark:border-slate-800 text-xs font-semibold">
              <button
                onClick={() => setActiveTab('upload')}
                className={`flex-1 py-2 rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                  activeTab === 'upload' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload File</span>
              </button>
              <button
                onClick={() => setActiveTab('paste')}
                className={`flex-1 py-2 rounded-lg transition-colors flex items-center justify-center gap-1.5 ${
                  activeTab === 'paste' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Paste Text</span>
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-500/40 text-rose-700 dark:text-rose-300 text-xs">
                {error}
              </div>
            )}

            {/* Upload File Form */}
            {activeTab === 'upload' && (
              <form onSubmit={handleFileUpload} className="space-y-4">
                <div className="border-2 border-dashed border-slate-300 dark:border-slate-700/80 hover:border-indigo-500/80 rounded-2xl p-8 text-center bg-slate-50/50 dark:bg-slate-900/40 transition-colors">
                  <input
                    type="file"
                    id="resume-upload"
                    accept=".pdf,.docx,.txt"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                  <label htmlFor="resume-upload" className="cursor-pointer space-y-3 block">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-600/20 border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mx-auto">
                      <Upload className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 dark:text-white block">
                        {file ? file.name : 'Click to select or drag & drop resume'}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-1">
                        Supported formats: PDF, DOCX, TXT (up to 10MB)
                      </span>
                    </div>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={!file || loading}
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white text-xs font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/25"
                >
                  {loading ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Analyzing Document with NLP...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Parse & Extract Skills</span>
                    </>
                  )}
                </button>
              </form>
            )}

            {/* Paste Text Form */}
            {activeTab === 'paste' && (
              <form onSubmit={handleTextParse} className="space-y-4">
                <div>
                  <textarea
                    rows={12}
                    value={pastedText}
                    onChange={(e) => setPastedText(e.target.value)}
                    placeholder="Paste resume text, technical sections, or project descriptions here..."
                    className="w-full p-3.5 bg-white dark:bg-slate-900/80 border border-slate-300 dark:border-slate-700/80 rounded-xl text-xs text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-mono leading-relaxed shadow-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!pastedText.trim() || loading}
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white text-xs font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/25"
                >
                  {loading ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Extracting Entities...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Run AI Skill Extraction</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Right Column: AI Extraction Results */}
        <div className="lg:col-span-7 space-y-6">
          {parsedData ? (
            <div className="p-6 rounded-2xl glass-panel border border-slate-200 dark:border-slate-800 space-y-6">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-500/20 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">Extracted Profile Representation</h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {parsedData.structured?.skills?.length || 0} skills identified and persisted to PostgreSQL
                    </p>
                  </div>
                </div>

                <button
                  onClick={handleCopyJson}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-medium flex items-center gap-1.5 transition-colors border border-slate-200 dark:border-slate-700"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy JSON'}</span>
                </button>
              </div>

              {/* Extracted Skills Badges */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                  <Code className="w-4 h-4 text-indigo-500 dark:text-indigo-400" />
                  <span>Normalized Skills Ontology Matches</span>
                </div>
                <div className="flex flex-wrap gap-2 p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                  {parsedData.structured?.skills && parsedData.structured.skills.length > 0 ? (
                    parsedData.structured.skills.map((skillName: string) => (
                      <SkillBadge key={skillName} name={skillName} status="matched" size="md" />
                    ))
                  ) : (
                    <span className="text-xs text-slate-400 dark:text-slate-500">No normalized skills detected</span>
                  )}
                </div>
              </div>

              {/* Projects Extracted */}
              {parsedData.structured?.projects && parsedData.structured.projects.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                    <FolderGit2 className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                    <span>Detected Projects</span>
                  </div>
                  <div className="space-y-2">
                    {parsedData.structured.projects.map((proj: any, idx: number) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800/90 space-y-1.5"
                      >
                        <div className="font-bold text-xs text-slate-900 dark:text-white">
                          {typeof proj === 'string' ? proj : proj.name}
                        </div>
                        {proj.description && (
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">{proj.description}</p>
                        )}
                        {proj.technologies && proj.technologies.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {proj.technologies.map((t: string) => (
                              <span
                                key={t}
                                className="text-[10px] bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded border border-indigo-200 dark:border-indigo-500/20"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Experience Extracted */}
              {parsedData.structured?.experience && parsedData.structured.experience.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
                    <Briefcase className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                    <span>Work Experience</span>
                  </div>
                  <div className="space-y-2">
                    {parsedData.structured.experience.map((exp: any, idx: number) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-1 text-xs"
                      >
                        <div className="font-bold text-slate-800 dark:text-slate-200">
                          {exp.company} — <span className="font-normal text-slate-500 dark:text-slate-400">{exp.role}</span>
                        </div>
                        {exp.points && exp.points.length > 0 && (
                          <ul className="list-disc list-inside text-[11px] text-slate-600 dark:text-slate-400 space-y-0.5">
                            {exp.points.map((pt: string, pIdx: number) => (
                              <li key={pIdx}>{pt}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-12 rounded-2xl glass-panel border border-slate-200 dark:border-slate-800 text-center space-y-3 flex flex-col items-center justify-center min-h-[350px]">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center">
                <FileText className="w-6 h-6" />
              </div>
              <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">No Resume Uploaded</div>
              <p className="text-xs text-slate-500 max-w-sm">
                Upload your resume or click "Load Sample Resume Text" on the top right to view real-time AI skill extraction.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
