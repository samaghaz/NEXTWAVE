import React, { useEffect, useState } from 'react'; // Added useState
import { createPortal } from 'react-dom'; // Added createPortal
import { X } from 'lucide-react';
import styles from './Modal.module.css';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    children: React.ReactNode;
    maxWidth?: string;
    className?: string;
    noPadding?: boolean;
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, children, maxWidth, className, noPadding }) => {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        return () => setMounted(false);
    }, []);

    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };

        if (isOpen) {
            document.addEventListener('keydown', handleEscape);
            document.body.style.overflow = 'hidden';
        }

        return () => {
            document.removeEventListener('keydown', handleEscape);
            document.body.style.overflow = 'unset';
        };
    }, [isOpen, onClose]);

    if (!isOpen || !mounted) return null;

    return createPortal(
        <div className={styles.overlay} onClick={onClose}>
            <div
                className={`${styles.modal} ${noPadding ? styles.modalNoPadding : ''} ${className || ''}`}
                onClick={e => e.stopPropagation()}
                style={maxWidth ? { maxWidth } : undefined}
            >
                <button className={styles.closeButton} onClick={onClose}>
                    <X size={20} />
                </button>
                {children}
            </div>
        </div>,
        document.body
    );
};
