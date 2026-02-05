import React from 'react';
import { ArrowRight, LucideIcon } from 'lucide-react';
import styles from './WorkflowCard.module.css';

interface WorkflowCardProps {
    title: string;
    description: string;
    icon: LucideIcon;
    color: string;
    onClick?: () => void;
}

export const WorkflowCard: React.FC<WorkflowCardProps> = ({
    title,
    description,
    icon: Icon,
    color,
    onClick
}) => {
    return (
        <div className={styles.card} onClick={onClick}>
            <div className={styles.iconWrapper} style={{ backgroundColor: `${color}20`, color: color }}>
                <Icon size={24} />
            </div>
            <h3 className={styles.title}>{title}</h3>
            <p className={styles.description}>{description}</p>
            <div className={styles.footer}>
                Assign Workflow
                <ArrowRight size={16} />
            </div>
        </div>
    );
};
