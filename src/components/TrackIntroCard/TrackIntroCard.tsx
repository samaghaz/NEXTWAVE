import React from 'react';
import styles from './TrackIntroCard.module.css';
import { Upload, FileText, CheckCircle2 } from 'lucide-react';

interface TrackIntroCardProps {
    prefix: string;
    title: string;
    subtitle: string;
    points: string[];
    whyText: string;
    color: string; // Hex color for the title box
    onUpload?: () => void;
    onView?: () => void;
    hasPdf?: boolean;
    isHr?: boolean;
}

const TrackIntroCard: React.FC<TrackIntroCardProps> = ({
    prefix,
    title,
    subtitle,
    points,
    whyText,
    color,
    onUpload,
    onView,
    hasPdf = false,
    isHr = false
}) => {
    return (
        <div className={styles.cardContainer} onClick={onView} style={{ cursor: onView ? 'pointer' : 'default' }}>
            <div className={styles.header}>
                <span className={styles.prefix}>{prefix}</span>
                <div className={styles.titleBox} style={{ backgroundColor: color }}>
                    <span className={styles.titleText}>{title}</span>
                </div>
            </div>

            <div className={styles.subtitle}>{subtitle}</div>

            <div className={styles.pointsList}>
                {points.map((point, index) => (
                    <div key={index} className={styles.pointItem}>
                        <div className={styles.chevrons}>
                            <div className={styles.chevron} />
                            <div className={styles.chevron} />
                            <div className={styles.chevron} />
                        </div>
                        <span className={styles.pointText}>{point}</span>
                    </div>
                ))}
            </div>

            <div className={styles.footer}>
                <div className={styles.whyLabel}>
                    <span>Why?</span>
                </div>
                <div className={styles.whyText}>{whyText}</div>
            </div>

            <div className={styles.actionOverlay}>
                {hasPdf && (
                    <div style={{ background: '#ecfdf5', color: '#047857', padding: '0.25rem 0.5rem', borderRadius: '6px', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem', fontWeight: 600 }}>
                        <CheckCircle2 size={14} /> PDF
                    </div>
                )}

                {isHr && (
                    <div className={styles.uploadTrigger} onClick={(e) => { e.stopPropagation(); onUpload?.(); }} title="Upload PDF">
                        <Upload size={18} />
                    </div>
                )}
            </div>
        </div>
    );
};

export default TrackIntroCard;
