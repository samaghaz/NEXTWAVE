"use client";

import React, { useEffect, useState, useRef, use } from 'react';
import { DataService, EmployeeGroup, Employee, GroupDocument, ChatMessage, GroupEvent, EventRegistration, AppEvent } from '@/lib/data';
import { ArrowLeft, Users, FileText, Upload, Trash2, Download, Send, MessageSquare, Phone, Mail, MapPin, GraduationCap, CheckCircle, XCircle, Edit2, Save, X, Calendar, Plus, Image, Clock, MapPinIcon, MoreVertical, FileSpreadsheet, Pencil, GripVertical } from 'lucide-react';
import Link from 'next/link';
import * as XLSX from 'xlsx';
import { Button } from '@/components/Button/Button';
import { Input } from '@/components/Input/Input';
import styles from './group-detail.module.css';

const MAJORS = [
    'Computer Science',
    'Computer Engineering',
    'Electrical Engineering',
    'Mechanical Engineering',
    'Civil Engineering',
    'Communication Engineering',
    'Business Administration',
    'Finance',
    'Marketing',
    'Accounting',
    'Human Resources',
    'Information Technology',
    'Data Science',
    'Other'
];

interface PageProps {
    params: Promise<{ id: string }>;
}

export default function GroupDetailPage({ params }: PageProps) {
    const { id: groupId } = use(params);

    const [group, setGroup] = useState<EmployeeGroup | null>(null);
    const [members, setMembers] = useState<Employee[]>([]);
    const [allEmployees, setAllEmployees] = useState<Employee[]>([]);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [activeTab, setActiveTab] = useState<'members' | 'documents' | 'events' | 'chat'>('members');
    const [editingMember, setEditingMember] = useState<string | null>(null);
    const [editForm, setEditForm] = useState<Partial<Employee>>({});

    // Event states
    const [showEventForm, setShowEventForm] = useState(false);
    const [eventForm, setEventForm] = useState({ name: '', description: '', date: '', time: '', location: '' });
    const [selectedEvent, setSelectedEvent] = useState<GroupEvent | null>(null);
    const [calendarEvents, setCalendarEvents] = useState<AppEvent[]>([]);

    // Chat states
    const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
    const [editingMessageText, setEditingMessageText] = useState('');
    const [activeMessageMenu, setActiveMessageMenu] = useState<string | null>(null);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const excelInputRef = useRef<HTMLInputElement>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        loadData();
    }, [groupId]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const loadData = async () => {
        const [g, e, msgs, calEvents] = await Promise.all([
            DataService.getGroupById(groupId),
            DataService.getEmployees(),
            DataService.getChannelMessages(groupId),
            DataService.getGroupCalendarEvents(groupId)
        ]);

        if (g) {
            setGroup(g);
            const groupMembers = e.filter(emp => g.memberIds.includes(emp.id));
            setMembers(groupMembers);
        }
        setAllEmployees(e);
        setAllEmployees(e);
        setMessages(msgs);
        setCalendarEvents(calEvents);
    };

    const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !group) return;

        const reader = new FileReader();
        reader.onload = async (ev) => {
            try {
                const data = new Uint8Array(ev.target?.result as ArrayBuffer);
                const workbook = XLSX.read(data, { type: 'array' });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                const jsonData = XLSX.utils.sheet_to_json(worksheet) as any[];

                console.log('Importing excel data:', jsonData);

                const existingEmployees = await DataService.getEmployees();
                let employeesToSave = [...existingEmployees];
                const newMemberIds = new Set(group.memberIds);
                const initialMemberCount = newMemberIds.size;
                let newCount = 0;

                for (const row of jsonData) {
                    // Normalize keys to handle case sensitivity and whitespace
                    const rowLower = Object.keys(row).reduce((acc, key) => {
                        acc[key.trim().toLowerCase()] = row[key];
                        return acc;
                    }, {} as any);

                    const email = rowLower['email'] || rowLower['email address'];
                    if (!email) continue;

                    let emp = employeesToSave.find(e => e.email === email);

                    if (!emp) {
                        // Create new employee
                        emp = {
                            id: `emp-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
                            name: rowLower['name'] || 'Unknown',
                            email: email,
                            role: rowLower['role'] || 'Member',
                            startDate: new Date().toISOString().split('T')[0],
                            currentStageId: 'stage-1',
                            progress: [],
                            status: 'offline',
                            employmentType: 'Intern',
                            major: rowLower['major'] || '',
                            location: rowLower['location'] || '',
                            mobileNumber: rowLower['mobile'] || rowLower['mobile number'] || '',
                            remarks: rowLower['remarks'] || '',
                            profileColor: `hsl(${Math.floor(Math.random() * 360)}, 70%, 85%)`
                        };
                        employeesToSave.push(emp); // Add to local list for checking next rows
                        newCount++;
                    } else {
                        // Update existing employee details if provided
                        if (rowLower['major']) emp.major = rowLower['major'];
                        if (rowLower['location']) emp.location = rowLower['location'];
                        if (rowLower['mobile']) emp.mobileNumber = rowLower['mobile'];
                        if (rowLower['mobile number']) emp.mobileNumber = rowLower['mobile number'];
                        if (rowLower['remarks']) emp.remarks = rowLower['remarks'];
                    }

                    newMemberIds.add(emp.id);
                }

                // Save all employees (new and updated)
                await DataService.saveEmployees(employeesToSave);

                // Update group
                const updatedGroup = { ...group, memberIds: Array.from(newMemberIds) };
                await DataService.updateGroup(updatedGroup);

                await loadData();
                const membersAddedToGroup = newMemberIds.size - initialMemberCount;
                alert(`Import Successful!\n• Processed: ${jsonData.length} rows\n• New Profiles Created: ${newCount}\n• Members Added to Group: ${membersAddedToGroup}\n• Total Group Members: ${newMemberIds.size}`);
            } catch (error) {
                console.error("Import error:", error);
                alert("Failed to import Excel file. Please check the format.");
            }
        };
        reader.readAsArrayBuffer(file);
        if (excelInputRef.current) excelInputRef.current.value = '';
    };

    const handleEditMessage = (msg: ChatMessage) => {
        setEditingMessageId(msg.id);
        setEditingMessageText(msg.text);
        setActiveMessageMenu(null);
    };

    const handleSaveEditedMessage = async () => {
        if (editingMessageId && editingMessageText.trim()) {
            await DataService.editMessage(editingMessageId, editingMessageText.trim());
            setEditingMessageId(null);
            setEditingMessageText('');
            loadData();
        }
    };

    const handleDeleteMessage = async (msgId: string) => {
        if (confirm('Delete this message?')) {
            await DataService.deleteMessage(msgId);
            loadData();
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !group) return;

        const reader = new FileReader();
        reader.onload = async (ev) => {
            const doc: GroupDocument = {
                id: `doc-${Date.now()}`,
                name: file.name,
                url: ev.target?.result as string,
                type: file.type,
                size: formatFileSize(file.size),
                uploadedAt: new Date().toISOString(),
                uploadedBy: 'HR'
            };

            await DataService.addGroupDocument(groupId, doc);
            loadData();
        };
        reader.readAsDataURL(file);

        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleRemoveDocument = async (docId: string) => {
        if (confirm('Remove this document?')) {
            await DataService.removeGroupDocument(groupId, docId);
            loadData();
        }
    };

    const handleSendMessage = async () => {
        if (!newMessage.trim() || !group) return;

        const msg: ChatMessage = {
            id: `msg-${Date.now()}`,
            senderId: 'hr-1',
            receiverId: '',
            channelId: groupId,
            text: newMessage.trim(),
            timestamp: new Date().toISOString()
        };

        await DataService.sendMessage(msg);
        setNewMessage('');
        loadData();
    };

    const handleEditMember = (member: Employee) => {
        setEditingMember(member.id);
        setEditForm({
            name: member.name || '',
            email: member.email || '',
            major: member.major || '',
            location: member.location || '',
            mobileNumber: member.mobileNumber || '',
            attended: member.attended,
            remarks: member.remarks || ''
        });
    };

    const handleSaveMember = async (memberId: string) => {
        const member = members.find(m => m.id === memberId);
        if (!member) return;

        const updatedMember = { ...member, ...editForm };
        await DataService.updateEmployee(memberId, updatedMember);
        await loadData();
        setEditingMember(null);
    };

    const formatFileSize = (bytes: number): string => {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
    };

    const getInitials = (name: string) => {
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    // Generate same pastel colors as the groups list page
    const getAvatarColor = (index: number) => {
        return {
            background: `hsl(${index * 60 + 200}, 70%, 85%)`,
            color: `hsl(${index * 60 + 200}, 80%, 30%)`
        };
    };

    const handleCreateEvent = async () => {
        if (!eventForm.name || !eventForm.date) return;

        const event: GroupEvent = {
            id: `event-${Date.now()}`,
            name: eventForm.name,
            description: eventForm.description,
            date: eventForm.date,
            time: eventForm.time,
            location: eventForm.location,
            createdAt: new Date().toISOString(),
            registrations: []
        };

        await DataService.addGroupEvent(groupId, event);
        setEventForm({ name: '', description: '', date: '', time: '', location: '' });
        setShowEventForm(false);
        loadData();
    };

    const handleMarkAttendance = async (eventId: string, memberId: string, attended: boolean, remarks?: string) => {
        const registration: EventRegistration = {
            memberId,
            registeredAt: new Date().toISOString(),
            attended,
            remarks
        };
        await DataService.registerForEvent(groupId, eventId, registration);
        loadData();
    };

    const handleDeleteEvent = async (eventId: string) => {
        if (confirm('Delete this event?')) {
            await DataService.deleteGroupEvent(groupId, eventId);
            setSelectedEvent(null);
            loadData();
        }
    };

    if (!group) {
        return (
            <div className={styles.container}>
                <div className={styles.loading}>Loading group...</div>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            {/* Header */}
            <div className={styles.header}>
                <Link href="/hr/groups" className={styles.backLink}>
                    <ArrowLeft size={20} />
                    Back to Groups
                </Link>

                <div className={styles.groupInfo}>
                    <div className={styles.groupIcon} style={{ background: 'hsl(200, 70%, 85%)', color: 'hsl(200, 80%, 30%)' }}>
                        <Users size={28} />
                    </div>
                    <div>
                        <h1 className={styles.title}>{group.name}</h1>
                        <p className={styles.subtitle}>
                            {members.length} member{members.length !== 1 ? 's' : ''} • Created {group.createdAt ? new Date(group.createdAt).toLocaleDateString() : 'N/A'}
                        </p>
                    </div>
                </div>
            </div>

            {/* Tabs */}
            <div className={styles.tabs}>
                <button
                    className={`${styles.tab} ${activeTab === 'members' ? styles.active : ''}`}
                    onClick={() => setActiveTab('members')}
                >
                    <Users size={18} />
                    Members ({members.length})
                </button>
                <button
                    className={`${styles.tab} ${activeTab === 'events' ? styles.active : ''}`}
                    onClick={() => { setActiveTab('events'); setSelectedEvent(null); }}
                >
                    <Calendar size={18} />
                    Events ({(group.events?.length || 0) + calendarEvents.length})
                </button>
                <button
                    className={`${styles.tab} ${activeTab === 'documents' ? styles.active : ''}`}
                    onClick={() => setActiveTab('documents')}
                >
                    <FileText size={18} />
                    Documents ({group.documents?.length || 0})
                </button>
                <button
                    className={`${styles.tab} ${activeTab === 'chat' ? styles.active : ''}`}
                    onClick={() => setActiveTab('chat')}
                >
                    <MessageSquare size={18} />
                    Group Chat
                </button>
            </div>

            {/* Members Tab */}
            {activeTab === 'members' && (
                <div className={styles.membersSection}>
                    <div className={styles.sectionActions} style={{ display: 'flex', justifyContent: 'flex-end', padding: '0 0 1rem 0' }}>
                        <input
                            type="file"
                            ref={excelInputRef}
                            onChange={handleExcelUpload}
                            accept=".xlsx,.xls,.bmpr,.csv"
                            style={{ display: 'none' }}
                        />
                        <Button onClick={() => excelInputRef.current?.click()}>
                            <FileSpreadsheet size={16} />
                            Import Excel
                        </Button>
                    </div>
                    {members.length === 0 ? (
                        <div className={styles.emptyState}>
                            <Users size={48} />
                            <h3>No members yet</h3>
                            <p>Add members to this group from the Groups page</p>
                        </div>
                    ) : (
                        <div className={styles.membersTable}>
                            <div className={styles.tableHeader}>
                                <div className={styles.colName}>Name</div>
                                <div className={styles.colMajor}>Major</div>
                                <div className={styles.colLocation}>Location or Unit</div>
                                <div className={styles.colPhone}>Mobile</div>
                                <div className={styles.colEmail}>Email</div>
                                <div className={styles.colAttended}>Attended</div>
                                <div className={styles.colRemarks}>Remarks</div>
                                <div className={styles.colActions}>Actions</div>
                            </div>

                            {members.map((member, index) => (
                                <div key={member.id} className={styles.tableRow}>
                                    {editingMember === member.id ? (
                                        <>
                                            <div className={styles.colName}>
                                                <div className={styles.memberAvatar} style={getAvatarColor(index)}>
                                                    {getInitials(member.name)}
                                                </div>
                                                <input
                                                    type="text"
                                                    value={editForm.name || ''}
                                                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                                                    className={styles.inlineInput}
                                                    style={{ width: '120px' }}
                                                />
                                            </div>
                                            <div className={styles.colMajor}>
                                                <select
                                                    value={editForm.major || ''}
                                                    onChange={(e) => setEditForm({ ...editForm, major: e.target.value })}
                                                    className={styles.inlineSelect}
                                                >
                                                    <option value="">Select Major</option>
                                                    {MAJORS.map(m => (
                                                        <option key={m} value={m}>{m}</option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div className={styles.colLocation}>
                                                <input
                                                    type="text"
                                                    value={editForm.location || ''}
                                                    onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                                                    placeholder="Enter unit"
                                                    className={styles.inlineInput}
                                                />
                                            </div>
                                            <div className={styles.colPhone}>
                                                <input
                                                    type="text"
                                                    value={editForm.mobileNumber || ''}
                                                    onChange={(e) => setEditForm({ ...editForm, mobileNumber: e.target.value })}
                                                    placeholder="Mobile number"
                                                    className={styles.inlineInput}
                                                />
                                            </div>
                                            <div className={styles.colEmail}>
                                                <input
                                                    type="email"
                                                    value={editForm.email || ''}
                                                    onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                                                    className={styles.inlineInput}
                                                />
                                            </div>
                                            <div className={styles.colAttended}>
                                                <select
                                                    value={editForm.attended === true ? 'yes' : editForm.attended === false ? 'no' : ''}
                                                    onChange={(e) => setEditForm({ ...editForm, attended: e.target.value === 'yes' ? true : e.target.value === 'no' ? false : undefined })}
                                                    className={styles.inlineSelect}
                                                >
                                                    <option value="">-</option>
                                                    <option value="yes">Yes</option>
                                                    <option value="no">No</option>
                                                </select>
                                            </div>
                                            <div className={styles.colRemarks}>
                                                <input
                                                    type="text"
                                                    value={editForm.remarks || ''}
                                                    onChange={(e) => setEditForm({ ...editForm, remarks: e.target.value })}
                                                    placeholder="Remarks"
                                                    className={styles.inlineInput}
                                                />
                                            </div>
                                            <div className={styles.colActions}>
                                                <button onClick={() => handleSaveMember(member.id)} className={styles.saveBtn}>
                                                    <Save size={16} />
                                                </button>
                                                <button onClick={() => setEditingMember(null)} className={styles.cancelBtn}>
                                                    <X size={16} />
                                                </button>
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <div className={styles.colName}>
                                                <div className={styles.memberAvatar} style={getAvatarColor(index)}>
                                                    {getInitials(member.name)}
                                                </div>
                                                <span>{member.name}</span>
                                            </div>
                                            <div className={styles.colMajor}>
                                                {member.major || <span className={styles.empty}>-</span>}
                                            </div>
                                            <div className={styles.colLocation}>
                                                {member.location || <span className={styles.empty}>-</span>}
                                            </div>
                                            <div className={styles.colPhone}>
                                                {member.mobileNumber ? (
                                                    <a href={`tel:${member.mobileNumber}`} className={styles.phoneLink}>
                                                        {member.mobileNumber}
                                                    </a>
                                                ) : <span className={styles.empty}>-</span>}
                                            </div>
                                            <div className={styles.colEmail}>
                                                <a href={`mailto:${member.email}`} className={styles.emailLink}>
                                                    {member.email}
                                                </a>
                                            </div>
                                            <div className={styles.colAttended}>
                                                {member.attended === true ? (
                                                    <span className={styles.attendedYes}><CheckCircle size={16} /> Yes</span>
                                                ) : member.attended === false ? (
                                                    <span className={styles.attendedNo}><XCircle size={16} /> No</span>
                                                ) : <span className={styles.empty}>-</span>}
                                            </div>
                                            <div className={styles.colRemarks}>
                                                {member.remarks || <span className={styles.empty}>-</span>}
                                            </div>
                                            <div className={styles.colActions}>
                                                <button onClick={() => handleEditMember(member)} className={styles.editBtn}>
                                                    <Edit2 size={16} />
                                                </button>
                                            </div>
                                        </>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Events Tab */}
            {activeTab === 'events' && (
                <div className={styles.eventsSection}>
                    <div className={styles.sectionHeader} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                        <h2>Group Events</h2>
                        <Button onClick={() => setShowEventForm(true)}>
                            <Plus size={16} />
                            Create Event
                        </Button>
                    </div>

                    {showEventForm && (
                        <div className={styles.eventForm}>
                            <div className={styles.formGrid}>
                                <Input
                                    label="Event Name"
                                    value={eventForm.name}
                                    onChange={(e) => setEventForm({ ...eventForm, name: e.target.value })}
                                />
                                <Input
                                    label="Date"
                                    type="date"
                                    value={eventForm.date}
                                    onChange={(e) => setEventForm({ ...eventForm, date: e.target.value })}
                                />
                                <Input
                                    label="Time"
                                    type="time"
                                    value={eventForm.time}
                                    onChange={(e) => setEventForm({ ...eventForm, time: e.target.value })}
                                />
                                <Input
                                    label="Location"
                                    value={eventForm.location}
                                    onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
                                />
                                <div className={styles.fullWidth}>
                                    <Input
                                        label="Description"
                                        value={eventForm.description}
                                        onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                                        placeholder="Event details..."
                                    />
                                </div>
                            </div>
                            <div className={styles.formActions}>
                                <Button onClick={() => setShowEventForm(false)} variant="secondary">Cancel</Button>
                                <Button onClick={handleCreateEvent}>Create Event</Button>
                            </div>
                        </div>
                    )}

                    <div className={styles.eventsList}>
                        {/* Calendar Events (from HR Calendar) */}
                        {calendarEvents.map(event => (
                            <div key={event.id} className={styles.eventCard}>
                                <div className={styles.eventDate}>
                                    <div className={styles.day}>{new Date(event.date).getDate()}</div>
                                    <div className={styles.month}>{new Date(event.date).toLocaleString('default', { month: 'short' })}</div>
                                </div>
                                <div className={styles.eventDetails}>
                                    <div className={styles.eventBadge}>Calendar Event</div>
                                    <h3>{event.title}</h3>
                                    <p>{event.description}</p>
                                    <div className={styles.eventMeta}>
                                        <span><Clock size={14} /> {event.time}</span>
                                        {event.location && <span><MapPinIcon size={14} /> {event.location}</span>}
                                    </div>
                                </div>
                            </div>
                        ))}

                        {/* Group Specific Events */}
                        {(!group.events || group.events.length === 0) && calendarEvents.length === 0 ? (
                            <div className={styles.emptyState}>
                                <Calendar size={48} />
                                <h3>No events scheduled</h3>
                                <p>Create events for this group</p>
                            </div>
                        ) : (
                            group.events?.map(event => (
                                <div key={event.id} className={styles.eventCard}>
                                    <div className={styles.eventDate}>
                                        <div className={styles.day}>{new Date(event.date).getDate()}</div>
                                        <div className={styles.month}>{new Date(event.date).toLocaleString('default', { month: 'short' })}</div>
                                    </div>
                                    <div className={styles.eventDetails}>
                                        <h3>{event.name}</h3>
                                        <p>{event.description}</p>
                                        <div className={styles.eventMeta}>
                                            <span><Clock size={14} /> {event.time}</span>
                                            {event.location && <span><MapPinIcon size={14} /> {event.location}</span>}
                                        </div>

                                        <div className={styles.registrations}>
                                            <h4>Attendance ({event.registrations.length})</h4>
                                            <div className={styles.attendeesList}>
                                                {members.map((m, i) => {
                                                    const reg = event.registrations.find(r => r.memberId === m.id);
                                                    return (
                                                        <div key={m.id} className={styles.attendeeRow}>
                                                            <div className={styles.attendeeInfo}>
                                                                <div className={styles.miniAvatar} style={getAvatarColor(i)}>
                                                                    {getInitials(m.name)}
                                                                </div>
                                                                <span>{m.name}</span>
                                                            </div>
                                                            <div className={styles.attendeeStatus}>
                                                                {reg ? (
                                                                    <span className={styles.registered}>Registered</span>
                                                                ) : (
                                                                    <span className={styles.notRegistered}>Not Registered</span>
                                                                )}

                                                                <div className={styles.attendanceActions}>
                                                                    <button
                                                                        className={`${styles.checkBtn} ${reg?.attended ? styles.active : ''}`}
                                                                        onClick={() => handleMarkAttendance(event.id, m.id, true)}
                                                                        title="Mark Present"
                                                                    >
                                                                        <CheckCircle size={16} />
                                                                    </button>
                                                                    <button
                                                                        className={`${styles.checkBtn} ${reg?.attended === false ? styles.active : ''}`}
                                                                        onClick={() => handleMarkAttendance(event.id, m.id, false)}
                                                                        title="Mark Absent"
                                                                    >
                                                                        <XCircle size={16} />
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                    <button onClick={() => handleDeleteEvent(event.id)} className={styles.deleteEventBtn}>
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}

            {/* Documents Tab */}
            {activeTab === 'documents' && (
                <div className={styles.documentsSection}>
                    <div className={styles.uploadArea}>
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleFileUpload}
                            accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
                            style={{ display: 'none' }}
                        />
                        <Button onClick={() => fileInputRef.current?.click()}>
                            <Upload size={18} />
                            Upload Document
                        </Button>
                        <span className={styles.uploadHint}>PDF, Word, Excel, PowerPoint supported</span>
                    </div>

                    {(!group.documents || group.documents.length === 0) ? (
                        <div className={styles.emptyState}>
                            <FileText size={48} />
                            <h3>No documents shared</h3>
                            <p>Upload documents to share with group members</p>
                        </div>
                    ) : (
                        <div className={styles.documentsList}>
                            {group.documents.map(doc => (
                                <div key={doc.id} className={styles.documentCard}>
                                    <div className={styles.docIcon}>
                                        <FileText size={24} />
                                    </div>
                                    <div className={styles.docInfo}>
                                        <div className={styles.docName}>{doc.name}</div>
                                        <div className={styles.docMeta}>
                                            {doc.size} • Uploaded {new Date(doc.uploadedAt).toLocaleDateString()}
                                        </div>
                                    </div>
                                    <div className={styles.docActions}>
                                        <a href={doc.url} download={doc.name} className={styles.downloadBtn}>
                                            <Download size={18} />
                                        </a>
                                        <button onClick={() => handleRemoveDocument(doc.id)} className={styles.deleteBtn}>
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Chat Tab */}
            {activeTab === 'chat' && (
                <div className={styles.chatSection}>
                    <div className={styles.messagesContainer}>
                        {messages.length === 0 ? (
                            <div className={styles.emptyChat}>
                                <MessageSquare size={48} />
                                <h3>No messages yet</h3>
                                <p>Start a conversation with the group</p>
                            </div>
                        ) : (
                            messages.map(msg => {
                                const sender = msg.senderId.startsWith('hr') ? { name: 'HR Admin' } : allEmployees.find(e => e.id === msg.senderId);
                                const isHR = msg.senderId.startsWith('hr');
                                const isMyMessage = isHR; // In HR dashboard, HR messages are "mine"

                                return (
                                    <div key={msg.id} className={`${styles.message} ${isHR ? styles.sent : styles.received}`}>
                                        <div className={styles.messageBubble}>
                                            {!isHR && <div className={styles.senderName}>{sender?.name || 'Unknown'}</div>}

                                            {editingMessageId === msg.id ? (
                                                <div className={styles.editMessageInput}>
                                                    <input
                                                        value={editingMessageText}
                                                        onChange={(e) => setEditingMessageText(e.target.value)}
                                                        className={styles.inlineChatInput}
                                                        autoFocus
                                                    />
                                                    <div className={styles.editActions}>
                                                        <button onClick={handleSaveEditedMessage} className={styles.saveEditBtn}><CheckCircle size={14} /></button>
                                                        <button onClick={() => setEditingMessageId(null)} className={styles.cancelEditBtn}><XCircle size={14} /></button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className={styles.messageText}>
                                                    {msg.text}
                                                    {msg.isEdited && <span className={styles.editedLabel}>(edited)</span>}
                                                </div>
                                            )}

                                            <div className={styles.messageFooter}>
                                                <div className={styles.messageTime}>
                                                    {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                </div>

                                                {isMyMessage && !editingMessageId && (
                                                    <div className={styles.messageMenu}>
                                                        <button
                                                            className={styles.menuTrigger}
                                                            onClick={(e) => { e.stopPropagation(); setActiveMessageMenu(activeMessageMenu === msg.id ? null : msg.id); }}
                                                        >
                                                            <MoreVertical size={14} />
                                                        </button>

                                                        {activeMessageMenu === msg.id && (
                                                            <div className={styles.menuDropdown}>
                                                                <button onClick={() => handleEditMessage(msg)} className={styles.menuItem}>
                                                                    <Pencil size={12} /> Edit
                                                                </button>
                                                                <button onClick={() => handleDeleteMessage(msg.id)} className={styles.menuItem}>
                                                                    <Trash2 size={12} /> Delete
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    <div className={styles.messageInputArea}>
                        <input
                            type="text"
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            placeholder="Type a message to the group..."
                            className={styles.messageInput}
                            disabled={!!editingMessageId}
                            onKeyDown={(e) => e.key === 'Enter' && !editingMessageId && handleSendMessage()}
                        />
                        <button onClick={handleSendMessage} className={styles.sendButton} disabled={!newMessage.trim()}>
                            <Send size={20} />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
