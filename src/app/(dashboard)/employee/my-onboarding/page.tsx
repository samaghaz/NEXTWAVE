"use client";

import React, { useEffect, useState, useRef } from 'react';
import { Calendar, MapPin, Clock, Users, CheckCircle2, Circle, Lock, FileText, Download, ExternalLink, Phone, Upload, RotateCcw } from 'lucide-react';
import { DataService, Employee, WorkflowStage, EmployeeGroup, AppEvent } from '@/lib/data';
import styles from './my-onboarding.module.css';

export default function OnboardingPage() {
    const [employee, setEmployee] = useState<Employee | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [stages, setStages] = useState<WorkflowStage[]>([]);
    const [employeeGroups, setEmployeeGroups] = useState<EmployeeGroup[]>([]);
    const [selectedFilter, setSelectedFilter] = useState<'all' | 'upcoming' | 'completed'>('all');
    const [uploadedFiles, setUploadedFiles] = useState<Record<string, File>>({});

    useEffect(() => {
        const fetchData = async () => {
            const currentUserId = localStorage.getItem('current_user_id') || 'emp-1';
            const [empData, stagesData, groupsData] = await Promise.all([
                DataService.getEmployeeProgress(currentUserId),
                DataService.getWorkflowStages(),
                DataService.getEmployeeGroups(currentUserId)
            ]);
            setEmployee(empData);
            setStages(stagesData);
            setEmployeeGroups(groupsData);
            setIsLoading(false);
        };

        fetchData();

        const handleStorageChange = (e: StorageEvent) => {
            if (e.key === 'workflow_employees' || e.key === 'workflow_stages' || e.key === 'workflow_groups') {
                fetchData();
            }
        };

        window.addEventListener('storage', handleStorageChange);
        return () => window.removeEventListener('storage', handleStorageChange);
    }, []);

    const handleCompleteStage = async (stageId: string, uploadedFile?: File) => {
        if (!employee || stages.length === 0) return;

        const stage = stages.find(s => s.id === stageId);

        // Check if upload is required
        if (stage?.requiresUpload && !uploadedFile) {
            alert('Please upload a document to complete this stage.');
            return;
        }

        // Check if all steps are completed
        if (stage?.steps && stage.steps.length > 0) {
            const progress = employee.progress.find(p => p.stageId === stageId);
            const completedCount = progress?.completedSteps?.length || 0;
            if (completedCount < stage.steps.length) {
                alert('Please complete all action items before marking this stage as complete.');
                return;
            }
        }


        let uploadedDoc = undefined;
        if (uploadedFile) {
            uploadedDoc = {
                name: uploadedFile.name,
                url: URL.createObjectURL(uploadedFile)
            };
        }

        const updatedProgress = [...employee.progress];
        const stageIndex = updatedProgress.findIndex(p => p.stageId === stageId);

        const newProgressItem = {
            stageId,
            status: 'COMPLETED' as const,
            completedAt: new Date().toISOString(),
            uploadedDocument: uploadedDoc
        };

        if (stageIndex >= 0) {
            updatedProgress[stageIndex] = { ...updatedProgress[stageIndex], ...newProgressItem };
        } else {
            updatedProgress.push(newProgressItem);
        }

        const visibleStages = stages.filter(s =>
            !s.isHidden && (!s.groupId || employeeGroups.some(g => g.id === s.groupId))
        );

        const currentStageIdxAtList = visibleStages.findIndex(s => s.id === stageId);
        const nextStage = visibleStages[currentStageIdxAtList + 1];
        const newCurrentStageId = nextStage ? nextStage.id : 'COMPLETED';

        setEmployee({
            ...employee,
            progress: updatedProgress,
            currentStageId: newCurrentStageId
        });

        await DataService.updateStageStatus(employee.id, stageId, 'COMPLETED', uploadedDoc);
    };

    const handleMarkIncomplete = async (stageId: string) => {
        if (!employee) return;

        const updatedProgress = employee.progress.map(p =>
            p.stageId === stageId
                ? { ...p, status: 'PENDING' as const, completedAt: undefined, uploadedDocument: undefined }
                : p
        );

        setEmployee({
            ...employee,
            progress: updatedProgress,
            currentStageId: stageId
        });

        await DataService.updateStageStatus(employee.id, stageId, 'PENDING');
    };

    const handleToggleStep = async (stageId: string, stepIndex: number) => {
        if (!employee) return;
        const progress = employee.progress.find(p => p.stageId === stageId);
        const currentSteps = progress?.completedSteps || [];
        const stepIdStr = stepIndex.toString();

        let newSteps: string[];
        if (currentSteps.includes(stepIdStr)) {
            newSteps = currentSteps.filter(s => s !== stepIdStr);
        } else {
            newSteps = [...currentSteps, stepIdStr];
        }

        const updatedProgress = [...employee.progress];
        const pIndex = updatedProgress.findIndex(p => p.stageId === stageId);

        if (pIndex >= 0) {
            updatedProgress[pIndex] = { ...updatedProgress[pIndex], completedSteps: newSteps };
        } else {
            updatedProgress.push({
                stageId,
                status: 'PENDING',
                completedSteps: newSteps
            });
        }

        setEmployee({ ...employee, progress: updatedProgress });
        await DataService.updateStageSteps(employee.id, stageId, newSteps);
    };

    if (isLoading) return <div className={styles.loading}>Loading My Onboarding...</div>;
    if (!employee) return <div className={styles.error}>Employee not found.</div>;

    const visibleStages = stages.filter(s =>
        !s.isHidden && (!s.groupId || employeeGroups.some(g => g.id === s.groupId))
    );

    const getStageStatus = (stageId: string): 'completed' | 'upcoming' | 'locked' => {
        const progress = employee.progress.find(p => p.stageId === stageId);
        if (progress?.status === 'COMPLETED') return 'completed';
        return 'upcoming';
    };

    const completedCount = employee.progress.filter(p => p.status === 'COMPLETED' && visibleStages.some(s => s.id === p.stageId)).length;
    const upcomingCount = visibleStages.length - completedCount;

    const filteredStages = visibleStages.filter(stage => {
        const status = getStageStatus(stage.id);
        if (selectedFilter === 'all') return true;
        if (selectedFilter === 'completed') return status === 'completed';
        if (selectedFilter === 'upcoming') return status === 'upcoming';
        return true;
    });

    return (
        <div className={styles.container}>
            {/* Page Header */}
            <header className={styles.pageHeader}>
                <div>
                    <h1 className={styles.pageTitle}>Welcome, {employee.name.split(' ')[0]}!</h1>
                    <p className={styles.pageSubtitle}>Here is your onboarding roadmap.</p>
                </div>
            </header>

            {/* Stats Cards */}
            <div className={styles.statsGrid}>
                <div className={styles.statCard}>
                    <div className={styles.statIcon} data-type="completed">
                        <CheckCircle2 size={24} />
                    </div>
                    <div className={styles.statContent}>
                        <div className={styles.statValue}>{completedCount}</div>
                        <div className={styles.statLabel}>Completed</div>
                    </div>
                </div>

                <div className={styles.statCard}>
                    <div className={styles.statIcon} data-type="upcoming">
                        <Calendar size={24} />
                    </div>
                    <div className={styles.statContent}>
                        <div className={styles.statValue}>{upcomingCount}</div>
                        <div className={styles.statLabel}>Upcoming</div>
                    </div>
                </div>

                <div className={styles.statCard}>
                    <div className={styles.statIcon} data-type="total">
                        <Users size={24} />
                    </div>
                    <div className={styles.statContent}>
                        <div className={styles.statValue}>{visibleStages.length}</div>
                        <div className={styles.statLabel}>Total Tasks</div>
                    </div>
                </div>
            </div>

            {/* Filters */}
            <div className={styles.filterBar}>
                <button
                    className={`${styles.filterBtn} ${selectedFilter === 'all' ? styles.active : ''}`}
                    onClick={() => setSelectedFilter('all')}
                >
                    All Tasks ({visibleStages.length})
                </button>
                <button
                    className={`${styles.filterBtn} ${selectedFilter === 'upcoming' ? styles.active : ''}`}
                    onClick={() => setSelectedFilter('upcoming')}
                >
                    Upcoming ({upcomingCount})
                </button>
                <button
                    className={`${styles.filterBtn} ${selectedFilter === 'completed' ? styles.active : ''}`}
                    onClick={() => setSelectedFilter('completed')}
                >
                    Completed ({completedCount})
                </button>
            </div>

            {/* Events List */}
            <div className={styles.eventsList}>
                {filteredStages.length === 0 ? (
                    <div className={styles.emptyState}>
                        <Calendar size={48} />
                        <h3>No tasks found</h3>
                        <p>There are no {selectedFilter} tasks at the moment.</p>
                    </div>
                ) : (
                    filteredStages.map((stage, index) => {
                        const status = getStageStatus(stage.id);
                        const progress = employee.progress.find(p => p.stageId === stage.id);

                        return (
                            <div key={stage.id} className={`${styles.eventCard} ${styles[status]}`}>
                                {/* Status Indicator */}
                                <div className={styles.statusIndicator}>
                                    {status === 'completed' ? (
                                        <CheckCircle2 size={24} className={styles.statusIcon} />
                                    ) : status === 'locked' ? (
                                        <Lock size={24} className={styles.statusIcon} />
                                    ) : (
                                        <Circle size={24} className={styles.statusIcon} />
                                    )}
                                </div>

                                {/* Event Content */}
                                <div className={styles.eventContent}>
                                    <div className={styles.eventHeader}>
                                        <div>
                                            <h3 className={styles.eventTitle}>{stage.title}</h3>
                                            <p className={styles.eventDescription}>{stage.description}</p>
                                        </div>
                                        {status === 'completed' && progress?.completedAt && (
                                            <div className={styles.completedBadge}>
                                                Completed {new Date(progress.completedAt).toLocaleDateString()}
                                            </div>
                                        )}
                                    </div>

                                    {/* Event Details */}
                                    <div className={styles.eventDetails}>
                                        {stage.eventDate && (
                                            <div className={styles.detailItem}>
                                                <Calendar size={16} />
                                                <span>{new Date(stage.eventDate).toLocaleDateString('en-US', {
                                                    weekday: 'short',
                                                    year: 'numeric',
                                                    month: 'short',
                                                    day: 'numeric'
                                                })}</span>
                                            </div>
                                        )}
                                        {stage.eventTime && (
                                            <div className={styles.detailItem}>
                                                <Clock size={16} />
                                                <span>{stage.eventTime}</span>
                                            </div>
                                        )}
                                        {stage.location && (
                                            <a
                                                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(stage.location)}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className={styles.detailItemLink}
                                            >
                                                <MapPin size={16} />
                                                <span>{stage.location}{stage.floor ? `, ${stage.floor}` : ''}</span>
                                                <ExternalLink size={14} className={styles.externalIcon} />
                                            </a>
                                        )}
                                    </div>

                                    {/* Contact Info */}
                                    {(stage.contactName || stage.contactEmail || (stage.contactNumbers && stage.contactNumbers.length > 0)) && (
                                        <div className={styles.contactInfo}>
                                            <div className={styles.contactLabel}>Contact:</div>
                                            <div className={styles.contactDetails}>
                                                {stage.contactName && <span className={styles.contactItem}>{stage.contactName}</span>}
                                                {stage.contactEmail && (
                                                    <>
                                                        {stage.contactName && <span className={styles.separator}>•</span>}
                                                        <a href={`mailto:${stage.contactEmail}`} className={styles.contactLink}>
                                                            {stage.contactEmail}
                                                        </a>
                                                    </>
                                                )}
                                                {stage.contactNumbers && stage.contactNumbers.length > 0 && (
                                                    <>
                                                        {(stage.contactName || stage.contactEmail) && <span className={styles.separator}>•</span>}
                                                        {stage.contactNumbers?.map((number, idx) => (
                                                            <React.Fragment key={idx}>
                                                                <a href={`tel:${number.replace(/\s/g, '')}`} className={styles.contactPhone}>
                                                                    <Phone size={14} />
                                                                    {number}
                                                                </a>
                                                                {idx < (stage.contactNumbers?.length || 0) - 1 && <span className={styles.separator}>,</span>}
                                                            </React.Fragment>
                                                        ))}
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {/* Checklist with Progress */}
                                    {stage.steps && stage.steps.length > 0 && (
                                        <div className={styles.checklist}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                                                <div className={styles.checklistTitle} style={{ marginBottom: 0 }}>Action Items:</div>
                                                <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600 }}>
                                                    {Math.round(((progress?.completedSteps?.length || 0) / stage.steps.length) * 100)}% Done
                                                </div>
                                            </div>

                                            {/* Progress Bar */}
                                            <div style={{ height: '6px', background: '#e2e8f0', borderRadius: '3px', marginBottom: '1rem', overflow: 'hidden' }}>
                                                <div style={{
                                                    height: '100%',
                                                    background: '#10b981',
                                                    width: `${((progress?.completedSteps?.length || 0) / stage.steps.length) * 100}%`,
                                                    transition: 'width 0.3s ease'
                                                }} />
                                            </div>

                                            <ul className={styles.checklistItems}>
                                                {stage.steps.map((step, idx) => {
                                                    const isChecked = progress?.completedSteps?.includes(idx.toString());
                                                    return (
                                                        <li
                                                            key={idx}
                                                            className={styles.checklistItem}
                                                            onClick={() => handleToggleStep(stage.id, idx)}
                                                            style={{
                                                                cursor: 'pointer',
                                                                opacity: isChecked ? 0.7 : 1,
                                                                textDecoration: isChecked ? 'line-through' : 'none',
                                                                color: isChecked ? '#64748b' : 'inherit'
                                                            }}
                                                        >
                                                            {isChecked ? (
                                                                <CheckCircle2 size={16} style={{ color: '#10b981', flexShrink: 0 }} />
                                                            ) : (
                                                                <Circle size={16} style={{ color: '#cbd5e1', flexShrink: 0 }} />
                                                            )}
                                                            {step}
                                                        </li>
                                                    );
                                                })}
                                            </ul>
                                        </div>
                                    )}

                                    {/* Documents */}
                                    {stage.documents && stage.documents.length > 0 && (
                                        <div className={styles.documents}>
                                            <div className={styles.documentsTitle}>Attached Documents:</div>
                                            <div className={styles.documentsList}>
                                                {stage.documents.map((doc) => (
                                                    <a key={doc.id} href={doc.url} target="_blank" rel="noopener noreferrer" className={styles.documentItem}>
                                                        <FileText size={16} />
                                                        <span>{doc.name}</span>
                                                        <Download size={14} className={styles.downloadIcon} />
                                                    </a>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Video */}
                                    {stage.externalVideoUrl && (
                                        <div className={styles.videoSection}>
                                            <div className={styles.documentsTitle}>Training Video:</div>
                                            <div style={{ borderRadius: '12px', overflow: 'hidden', background: '#0f172a', aspectRatio: '16/9', maxWidth: '100%', marginTop: '0.5rem' }}>
                                                {stage.externalVideoUrl.includes('youtube.com') || stage.externalVideoUrl.includes('youtu.be') ? (
                                                    <iframe
                                                        width="100%"
                                                        height="100%"
                                                        src={`https://www.youtube.com/embed/${stage.externalVideoUrl.includes('youtu.be') ? stage.externalVideoUrl.split('/').pop() : new URLSearchParams(new URL(stage.externalVideoUrl).search).get('v')}`}
                                                        frameBorder="0"
                                                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                                        allowFullScreen
                                                        style={{ border: 'none' }}
                                                    />
                                                ) : stage.externalVideoUrl.includes('vimeo.com') ? (
                                                    <iframe
                                                        width="100%"
                                                        height="100%"
                                                        src={`https://player.vimeo.com/video/${stage.externalVideoUrl.split('/').pop()}`}
                                                        frameBorder="0"
                                                        allow="autoplay; fullscreen; picture-in-picture"
                                                        allowFullScreen
                                                        style={{ border: 'none' }}
                                                    />
                                                ) : (
                                                    <video controls width="100%" height="100%" src={stage.externalVideoUrl} style={{ objectFit: 'contain' }} />
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {/* Document Upload Section (if required and not completed) */}
                                    {status === 'upcoming' && stage.requiresUpload && (
                                        <div className={styles.uploadSection}>
                                            <div className={styles.uploadTitle}>
                                                <Upload size={16} />
                                                Document Upload Required
                                            </div>
                                            {!uploadedFiles[stage.id] ? (
                                                <label className={styles.uploadArea}>
                                                    <input
                                                        type="file"
                                                        style={{ display: 'none' }}
                                                        onChange={(e) => {
                                                            const file = e.target.files?.[0];
                                                            if (file) {
                                                                setUploadedFiles(prev => ({
                                                                    ...prev,
                                                                    [stage.id]: file
                                                                }));
                                                            }
                                                        }}
                                                        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                                                    />
                                                    <div className={styles.uploadIcon}>
                                                        <FileText size={32} />
                                                    </div>
                                                    <div className={styles.uploadText}>
                                                        <strong>Click to upload</strong> or drag and drop
                                                    </div>
                                                    <div className={styles.uploadHint}>
                                                        PDF, DOC, DOCX, JPG, PNG (max 10MB)
                                                    </div>
                                                </label>
                                            ) : (
                                                <div className={styles.fileSelected}>
                                                    <div className={styles.fileInfo}>
                                                        <FileText size={20} />
                                                        <div className={styles.fileName}>
                                                            <strong>{uploadedFiles[stage.id].name}</strong>
                                                            <span className={styles.fileSize}>
                                                                {(uploadedFiles[stage.id].size / 1024).toFixed(1)} KB
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <button
                                                        onClick={() => {
                                                            setUploadedFiles(prev => {
                                                                const newFiles = { ...prev };
                                                                delete newFiles[stage.id];
                                                                return newFiles;
                                                            });
                                                        }}
                                                        className={styles.removeFileBtn}
                                                    >
                                                        ✕
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* Uploaded Document (if completed with upload) */}
                                    {status === 'completed' && progress?.uploadedDocument && (
                                        <div className={styles.uploadedDoc}>
                                            <div className={styles.uploadedLabel}>
                                                <CheckCircle2 size={16} />
                                                Uploaded Document:
                                            </div>
                                            <a href={progress.uploadedDocument.url} target="_blank" rel="noopener noreferrer" className={styles.uploadedLink}>
                                                <FileText size={16} />
                                                {progress.uploadedDocument.name}
                                            </a>
                                        </div>
                                    )}

                                    {/* Action Buttons */}
                                    <div className={styles.actionButtons}>
                                        {status === 'upcoming' && (
                                            <>
                                                <button
                                                    onClick={() => {
                                                        if (stage.requiresUpload) {
                                                            const file = uploadedFiles[stage.id];
                                                            handleCompleteStage(stage.id, file);
                                                        } else {
                                                            handleCompleteStage(stage.id);
                                                        }
                                                    }}
                                                    disabled={(stage.requiresUpload && !uploadedFiles[stage.id]) || (stage.steps && stage.steps.length > 0 && (progress?.completedSteps?.length || 0) < stage.steps.length)}
                                                    className={styles.completeBtn}
                                                >
                                                    <CheckCircle2 size={16} />
                                                    Mark as Complete
                                                </button>
                                                {stage.requiresUpload && !uploadedFiles[stage.id] && (
                                                    <div className={styles.uploadHintText}>
                                                        <Upload size={14} />
                                                        Please upload a document first
                                                    </div>
                                                )}
                                                {(stage.steps && stage.steps.length > 0 && (progress?.completedSteps?.length || 0) < stage.steps.length) && (
                                                    <div className={styles.uploadHintText} style={{ color: '#d97706', background: '#fffbeb', marginTop: '0.25rem' }}>
                                                        <CheckCircle2 size={14} />
                                                        Please complete all action items first
                                                    </div>
                                                )}
                                            </>
                                        )}
                                        {status === 'completed' && (
                                            <button
                                                onClick={() => handleMarkIncomplete(stage.id)}
                                                className={styles.incompleteBtn}
                                            >
                                                <RotateCcw size={16} />
                                                Mark as Incomplete
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
}
