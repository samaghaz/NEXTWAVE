"use client";

import React, { useState, useEffect } from 'react';
import { FileText, Download, Upload, CheckCircle2, ChevronDown, Info, X } from 'lucide-react';
import { DataService, ProgramDocument } from '@/lib/data';
import Logo from '@/components/Logo/Logo';
import styles from './next-wave.module.css';
import TrackIntroCard from '@/components/TrackIntroCard/TrackIntroCard';

const trackCards = [
    {
        id: 'Energy',
        prefix: 'NEX',
        title: 'ENERGY',
        color: '#E64C6E',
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
        color: '#3D7373',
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
        color: '#0f766e',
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
        color: '#E64C6E',
        subtitle: 'Health, Safety, and Environment Internship',
        points: [
            'Focus on safety, risk management & sustainability',
            'Participate in workshops and site observations',
            'Build responsibility for people & environment'
        ],
        whyText: 'To develop responsibility and awareness that apply to any workplace.'
    }
];

export default function EmployeeProgramPage() {
    const [docs, setDocs] = useState<ProgramDocument[]>([]);
    const [currentUserId, setCurrentUserId] = useState('emp-1');
    const [filter, setFilter] = useState('All');
    const [viewingDoc, setViewingDoc] = useState<ProgramDocument | null>(null);
    const [showInfo, setShowInfo] = useState(false);
    const [viewingTrackInfo, setViewingTrackInfo] = useState<string | null>(null);

    useEffect(() => {
        const id = localStorage.getItem('current_user_id') || 'emp-1';
        setCurrentUserId(id);
        loadDocs();
        window.addEventListener('program_docs_updated', loadDocs);
        return () => window.removeEventListener('program_docs_updated', loadDocs);
    }, []);

    const loadDocs = async () => {
        const data = await DataService.getProgramDocs();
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

    const handleUploadResponse = async (files: FileList | null, parentDoc: ProgramDocument) => {
        if (!files || files.length === 0) return;
        const file = files[0];
        if (file.type !== 'application/pdf') {
            alert('Please upload a PDF file.');
            return;
        }

        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = async () => {
            const base64Url = reader.result as string;
            const newDoc: ProgramDocument = {
                id: `sub-${Date.now()}`,
                name: `${parentDoc.name.replace('.pdf', '')}_Response_${currentUserId}.pdf`,
                url: base64Url,
                uploadedBy: currentUserId,
                uploadedAt: new Date().toISOString(),
                type: 'pdf',
                size: (file.size / (1024 * 1024)).toFixed(2) + ' MB',
                description: `Response to ${parentDoc.name}`
            };

            await DataService.addProgramDoc(newDoc);
            alert("Response uploaded successfully!");
        };
    };

    const masterDocs = docs.filter(d => d.uploadedBy === 'HR').filter(d => filter === 'All' || d.targetDepartment === 'All' || d.targetDepartment === filter);
    const mySubmissions = docs.filter(d => d.uploadedBy === currentUserId);

    return (
        <div className={styles.container}>
            <header className={styles.header}>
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

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ fontWeight: 600, color: '#475569', fontSize: '0.9rem' }}>Filter:</span>
                    <select
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                        style={{ padding: '0.75rem 1.5rem', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '1rem', background: 'white', cursor: 'pointer', outline: 'none', fontWeight: 500 }}
                    >
                        <option value="All">All Tracks</option>
                        <option value="Energy">Energy</option>
                        <option value="Communication">Communication</option>
                        <option value="Technology/AI">Technology / AI</option>
                        <option value="HSE">HSE</option>
                        <option value="Finance">Finance</option>
                    </select>
                </div>
            </header>

            <div className={`${styles.heroSection} ${showInfo ? styles.heroVisible : styles.heroHidden}`}>
                <div className={styles.heroContentRow}>
                    <p className={styles.programDescription}>
                        The NextWave Program helps new interns start their professional journey at ADNOC by introducing them to the company's operations, values, and culture. Through orientation, resources, and mentorship, it ensures a smooth and effective onboarding experience.
                    </p>
                </div>
            </div>



            <div className={styles.gridList}>
                {masterDocs.length === 0 ? (
                    <div className={styles.emptyState}>
                        <FileText size={48} style={{ opacity: 0.2, marginBottom: '1rem' }} />
                        <h3>No resources available yet</h3>
                        <p>HR hasn't uploaded any documents for the program yet.</p>
                    </div>
                ) : (
                    masterDocs.map(doc => {
                        const isCompleted = mySubmissions.some(sub => sub.description?.includes(doc.name));

                        return (
                            <div key={doc.id} className={styles.docCard}>
                                <div className={styles.previewContainer} onClick={() => setViewingDoc(doc)} style={{ cursor: 'pointer' }}>
                                    <iframe
                                        src={`${doc.url}#page=1&toolbar=0&navpanes=0&scrollbar=0&view=FitH`}
                                        className={styles.pdfPreview}
                                        tabIndex={-1}
                                        scrolling="no"
                                    />
                                    <div className={styles.previewOverlay} />
                                    {isCompleted && <div className={styles.completedBadge} style={{ position: 'absolute', top: 10, right: 10, zIndex: 20, background: '#ecfdf5', color: '#047857', padding: '0.2rem 0.5rem', borderRadius: '12px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem', fontWeight: 600 }}><CheckCircle2 size={12} /> Done</div>}
                                </div>
                                <div className={styles.docInfo}>
                                    <h4>{doc.name}</h4>
                                    <p>Uploaded {new Date(doc.uploadedAt).toLocaleDateString()}</p>
                                </div>

                                <div style={{ padding: '0 1rem 1rem 1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                    {doc.trackInfoId && (
                                        <button
                                            onClick={() => setViewingTrackInfo(doc.trackInfoId || null)}
                                            className={styles.downloadBtn}
                                            style={{ background: '#f0ffff', color: '#0891b2', padding: '0.5rem', borderRadius: '8px', textAlign: 'center', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', fontSize: '0.9rem', cursor: 'pointer', fontWeight: 600 }}
                                        >
                                            <Info size={16} /> View Track Info
                                        </button>
                                    )}
                                    <button onClick={() => setViewingDoc(doc)} className={styles.downloadBtn} style={{ background: '#334155', color: 'white', padding: '0.5rem', borderRadius: '8px', textAlign: 'center', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', fontSize: '0.9rem', cursor: 'pointer' }}>
                                        <FileText size={16} /> View PDF
                                    </button>
                                    <a href={doc.url} download={doc.name} className={styles.downloadBtn} style={{ background: '#0f172a', color: 'white', padding: '0.5rem', borderRadius: '8px', textAlign: 'center', textDecoration: 'none', display: 'block', fontSize: '0.9rem' }}>
                                        Download PDF
                                    </a>
                                    <label className={styles.uploadBtn} style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', background: 'transparent', border: '1px dashed #cbd5e1', color: '#64748b', padding: '0.5rem' }}>
                                        <Upload size={16} />
                                        <span>Upload Response</span>
                                        <input type="file" accept=".pdf" onChange={(e) => handleUploadResponse(e.target.files, doc)} hidden />
                                    </label>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {viewingDoc && (
                <div className={styles.modalOverlay} onClick={() => setViewingDoc(null)}>
                    <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
                        <div className={styles.modalHeader}>
                            <h3>{viewingDoc.name}</h3>
                            <button onClick={() => setViewingDoc(null)}>Close</button>
                        </div>
                        <iframe src={`${viewingDoc.url}#toolbar=0`} className={styles.fullPdfView} />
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
