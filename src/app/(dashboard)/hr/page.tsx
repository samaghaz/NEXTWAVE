"use client";

import React, { useEffect, useState } from 'react';
import { Plus, Search, ChevronRight, CheckCircle, Clock, Trash2, ListChecks, X, FileText, Download, Filter, AlertCircle } from 'lucide-react';

import { Button } from '@/components/Button/Button';
import { Input } from '@/components/Input/Input';
import { DataService, Employee, WorkflowStage, EmployeeGroup } from '@/lib/data';
import styles from './hr.module.css';

import { Modal } from '@/components/Modal/Modal';
import { AddEmployeeForm } from '@/components/AddEmployeeForm/AddEmployeeForm';
import { EmployeeDetailsModal } from '@/components/EmployeeDetailsModal/EmployeeDetailsModal';
import { parseEmployeesFromExcel } from '@/lib/excel';
import { generateEmployeeQRCode } from '@/lib/qrcode';
import { FileUp, Settings, Mail, CheckCircle2, Loader2, RotateCcw } from 'lucide-react';
import Link from 'next/link';


export default function HRDashboard() {
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [stages, setStages] = useState<WorkflowStage[]>([]);
    const [groups, setGroups] = useState<EmployeeGroup[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeTab, setActiveTab] = useState<'invited' | 'in_progress' | 'completed'>('in_progress');
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [isSelectionMode, setIsSelectionMode] = useState(false);
    const [isImporting, setIsImporting] = useState(false);
    const [sendingId, setSendingId] = useState<string | null>(null);

    // New Filter State
    const [roleFilter, setRoleFilter] = useState<string>('All');

    const fileInputRef = React.useRef<HTMLInputElement>(null);

    useEffect(() => {
        const fetchData = () => {
            Promise.all([
                DataService.getEmployees(),
                DataService.getWorkflowStages(),
                DataService.getGroups()
            ]).then(([empData, stagesData, groupsData]) => {
                setEmployees(empData);
                setStages(stagesData);
                setGroups(groupsData);
                setIsLoading(false);
            });
        };

        fetchData();

        const handleStorageChange = (e: StorageEvent) => {
            if (e.key === 'workflow_employees' || e.key === 'workflow_stages') {
                fetchData();
            }
        };

        window.addEventListener('storage', handleStorageChange);
        return () => window.removeEventListener('storage', handleStorageChange);
    }, []);

    const handleAddEmployee = (newEmployee: Partial<Employee>) => {
        const emp: Employee = {
            id: `emp-${Date.now()}`,
            name: newEmployee.name || 'Unknown',
            role: newEmployee.role || 'New Hire',
            email: newEmployee.email || '',
            startDate: newEmployee.startDate || new Date().toISOString(),
            currentStageId: stages.length > 0 ? stages[0].id : '',
            progress: [],
            ...newEmployee
        } as Employee;

        const updatedEmployees = [...employees, emp];
        setEmployees(updatedEmployees);
        DataService.saveEmployees(updatedEmployees);
        setIsAddModalOpen(false);
        setActiveTab('in_progress');
    };

    const handleExportCSV = () => {
        const headers = ['ID', 'Name', 'Email', 'Role', 'Status', 'Start Date'];
        const csvContent = [
            headers.join(','),
            ...employees.map(e => [
                e.id,
                `"${e.name}"`,
                e.email,
                `"${e.role}"`,
                e.currentStageId === 'COMPLETED' ? 'Completed' : 'In Progress',
                e.startDate
            ].join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.setAttribute('download', `employees_export_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleExcelImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsImporting(true);
        try {
            const importedEmployees = await parseEmployeesFromExcel(file, stages);
            const updatedEmployees = [...employees, ...importedEmployees];
            setEmployees(updatedEmployees);
            await DataService.saveEmployees(updatedEmployees);
            alert(`Successfully imported ${importedEmployees.length} employees!`);
            setActiveTab('in_progress');
        } catch (error) {
            console.error('Import failed:', error);
            alert('Failed to import employees. Please check the Excel format.');
        } finally {
            setIsImporting(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleSendQR = async (employee: Employee) => {
        const configStr = localStorage.getItem('email_config');
        if (!configStr) {
            alert('يرجى ضبط إعدادات البريد الإلكتروني أولاً في صفحة الإعدادات.');
            return;
        }

        setSendingId(employee.id);
        try {
            const qrCodeUrl = await generateEmployeeQRCode(employee.id);
            const response = await fetch('/api/send-email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    employee,
                    qrCodeUrl,
                    config: JSON.parse(configStr)
                })
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Failed to send email');
            }

            // Update status locally
            const updated = employees.map(emp =>
                emp.id === employee.id ? { ...emp, notified: true } : emp
            );
            setEmployees(updated);
            DataService.saveEmployees(updated);

            alert(`تم إرسال رمز QR بنجاح إلى ${employee.email}`);
        } catch (error: any) {
            console.error('Failed to send QR:', error);
            alert(`فشل الإرسال: ${error.message}`);
        } finally {
            setSendingId(null);
        }
    };

    const handleBatchSendQR = async () => {
        const configStr = localStorage.getItem('email_config');
        if (!configStr) {
            alert('يرجى ضبط إعدادات البريد الإلكتروني أولاً في صفحة الإعدادات.');
            return;
        }

        const selectedEmployees = employees.filter(emp => selectedIds.has(emp.id) && !emp.notified);
        if (selectedEmployees.length === 0) {
            alert('لم يتم اختيار موظفين جدد للإرسال (أو تم الإرسال لهم بالفعل).');
            return;
        }

        if (!confirm(`هل أنت متأكد من إرسال رمز QR إلى ${selectedEmployees.length} موظف؟`)) return;

        setIsImporting(true);
        let successCount = 0;
        const config = JSON.parse(configStr);

        for (const emp of selectedEmployees) {
            try {
                const qrCodeUrl = await generateEmployeeQRCode(emp.id);
                const response = await fetch('/api/send-email', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ employee: emp, qrCodeUrl, config })
                });

                if (response.ok) {
                    successCount++;
                    setEmployees(prev => prev.map(e => e.id === emp.id ? { ...e, notified: true } : e));
                }
            } catch (err) {
                console.error(`Failed to send to ${emp.email}`, err);
            }
        }

        const updatedEmployees = employees.map(emp =>
            selectedIds.has(emp.id) && !emp.notified ? { ...emp, notified: true } : emp
        );
        DataService.saveEmployees(updatedEmployees);

        alert(`تم إرسال ${successCount} رمز QR بنجاح!`);
        setIsImporting(false);
        setIsSelectionMode(false);
        setSelectedIds(new Set());
    };

    const toggleSelectionMode = () => {
        setIsSelectionMode(!isSelectionMode);
        setSelectedIds(new Set()); // Clear selection on toggle
    };

    const toggleSelection = (id: string) => {
        const newSelected = new Set(selectedIds);
        if (newSelected.has(id)) {
            newSelected.delete(id);
        } else {
            newSelected.add(id);
        }
        setSelectedIds(newSelected);
    };

    const toggleAll = () => {
        if (selectedIds.size === tabEmployees.length) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(tabEmployees.map(e => e.id)));
        }
    };

    const handleDelete = () => {
        if (confirm(`Are you sure you want to delete ${selectedIds.size} employees?`)) {
            // Find emails of selected employees
            const selectedEmails = new Set(
                employees
                    .filter(emp => selectedIds.has(emp.id) && emp.email)
                    .map(emp => emp.email)
            );

            const updatedEmployees = employees.filter(emp => {
                const isSelectedId = selectedIds.has(emp.id);
                const isSelectedEmail = emp.email && selectedEmails.has(emp.email);

                // Keep if NEITHER ID matches NOR Email matches (if email exists)
                return !isSelectedId && !isSelectedEmail;
            });

            setEmployees(updatedEmployees);
            DataService.saveEmployees(updatedEmployees);

            setSelectedIds(new Set());
            setIsSelectionMode(false);
        }
    };

    // Filter Logic
    const filteredEmployees = employees.filter(emp => {
        const matchesSearch = emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            emp.role.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesRole = roleFilter === 'All' || emp.role === roleFilter;

        return matchesSearch && matchesRole;
    });

    // Extract unique roles for Filter
    const uniqueRoles = ['All', ...Array.from(new Set(employees.map(e => e.role).filter(Boolean)))];

    const getProgressPercentage = (emp: Employee) => {
        // Find groups this employee belongs to
        const empGroupIds = groups
            .filter(g => g.memberIds.includes(emp.id))
            .map(g => g.id);

        // Filter stages assigned to this employee (Global or Group-specific)
        const applicableStages = stages.filter(s =>
            !s.isHidden &&
            (!s.groupId || empGroupIds.includes(s.groupId))
        );

        if (applicableStages.length === 0) return 0;

        const completedCount = emp.progress.filter(p =>
            p.status === 'COMPLETED' &&
            applicableStages.some(s => s.id === p.stageId)
        ).length;

        return Math.round((completedCount / applicableStages.length) * 100);
    };

    // Logic to filter by tab
    const tabEmployees = filteredEmployees.filter(emp => {
        const progress = getProgressPercentage(emp);

        if (activeTab === 'invited') {
            return progress === 0;
        } else if (activeTab === 'in_progress') {
            return progress >= 0 && progress < 100;
        } else {
            return progress === 100;
        }
    });


    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <div className={styles.titleWrapper}>
                    <h1 className={styles.title}>Dashboard</h1>
                    <p className={styles.subtitle}>Manage onboarding progress</p>
                </div>
                <div className={styles.headerActions}>
                    <Link href="/hr/settings">
                        <Button variant="outline" className={styles.headerBtn}>
                            <Settings size={18} />
                            Email Settings
                        </Button>
                    </Link>
                </div>
            </header>

            <div className={styles.contentCard}>
                <div className={styles.tabsHeader}>
                    <div className={styles.tabs}>
                        <button
                            className={`${styles.tab} ${activeTab === 'invited' ? styles.activeTab : ''}`}
                            onClick={() => { setActiveTab('invited'); setSelectedIds(new Set()); }}
                        >
                            Invited
                        </button>
                        <button
                            className={`${styles.tab} ${activeTab === 'in_progress' ? styles.activeTab : ''}`}
                            onClick={() => { setActiveTab('in_progress'); setSelectedIds(new Set()); }}
                        >
                            In Progress
                        </button>
                        <button
                            className={`${styles.tab} ${activeTab === 'completed' ? styles.activeTab : ''}`}
                            onClick={() => { setActiveTab('completed'); setSelectedIds(new Set()); }}
                        >
                            Completed
                        </button>
                    </div>

                    <div className={styles.actions}>
                        {isSelectionMode ? (
                            <>
                                <Button
                                    className={styles.actionButton}
                                    style={{ background: '#ecfdf5', color: '#065f46', border: '1px solid #a7f3d0' }}
                                    onClick={handleBatchSendQR}
                                    disabled={selectedIds.size === 0 || isImporting}
                                >
                                    <Mail size={16} />
                                    Send QR ({selectedIds.size})
                                </Button>
                                <Button
                                    className={styles.actionButton}
                                    style={{ background: '#fee2e2', color: '#991b1b', border: '1px solid #fecaca' }}
                                    onClick={handleDelete}
                                    disabled={selectedIds.size === 0}
                                >
                                    <Trash2 size={16} />
                                    Delete ({selectedIds.size})
                                </Button>
                                <Button
                                    variant="ghost"
                                    onClick={toggleSelectionMode}
                                    className={styles.ghostBtn}
                                >
                                    <X size={16} />
                                    Cancel
                                </Button>
                            </>
                        ) : (
                            <Button
                                variant="ghost"
                                onClick={toggleSelectionMode}
                                className={styles.ghostBtn}
                            >
                                <ListChecks size={16} />
                                Select
                            </Button>
                        )}

                        {!isSelectionMode && (
                            <div className={styles.actions}>
                                <Button
                                    variant="outline"
                                    onClick={handleExportCSV}
                                    className={styles.outlineBtn}
                                    title="Export to CSV"
                                >
                                    <Download size={16} />
                                    Export
                                </Button>
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    style={{ display: 'none' }}
                                    accept=".xlsx, .xls, .csv"
                                    onChange={handleExcelImport}
                                />
                                <Button
                                    variant="outline"
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={isImporting}
                                    className={styles.outlineBtn}
                                >
                                    <FileUp size={16} />
                                    {isImporting ? 'Importing...' : 'Import'}
                                </Button>
                                <Button className={styles.primaryBtn} onClick={() => setIsAddModalOpen(true)}>
                                    <Plus size={16} />
                                    Add Employee
                                </Button>
                            </div>
                        )}
                    </div>

                </div>

                <div className={styles.controls}>
                    <div className={styles.searchWrapper}>
                        <Search size={18} className={styles.searchIcon} />
                        <input
                            type="text"
                            placeholder="Search employees..."
                            className={styles.searchInput}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    {/* Role Filter */}
                    <div className={styles.searchWrapper} style={{ maxWidth: '200px' }}>
                        <Filter size={16} className={styles.searchIcon} />
                        <select
                            className={styles.searchInput}
                            value={roleFilter}
                            onChange={(e) => setRoleFilter(e.target.value)}
                            style={{ cursor: 'pointer' }}
                        >
                            {uniqueRoles.map(role => (
                                <option key={role} value={role}>{role}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className={`${styles.tableHeader} ${isSelectionMode ? styles.gridWithSelection : styles.gridNoSelection}`}>
                    {isSelectionMode && (
                        <input
                            type="checkbox"
                            className={styles.checkbox}
                            checked={tabEmployees.length > 0 && selectedIds.size === tabEmployees.length}
                            onChange={toggleAll}
                        />
                    )}
                    <div className={styles.headerCell}>Employee</div>
                    <div className={styles.headerCell}>Role / Position</div>
                    <div className={styles.headerCell}>Onboarding Progress</div>
                    <div className={styles.headerCell}>Current Step</div>
                    <div className={styles.headerCell}>QR Delivery Status</div>
                </div>

                <div className={styles.list}>
                    {tabEmployees.map((emp, index) => {
                        const progress = getProgressPercentage(emp);
                        const currentStage = stages.find(s => s.id === emp.currentStageId);
                        const isSelected = selectedIds.has(emp.id);

                        // Check for stalled status (e.g., > 5 days and progress < 100)
                        const isStalled = progress < 100 &&
                            (new Date().getTime() - new Date(emp.startDate).getTime()) > (5 * 24 * 60 * 60 * 1000);

                        return (
                            <div
                                key={emp.id}
                                className={`${styles.listItem} ${isSelectionMode ? styles.gridWithSelection : styles.gridNoSelection}`}
                                onClick={() => {
                                    if (isSelectionMode) {
                                        toggleSelection(emp.id);
                                    } else {
                                        setSelectedEmployee(emp);
                                    }
                                }}
                                style={{
                                    backgroundColor: isSelected ? '#f0f9ff' : undefined,
                                    '--index': index
                                } as React.CSSProperties}
                            >
                                {isSelectionMode && (
                                    <input
                                        type="checkbox"
                                        className={styles.checkbox}
                                        checked={isSelected}
                                        onChange={() => toggleSelection(emp.id)}
                                        onClick={(e) => e.stopPropagation()}
                                    />
                                )}
                                <div className={styles.itemMain}>
                                    <div className={styles.avatar}>
                                        {emp.name.charAt(0)}
                                    </div>
                                    <div className={styles.itemInfo}>
                                        <div className={styles.itemName}>
                                            {emp.name}
                                            {isStalled && (
                                                <span title="Stalled for > 5 days">
                                                    <AlertCircle size={14} color="#f59e0b" style={{ marginLeft: '6px', cursor: 'help' }} />
                                                </span>
                                            )}
                                        </div>
                                        <div className={styles.itemEmail}>{emp.email}</div>
                                    </div>
                                </div>

                                <div className={styles.itemRole}>
                                    {emp.role}
                                </div>

                                <div className={styles.itemProgress}>
                                    <div className={styles.progressWrapper}>
                                        <div className={styles.progressBar}>
                                            <div
                                                className={styles.progressFill}
                                                style={{ width: `${progress}%` }}
                                            />
                                        </div>
                                        <span className={styles.progressText}>{progress}%</span>
                                    </div>
                                </div>

                                <div className={styles.itemStep}>
                                    <span className={`${styles.stepBadge} ${emp.currentStageId === 'COMPLETED' ? styles.statusCompleted : ''}`}>
                                        {emp.currentStageId === 'COMPLETED' ? 'Completed' : (currentStage?.title || 'Stage Removed')}
                                    </span>
                                </div>

                                <div className={styles.itemQrDelivery} onClick={e => e.stopPropagation()}>
                                    {emp.notified ? (
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#10b981', fontSize: '0.75rem', fontWeight: '600', minWidth: '60px' }}>
                                                <CheckCircle2 size={14} /> Sent
                                            </div>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                disabled={sendingId === emp.id}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    if (confirm(`Resend QR to ${emp.email}?`)) {
                                                        handleSendQR(emp);
                                                    }
                                                }}
                                                className={styles.resendBtn}
                                                title="Resend QR"
                                            >
                                                {sendingId === emp.id ? <Loader2 size={14} className="animate-spin" /> : <RotateCcw size={14} />}
                                            </Button>
                                        </div>
                                    ) : (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            disabled={sendingId === emp.id}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleSendQR(emp);
                                            }}
                                            className={styles.sendQrBtn}
                                        >
                                            {sendingId === emp.id ? <Loader2 size={14} className="animate-spin" /> : <Mail size={14} />}
                                            Send QR
                                        </Button>
                                    )}
                                </div>
                            </div>
                        );
                    })}

                    {tabEmployees.length === 0 && (
                        <div className={styles.emptyState}>
                            No employees found in this stage.
                        </div>
                    )}
                </div>
            </div>

            <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)}>
                <AddEmployeeForm
                    onCancel={() => setIsAddModalOpen(false)}
                    onSubmit={handleAddEmployee}
                />
            </Modal>

            <Modal isOpen={!!selectedEmployee} onClose={() => setSelectedEmployee(null)}>
                {selectedEmployee && <EmployeeDetailsModal employee={selectedEmployee} stages={stages} />}
            </Modal>
        </div>
    );
}
