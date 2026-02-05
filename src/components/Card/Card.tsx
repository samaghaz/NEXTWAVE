import React from 'react';
import { CheckCircle2, Clock, MapPin, Phone, Calendar, Lock, Info, ExternalLink, Mail, Building, User, Users, Maximize2, FileText, MonitorPlay, File, Download, HelpCircle, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/Button/Button';
import styles from './Card.module.css';
import { getEmbedUrl } from '@/lib/utils';
import { Modal } from '../Modal/Modal';
import { StageDocument } from '@/lib/data';
import { useState } from 'react';

export type CardStatus = 'PENDING' | 'COMPLETED' | 'LOCKED';

interface CardProps {
    title: string;
    description: string;
    status: CardStatus;
    isActive?: boolean;
    onAction?: (file?: File | null) => void;
    actionLabel?: string;
    requiresUpload?: boolean;
    location?: string;
    floor?: string;
    contactName?: string;
    contactNumbers?: string[];
    contactEmail?: string;
    eventDate?: string;
    eventTime?: string;
    additionalDetails?: string;
    imageUrl?: string;
    externalVideoUrl?: string;
    groupName?: string;
    documents?: StageDocument[];
    steps?: string[];
}

export const Card: React.FC<CardProps> = ({
    title,
    description,
    status,
    isActive = false,
    onAction,
    actionLabel = "Mark as Complete",
    requiresUpload = false,
    location,
    floor,
    contactName,
    contactNumbers,
    contactEmail,
    eventDate,
    eventTime,
    additionalDetails,
    imageUrl,
    externalVideoUrl,
    groupName,
    documents,
    steps
}) => {
    const [isMediaModalOpen, setIsMediaModalOpen] = useState(false);
    const [uploadedFile, setUploadedFile] = useState<File | null>(null);
    const [checkedSteps, setCheckedSteps] = useState<Set<number>>(new Set());
    const [isHelpOpen, setIsHelpOpen] = useState(false);

    const isLocked = status === 'LOCKED';
    const isCompleted = status === 'COMPLETED';
    const isPending = status === 'PENDING';
    const hasMedia = imageUrl || externalVideoUrl;

    // Overdue Logic
    const isOverdue = isPending && eventDate && new Date(eventDate) < new Date(new Date().setHours(0, 0, 0, 0));

    // Checklist Logic
    const toggleStep = (index: number) => {
        const newSet = new Set(checkedSteps);
        if (newSet.has(index)) {
            newSet.delete(index);
        } else {
            newSet.add(index);
        }
        setCheckedSteps(newSet);
    };

    const stepsTotal = steps?.length || 0;
    const stepsCompleted = checkedSteps.size;
    const progressPercent = stepsTotal > 0 ? (stepsCompleted / stepsTotal) * 100 : 0;
    const allStepsCompleted = stepsTotal === 0 || stepsCompleted === stepsTotal;

    // Dismiss help when clicking outside could be added, but simple toggle is enough for now

    return (
        <>
            <div className={`${styles.card} ${styles[status.toLowerCase()]} ${isActive ? styles.active : ''} ${isOverdue ? styles.overdue : ''}`}>
                {/* Media Section ... */}
                {/* ... (keep existing Media Section) ... */}
                {(imageUrl || externalVideoUrl) && (
                    <div className={styles.imageOverlay}>
                        {externalVideoUrl ? (
                            <iframe
                                className={styles.stageImage}
                                src={getEmbedUrl(externalVideoUrl)}
                                title={title}
                                frameBorder="0"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                            />
                        ) : (
                            <img src={imageUrl} alt={title} className={styles.stageImage} />
                        )}

                        <button className={styles.maximizeButton} onClick={() => setIsMediaModalOpen(true)} title="View Full Size">
                            <Maximize2 size={20} />
                        </button>

                        <div className={styles.badge}>
                            {isCompleted ? <CheckCircle2 size={16} /> : isLocked ? <Lock size={16} /> : isOverdue ? <AlertTriangle size={16} /> : <Clock size={16} />}
                            {isOverdue ? 'Overdue' : status}
                        </div>

                        {groupName && (
                            <div className={`${styles.badge} ${styles.groupBadge}`}>
                                <Users size={14} />
                                {groupName}
                            </div>
                        )}
                    </div>
                )}
                {/* ... (Non-media badge logic) ... */}
                {groupName && !hasMedia && (
                    <div className={`${styles.badge} ${styles.badgeStaticGroup}`}>
                        <Users size={14} />
                        {groupName}
                    </div>
                )}

                <div className={styles.content}>
                    <div className={styles.header}>
                        <div className={styles.titleWrapper}>
                            <h3 className={styles.title}>{title}</h3>
                            {isLocked && <Lock size={18} className={styles.lockIcon} />}
                            {isCompleted && <CheckCircle2 size={18} className={styles.completedIcon} />}
                            {isOverdue && !isCompleted && !isLocked && <div className={styles.badgeOverdue}><AlertTriangle size={12} /> Overdue</div>}
                        </div>

                        {/* Help Widget Button */}
                        {!isLocked && (contactName || contactEmail || contactNumbers?.length) && (
                            <div className={styles.helpContainer}>
                                <button
                                    className={styles.helpButton}
                                    onClick={() => setIsHelpOpen(!isHelpOpen)}
                                    title="Get Help for this stage"
                                >
                                    <HelpCircle size={14} />
                                    Need Help?
                                </button>
                                {isHelpOpen && (
                                    <div className={styles.helpPopover}>
                                        <span className={styles.helpTitle}>Contact Support</span>
                                        {contactName && (
                                            <div className={styles.helpRow}>
                                                <User size={14} style={{ marginTop: 2 }} />
                                                <span>{contactName}</span>
                                            </div>
                                        )}
                                        {contactEmail && (
                                            <div className={styles.helpRow}>
                                                <Mail size={14} style={{ marginTop: 2 }} />
                                                <a href={`mailto:${contactEmail}`} className={styles.helpLink}>{contactEmail}</a>
                                            </div>
                                        )}
                                        {contactNumbers && contactNumbers.map(num => (
                                            <div className={styles.helpRow} key={num}>
                                                <Phone size={14} style={{ marginTop: 2 }} />
                                                <a href={`tel:${num}`} className={styles.helpLink}>{num}</a>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    <p className={styles.description}>{description}</p>

                    {/* Details Grid ... (Keep existing) */}
                    {!isLocked && (location || floor || contactName || contactEmail || eventDate || eventTime || contactNumbers?.length) && (
                        <div className={styles.grid}>
                            {location && (
                                <div className={styles.item}>
                                    <MapPin size={16} className={styles.icon} />
                                    <div className={styles.itemContent}>
                                        <span className={styles.label}>Location</span>
                                        <a
                                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className={styles.locationLink}
                                            title="Open in Google Maps"
                                        >
                                            <span className={styles.value}>{location}</span>
                                            <ExternalLink size={12} className={styles.externalIcon} />
                                        </a>
                                    </div>
                                </div>
                            )}

                            {floor && (
                                <div className={styles.item}>
                                    <Building size={16} className={styles.icon} />
                                    <div className={styles.itemContent}>
                                        <span className={styles.label}>Floor</span>
                                        <span className={styles.value}>{floor}</span>
                                    </div>
                                </div>
                            )}

                            {(eventDate || eventTime) && (
                                <div className={styles.item}>
                                    <Calendar size={16} className={styles.icon} />
                                    <div className={styles.itemContent}>
                                        <span className={styles.label}>Schedule</span>
                                        <span className={styles.value}>
                                            {eventDate} {eventTime && `at ${eventTime}`}
                                        </span>
                                    </div>
                                </div>
                            )}

                            {contactName && (
                                <div className={styles.item}>
                                    <User size={16} className={styles.icon} />
                                    <div className={styles.itemContent}>
                                        <span className={styles.label}>Contact Person</span>
                                        <span className={styles.value}>{contactName}</span>
                                    </div>
                                </div>
                            )}

                            {contactNumbers && contactNumbers.length > 0 && (
                                <div className={styles.item}>
                                    <Phone size={16} className={styles.icon} />
                                    <div className={styles.itemContent}>
                                        <span className={styles.label}>Contact No.</span>
                                        <div className={styles.contactList}>
                                            {contactNumbers.map((num, idx) => (
                                                <a key={idx} href={`tel:${num}`} className={styles.contactLink}>{num}</a>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {contactEmail && (
                                <div className={styles.item}>
                                    <Mail size={16} className={styles.icon} />
                                    <div className={styles.itemContent}>
                                        <span className={styles.label}>Contact Email</span>
                                        <a href={`mailto:${contactEmail}`} className={styles.emailLink}>
                                            <span className={styles.value}>{contactEmail}</span>
                                        </a>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Checklist Section */}
                    {!isLocked && steps && steps.length > 0 && (
                        <div className={styles.checklistSection}>
                            <div className={styles.sectionTitle}>Required Steps {stepsTotal > 0 && `(${stepsCompleted}/${stepsTotal})`}</div>
                            <div className={styles.progressBarContainer}>
                                <div className={styles.progressBarFill} style={{ width: `${progressPercent}%` }}></div>
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                {steps.map((step, idx) => (
                                    <div
                                        key={idx}
                                        className={styles.checklistItem}
                                        onClick={() => !isCompleted && toggleStep(idx)}
                                    >
                                        <input
                                            type="checkbox"
                                            checked={isCompleted || checkedSteps.has(idx)}
                                            readOnly
                                            className={styles.checkbox}
                                        />
                                        <span className={`${styles.stepLabel} ${checkedSteps.has(idx) ? styles.checked : ''}`}>
                                            {step}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Documents Section ... (Keep existing) */}
                    {!isLocked && documents && documents.length > 0 && (
                        <div className={styles.documentsSection}>
                            <h4 className={styles.sectionTitle}>Attachments</h4>
                            <div className={styles.documentGrid}>
                                {documents.map((doc) => (
                                    <a
                                        key={doc.id}
                                        href={doc.url}
                                        download={doc.name}
                                        className={styles.documentCard}
                                        title={`Download ${doc.name}`}
                                    >
                                        <div className={styles.docIconWrapper}>
                                            {doc.type === 'pdf' ? <FileText size={20} className={styles.iconPdf} /> :
                                                doc.type === 'ppt' ? <MonitorPlay size={20} className={styles.iconPpt} /> :
                                                    doc.type === 'doc' ? <FileText size={20} className={styles.iconDoc} /> :
                                                        doc.type === 'xls' ? <FileText size={20} className={styles.iconXls} /> :
                                                            <File size={20} className={styles.iconDefault} />}
                                        </div>
                                        <div className={styles.docDetails}>
                                            <span className={styles.docName}>{doc.name}</span>
                                            <span className={styles.docSize}>{doc.size}</span>
                                        </div>
                                        <div className={styles.downloadIcon}>
                                            <Download size={16} />
                                        </div>
                                    </a>
                                ))}
                            </div>
                        </div>
                    )}

                    {!isLocked && additionalDetails && (
                        <div className={styles.additional}>
                            <Info size={16} className={styles.infoIcon} />
                            <p>{additionalDetails}</p>
                        </div>
                    )}

                    {requiresUpload && isPending && (
                        <div className={styles.uploadArea}>
                            {!uploadedFile ? (
                                <label className={styles.uploadLabel}>
                                    <input
                                        type="file"
                                        className={styles.fileInput}
                                        onChange={(e) => {
                                            if (e.target.files && e.target.files[0]) {
                                                setUploadedFile(e.target.files[0]);
                                            }
                                        }}
                                    />
                                    <div className={styles.uploadPlaceholder}>
                                        <div className={styles.uploadIcon}>📤</div>
                                        <span>
                                            {documents && documents.length > 0
                                                ? "Upload Signed Document / File"
                                                : "Click to upload required document"}
                                        </span>
                                        {documents && documents.length > 0 && (
                                            <span style={{ fontSize: '0.75rem', marginTop: '0.25rem', color: '#64748b' }}>
                                                Please download the attachment above, sign it, and upload it here.
                                            </span>
                                        )}
                                    </div>
                                </label>
                            ) : (
                                <div className={styles.uploadedFile}>
                                    <FileText size={24} className={styles.fileIcon} />
                                    <div className={styles.fileInfo}>
                                        <span className={styles.fileName}>{uploadedFile.name}</span>
                                        <span className={styles.fileSize}>{(uploadedFile.size / 1024).toFixed(1)} KB</span>
                                    </div>
                                    <button
                                        className={styles.removeFile}
                                        onClick={() => setUploadedFile(null)}
                                        title="Remove file"
                                    >
                                        ✕
                                    </button>
                                </div>
                            )}
                        </div>
                    )}

                    {isPending && onAction && (
                        <div className={styles.actions}>
                            <Button
                                className={styles.actionButton}
                                onClick={() => onAction && onAction(uploadedFile)}
                                variant="primary"
                                disabled={(requiresUpload && !uploadedFile) || !allStepsCompleted}
                            >
                                {allStepsCompleted ? actionLabel : 'Complete All Checks First'}
                            </Button>
                        </div>
                    )}
                </div>


                {isActive && <div className={styles.activeIndicator} />}
            </div>

            <Modal
                isOpen={isMediaModalOpen}
                onClose={() => setIsMediaModalOpen(false)}
                maxWidth="1000px"
            >
                <div className={styles.modalContainer}>
                    <div className={styles.modalMediaSection}>
                        {externalVideoUrl ? (
                            <iframe
                                src={getEmbedUrl(externalVideoUrl)}
                                className={styles.modalVideo}
                                title={title}
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                            />
                        ) : imageUrl ? (
                            <img
                                src={imageUrl}
                                alt="Full size preview"
                                className={styles.modalImage}
                            />
                        ) : null}
                    </div>

                </div>
            </Modal>
        </>
    );
};
