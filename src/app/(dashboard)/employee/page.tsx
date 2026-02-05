"use client";

import React, { useEffect, useState } from 'react';
import { DataService, Employee } from '@/lib/data';
import styles from './employee.module.css';

export default function MyAccountPage() {
    const [employee, setEmployee] = useState<Employee | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchUser = async () => {
            const userId = localStorage.getItem('current_user_id');
            if (!userId) {
                setIsLoading(false);
                return;
            }
            try {
                const employees = await DataService.getEmployees();
                const emp = employees.find(e => e.id === userId);
                setEmployee(emp || null);
            } catch (err) {
                console.error("Error fetching user", err);
            } finally {
                setIsLoading(false);
            }
        };

        fetchUser();
    }, []);

    if (isLoading) return <div className={styles.loading}>Loading...</div>;
    if (!employee) return <div className={styles.error}>User not found.</div>;

    return (
        <div className={styles.container}>
            <header className={styles.pageHeader}>
                <div>
                    <h1 className={styles.title}>My Account</h1>
                    <p className={styles.subtitle}>Manage your profile and personal information</p>
                </div>
            </header>

            <div className={styles.contentWrapper}>
                {/* Profile Header Card */}
                <div className={styles.profileCard}>
                    <div className={styles.profileHeader}>
                        <div className={styles.avatar}>
                            {employee.name.charAt(0)}
                        </div>
                        <div className={styles.profileInfo}>
                            <h2 className={styles.profileName}>{employee.name}</h2>
                            <p className={styles.profileRole}>{employee.role}</p>
                        </div>
                    </div>
                </div>

                {/* Personal Information Card */}
                <div className={styles.infoCard}>
                    <h3 className={styles.cardTitle}>Personal Information</h3>
                    <div className={styles.infoGrid}>
                        <div className={styles.infoField}>
                            <label className={styles.fieldLabel}>Full Name</label>
                            <div className={styles.fieldValue}>
                                {employee.personalInfo
                                    ? `${employee.personalInfo.firstName} ${employee.personalInfo.secondName} ${employee.personalInfo.thirdName}`
                                    : employee.name}
                            </div>
                        </div>

                        <div className={styles.infoField}>
                            <label className={styles.fieldLabel}>Email Address</label>
                            <div className={styles.fieldValue}>
                                {employee.email}
                            </div>
                        </div>

                        <div className={styles.infoField}>
                            <label className={styles.fieldLabel}>Phone Number</label>
                            <div className={styles.fieldValue}>
                                {employee.personalInfo?.phoneNumber || 'Not provided'}
                            </div>
                        </div>

                        <div className={styles.infoField}>
                            <label className={styles.fieldLabel}>Nationality</label>
                            <div className={styles.fieldValue}>
                                {employee.personalInfo?.nationality || 'Not provided'}
                            </div>
                        </div>

                        <div className={styles.infoField}>
                            <label className={styles.fieldLabel}>Date of Birth</label>
                            <div className={styles.fieldValue}>
                                {employee.personalInfo?.birthday || 'Not provided'}
                            </div>
                        </div>

                        <div className={styles.infoField}>
                            <label className={styles.fieldLabel}>Start Date</label>
                            <div className={styles.fieldValue}>
                                {new Date(employee.startDate).toLocaleDateString('en-US', {
                                    year: 'numeric',
                                    month: 'long',
                                    day: 'numeric'
                                })}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Employment Details Card */}
                <div className={styles.infoCard}>
                    <h3 className={styles.cardTitle}>Employment Details</h3>
                    <div className={styles.infoGrid}>
                        <div className={styles.infoField}>
                            <label className={styles.fieldLabel}>Staff Number</label>
                            <div className={styles.fieldValue}>
                                {employee.employeeNumber || 'Not assigned'}
                            </div>
                        </div>

                        <div className={styles.infoField}>
                            <label className={styles.fieldLabel}>Department</label>
                            <div className={styles.fieldValue}>
                                Product & Engineering
                            </div>
                        </div>

                        <div className={styles.infoField}>
                            <label className={styles.fieldLabel}>Position</label>
                            <div className={styles.fieldValue}>
                                {employee.role}
                            </div>
                        </div>

                        <div className={styles.infoField}>
                            <label className={styles.fieldLabel}>Employment Type</label>
                            <div className={styles.fieldValue}>
                                {employee.employmentType || 'Not specified'}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
