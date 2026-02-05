
"use client";

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut, Home, Users, Bell, FileText, Calendar, MessageSquare, Menu, X } from 'lucide-react';

import styles from './Navbar.module.css';


// Import DataService inside the component file if not already imported or ensure correct path
import { AuthService, User } from '@/lib/auth';
import { DataService, getFromDB, WorkflowStage, EmployeeProgress, Notification, AppEvent } from '@/lib/data';
import Logo from '@/components/Logo/Logo';

interface NavItem {
    label: string;
    href: string;
    icon: React.ReactNode;
}

const HR_NAV: NavItem[] = [
    { label: 'Overview', href: '/hr', icon: <Home size={20} /> },
    { label: 'Messages', href: '/hr/messages', icon: <MessageSquare size={20} /> },
    { label: 'Employee Groups', href: '/hr/groups', icon: <Users size={20} /> },
    { label: 'Assign Workflow', href: '/hr/assign-workflow', icon: <FileText size={20} /> },
    { label: 'The Next Wave', href: '/hr/next-wave', icon: <FileText size={20} /> },
    { label: 'Calendar', href: '/hr/calendar', icon: <Calendar size={20} /> },
];

const EMPLOYEE_NAV: NavItem[] = [
    { label: 'My Account', href: '/employee', icon: <Home size={20} /> },
    { label: 'Messages', href: '/employee/messages', icon: <MessageSquare size={20} /> },
    { label: 'My Onboarding', href: '/employee/my-onboarding', icon: <FileText size={20} /> },
    { label: 'My Groups', href: '/employee/my-groups', icon: <Users size={20} /> },
    { label: 'The Next Wave', href: '/employee/next-wave', icon: <FileText size={20} /> },
    { label: 'Notifications', href: '/employee/notifications', icon: <Bell size={20} /> },
    { label: 'Calendar', href: '/employee/calendar', icon: <Calendar size={20} /> },
];

export const Navbar = () => {
    const pathname = usePathname();
    const isHR = pathname?.startsWith('/hr');

    // State to hold comprehensive user info including employment type
    const [userInfo, setUserInfo] = React.useState<User & { employmentType?: string } | null>(null);
    const [notificationCount, setNotificationCount] = React.useState(0);
    const [unreadMessageCount, setUnreadMessageCount] = React.useState(0);

    const navItems = isHR ? HR_NAV : EMPLOYEE_NAV;

    React.useEffect(() => {
        const fetchUser = async () => {
            const userId = localStorage.getItem('current_user_id');
            const storedName = localStorage.getItem('current_user_name'); // Get name immediately if available

            if (!userId) return;

            // 1. If we have a stored name (from login), use it temporarily while fetching full data
            if (storedName) {
                setUserInfo(prev => ({
                    ...prev,
                    id: userId,
                    name: storedName,
                    username: prev?.username || '',
                    role: isHR ? 'HR' : 'EMPLOYEE'
                } as User));
            }

            // 2. Try Mock Users (Admins)
            const mockUser = AuthService.getUser(userId);
            if (mockUser) {
                setUserInfo(mockUser);
                return;
            }

            // 3. Try HR Accounts (if HR mode)
            if (isHR) {
                const hrAccounts = await getFromDB<any[]>('hr_accounts');
                if (hrAccounts) {
                    const hr = hrAccounts.find(a => a.id === userId);
                    if (hr) {
                        setUserInfo({
                            id: hr.id,
                            name: hr.name,
                            username: hr.username,
                            role: 'HR',
                            avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${hr.name}`
                        });
                        return;
                    }
                }
            }

            // 4. Try Employees
            try {
                const employees = await DataService.getEmployees();
                const emp = employees.find(e => e.id === userId);
                if (emp) {
                    setUserInfo({
                        id: emp.id,
                        name: emp.name,
                        username: emp.email.split('@')[0],
                        role: 'EMPLOYEE',
                        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${emp.name}`,
                        employmentType: emp.employmentType
                    });
                }
            } catch (err) {
                console.error("Error fetching user", err);
            }
        };

        fetchUser();
    }, []);

    // Fetch message count for everyone
    const fetchCounts = async () => {
        const userId = localStorage.getItem('current_user_id') || (isHR ? 'hr-1' : 'emp-1');
        try {
            const mCount = await DataService.getUnreadMessageCount(userId);
            setUnreadMessageCount(mCount);

            if (!isHR) {
                const [employee, stages, manualNotifs, allEvents, groups] = await Promise.all([
                    DataService.getEmployeeProgress(userId),
                    DataService.getWorkflowStages(),
                    getFromDB<any[]>('manual_notifications').then(data => data || []),
                    DataService.getEvents(),
                    DataService.getEmployeeGroups(userId)
                ]);

                if (!employee) return;
                const readStatusStr = localStorage.getItem('notification_read_status');
                const readStatus: Record<string, boolean> = readStatusStr ? JSON.parse(readStatusStr) : {};
                const visibleStages = stages.filter((s: WorkflowStage) => !s.isHidden);
                const stageUnread = visibleStages.filter((stage: WorkflowStage) => {
                    const progress = employee.progress.find((p: EmployeeProgress) => p.stageId === stage.id);
                    return (!progress || progress.status !== 'COMPLETED') && !readStatus[stage.id];
                }).length;
                const manualUnread = manualNotifs.filter((n: Notification) => n.employeeId === userId && !readStatus[n.id]).length;
                const groupIds = groups.map((g: any) => g.id);
                const eventUnread = allEvents.filter((event: AppEvent) => {
                    const isForMe = event.type === 'all' || (event.type === 'group' && groupIds.includes(event.targetId || '')) || (event.type === 'individual' && event.targetId === userId);
                    return isForMe && !readStatus[event.id];
                }).length;
                setNotificationCount(stageUnread + manualUnread + eventUnread);
            }
        } catch (err) {
            console.error("Error fetching counts", err);
        }
    };

    React.useEffect(() => {
        fetchCounts();

        const handleUpdate = () => {
            fetchCounts();
        };

        window.addEventListener('storage', handleUpdate);
        window.addEventListener('notificationUpdate', handleUpdate);
        window.addEventListener('unread_count_update', handleUpdate);
        window.addEventListener('new_message', handleUpdate);

        return () => {
            window.removeEventListener('storage', handleUpdate);
            window.removeEventListener('notificationUpdate', handleUpdate);
            window.removeEventListener('unread_count_update', handleUpdate);
            window.removeEventListener('new_message', handleUpdate);
        };
    }, [isHR]);

    const displayName = userInfo?.name || 'Guest';
    const displayRole = userInfo?.role === 'HR' ? 'Business Admin' : (userInfo ? 'Employee' : '');
    const initial = displayName.charAt(0);

    const [isMobileOpen, setIsMobileOpen] = React.useState(false);

    return (
        <>
            {/* Mobile Menu Toggle */}
            <button
                className={styles.mobileToggle}
                onClick={() => setIsMobileOpen(!isMobileOpen)}
                aria-label="Toggle Menu"
            >
                {isMobileOpen ? <X size={24} /> : <Home size={24} />} {/* Using Home generic or Menu icon if available */}
            </button>

            {/* Backdrop Overlay */}
            <div
                className={`${styles.overlay} ${isMobileOpen ? styles.visible : ''}`}
                onClick={() => setIsMobileOpen(false)}
            />

            <nav className={`${styles.navbar} ${isMobileOpen ? styles.open : ''}`}>
                <div className={styles.logo}>
                    <Logo size="small" />
                    {/* Close button inside nav for convenience on mobile */}
                    <button
                        className={styles.closeBtn}
                        onClick={() => setIsMobileOpen(false)}
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className={styles.scrollArea}>
                    {navItems.map((item) => (
                        <div key={item.href} className={styles.section}>
                            <Link
                                href={item.href}
                                className={`${styles.link} ${pathname === item.href ? styles.active : ''}`}
                                onClick={() => setIsMobileOpen(false)} // Close on navigate
                            >
                                <div className={styles.iconWrapper}>
                                    {item.icon}
                                    {item.label === 'Notifications' && notificationCount > 0 && (
                                        <div className={styles.notificationBadge}>
                                            {notificationCount}
                                        </div>
                                    )}
                                    {item.label === 'Messages' && unreadMessageCount > 0 && (
                                        <div className={styles.notificationBadge}>
                                            {unreadMessageCount}
                                        </div>
                                    )}
                                </div>
                                <span>{item.label}</span>
                            </Link>
                        </div>
                    ))}
                </div>

                <div className={styles.footer}>
                    <div className={styles.userProfile}>
                        <div className={styles.userAvatar}>{initial}</div>
                        <div className={styles.userInfo}>
                            <span className={styles.userName}>{displayName}</span>
                            <span className={styles.userEmail}>{displayRole}</span>
                        </div>
                    </div>
                    <Link href="/" className={styles.logoutBtn}>
                        <LogOut size={16} />
                    </Link>
                </div>
            </nav>
        </>
    );
};
