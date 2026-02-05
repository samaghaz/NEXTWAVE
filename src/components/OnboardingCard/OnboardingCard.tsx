import React from 'react';
import { Check, Lock } from 'lucide-react';
import { Button } from '@/components/Button/Button';
import styles from './OnboardingCard.module.css';

interface OnboardingCardProps {
    stageNumber: number;
    title: string;
    description: string;
    steps?: string[];
    status: 'LOCKED' | 'PENDING' | 'COMPLETED';
    onComplete?: () => void;
}

export const OnboardingCard: React.FC<OnboardingCardProps> = ({
    stageNumber,
    title,
    description,
    steps,
    status,
    onComplete
}) => {
    const isLocked = status === 'LOCKED';
    const isCompleted = status === 'COMPLETED';
    const isPending = status === 'PENDING';

    return (
        <div className={`${styles.card} ${isLocked ? styles.locked : ''} ${isCompleted ? styles.completed : isPending ? styles.pending : ''}`}>
            <div className={styles.header}>
                <div className={styles.titleWrapper}>
                    <div className={styles.stepNumber}>
                        {isCompleted ? <Check size={16} /> : stageNumber}
                    </div>
                    <h3 className={styles.title}>{title}</h3>
                </div>
                {isLocked && <Lock size={18} className="text-gray-400" />}
            </div>

            <p className={styles.description}>{description}</p>

            {steps && steps.length > 0 && (
                <ul className={styles.checklist}>
                    {steps.map((step, idx) => (
                        <li key={idx} className={styles.checkItem}>
                            <div className={styles.checkCircle}>
                                {isCompleted && <Check size={12} />}
                            </div>
                            <span>{step}</span>
                        </li>
                    ))}
                </ul>
            )}

            {isPending && (
                <Button
                    className={styles.actionButton}
                    onClick={onComplete}
                >
                    Mark as Completed
                </Button>
            )}
        </div>
    );
};
