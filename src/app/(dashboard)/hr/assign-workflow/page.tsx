"use client";

import React, { useState } from 'react';
import { Plus, Trash2, ArrowLeft, ChevronDown, FileText, File, X, Download, MonitorPlay, ArrowUp, ArrowDown, GripVertical, CheckSquare, MapPin } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/Button/Button';
import { Input } from '@/components/Input/Input';
import { WORKFLOW_STAGES, WorkflowStage, DataService, EmployeeGroup, StageDocument } from '@/lib/data';
import { StagePreviewCard } from '@/components/StagePreviewCard/StagePreviewCard';
import { ToastContainer } from '@/components/Toast/ToastContainer';
import { ToastType } from '@/components/Toast/Toast';
import styles from './assign-workflow.module.css';

interface ToastMessage {
    id: string;
    message: string;
    type: ToastType;
}

export default function AssignWorkflowPage() {
    const [stages, setStages] = useState<WorkflowStage[]>([]);
    const [publishedStages, setPublishedStages] = useState<WorkflowStage[]>([]);
    const [expandedStages, setExpandedStages] = useState<Set<number>>(new Set());
    const [groups, setGroups] = useState<EmployeeGroup[]>([]);
    const [selectedGroupId, setSelectedGroupId] = useState<string>(''); // '' means Global
    const [toasts, setToasts] = useState<ToastMessage[]>([]);

    const showToast = (message: string, type: ToastType) => {
        const id = `toast-${Date.now()}`;
        setToasts(prev => [...prev, { id, message, type }]);
    };

    const removeToast = (id: string) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    };

    React.useEffect(() => {
        Promise.all([
            DataService.getWorkflowStages(),
            DataService.getGroups()
        ]).then(([stagesData, groupsData]) => {
            setPublishedStages(stagesData);
            setGroups(groupsData);
        });
    }, []);

    const filteredPublishedStages = publishedStages.filter(s => {
        if (!selectedGroupId) return !s.groupId; // Global view: only global stages
        return !s.groupId || s.groupId === selectedGroupId; // Group view: global + group stages
    });

    const toggleStage = (index: number) => {
        const newExpanded = new Set(expandedStages);
        if (newExpanded.has(index)) {
            newExpanded.delete(index);
        } else {
            newExpanded.add(index);
        }
        setExpandedStages(newExpanded);
    };

    const addNewStage = () => {
        const newStage: WorkflowStage = {
            id: `stage-${Date.now()}`,
            title: 'New Stage',
            description: '',
            steps: [],
            groupId: selectedGroupId || undefined
        };
        setStages([...stages, newStage]);
        // Auto-expand the new stage
        setExpandedStages(new Set([...expandedStages, stages.length]));
    };

    const moveStage = (index: number, direction: 'up' | 'down') => {
        if (direction === 'up' && index === 0) return;
        if (direction === 'down' && index === stages.length - 1) return;

        const updated = [...stages];
        const targetIndex = direction === 'up' ? index - 1 : index + 1;

        [updated[index], updated[targetIndex]] = [updated[targetIndex], updated[index]];
        setStages(updated);
    };

    const updateStage = (index: number, fieldOrUpdates: keyof WorkflowStage | Partial<WorkflowStage>, value?: any) => {
        setStages(prev => {
            const updated = [...prev];
            if (typeof fieldOrUpdates === 'string') {
                updated[index] = { ...updated[index], [fieldOrUpdates]: value };
            } else {
                updated[index] = { ...updated[index], ...fieldOrUpdates };
            }
            return updated;
        });
    };

    const deleteStage = (index: number) => {
        if (confirm('Are you sure you want to delete this draft stage?')) {
            setStages(stages.filter((_, i) => i !== index));
            showToast('Draft stage deleted successfully', 'success');
        }
    };

    const addStep = (stageIndex: number) => {
        const updated = [...stages];
        const currentSteps = updated[stageIndex].steps || [];
        updated[stageIndex] = {
            ...updated[stageIndex],
            steps: [...currentSteps, '']
        };
        setStages(updated);
    };

    const updateStep = (stageIndex: number, stepIndex: number, value: string) => {
        const updated = [...stages];
        const steps = [...(updated[stageIndex].steps || [])];
        steps[stepIndex] = value;
        updated[stageIndex] = { ...updated[stageIndex], steps };
        setStages(updated);
    };

    const deleteStep = (stageIndex: number, stepIndex: number) => {
        const updated = [...stages];
        const steps = (updated[stageIndex].steps || []).filter((_, i) => i !== stepIndex);
        updated[stageIndex] = { ...updated[stageIndex], steps };
        setStages(updated);
    };

    const handleAddDocument = (index: number, files: FileList | null) => {
        if (!files || files.length === 0) return;

        Array.from(files).forEach(file => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const newDoc: StageDocument = {
                    id: crypto.randomUUID(),
                    name: file.name,
                    url: e.target?.result as string,
                    type: file.type.includes('pdf') ? 'pdf' :
                        file.type.includes('presentation') || file.type.includes('powerpoint') ? 'ppt' :
                            file.type.includes('document') || file.type.includes('msword') ? 'doc' :
                                file.type.includes('sheet') || file.type.includes('excel') ? 'xls' : 'other',
                    size: (file.size / 1024 / 1024).toFixed(2) + ' MB'
                };

                setStages(currentStages => {
                    const updated = [...currentStages];
                    const currentDocs = updated[index].documents || [];
                    updated[index] = { ...updated[index], documents: [...currentDocs, newDoc] };
                    return updated;
                });
            };
            reader.readAsDataURL(file);
        });
    };

    const handleRemoveDocument = (stageIndex: number, docId: string) => {
        setStages(currentStages => {
            const updated = [...currentStages];
            updated[stageIndex].documents = (updated[stageIndex].documents || []).filter(d => d.id !== docId);
            return updated;
        });
    };

    const handleUploadStage = async (stage: WorkflowStage, index: number) => {
        if (!stage.title) {
            showToast('Please provide a stage title before publishing', 'warning');
            return;
        }

        const groupName = stage.groupId ? groups.find(g => g.id === stage.groupId)?.name : 'Global (All Employees)';

        if (!confirm(`Are you sure you want to publish "${stage.title}" to ${groupName}?`)) {
            return;
        }

        const newPublishedStages = [...publishedStages, stage];
        const success = await DataService.saveWorkflowStages(newPublishedStages);

        if (success) {
            setPublishedStages(newPublishedStages);
            setStages(stages.filter((_, i) => i !== index));
            showToast(`Stage "${stage.title}" has been published successfully`, 'success');
        } else {
            showToast('Failed to publish stage. Please try again', 'error');
        }
    };

    return (
        <>
            <ToastContainer toasts={toasts} onRemove={removeToast} />
            <div className={styles.container}>
                <header className={styles.pageHeader}>
                    <div className={styles.headerContent}>
                        <h1 className={styles.pageTitle}>Assign Workflow</h1>
                        <p className={styles.pageSubtitle}>Create and assign onboarding steps for your employees.</p>
                    </div>

                    <div className={styles.filterWrapper}>
                        <label className={styles.filterLabel}>Editing Workflow For:</label>
                        <select
                            value={selectedGroupId}
                            onChange={(e) => setSelectedGroupId(e.target.value)}
                            className={styles.groupSelect}
                        >
                            <option value="">Global (All Employees)</option>
                            {groups.map(g => (
                                <option key={g.id} value={g.id}>{g.name}</option>
                            ))}
                        </select>
                    </div>
                </header>

                <section className={styles.workflowSection}>
                    <div className={styles.sectionHeader}>
                        <div className={styles.headerLeft}>
                            <h2>Draft Stages</h2>
                            {stages.length === 0 && <span className={styles.badge} style={{ background: '#f1f5f9', color: '#64748b' }}>Empty</span>}
                        </div>

                        <Button variant="primary" size="sm" onClick={addNewStage}>
                            <Plus size={16} style={{ marginRight: '0.5rem' }} />
                            Add New Stage
                        </Button>
                    </div>

                    {stages.length === 0 && (
                        <div className={styles.emptyState}>
                            <div className={styles.emptyIcon}>
                                <FileText size={40} />
                            </div>
                            <h3>No draft stages</h3>
                            <p>Click "Add New Stage" to start building your workflow.</p>
                        </div>
                    )}

                    <div className={styles.stagesList}>
                        {stages.map((stage, index) => {
                            const isExpanded = expandedStages.has(index);

                            return (
                                <div key={stage.id} className={styles.stageCard}>
                                    <div className={styles.stageHeader} onClick={() => toggleStage(index)}>
                                        <div className={styles.dragHandle}>
                                            <GripVertical size={16} color="#cbd5e1" />
                                        </div>
                                        <div className={styles.stageNumber}>{index + 1}</div>
                                        <div className={styles.stageTitleWrapper}>
                                            <span className={styles.stageTitleText}>{stage.title || 'Untitled Stage'}</span>
                                            <span className={styles.stageSubtitle}>
                                                {stage.groupId ? groups.find(g => g.id === stage.groupId)?.name : 'Global Stage'}
                                                • {stage.steps?.length || 0} Steps
                                            </span>
                                        </div>

                                        <div className={styles.headerControls}>
                                            <div className={styles.moveControls}>
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); moveStage(index, 'up'); }}
                                                    disabled={index === 0}
                                                    className={styles.iconBtn}
                                                    title="Move Up"
                                                >
                                                    <ArrowUp size={16} />
                                                </button>
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); moveStage(index, 'down'); }}
                                                    disabled={index === stages.length - 1}
                                                    className={styles.iconBtn}
                                                    title="Move Down"
                                                >
                                                    <ArrowDown size={16} />
                                                </button>
                                            </div>

                                            <div className={styles.divider} />

                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    deleteStage(index);
                                                }}
                                                className={`${styles.iconBtn} ${styles.deleteBtn}`}
                                                title="Delete Draft"
                                            >
                                                <Trash2 size={16} />
                                            </button>

                                            <div className={`${styles.expandIcon} ${isExpanded ? styles.expanded : ''}`}>
                                                <ChevronDown size={20} />
                                            </div>
                                        </div>
                                    </div>

                                    {isExpanded && (
                                        <div className={styles.stageContent}>
                                            <div className={styles.mainGrid}>
                                                {/* Left Column: Basic Info */}
                                                <div className={styles.col}>
                                                    <div className={styles.sectionTitle}>Basic Info</div>
                                                    <div className={styles.detailField}>
                                                        <label>Stage Title</label>
                                                        <Input
                                                            value={stage.title}
                                                            onChange={(e) => updateStage(index, 'title', e.target.value)}
                                                            placeholder="e.g. IT Setup"
                                                        />
                                                    </div>
                                                    <div className={styles.detailField}>
                                                        <label>Description</label>
                                                        <textarea
                                                            value={stage.description}
                                                            onChange={(e) => updateStage(index, 'description', e.target.value)}
                                                            className={styles.stageDescription}
                                                            rows={3}
                                                            placeholder="Briefly describe what happens in this stage..."
                                                        />
                                                    </div>
                                                    <div className={styles.detailField}>
                                                        <label>Target Group</label>
                                                        <select
                                                            value={stage.groupId || ''}
                                                            onChange={(e) => updateStage(index, 'groupId', e.target.value || undefined)}
                                                            className={styles.selectInput}
                                                        >
                                                            <option value="">Global (All Employees)</option>
                                                            {groups.map(g => (
                                                                <option key={g.id} value={g.id}>{g.name}</option>
                                                            ))}
                                                        </select>
                                                    </div>

                                                    <div className={styles.sectionTitle}>Contact Information</div>
                                                    <div className={styles.detailField}>
                                                        <label>Contact Name</label>
                                                        <Input
                                                            value={stage.contactName || ''}
                                                            onChange={(e) => updateStage(index, 'contactName', e.target.value)}
                                                            placeholder="e.g. HR Manager"
                                                        />
                                                    </div>
                                                    <div className={styles.detailField}>
                                                        <label>Contact Email</label>
                                                        <Input
                                                            type="email"
                                                            value={stage.contactEmail || ''}
                                                            onChange={(e) => updateStage(index, 'contactEmail', e.target.value)}
                                                            placeholder="contact@company.com"
                                                        />
                                                    </div>
                                                    <div className={styles.detailField}>
                                                        <label>Contact Numbers</label>
                                                        <Input
                                                            value={stage.contactNumbers?.join(', ') || ''}
                                                            onChange={(e) => updateStage(index, 'contactNumbers', e.target.value.split(',').map(s => s.trim()))}
                                                            placeholder="+1234567890"
                                                        />
                                                    </div>
                                                </div>

                                                {/* Right Column: Key Details & Media */}
                                                <div className={styles.col}>
                                                    <div className={styles.sectionTitle}>Event Details</div>
                                                    <div className={styles.row}>
                                                        <div className={styles.detailField}>
                                                            <label>Date</label>
                                                            <Input
                                                                type="date"
                                                                value={stage.eventDate || ''}
                                                                onChange={(e) => updateStage(index, 'eventDate', e.target.value)}
                                                            />
                                                        </div>
                                                        <div className={styles.detailField}>
                                                            <label>Time</label>
                                                            <Input
                                                                type="time"
                                                                value={stage.eventTime || ''}
                                                                onChange={(e) => updateStage(index, 'eventTime', e.target.value)}
                                                            />
                                                        </div>
                                                    </div>

                                                    <div className={styles.detailField}>
                                                        <label>Stage Location</label>
                                                        <div className={styles.inputWithIcon}>
                                                            <MapPin size={16} className={styles.fieldIcon} />
                                                            <Input
                                                                value={stage.location || ''}
                                                                onChange={(e) => updateStage(index, 'location', e.target.value)}
                                                                placeholder="Address or Building"
                                                                style={{ paddingLeft: '2.5rem' }}
                                                            />
                                                        </div>
                                                        {stage.location && (
                                                            <div className={styles.mapPreview}>
                                                                <iframe
                                                                    width="100%"
                                                                    height="200"
                                                                    style={{ border: 0, borderRadius: '8px' }}
                                                                    loading="lazy"
                                                                    src={`https://www.google.com/maps/embed/v1/place?key=AIzaSyBFw0Qbyq9zTFTd-tUY6dZWTgaQzuU17R8&q=${encodeURIComponent(stage.location)}`}
                                                                />
                                                                <a
                                                                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(stage.location)}`}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className={styles.mapLink}
                                                                >
                                                                    <MapPin size={14} />
                                                                    Open in Google Maps
                                                                </a>
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div className={styles.detailField}>
                                                        <label>Floor / Room</label>
                                                        <Input
                                                            value={stage.floor || ''}
                                                            onChange={(e) => updateStage(index, 'floor', e.target.value)}
                                                            placeholder="e.g. 3rd Floor, Room 302"
                                                        />
                                                    </div>

                                                    <div className={styles.checkboxWrapper} style={{ marginTop: '0.5rem' }}>
                                                        <label className={styles.checkboxLabel}>
                                                            <input
                                                                type="checkbox"
                                                                checked={stage.requiresUpload || false}
                                                                onChange={(e) => updateStage(index, 'requiresUpload', e.target.checked)}
                                                            />
                                                            <span className={styles.checkboxText}>
                                                                Require Document Upload
                                                                <span className={styles.checkboxSubtext}>Employee must upload a file to complete this stage.</span>
                                                            </span>
                                                        </label>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Media & Attachments Section */}
                                            <div className={styles.mediaSection}>
                                                <div className={styles.sectionTitle}>Media & Resources</div>

                                                <div className={styles.row} style={{ gap: '2rem' }}>
                                                    {/* Image Upload */}
                                                    <div style={{ flex: 1 }}>
                                                        <label className={styles.fieldLabel}>Cover Image</label>
                                                        <div className={styles.imageUploadZone}>
                                                            {stage.imageUrl ? (
                                                                <div className={styles.uploadedImage}>
                                                                    <img src={stage.imageUrl} alt="Uploaded" />
                                                                    <Button variant="ghost" size="sm" onClick={() => updateStage(index, 'imageUrl', '')} className={styles.removeImage}>
                                                                        <Trash2 size={16} /> Remove
                                                                    </Button>
                                                                </div>
                                                            ) : (
                                                                <>
                                                                    <input
                                                                        type="file"
                                                                        accept="image/*"
                                                                        className={styles.fileInput}
                                                                        onChange={(e) => {
                                                                            const file = e.target.files?.[0];
                                                                            if (file) {
                                                                                const reader = new FileReader();
                                                                                reader.onload = (ev) => updateStage(index, 'imageUrl', ev.target?.result as string);
                                                                                reader.readAsDataURL(file);
                                                                            }
                                                                        }}
                                                                    />
                                                                    <div className={styles.uploadPlaceholder}>
                                                                        <File size={24} />
                                                                        <span>Upload Image</span>
                                                                    </div>
                                                                </>
                                                            )}
                                                        </div>
                                                    </div>

                                                    {/* Attachments */}
                                                    <div style={{ flex: 1 }}>
                                                        <label className={styles.fieldLabel}>Attachments (PDF, Doc)</label>
                                                        <div className={styles.documentsList}>
                                                            {(stage.documents || []).map((doc) => (
                                                                <div key={doc.id} className={styles.documentItem}>
                                                                    <FileText size={16} className={styles.docIcon} />
                                                                    <span className={styles.docName}>{doc.name}</span>
                                                                    <button onClick={() => handleRemoveDocument(index, doc.id)} className={styles.removeDocBtn}>
                                                                        <X size={14} />
                                                                    </button>
                                                                </div>
                                                            ))}
                                                            <div className={styles.documentUploadWrapper}>
                                                                <input
                                                                    type="file"
                                                                    multiple
                                                                    className={styles.fileInput}
                                                                    onChange={(e) => handleAddDocument(index, e.target.files)}
                                                                />
                                                                <Button variant="outline" size="sm" style={{ width: '100%' }}>
                                                                    <Plus size={14} style={{ marginRight: '0.4rem' }} /> Add Document
                                                                </Button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Video Link Input */}
                                                <div className={styles.detailField} style={{ marginTop: '1.5rem' }}>
                                                    <label className={styles.fieldLabel}>
                                                        <MonitorPlay size={16} style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
                                                        Video Link (YouTube, Vimeo, or direct URL)
                                                    </label>
                                                    <Input
                                                        value={stage.externalVideoUrl || ''}
                                                        onChange={(e) => updateStage(index, 'externalVideoUrl', e.target.value)}
                                                        placeholder="https://www.youtube.com/watch?v=..."
                                                    />
                                                    {stage.externalVideoUrl && (
                                                        <div style={{ marginTop: '0.75rem', borderRadius: '8px', overflow: 'hidden', background: '#0f172a', aspectRatio: '16/9', maxWidth: '400px' }}>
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
                                                    )}
                                                </div>
                                            </div>

                                            {/* Checklist Section */}
                                            <div className={styles.detailField}>
                                                <div className={styles.fieldHeader}>
                                                    <div className={styles.sectionTitle}>Action Checklist</div>
                                                    <span className={styles.counterBadge}>{stage.steps?.length || 0} Items</span>
                                                </div>
                                                <div className={styles.checklistContainer}>
                                                    {(stage.steps || []).map((step, stepIndex) => (
                                                        <div key={stepIndex} className={styles.stepItem}>
                                                            <div className={styles.stepNumber}>{stepIndex + 1}</div>
                                                            <Input
                                                                value={step}
                                                                onChange={(e) => updateStep(index, stepIndex, e.target.value)}
                                                                placeholder={`Action item ${stepIndex + 1}`}
                                                                style={{ flex: 1 }}
                                                            />
                                                            <button
                                                                onClick={() => deleteStep(index, stepIndex)}
                                                                className={styles.removeStepBtn}
                                                            >
                                                                <X size={14} />
                                                            </button>
                                                        </div>
                                                    ))}
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => addStep(index)}
                                                        className={styles.addStepBtn}
                                                    >
                                                        <Plus size={14} style={{ marginRight: '0.25rem' }} />
                                                        Add Action Item
                                                    </Button>
                                                </div>
                                            </div>

                                            <div className={styles.formFooter}>
                                                <Button
                                                    variant="primary"
                                                    onClick={() => handleUploadStage(stage, index)}
                                                    className={styles.publishBtn}
                                                >
                                                    Publish Stage
                                                </Button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* Published Stages Section */}
                {filteredPublishedStages.length > 0 && (
                    <section className={styles.publishedSection}>
                        <div className={styles.sectionHeader}>
                            <h2>Published Workflow</h2>
                            <span className={styles.badge}>{filteredPublishedStages.length} Active</span>
                        </div>
                        <div className={styles.publishedGrid}>
                            {filteredPublishedStages.map((stage, idx) => {
                                const groupName = groups.find(g => g.id === stage.groupId)?.name;
                                return (
                                    <StagePreviewCard
                                        key={stage.id}
                                        stage={stage}
                                        index={idx}
                                        groupName={groupName}
                                        onDelete={async () => {
                                            if (confirm(`Are you sure you want to delete "${stage.title}"?`)) {
                                                const updated = publishedStages.filter(s => s.id !== stage.id);
                                                setPublishedStages(updated);
                                                await DataService.saveWorkflowStages(updated);
                                            }
                                        }}
                                        onToggleVisibility={async () => {
                                            const updated = publishedStages.map(s =>
                                                s.id === stage.id ? { ...s, isHidden: !s.isHidden } : s
                                            );
                                            setPublishedStages(updated);
                                            await DataService.saveWorkflowStages(updated);
                                        }}
                                    />
                                );
                            })}
                        </div>
                    </section>
                )}
            </div>
        </>
    );
}
