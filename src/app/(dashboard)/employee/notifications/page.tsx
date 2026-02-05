"use client";

import React, { useEffect, useState } from 'react';
import { Bell, Calendar, MapPin, FileText, Check, AlertCircle } from 'lucide-react';
import { DataService, WorkflowStage, Notification, getFromDB } from '@/lib/data';
import styles from './notifications.module.css';

interface NotificationItem {
    id: string;
    type: 'new_stage' | 'overdue_reminder';
    title: string;
    message: string;
    timestamp: string;
    isRead: boolean;
    stage?: WorkflowStage;
}

const STORAGE_KEY = 'notification_read_status';

export default function NotificationsPage() {
    const [notifications, setNotifications] = useState<NotificationItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            const currentUserId = localStorage.getItem('current_user_id') || 'emp-1';

            // Run overdue task check whenever notifications are checked
            await DataService.checkOverdueTasks();

            const [employee, stages, manualNotifs, allEvents, groupsData] = await Promise.all([
                DataService.getEmployeeProgress(currentUserId),
                DataService.getWorkflowStages(),
                getFromDB<Notification[]>('manual_notifications').then(data => data || []),
                DataService.getEvents(),
                DataService.getEmployeeGroups(currentUserId)
            ]);

            if (!employee) return;

            // Get read status from localStorage
            const readStatusStr = localStorage.getItem(STORAGE_KEY);
            const readStatus: Record<string, boolean> = readStatusStr ? JSON.parse(readStatusStr) : {};

            // Internal notifications (Workflow stages)
            const generated: NotificationItem[] = [];
            const visibleStages = stages.filter(s => !s.isHidden && (!s.groupId || groupsData.some(g => g.id === s.groupId)));

            visibleStages.forEach(stage => {
                const progress = employee.progress.find(p => p.stageId === stage.id);
                if (!progress || progress.status !== 'COMPLETED') {
                    generated.push({
                        id: stage.id,
                        type: 'new_stage',
                        title: stage.title,
                        message: stage.description || 'A new onboarding task has been assigned to you',
                        timestamp: new Date().toISOString(),
                        isRead: readStatus[stage.id] || false,
                        stage: stage
                    });
                }
            });

            // Automated reminders from DB
            const automated: NotificationItem[] = manualNotifs
                .filter(n => n.employeeId === currentUserId)
                .map(n => ({
                    id: n.id,
                    type: 'overdue_reminder' as const,
                    title: n.title,
                    message: n.message,
                    timestamp: n.date,
                    isRead: readStatus[n.id] || false,
                    stage: stages.find(s => s.id === n.stageId)
                }));

            // Event notifications
            const groupIds = groupsData.map(g => g.id);
            const events: NotificationItem[] = allEvents
                .filter(event => {
                    const isForMe = event.type === 'all' || (event.type === 'group' && groupIds.includes(event.targetId || '')) || (event.type === 'individual' && event.targetId === currentUserId);
                    return isForMe;
                })
                .map(event => ({
                    id: event.id,
                    type: 'new_event' as any,
                    title: `New Event: ${event.title}`,
                    message: event.description || 'A new event has been scheduled for you',
                    timestamp: event.date,
                    isRead: readStatus[event.id] || false
                }));

            const combined = [...generated, ...automated, ...events];

            // Sort by date (newest first)
            combined.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

            setNotifications(combined);
            setIsLoading(false);
        };

        fetchData();

        const handleStorageChange = (e: StorageEvent) => {
            if (e.key === 'workflow_employees' || e.key === 'workflow_stages' || e.key === STORAGE_KEY || e.key === 'manual_notifications') {
                fetchData();
            }
        };

        window.addEventListener('storage', handleStorageChange);
        window.addEventListener('notificationUpdate', fetchData);
        return () => {
            window.removeEventListener('storage', handleStorageChange);
            window.removeEventListener('notificationUpdate', fetchData);
        };
    }, []);

    const handleMarkAsRead = (id: string) => {
        setNotifications(prev => prev.map(n =>
            n.id === id ? { ...n, isRead: true } : n
        ));

        const readStatusStr = localStorage.getItem(STORAGE_KEY);
        const readStatus: Record<string, boolean> = readStatusStr ? JSON.parse(readStatusStr) : {};
        readStatus[id] = true;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(readStatus));

        // Dispatch events to update Navbar
        window.dispatchEvent(new CustomEvent('notificationUpdate'));
        window.dispatchEvent(new StorageEvent('storage', {
            key: STORAGE_KEY,
            newValue: JSON.stringify(readStatus),
            storageArea: localStorage
        }));
    };

    const handleMarkAllAsRead = () => {
        const readStatusStr = localStorage.getItem(STORAGE_KEY);
        const readStatus: Record<string, boolean> = readStatusStr ? JSON.parse(readStatusStr) : {};

        notifications.forEach(n => {
            readStatus[n.id] = true;
        });

        localStorage.setItem(STORAGE_KEY, JSON.stringify(readStatus));
        setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));

        // Dispatch events to update Navbar
        window.dispatchEvent(new CustomEvent('notificationUpdate'));
        window.dispatchEvent(new StorageEvent('storage', {
            key: STORAGE_KEY,
            newValue: JSON.stringify(readStatus),
            storageArea: localStorage
        }));
    };

    if (isLoading) return <div className={styles.loading}>Loading Notifications...</div>;

    const unreadCount = notifications.filter(n => !n.isRead).length;

    return (
        <div className={styles.container}>
            <header className={styles.pageHeader}>
                <div>
                    <h1 className={styles.pageTitle}>Notifications</h1>
                    <p className={styles.pageSubtitle}>Important updates & reminders</p>
                </div>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    {unreadCount > 0 && (
                        <button
                            onClick={handleMarkAllAsRead}
                            className={styles.markAllBtn}
                        >
                            Mark all as read
                        </button>
                    )}
                    {unreadCount > 0 && (
                        <div className={styles.unreadBadge}>{unreadCount} new</div>
                    )}
                </div>
            </header>

            <div className={styles.notificationsList}>
                {notifications.length === 0 ? (
                    <div className={styles.emptyState}>
                        <div className={styles.emptyIcon}>
                            <Bell size={40} />
                        </div>
                        <h3>No notifications</h3>
                        <p>You're all caught up</p>
                    </div>
                ) : (
                    notifications.map((notif) => (
                        <div
                            key={notif.id}
                            className={`${styles.notificationCard} ${!notif.isRead ? styles.unread : ''} ${notif.type === 'overdue_reminder' ? styles.overdue : ''}`}
                            onClick={() => !notif.isRead && handleMarkAsRead(notif.id)}
                        >
                            <div className={styles.cardContent}>
                                <div className={styles.cardTop}>
                                    <div className={styles.titleWrapper}>
                                        {notif.type === 'overdue_reminder' && <AlertCircle size={18} className={styles.alertIcon} />}
                                        <h3 className={styles.notificationTitle}>{notif.title}</h3>
                                    </div>
                                    {!notif.isRead && <div className={styles.unreadDot} />}
                                </div>

                                <p className={styles.notificationMessage}>{notif.message}</p>

                                <div className={styles.notificationMeta}>
                                    {notif.stage?.eventDate && (
                                        <div className={styles.metaItem}>
                                            <Calendar size={14} />
                                            <span>{notif.stage.eventDate}</span>
                                        </div>
                                    )}
                                    <div className={styles.metaItem}>
                                        <Check size={14} />
                                        <span>{new Date(notif.timestamp).toLocaleDateString()}</span>
                                    </div>
                                </div>
                            </div>

                            {notif.isRead && (
                                <div className={styles.readIndicator}>
                                    <Check size={16} />
                                </div>
                            )}
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}
