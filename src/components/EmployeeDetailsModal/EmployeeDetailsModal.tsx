import React from 'react';
import { Employee, WorkflowStage } from '@/lib/data';
import styles from './EmployeeDetailsModal.module.css';
import { CheckCircle, Clock, User } from 'lucide-react';

interface EmployeeDetailsModalProps {
    employee: Employee;
    stages: WorkflowStage[];
}

export const EmployeeDetailsModal: React.FC<EmployeeDetailsModalProps> = ({ employee, stages }) => {
    const { personalInfo } = employee;

    // Fallback if personalInfo is missing (e.g. older mock data)
    const displayName = personalInfo
        ? `${personalInfo.firstName} ${personalInfo.secondName} ${personalInfo.thirdName}`
        : employee.name;

    const displayEmail = personalInfo?.email || employee.email;
    const displayPhone = personalInfo?.phoneNumber || 'N/A';
    const displayNationality = personalInfo?.nationality || 'N/A';
    const displayDob = personalInfo?.birthday || 'N/A';

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <h2 className={styles.title}>{displayName}</h2>
                <div className={styles.subtitle}>{employee.role} • {displayEmail}</div>
            </div>

            <div className={styles.section}>
                <h3 className={styles.sectionTitle}>
                    <User size={18} />
                    Personal Information
                </h3>
                <div className={styles.grid}>
                    <div className={styles.field}>
                        <span className={styles.label}>Full Name</span>
                        <span className={styles.value}>{displayName}</span>
                    </div>
                    <div className={styles.field}>
                        <span className={styles.label}>Nationality</span>
                        <span className={styles.value}>{displayNationality}</span>
                    </div>
                    <div className={styles.field}>
                        <span className={styles.label}>Date of Birth</span>
                        <span className={styles.value}>{displayDob}</span>
                    </div>
                    <div className={styles.field}>
                        <span className={styles.label}>Phone Number</span>
                        <span className={styles.value}>{displayPhone}</span>
                    </div>
                </div>
            </div>

            <div className={styles.section}>
                <h3 className={styles.sectionTitle}>
                    <Clock size={18} />
                    Onboarding Workflow
                </h3>
                <div className={styles.workflowList}>
                    {stages.map((stage) => {
                        const isCompleted = employee.progress.some(p => p.stageId === stage.id && p.status === 'COMPLETED');
                        return (
                            <div key={stage.id} className={styles.workflowItem}>
                                <span className={styles.stageName}>{stage.title}</span>
                                <span className={`${styles.stageStatus} ${isCompleted ? styles.statusCompleted : styles.statusPending}`}>
                                    {isCompleted ? 'Completed' : 'Pending'}
                                </span>
                                {isCompleted && (() => {
                                    const progressItem = employee.progress.find(p => p.stageId === stage.id);
                                    if (progressItem?.uploadedDocument) {
                                        return (
                                            <a
                                                href={progressItem.uploadedDocument.url}
                                                className={styles.documentLink}
                                                download={progressItem.uploadedDocument.name}
                                                title={`Download ${progressItem.uploadedDocument.name}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                            >
                                                📄 View Doc
                                            </a>
                                        );
                                    }
                                    return null;
                                })()}
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};
