'use client';

import React, { useState, useEffect } from 'react';
import styles from './settings.module.css';
import { Button } from '@/components/Button/Button';
import { Input } from '@/components/Input/Input';
import {
    ShieldCheck,
    Mail,
    CheckCircle2,
    Globe,
    Zap,
    Loader2
} from 'lucide-react';

interface EmailConfig {
    user: string;
    pass: string;
    host: string;
    port: string;
    secure: boolean;
    appUrl: string;
    provider?: string;
}

const DEFAULT_CONFIG: EmailConfig = {
    user: '',
    pass: '',
    host: '', // Will be auto-detected
    port: '',
    secure: true,
    appUrl: typeof window !== 'undefined' ? window.location.origin : '',
    provider: 'auto'
};

const PROVIDERS = [
    {
        domain: 'gmail.com',
        name: 'Google Mail',
        host: 'smtp.gmail.com',
        port: '465',
        secure: true,
        icon: <Mail size={20} />
    },
    {
        domain: 'outlook.com',
        name: 'Microsoft Outlook',
        host: 'smtp.office365.com',
        port: '587',
        secure: false,
        icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M11.5 12H2V22H11.5V12ZM22 12H12.5V22H22V12ZM11.5 2H2V11H11.5V2ZM22 2H12.5V11H22V2Z" /></svg>
    },
    {
        domain: 'hotmail.com',
        name: 'Microsoft Hotmail',
        host: 'smtp.office365.com',
        port: '587',
        secure: false,
        icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M11.5 12H2V22H11.5V12ZM22 12H12.5V22H22V12ZM11.5 2H2V11H11.5V2ZM22 2H12.5V11H22V2Z" /></svg>
    },
    {
        domain: 'live.com',
        name: 'Microsoft Live',
        host: 'smtp.office365.com',
        port: '587',
        secure: false,
        icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M11.5 12H2V22H11.5V12ZM22 12H12.5V22H22V12ZM11.5 2H2V11H11.5V2ZM22 2H12.5V11H22V2Z" /></svg>
    },
    {
        domain: 'yahoo.com',
        name: 'Yahoo Mail',
        host: 'smtp.mail.yahoo.com',
        port: '465',
        secure: true,
        icon: <Mail size={20} />
    }
];

export default function EmailSettingsPage() {
    const [config, setConfig] = useState<EmailConfig>(DEFAULT_CONFIG);
    const [saved, setSaved] = useState(false);
    const [testing, setTesting] = useState(false);
    const [detectedProvider, setDetectedProvider] = useState<{ name: string, icon: React.ReactNode } | null>(null);

    useEffect(() => {
        const savedConfig = localStorage.getItem('email_config');
        if (savedConfig) {
            const parsed = JSON.parse(savedConfig);
            // Remove any old graph/oauth fields from state if they exist in localstorage
            const cleanConfig = {
                user: parsed.user || '',
                pass: parsed.pass || '',
                host: parsed.host || '',
                port: parsed.port || '',
                secure: parsed.secure ?? true,
                appUrl: parsed.appUrl || '',
                provider: parsed.provider || 'auto' // Restore provider selection
            };
            setConfig({ ...DEFAULT_CONFIG, ...cleanConfig });

            // Restore visual detection state based on saved provider or host
            if (cleanConfig.provider === 'microsoft' || cleanConfig.host?.includes('office365')) {
                setDetectedProvider({ name: 'Microsoft 365 / Outlook', icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M11.5 12H2V22H11.5V12ZM22 12H12.5V22H22V12ZM11.5 2H2V11H11.5V2ZM22 2H12.5V11H22V2Z" /></svg> });
            } else if (cleanConfig.provider === 'gmail' || cleanConfig.host?.includes('gmail')) {
                setDetectedProvider({ name: 'Google Mail', icon: <Mail size={20} /> });
            } else if (cleanConfig.user) {
                detectProvider(cleanConfig.user);
            }
        }
    }, []);

    const detectProvider = (email: string) => {
        // If user has manually selected a provider (and it's not auto), don't auto-detect
        if (config.provider && config.provider !== 'auto' && config.provider !== 'other') {
            return;
        }

        if (!email || !email.includes('@')) {
            setDetectedProvider(null);
            return;
        }

        const domain = email.split('@')[1].toLowerCase();
        const provider = PROVIDERS.find(p => p.domain === domain);

        if (provider) {
            setDetectedProvider({ name: provider.name, icon: provider.icon });
            // Auto-update config for known providers
            setConfig(prev => ({
                ...prev,
                host: provider.host,
                port: provider.port,
                secure: provider.secure,
                provider: 'auto' // Keep as auto since we detected it
            }));
        } else {
            setDetectedProvider({ name: 'Custom / Unknown', icon: <Globe size={20} /> });
        }
    };

    const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const email = e.target.value;
        setConfig(prev => ({ ...prev, user: email }));
        if (!config.provider || config.provider === 'auto') {
            detectProvider(email);
        }
    };

    const handleSave = () => {
        localStorage.setItem('email_config', JSON.stringify(config));
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
    };

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <h1 className={styles.title}>Email Configuration</h1>
                <p className={styles.subtitle}>
                    Enter the email account details you want to use for sending notifications.
                </p>
            </div>

            <div className={styles.card}>

                <div className={styles.sectionTitle}>
                    Step 1: Select Service Provider
                </div>

                <div className={styles.providerGrid}>
                    <button
                        type="button"
                        className={`${styles.providerCard} ${detectedProvider?.name.includes('Microsoft') ? styles.active : ''}`}
                        onClick={() => {
                            setConfig(prev => ({ ...prev, host: 'smtp.office365.com', port: '587', secure: false, provider: 'microsoft' }));
                            setDetectedProvider({ name: 'Microsoft 365 / Outlook', icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M11.5 12H2V22H11.5V12ZM22 12H12.5V22H22V12ZM11.5 2H2V11H11.5V2ZM22 2H12.5V11H22V2Z" /></svg> });
                        }}
                    >
                        <div className={styles.providerIcon}>
                            <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor"><path d="M11.5 12H2V22H11.5V12ZM22 12H12.5V22H22V12ZM11.5 2H2V11H11.5V2ZM22 2H12.5V11H22V2Z" /></svg>
                        </div>
                        <span className={styles.providerName}>Microsoft 365 <br /> Outlook</span>
                        {detectedProvider?.name.includes('Microsoft') && <div className={styles.checkIcon}><CheckCircle2 size={16} fill="currentColor" /></div>}
                    </button>

                    <button
                        type="button"
                        className={`${styles.providerCard} ${detectedProvider?.name.includes('Google') ? styles.active : ''}`}
                        onClick={() => {
                            setConfig(prev => ({ ...prev, host: 'smtp.gmail.com', port: '465', secure: true, provider: 'gmail' }));
                            setDetectedProvider({ name: 'Google Mail', icon: <Mail size={24} /> });
                        }}
                    >
                        <div className={styles.providerIcon} style={{ color: '#ea4335' }}>
                            <Mail size={32} />
                        </div>
                        <span className={styles.providerName}>Google Mail <br /> (Gmail)</span>
                        {detectedProvider?.name.includes('Google') && <div className={styles.checkIcon}><CheckCircle2 size={16} fill="currentColor" /></div>}
                    </button>

                    <button
                        type="button"
                        className={`${styles.providerCard} ${!detectedProvider?.name.includes('Microsoft') && !detectedProvider?.name.includes('Google') ? styles.active : ''}`}
                        onClick={() => {
                            setDetectedProvider({ name: 'Custom SMTP', icon: <Globe size={24} /> });
                            setConfig(prev => ({ ...prev, provider: 'other' }));
                        }}
                    >
                        <div className={styles.providerIcon}>
                            <Globe size={32} />
                        </div>
                        <span className={styles.providerName}>Custom SMTP <br /> / Other</span>
                        {!detectedProvider?.name.includes('Microsoft') && !detectedProvider?.name.includes('Google') && <div className={styles.checkIcon}><CheckCircle2 size={16} fill="currentColor" /></div>}
                    </button>
                </div>

                <div className={styles.sectionTitle} style={{ marginTop: '2rem' }}>
                    Step 2: Enter Credentials
                </div>

                <div className={styles.formGrid}>
                    <div className={styles.formGroup}>
                        <label className={styles.label}>Email Address</label>
                        <div className={styles.inputWrapper}>
                            <Input
                                placeholder="e.g. hr@company.com"
                                value={config.user}
                                onChange={handleEmailChange}
                                style={{ paddingRight: detectedProvider ? '180px' : '16px' }} // Ensure text doesn't overlap badge
                            />
                            {detectedProvider && (
                                <div className={`${styles.inputBadge} ${detectedProvider.name.includes('Microsoft') ? styles.microsoft :
                                        detectedProvider.name.includes('Google') ? styles.gmail :
                                            styles.custom
                                    }`}>
                                    {detectedProvider.name.includes('Microsoft') ? (
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M11.5 12H2V22H11.5V12ZM22 12H12.5V22H22V12ZM11.5 2H2V11H11.5V2ZM22 2H12.5V11H22V2Z" /></svg>
                                    ) : detectedProvider.name.includes('Google') ? (
                                        <Mail size={16} />
                                    ) : (
                                        <Globe size={16} />
                                    )}
                                    <span>{detectedProvider.name}</span>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className={styles.formGroup}>
                        <label className={styles.label}>App Password / Password</label>
                        <Input
                            type="password"
                            placeholder="••••••••••••••••"
                            value={config.pass}
                            onChange={e => setConfig({ ...config, pass: e.target.value })}
                        />
                        <div className={styles.helperText}>
                            <Zap size={14} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'text-bottom' }} />
                            <strong>Security Tip:</strong> It is recommended to use an <strong>App Password</strong> if your email provider supports 2-Step Verification (Gmail, Outlook, etc).
                        </div>
                    </div>

                    <div style={{ borderTop: '1px solid #f1f5f9', margin: '1rem 0' }}></div>

                    <div className={styles.formGroup}>
                        <label className={styles.label}>Application URL</label>
                        <Input
                            placeholder="https://your-app-url.vercel.app"
                            value={config.appUrl || ''}
                            onChange={(e) => setConfig({ ...config, appUrl: e.target.value })}
                        />
                        <p className={styles.helperText}>
                            This link is included in the emails sent to employees.
                        </p>
                    </div>
                </div>

                <div className={styles.actions} style={{ display: 'flex', gap: '12px' }}>
                    <Button
                        onClick={async () => {
                            setTesting(true);
                            try {
                                const res = await fetch('/api/send-email', {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ verifyOnly: true, config })
                                });
                                const data = await res.json();
                                if (res.ok) {
                                    alert('Connection Successful! ✅\nYour settings are correct.');
                                } else {
                                    throw new Error(data.error || 'Connection failed');
                                }
                            } catch (err: any) {
                                alert(`Connection Failed ❌\n${err.message}\n\nPlease check your email and password.`);
                            } finally {
                                setTesting(false);
                            }
                        }}
                        variant="outline"
                        disabled={testing || !config.user || !config.pass}
                    >
                        {testing ? <><Loader2 size={18} className="animate-spin" style={{ marginRight: 8 }} /> Testing...</> : 'Test Connection'}
                    </Button>
                    <Button onClick={handleSave} disabled={saved}>
                        {saved ? (
                            <><CheckCircle2 size={18} style={{ marginRight: 8 }} /> Settings Saved</>
                        ) : 'Save Configuration'}
                    </Button>
                </div>

                <div className={styles.securityNote} style={{ marginTop: '2rem' }}>
                    <ShieldCheck size={24} className={styles.noteIcon} />
                    <div className={styles.noteContent}>
                        <h4>Secure Transmission</h4>
                        <p>
                            Your credentials are only used for this session to send emails via our secure server.
                            We do not store your passwords permanently on our server.
                        </p>
                    </div>
                </div>

            </div>
        </div>
    );
}
