import React, { useState, useEffect } from 'react';
import { Employee } from '@/lib/data';
import styles from './AddEmployeeForm.module.css';

interface AddEmployeeFormProps {
    onCancel: () => void;
    onSubmit: (employee: Partial<Employee>) => void;
    initialData?: Employee | null;
}

const COUNTRY_CODES = [
    { code: '+971', country: 'UAE' },
    { code: '+966', country: 'KSA' },
    { code: '+1', country: 'USA' },
    { code: '+44', country: 'UK' },
    { code: '+91', country: 'IND' },
    { code: '+20', country: 'EGY' },
    { code: '+961', country: 'LBN' },
    { code: '+962', country: 'JOR' }
];

export const AddEmployeeForm: React.FC<AddEmployeeFormProps> = ({ onCancel, onSubmit, initialData }) => {
    const [formData, setFormData] = useState({
        firstName: '',
        secondName: '',
        thirdName: '',
        birthday: '',
        nationality: '',
        countryCode: '+971',
        phoneNumber: '',
        email: '',
        role: '',
        startDate: new Date().toISOString().split('T')[0],
        employeeNumber: '',
        employmentType: 'Full-time' as 'Full-time' | 'Part-time' | 'Contract' | 'Intern' | 'Trainee'
    });

    useEffect(() => {
        if (initialData) {
            // Parse existing data
            const phoneParts = initialData.personalInfo?.phoneNumber?.split(' ') || [];
            const code = phoneParts.length > 1 ? phoneParts[0] : '+971';
            const phone = phoneParts.length > 1 ? phoneParts.slice(1).join(' ') : (initialData.personalInfo?.phoneNumber || '');

            setFormData({
                firstName: initialData.personalInfo?.firstName || initialData.name.split(' ')[0] || '',
                secondName: initialData.personalInfo?.secondName || initialData.name.split(' ')[1] || '',
                thirdName: initialData.personalInfo?.thirdName || initialData.name.split(' ')[2] || '',
                birthday: initialData.personalInfo?.birthday || '',
                nationality: initialData.personalInfo?.nationality || '',
                countryCode: code,
                phoneNumber: phone,
                email: initialData.email || '',
                role: initialData.role || '',
                startDate: initialData.startDate ? new Date(initialData.startDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
                employeeNumber: initialData.employeeNumber || '',
                employmentType: initialData.employmentType || 'Full-time'
            });
        }
    }, [initialData]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        // Combine names for the simple data model
        const fullName = `${formData.firstName} ${formData.secondName} ${formData.thirdName}`.trim();
        const fullPhone = `${formData.countryCode} ${formData.phoneNumber}`;

        onSubmit({
            ...(initialData ? { id: initialData.id } : {}),
            name: fullName,
            email: formData.email,
            role: formData.role || 'New Hire',
            startDate: formData.startDate,
            employeeNumber: formData.employeeNumber,
            employmentType: formData.employmentType,
            personalInfo: {
                firstName: formData.firstName,
                secondName: formData.secondName,
                thirdName: formData.thirdName,
                birthday: formData.birthday,
                nationality: formData.nationality,
                phoneNumber: fullPhone,
                email: formData.email
            }
        });
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    return (
        <form className={styles.form} onSubmit={handleSubmit}>
            <div className={styles.header}>
                <h2 className={styles.title}>{initialData ? 'Edit Employee' : 'Add New Employee'}</h2>
                <p className={styles.subtitle}>
                    {initialData ? 'Update the employee\'s information.' : 'Enter the employee\'s personal information to start their onboarding.'}
                </p>
            </div>

            <div className={styles.row}>
                <div className={styles.field}>
                    <label className={styles.label}>First Name</label>
                    <input
                        className={styles.input}
                        name="firstName"
                        value={formData.firstName}
                        onChange={handleChange}
                        required
                        placeholder="John"
                    />
                </div>
                <div className={styles.field}>
                    <label className={styles.label}>Second Name</label>
                    <input
                        className={styles.input}
                        name="secondName"
                        value={formData.secondName}
                        onChange={handleChange}
                        required
                        placeholder="Middle"
                    />
                </div>
                <div className={styles.field}>
                    <label className={styles.label}>Third Name</label>
                    <input
                        className={styles.input}
                        name="thirdName"
                        value={formData.thirdName}
                        onChange={handleChange}
                        required
                        placeholder="Doe"
                    />
                </div>
            </div>

            <div className={styles.row}>
                <div className={styles.field}>
                    <label className={styles.label}>Date of Birth</label>
                    <input
                        type="date"
                        className={styles.input}
                        name="birthday"
                        value={formData.birthday}
                        onChange={handleChange}
                        required
                    />
                </div>
                <div className={styles.field}>
                    <label className={styles.label}>Nationality</label>
                    <input
                        className={styles.input}
                        name="nationality"
                        value={formData.nationality}
                        onChange={handleChange}
                        placeholder="e.g. UAE"
                        required
                    />
                </div>
            </div>

            <div className={styles.row}>
                <div className={styles.field}>
                    <label className={styles.label}>Phone Number</label>
                    <div className={styles.phoneGroup}>
                        <select
                            className={styles.countrySelect}
                            name="countryCode"
                            value={formData.countryCode}
                            onChange={handleChange}
                        >
                            {COUNTRY_CODES.map(c => (
                                <option key={c.code} value={c.code}>
                                    {c.code} ({c.country})
                                </option>
                            ))}
                        </select>
                        <input
                            type="tel"
                            className={styles.input}
                            name="phoneNumber"
                            value={formData.phoneNumber}
                            onChange={handleChange}
                            placeholder="50 123 4567"
                            required
                            style={{ flex: 1 }}
                        />
                    </div>
                </div>
                <div className={styles.field}>
                    <label className={styles.label}>Email Address</label>
                    <input
                        type="email"
                        className={styles.input}
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="john.doe@company.com"
                        required
                    />
                </div>
            </div>

            <div className={styles.row}>
                <div className={styles.field}>
                    <label className={styles.label}>Position / Role</label>
                    <input
                        className={styles.input}
                        name="role"
                        value={formData.role}
                        onChange={handleChange}
                        placeholder="e.g. Software Engineer"
                        required
                    />
                </div>
                <div className={styles.field}>
                    <label className={styles.label}>Start Date</label>
                    <input
                        type="date"
                        className={styles.input}
                        name="startDate"
                        value={formData.startDate}
                        onChange={handleChange}
                        required
                    />
                </div>
            </div>

            <div className={styles.row}>
                <div className={styles.field}>
                    <label className={styles.label}>Staff Number</label>
                    <input
                        className={styles.input}
                        name="employeeNumber"
                        value={formData.employeeNumber}
                        onChange={handleChange}
                        placeholder="e.g. EMP-2024-001"
                    />
                </div>
                <div className={styles.field}>
                    <label className={styles.label}>Employment Type</label>
                    <select
                        className={styles.input}
                        name="employmentType"
                        value={formData.employmentType}
                        onChange={handleChange}
                        required
                    >
                        <option value="Full-time">Full-time</option>
                        <option value="Part-time">Part-time</option>
                        <option value="Contract">Contract</option>
                        <option value="Intern">Intern</option>
                        <option value="Trainee">Trainee</option>
                    </select>
                </div>
            </div>

            <div className={styles.actions}>
                <button type="button" className={styles.cancelButton} onClick={onCancel}>
                    Cancel
                </button>
                <button type="submit" className={styles.submitButton}>
                    {initialData ? 'Save Changes' : 'Add Employee'}
                </button>
            </div>
        </form>
    );
};
