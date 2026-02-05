"use client";

import React, { useEffect, useState } from 'react';
import { Calendar as CalendarIcon, Clock, MapPin, Info } from 'lucide-react';
import { DataService, AppEvent } from '@/lib/data';
import styles from './calendar.module.css';

export default function EmployeeCalendarPage() {
    const [events, setEvents] = useState<AppEvent[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            const userId = localStorage.getItem('current_user_id') || 'emp-1';
            const [allEvents, groups] = await Promise.all([
                DataService.getEvents(),
                DataService.getEmployeeGroups(userId)
            ]);

            const groupIds = groups.map((g: any) => g.id);

            // Filter events for this employee
            const myEvents = allEvents.filter((event: AppEvent) => {
                if (event.type === 'all') return true;
                if (event.type === 'group' && groupIds.includes(event.targetId || '')) return true;
                if (event.type === 'individual' && event.targetId === userId) return true;
                return false;
            });

            setEvents(myEvents.sort((a: AppEvent, b: AppEvent) => new Date(a.date).getTime() - new Date(b.date).getTime()));
            setIsLoading(false);

            // Run overdue task check
            DataService.checkOverdueTasks();
        };
        fetchData();
    }, []);

    if (isLoading) return <div className={styles.loading}>Loading Calendar...</div>;

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <div>
                    <h1 className={styles.title}>My Calendar</h1>
                    <p className={styles.subtitle}>Scheduled events and important meetings</p>
                </div>
            </header>

            <div className={styles.eventGrid}>
                {events.length === 0 ? (
                    <div className={styles.emptyState}>
                        <CalendarIcon size={48} />
                        <p>No upcoming events scheduled for you</p>
                    </div>
                ) : (
                    events.map(event => (
                        <div key={event.id} className={styles.eventCard}>
                            <h3 className={styles.eventTitle}>{event.title}</h3>
                            <p className={styles.eventDesc}>{event.description}</p>

                            <div className={styles.eventMeta}>
                                <div className={styles.metaItem}>
                                    <CalendarIcon size={14} />
                                    <span>{new Date(event.date).toLocaleDateString()}</span>
                                </div>
                                <div className={styles.metaItem}>
                                    <Clock size={14} />
                                    <span>{event.time}</span>
                                </div>
                                {event.location && (
                                    <div className={styles.metaItem}>
                                        <MapPin size={14} />
                                        <span>{event.location}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))
                )}
            </div>

            <div className={styles.infoBox} style={{ marginTop: '2rem', padding: '1.5rem', background: 'hsl(var(--primary) / 0.05)', borderRadius: '16px', border: '1px solid hsl(var(--primary) / 0.1)', display: 'flex', gap: '1rem', alignItems: 'center' }}>
                <div style={{ color: 'hsl(var(--primary))' }}><Info size={24} /></div>
                <p style={{ fontSize: '0.9rem', color: 'hsl(var(--foreground) / 0.8)', margin: 0 }}>
                    These events are scheduled by HR. For your specific onboarding tasks, please check the <strong>My Onboarding</strong> page.
                </p>
            </div>
        </div>
    );
}
