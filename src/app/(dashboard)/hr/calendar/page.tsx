"use client";

import React, { useEffect, useState } from 'react';
import { Calendar as CalendarIcon, Clock, MapPin, Users, User, Trash2, Plus, X } from 'lucide-react';
import { DataService, AppEvent, Employee, EmployeeGroup } from '@/lib/data';
import styles from './calendar.module.css';

export default function HRCalendarPage() {
    const [events, setEvents] = useState<AppEvent[]>([]);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [groups, setGroups] = useState<EmployeeGroup[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showAddModal, setShowAddModal] = useState(false);

    // Form states
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [date, setDate] = useState('');
    const [time, setTime] = useState('');
    const [location, setLocation] = useState('');
    const [targetType, setTargetType] = useState<'all' | 'group' | 'individual'>('all');
    const [targetId, setTargetId] = useState('');

    useEffect(() => {
        const fetchData = async () => {
            const [eventsData, empData, groupsData] = await Promise.all([
                DataService.getEvents(),
                DataService.getEmployees(),
                DataService.getGroups()
            ]);
            setEvents(eventsData.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()));
            setEmployees(empData);
            setGroups(groupsData);
            setIsLoading(false);

            // Check for overdue tasks in background
            DataService.checkOverdueTasks();
        };
        fetchData();
    }, []);

    const handleAddEvent = async (e: React.FormEvent) => {
        e.preventDefault();
        const newEvent: AppEvent = {
            id: `event-${Date.now()}`,
            title,
            description,
            date,
            time,
            location,
            type: targetType,
            targetId: targetType === 'all' ? undefined : targetId,
            createdBy: 'admin',
            createdAt: new Date().toISOString()
        };

        await DataService.addEvent(newEvent);
        setEvents(prev => [...prev, newEvent].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()));
        setShowAddModal(false);
        resetForm();
    };

    const handleDeleteEvent = async (id: string) => {
        if (!confirm('Are you sure you want to delete this event?')) return;
        await DataService.deleteEvent(id);
        setEvents(prev => prev.filter(e => e.id !== id));
    };

    const resetForm = () => {
        setTitle('');
        setDescription('');
        setDate('');
        setTime('');
        setLocation('');
        setTargetType('all');
        setTargetId('');
    };

    if (isLoading) return <div className={styles.loading}>Loading Calendar...</div>;

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <div>
                    <h1 className={styles.title}>Calendar & Events</h1>
                    <p className={styles.subtitle}>Scheduled events for all employees</p>
                </div>
                <button className={styles.addBtn} onClick={() => setShowAddModal(true)}>
                    <Plus size={18} />
                    New Event
                </button>
            </header>

            <div className={styles.eventGrid}>
                {events.length === 0 ? (
                    <div className={styles.emptyState}>
                        <CalendarIcon size={48} />
                        <p>No upcoming events scheduled</p>
                    </div>
                ) : (
                    events.map(event => (
                        <div key={event.id} className={styles.eventCard}>
                            <div className={styles.eventHeader}>
                                <div className={styles.eventInfo}>
                                    <h3 className={styles.eventTitle}>{event.title}</h3>
                                    <span className={styles.targetBadge}>
                                        {event.type === 'all' && <><Users size={12} /> All</>}
                                        {event.type === 'group' && <><Users size={12} /> Group</>}
                                        {event.type === 'individual' && <><User size={12} /> Individual</>}
                                    </span>
                                </div>
                                <button className={styles.deleteBtn} onClick={() => handleDeleteEvent(event.id)}>
                                    <Trash2 size={16} />
                                </button>
                            </div>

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

            {/* Modal */}
            {showAddModal && (
                <div className={styles.modalOverlay}>
                    <div className={styles.modal}>
                        <div className={styles.modalHeader}>
                            <h2>Create New Event</h2>
                            <button onClick={() => setShowAddModal(false)}><X size={20} /></button>
                        </div>
                        <form onSubmit={handleAddEvent} className={styles.form}>
                            <div className={styles.inputGroup}>
                                <label>Event Title</label>
                                <input required value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Town Hall Meeting" />
                            </div>
                            <div className={styles.inputGroup}>
                                <label>Description</label>
                                <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="What is this event about?" />
                            </div>
                            <div className={styles.row}>
                                <div className={styles.inputGroup}>
                                    <label>Date</label>
                                    <input required type="date" value={date} onChange={e => setDate(e.target.value)} />
                                </div>
                                <div className={styles.inputGroup}>
                                    <label>Time</label>
                                    <input required type="time" value={time} onChange={e => setTime(e.target.value)} />
                                </div>
                            </div>
                            <div className={styles.inputGroup}>
                                <label>Location</label>
                                <input value={location} onChange={e => setLocation(e.target.value)} placeholder="Room A, Zoom Link, etc." />
                            </div>
                            <div className={styles.inputGroup}>
                                <label>Target Audience</label>
                                <select value={targetType} onChange={e => { setTargetType(e.target.value as any); setTargetId(''); }}>
                                    <option value="all">All Employees</option>
                                    <option value="group">Specific Group</option>
                                    <option value="individual">Specific Employee</option>
                                </select>
                            </div>

                            {targetType === 'group' && (
                                <div className={styles.inputGroup}>
                                    <label>Select Group</label>
                                    <select required value={targetId} onChange={e => setTargetId(e.target.value)}>
                                        <option value="">Select a group...</option>
                                        {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                                    </select>
                                </div>
                            )}

                            {targetType === 'individual' && (
                                <div className={styles.inputGroup}>
                                    <label>Select Employee</label>
                                    <select required value={targetId} onChange={e => setTargetId(e.target.value)}>
                                        <option value="">Select an employee...</option>
                                        {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.name}</option>)}
                                    </select>
                                </div>
                            )}

                            <div className={styles.formActions}>
                                <button type="button" className={styles.cancelBtn} onClick={() => setShowAddModal(false)}>Cancel</button>
                                <button type="submit" className={styles.submitBtn}>Create Event</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
