import React, { useState } from 'react';
import { MapPin, Phone, Calendar, Clock, Info, CheckCircle2, Mail, Building, User, Users, Trash2, Eye, EyeOff, Maximize2, Globe, FileText, MonitorPlay, File, Download } from 'lucide-react';
import { WorkflowStage } from '@/lib/data';
import styles from './StagePreviewCard.module.css';
import { Modal } from '../Modal/Modal';
import { getEmbedUrl } from '@/lib/utils';

interface StagePreviewCardProps {
    stage: WorkflowStage;
    index: number;
    onDelete?: () => void;
    onToggleVisibility?: () => void;
    groupName?: string;
}

export const StagePreviewCard: React.FC<StagePreviewCardProps> = ({ stage, index, onDelete, onToggleVisibility, groupName }) => {
    const [isImageModalOpen, setIsImageModalOpen] = useState(false);



    const hasMedia = stage.imageUrl || stage.externalVideoUrl;
    const showStatusBadge = stage.isHidden || !!stage.externalVideoUrl;

    return (
        <>
            <div className={`${styles.card} ${stage.isHidden ? styles.cardHidden : ''}`}>
                <div className={styles.topSection}>
                    {hasMedia && (
                        <div className={`${styles.imageOverlay} ${stage.isHidden ? styles.hiddenOverlay : ''}`}>
                            {stage.externalVideoUrl ? (
                                <iframe
                                    src={getEmbedUrl(stage.externalVideoUrl)}
                                    className={styles.stageImage}
                                    style={{ border: 'none' }}
                                    title="Video content"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                />
                            ) : (
                                <img
                                    src={stage.imageUrl}
                                    alt={stage.title}
                                    className={styles.stageImage}
                                />
                            )}

                            <button
                                className={styles.maximizeButton}
                                onClick={() => setIsImageModalOpen(true)}
                                title="View Full Size"
                            >
                                <Maximize2 size={18} />
                            </button>
                        </div>
                    )}

                    {(stage.isHidden || stage.externalVideoUrl) && (
                        <div className={`${styles.badge} ${stage.isHidden ? styles.hiddenBadge : ''} ${!hasMedia ? styles.badgeStatic : ''}`}>
                            {stage.isHidden ? <EyeOff size={16} /> : <CheckCircle2 size={16} />}
                            {stage.isHidden ? (stage.externalVideoUrl ? 'Video Hidden' : 'Hidden') : 'Video Added'}
                        </div>
                    )}

                    {stage.groupId ? (
                        <div className={`${styles.badge} ${styles.groupBadge} ${!hasMedia ? styles.badgeStaticGroup : ''} ${!showStatusBadge ? styles.primaryPosition : ''}`}>
                            <Users size={16} />
                            <span>{groupName || 'Group Stage'}</span>
                        </div>
                    ) : (
                        <div className={`${styles.badge} ${styles.globalBadge} ${!hasMedia ? styles.badgeStaticGroup : ''}`}>
                            <Globe size={16} />
                            <span>Global Stage</span>
                        </div>
                    )}

                    <div className={`${styles.actionsOverlay} ${!hasMedia ? styles.actionsStatic : ''}`}>
                        {onToggleVisibility && (
                            <button
                                className={`${styles.iconButton} ${stage.isHidden ? styles.visibleBtn : styles.hiddenBtn}`}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onToggleVisibility();
                                }}
                                title={stage.isHidden ? "Show to employees" : "Hide from employees"}
                            >
                                {stage.isHidden ? <Eye size={18} /> : <EyeOff size={18} />}
                            </button>
                        )}
                        {onDelete && (
                            <button
                                className={`${styles.iconButton} ${styles.deleteButton}`}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onDelete();
                                }}
                                title="Delete Stage"
                            >
                                <Trash2 size={18} />
                            </button>
                        )}
                    </div>
                </div>


                <div className={styles.content}>
                    <div className={styles.header}>
                        <div className={styles.number}>Stage {index + 1}</div>
                        <h3 className={styles.title}>{stage.title}</h3>
                    </div>

                    <p className={styles.description}>{stage.description}</p>

                    <div className={styles.grid}>
                        {stage.location && (
                            <div className={styles.item}>
                                <MapPin size={16} className={styles.icon} />
                                <div className={styles.itemContent}>
                                    <span className={styles.label}>Location</span>
                                    <a
                                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(stage.location)}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={styles.locationLink}
                                        title="Open in Google Maps"
                                    >
                                        <span className={styles.value}>{stage.location}</span>
                                    </a>
                                </div>
                            </div>
                        )}

                        {stage.floor && (
                            <div className={styles.item}>
                                <Building size={16} className={styles.icon} />
                                <div className={styles.itemContent}>
                                    <span className={styles.label}>Floor</span>
                                    <span className={styles.value}>{stage.floor}</span>
                                </div>
                            </div>
                        )}

                        {(stage.eventDate || stage.eventTime) && (
                            <div className={styles.item}>
                                <Calendar size={16} className={styles.icon} />
                                <div className={styles.itemContent}>
                                    <span className={styles.label}>Schedule</span>
                                    <span className={styles.value}>
                                        {stage.eventDate} {stage.eventTime && `at ${stage.eventTime}`}
                                    </span>
                                </div>
                            </div>
                        )}

                        {stage.contactName && (
                            <div className={styles.item}>
                                <User size={16} className={styles.icon} />
                                <div className={styles.itemContent}>
                                    <span className={styles.label}>Contact Person</span>
                                    <span className={styles.value}>{stage.contactName}</span>
                                </div>
                            </div>
                        )}

                        {stage.contactNumbers && stage.contactNumbers.length > 0 && (
                            <div className={styles.item}>
                                <Phone size={16} className={styles.icon} />
                                <div className={styles.itemContent}>
                                    <span className={styles.label}>Contact No.</span>
                                    <span className={styles.value}>{stage.contactNumbers.join(', ')}</span>
                                </div>
                            </div>
                        )}

                        {stage.contactEmail && (
                            <div className={styles.item}>
                                <Mail size={16} className={styles.icon} />
                                <div className={styles.itemContent}>
                                    <span className={styles.label}>Contact Email</span>
                                    <a href={`mailto:${stage.contactEmail}`} className={styles.emailLink}>
                                        <span className={styles.value}>{stage.contactEmail}</span>
                                    </a>
                                </div>
                            </div>
                        )}
                    </div>

                    {stage.documents && stage.documents.length > 0 && (
                        <div className={styles.documentsSection}>
                            <h4 className={styles.sectionTitle}>Attachments</h4>
                            <div className={styles.documentGrid}>
                                {stage.documents.map((doc) => (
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

                    {stage.additionalDetails && (
                        <div className={styles.additional}>
                            <Info size={16} className={styles.infoIcon} />
                            <p>{stage.additionalDetails}</p>
                        </div>
                    )}

                    {stage.steps && stage.steps.length > 0 && (
                        <div className={styles.steps}>
                            <span className={styles.stepsLabel}>Checklist:</span>
                            <div className={styles.stepsList}>
                                {stage.steps.map((step, idx) => (
                                    <div key={idx} className={styles.stepItem}>
                                        <div className={styles.dot} />
                                        <span>{step}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            <Modal
                isOpen={isImageModalOpen}
                onClose={() => setIsImageModalOpen(false)}
                maxWidth="900px"
                noPadding={true}
            >
                <div className={styles.modalContainer}>
                    <div className={styles.modalMediaSection}>
                        {stage.externalVideoUrl ? (
                            <iframe
                                src={getEmbedUrl(stage.externalVideoUrl)}
                                className={styles.modalVideo}
                                title={stage.title}
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                            />
                        ) : stage.imageUrl ? (
                            <img
                                src={stage.imageUrl}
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

