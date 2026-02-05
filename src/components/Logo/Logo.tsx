import React from 'react';
import styles from './Logo.module.css';

interface LogoProps {
    size?: 'small' | 'medium' | 'large';
}

export default function Logo({ size = 'medium' }: LogoProps) {
    return (
        <div className={`${styles.logo} ${styles[size]}`}>
            <span className={styles.the}>THE</span>
            <div className={styles.boxWrapper}>
                <span className={styles.next}>NEXT</span>
                <span className={styles.wave}>WAVE</span>
            </div>
        </div>
    );
}
