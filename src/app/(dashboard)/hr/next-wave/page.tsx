
"use client";

import React, { useState, useEffect } from 'react';
import { Upload, FileText, Download, Trash2, Plus, ExternalLink, Search, ChevronDown, X, CheckCircle2 } from 'lucide-react';
import { DataService, ProgramDocument } from '@/lib/data';
import Logo from '@/components/Logo/Logo';
import styles from './next-wave.module.css';
import TrackIntroCard from '@/components/TrackIntroCard/TrackIntroCard';

const trackCards = [
    {
        id: 'Energy',
        prefix: 'NEX',
        title: 'ENERGY',
        color: '#E64C6E', // App Brand Red
        subtitle: 'Engineering Internship',
        points: [
            'Explore projects, drilling, operations & maintenance',
            'Learn safety, hazard awareness & teamwork',
            'Gain practical skills for engineering careers'
        ],
        whyText: 'To understand the role of engineers in solving energy challenges.'
    },
    {
        id: 'Communication',
        prefix: 'NEX',
        title: 'COMM',
        color: '#3D7373', // App Brand Green
        subtitle: 'Marketing & Communication Internship',
        points: [
            'Practice brand communication & messaging',
            'Create newsletters, campaigns & content',
            'Explore strategic marketing & audience reach'
        ],
        whyText: 'Builds creativity, communication & planning skills'
    },
    {
        id: 'Technology/AI',
        prefix: 'NEX',
        title: 'TECH',
        color: '#0f766e', // Dark Teal
        subtitle: 'Digital & IT Internship',
        points: [
            'Hands-on with cybersecurity, automation & data systems',
            'Apply digital tools in real projects and workshops',
            'Preparing interns for a technology-driven future'
        ],
        whyText: 'To prepare for the future of work where technology is central.'
    },
    {
        id: 'HSE',
        prefix: 'NEX',
        title: 'HSE',
        color: '#E64C6E', // App Brand Red
        subtitle: 'Health, Safety, and Environment Internship',
        points: [
            'Focus on safety, risk management & sustainability',
            'Participate in workshops and site observations',
            'Build responsibility for people & environment'
        ],
        whyText: 'To develop responsibility and awareness that apply to any workplace.'
    }
];

export default function HRProgramPage() {
    const [docs, setDocs] = useState<ProgramDocument[]>([]);
    const [isUploading, setIsUploading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [dragActive, setDragActive] = useState(false);
    const [selectedDepartment, setSelectedDepartment] = useState('All');
    const [viewingDoc, setViewingDoc] = useState<ProgramDocument | null>(null);
    const [showInfo, setShowInfo] = useState(false);
    const [viewFilter, setViewFilter] = useState('All'); // New filter for viewing

    const [viewingTrackInfo, setViewingTrackInfo] = useState<string | null>(null);
    const [attachedTrack, setAttachedTrack] = useState<string | null>(null);


    useEffect(() => {
        loadDocs();
        window.addEventListener('program_docs_updated', loadDocs);
        return () => window.removeEventListener('program_docs_updated', loadDocs);
    }, []);

    const loadDocs = async () => {
        const data = await DataService.getProgramDocs();
        // Convert Base64 to Blob URLs for better rendering performance
        const processed = data.map(doc => {
            if (doc.url.startsWith('data:')) {
                try {
                    const arr = doc.url.split(',');
                    const mime = arr[0].match(/:(.*?);/)?.[1] || 'application/pdf';
                    const bstr = atob(arr[1]);
                    let n = bstr.length;
                    const u8arr = new Uint8Array(n);
                    while (n--) {
                        u8arr[n] = bstr.charCodeAt(n);
                    }
                    const blob = new Blob([u8arr], { type: mime });
                    return { ...doc, url: URL.createObjectURL(blob) };
                } catch (e) {
                    console.error('Error converting base64 to blob', e);
                    return doc;
                }
            }
            return doc;
        });
        setDocs(processed);
    };

    const handleFileUpload = async (files: FileList | null) => {
        if (!files || files.length === 0) return;

        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            if (file.type !== 'application/pdf') {
                alert(`File ${file.name} is not a PDF. Only PDFs are allowed.`);
                continue;
            }

            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = async () => {
                const base64Url = reader.result as string;
                const newDoc: ProgramDocument = {
                    id: `doc-${Date.now()}-${i}`,
                    name: file.name,
                    url: base64Url, // Persistable Base64 Data URL
                    uploadedBy: 'HR',
                    uploadedAt: new Date().toISOString(),
                    type: 'pdf',
                    size: (file.size / (1024 * 1024)).toFixed(2) + ' MB',

                    targetDepartment: selectedDepartment,
                    trackInfoId: attachedTrack || undefined
                };
                await DataService.addProgramDoc(newDoc);
            };
        }
        setIsUploading(false);
    };

    const handleDrag = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setDragActive(true);
        } else if (e.type === 'dragleave') {
            setDragActive(false);
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFileUpload(e.dataTransfer.files);
        }
    };

    const filteredDocs = docs.filter(d => d.name.toLowerCase().includes(searchQuery.toLowerCase()));
    const uploadByHR = filteredDocs.filter(d => d.uploadedBy === 'HR').filter(d => viewFilter === 'All' || d.targetDepartment === 'All' || d.targetDepartment === viewFilter);
    const uploadByEmp = filteredDocs.filter(d => d.uploadedBy !== 'HR');

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                {/* ... Header contents ... */}
                <div>
                    <div className={styles.title}><Logo size="medium" /></div>
                    <div
                        className={styles.whatIsTrigger}
                        onClick={() => setShowInfo(!showInfo)}
                    >
                        <span>What is The Next Wave?</span>
                        <ChevronDown
                            size={20}
                            style={{
                                transform: showInfo ? 'rotate(180deg)' : 'rotate(0deg)',
                                transition: 'transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)'
                            }}
                        />
                    </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    {/* Filter ... */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ fontWeight: 600, color: '#475569', fontSize: '0.9rem' }}>View:</span>
                        <select
                            value={viewFilter}
                            onChange={(e) => setViewFilter(e.target.value)}
                            style={{ padding: '0.6rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.9rem', background: 'white', cursor: 'pointer', outline: 'none', fontWeight: 500 }}
                        >
                            <option value="All">All Tracks</option>
                            <option value="Energy">Energy</option>
                            <option value="Communication">Communication</option>
                            <option value="Technology/AI">Technology / AI</option>
                            <option value="HSE">HSE</option>
                            <option value="Finance">Finance</option>
                        </select>
                    </div>
                </div>
            </header>

            <div className={`${styles.heroSection} ${showInfo ? styles.heroVisible : styles.heroHidden}`}>
                <div className={styles.heroContent}>
                    <div className={styles.heroContentRow}>
                        <p className={styles.programDescription}>
                            The NextWave Program helps new interns start their professional journey at ADNOC by introducing them to the company's operations, values, and culture. Through orientation, resources, and mentorship, it ensures a smooth and effective onboarding experience.
                        </p>
                    </div>
                </div>
            </div>

            {/* Action Bar: Upload Button */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem', padding: '0 0.5rem' }}>
                <button
                    onClick={() => setIsUploading(!isUploading)}
                    style={{
                        background: '#0f172a',
                        color: 'white',
                        padding: '0.75rem 1.5rem',
                        borderRadius: '10px',
                        fontWeight: 600,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        border: 'none',
                        cursor: 'pointer',
                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
                    }}
                >
                    <Plus size={20} />
                    <span>Upload New Document</span>
                </button>
            </div>

            {isUploading && (
                <div
                    className={`${styles.uploadZone} ${dragActive ? styles.active : ''}`}
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                >
                    <Upload size={48} className={styles.uploadIcon} />
                    <h3>Drag & Drop PDF files here</h3>
                    <p>or</p>
                    <label className={styles.fileLabel}>
                        Browse Files
                        <input type="file" accept=".pdf" multiple onChange={(e) => handleFileUpload(e.target.files)} hidden />
                    </label>

                    <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                        <span style={{ fontSize: '0.9rem', color: '#64748b' }}>Target Audience:</span>
                        <select
                            value={selectedDepartment}
                            onChange={(e) => {
                                setSelectedDepartment(e.target.value);
                                // Auto-select track info if it matches
                                if (['Energy', 'Communication', 'Technology/AI', 'HSE'].includes(e.target.value)) {
                                    setAttachedTrack(e.target.value);
                                } else {
                                    setAttachedTrack(null);
                                }
                            }}
                            style={{ padding: '0.4rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.9rem' }}
                        >
                            <option value="All">All Interns</option>
                            <option value="Energy">Energy</option>
                            <option value="Communication">Communication</option>
                            <option value="Technology/AI">Technology / AI</option>
                            <option value="HSE">HSE</option>
                            <option value="Finance">Finance</option>
                        </select>
                    </div>

                    <div style={{ marginTop: '1.5rem', borderTop: '1px solid #e2e8f0', paddingTop: '1rem', width: '100%' }}>
                        <p style={{ fontSize: '0.9rem', fontWeight: 600, color: '#334155', marginBottom: '0.5rem' }}>Attach Info Card (Optional)</p>
                        <p style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '1rem' }}>Select which information card should appear when employees view this document info.</p>

                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                            {['Energy', 'Communication', 'Technology/AI', 'HSE'].map(track => (
                                <button
                                    key={track}
                                    onClick={() => setAttachedTrack(track === attachedTrack ? null : track)}
                                    style={{
                                        padding: '0.5rem 1rem',
                                        borderRadius: '8px',
                                        border: attachedTrack === track ? '2px solid #0f766e' : '1px solid #cbd5e1',
                                        background: attachedTrack === track ? '#f0fdf4' : 'white',
                                        color: attachedTrack === track ? '#0d9488' : '#64748b',
                                        cursor: 'pointer',
                                        fontWeight: 500,
                                        fontSize: '0.85rem',
                                        transition: 'all 0.2s'
                                    }}
                                >
                                    {track} {attachedTrack === track && <CheckCircle2 size={14} style={{ display: 'inline', marginLeft: 4 }} />}
                                </button>
                            ))}
                        </div>
                    </div>

                    <p className={styles.hint}>Only PDF files allowed</p>
                </div>
            )}

            {/* Search Bar */}
            <div className={styles.searchBar} style={{ marginBottom: '2rem' }}>
                <Search size={20} />
                <input
                    type="text"
                    placeholder="Search documents..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                />
            </div>



            <div className={styles.grid}>
                <div className={styles.column}>
                    <h2 className={styles.sectionTitle}>Master Documents (HR)</h2>
                    <div className={styles.gridList}>
                        {uploadByHR.length === 0 ? (
                            <div className={styles.emptyState}>No documents uploaded yet</div>
                        ) : (
                            uploadByHR.map(doc => (
                                <div key={doc.id} className={styles.docCard}>
                                    <div className={styles.previewContainer}>
                                        <iframe
                                            src={`${doc.url}#page=1&toolbar=0&navpanes=0&scrollbar=0&view=FitH`}
                                            className={styles.pdfPreview}
                                            tabIndex={-1}
                                            scrolling="no"
                                        />
                                        <div className={styles.previewOverlay} />
                                    </div>
                                    <div className={styles.docInfo} onClick={() => setViewingDoc(doc)} style={{ cursor: 'pointer' }}>
                                        <h4>{doc.name}</h4>
                                        <p>{new Date(doc.uploadedAt).toLocaleDateString()} • {doc.targetDepartment || 'All'} • {doc.size}</p>
                                    </div>
                                    <div className={styles.docActions}>
                                        {doc.trackInfoId && (
                                            <button
                                                className={styles.actionBtn}
                                                onClick={() => setViewingTrackInfo(doc.trackInfoId || null)}
                                                title="View Track Info"
                                                style={{ background: '#f0fdf4', color: '#166534' }}
                                            >
                                                <ExternalLink size={16} />
                                            </button>
                                        )}
                                        <button className={styles.actionBtn} onClick={() => setViewingDoc(doc)} title="View"><FileText size={16} /></button>
                                        <a href={doc.url} download={doc.name} className={styles.actionBtn} title="Download"><Download size={16} /></a>
                                        <button className={`${styles.actionBtn} ${styles.deleteBtn}`} onClick={() => DataService.deleteProgramDoc(doc.id)}><Trash2 size={16} /></button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                <div className={styles.column}>
                    <h2 className={styles.sectionTitle}>Intern Submissions</h2>
                    <div className={styles.gridList}>
                        {uploadByEmp.length === 0 ? (
                            <div className={styles.emptyState}>No submissions yet</div>
                        ) : (
                            uploadByEmp.map(doc => (
                                <div key={doc.id} className={styles.docCard}>
                                    <div className={styles.previewContainer}>
                                        <iframe
                                            src={doc.url}
                                            className={styles.pdfPreview}
                                            tabIndex={-1}
                                        />
                                        <div className={styles.previewOverlay} />
                                    </div>
                                    <div className={styles.docInfo} onClick={() => setViewingDoc(doc)} style={{ cursor: 'pointer' }}>
                                        <h4>{doc.name}</h4>
                                        <p>Submitted by: <span className={styles.empBadge}>ID: {doc.uploadedBy}</span></p>
                                        <p className={styles.meta}>{new Date(doc.uploadedAt).toLocaleString()} • {doc.size}</p>
                                    </div>
                                    <div className={styles.docActions}>
                                        <button className={styles.actionBtn} onClick={() => setViewingDoc(doc)} title="View"><FileText size={16} /></button>
                                        <a href={doc.url} download={doc.name} className={styles.actionBtn}><ExternalLink size={16} /></a>
                                        <button className={`${styles.actionBtn} ${styles.deleteBtn}`} onClick={() => DataService.deleteProgramDoc(doc.id)}><Trash2 size={16} /></button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {viewingDoc && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
                    <div style={{ background: 'white', borderRadius: '16px', width: '90%', height: '90%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                        <div style={{ padding: '1rem', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <h3 style={{ margin: 0 }}>{viewingDoc.name}</h3>
                            <button onClick={() => setViewingDoc(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.5rem' }}>&times;</button>
                        </div>
                        <iframe src={viewingDoc.url} style={{ flex: 1, border: 'none' }} />
                    </div>
                </div>
            )}

            {viewingTrackInfo && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', backdropFilter: 'blur(5px)' }} onClick={() => setViewingTrackInfo(null)}>
                    <div style={{ width: '100%', maxWidth: '800px', cursor: 'default' }} onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem' }}>
                            <button
                                onClick={() => setViewingTrackInfo(null)}
                                style={{ background: 'white', border: 'none', borderRadius: '50%', padding: '0.5rem', cursor: 'pointer', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}
                            >
                                <X size={24} />
                            </button>
                        </div>
                        {(() => {
                            const track = trackCards.find(t => t.id === viewingTrackInfo);
                            if (!track) return null;
                            return (
                                <TrackIntroCard
                                    prefix={track.prefix}
                                    title={track.title}
                                    subtitle={track.subtitle}
                                    points={track.points}
                                    whyText={track.whyText}
                                    color={track.color}
                                    isHr={false}
                                />
                            );
                        })()}
                    </div>
                </div>
            )}
        </div>
    );
}
