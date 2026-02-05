
export type StageStatus = 'PENDING' | 'COMPLETED';

export interface WorkflowStage {
    id: string;
    title: string;
    description: string;
    requiresUpload?: boolean;
    location?: string;
    floor?: string;
    contactName?: string;
    contactNumbers?: string[];
    contactEmail?: string;
    eventDate?: string;
    eventTime?: string;
    additionalDetails?: string;
    imageUrl?: string;
    externalVideoUrl?: string; // YouTube/Vimeo/Direct link
    steps?: string[]; // Added checklist steps
    isHidden?: boolean;
    notificationEmails?: string[];
    groupId?: string; // Optional group assignment
    documents?: StageDocument[];
}

export interface StageDocument {
    id: string; // Unique ID for key/deletion
    name: string;
    url: string;
    type: 'pdf' | 'ppt' | 'doc' | 'xls' | 'image' | 'other';
    size?: string;
}


export interface EmployeeProgress {
    stageId: string;
    status: StageStatus;
    completedAt?: string;
    uploadedDocument?: {
        name: string;
        url: string;
    };
    completedSteps?: string[]; // IDs or Indices of completed steps
}

export interface Notification {
    id: string;
    employeeId: string;
    stageId: string;
    title: string;
    message: string;
    date: string;
    isRead: boolean;
}

export type UserStatus = 'online' | 'busy' | 'offline';

export interface PersonalInfo {
    firstName: string;
    secondName: string;
    thirdName: string;
    birthday: string;
    nationality: string;
    phoneNumber: string;
    email: string; // duplicate of top level but useful for grouping
}

export interface Employee {
    id: string;
    name: string;
    role: string;
    email: string;
    startDate: string;
    progress: EmployeeProgress[];
    currentStageId: string;
    personalInfo?: PersonalInfo;
    notified?: boolean;
    employeeNumber?: string; // Staff Number - works for employees, trainees, interns
    employmentType?: 'Full-time' | 'Part-time' | 'Contract' | 'Intern' | 'Trainee';
    status?: UserStatus;
    profileColor?: string;
    // Intern/Student specific fields
    major?: string; // e.g., "Computer Science", "Business Administration"
    location?: string; // Business Unit or Division
    mobileNumber?: string;
    attended?: boolean; // Whether they attended the program
    remarks?: string; // Additional notes
}

export interface GroupDocument {
    id: string;
    name: string;
    url: string;
    type: string;
    size: string;
    uploadedAt: string;
    uploadedBy: string;
}

export interface EmployeeGroup {
    id: string;
    name: string;
    description?: string;
    memberIds: string[];
    documents?: GroupDocument[];
    createdAt?: string;
    events?: GroupEvent[];
}

export interface GroupEvent {
    id: string;
    name: string;
    description?: string;
    date: string;
    time?: string;
    location?: string;
    createdAt: string;
    registrations: EventRegistration[];
}

export interface EventRegistration {
    memberId: string;
    registeredAt: string;
    attended?: boolean;
    remarks?: string;
    evidencePhotos?: string[]; // Base64 encoded photos
}

export interface ChatAttachment {
    name: string;
    url: string;
    type: string;
}

export interface ChatReaction {
    emoji: string;
    userIds: string[];
}

export interface ProgramDocument {
    id: string;
    name: string;
    url: string; // Blob URL
    description?: string;
    uploadedBy: string; // 'HR' or 'EMP-ID'
    uploadedAt: string;
    type: 'pdf'; // Strictly PDF as requested
    size: string;
    targetDepartment?: string; // 'All', 'Engineering', 'Marketing', etc.
    trackInfoId?: string; // To link to a specific Track Card
}

export interface ChatChannel {
    id: string;
    name: string;
    description?: string;
    memberIds: string[];
    type: 'group' | 'announcement';
}

export interface ChatMessage {
    id: string;
    senderId: string;
    receiverId: string;
    channelId?: string;
    text: string;
    timestamp: string;
    attachments?: ChatAttachment[];
    audioUrl?: string;
    isEdited?: boolean;
    editedAt?: string;
    isDeleted?: boolean;
    isRead?: boolean;
    readAt?: string; // Timestamp when the message was read
    isPinned?: boolean;
    reactions?: ChatReaction[];
}

// Default Workflow
export const WORKFLOW_STAGES: WorkflowStage[] = [
    {
        id: 'stage-1',
        title: 'Pre-boarding',
        description: 'Prepare for your first day.',
        location: 'HR Office - 3rd Floor',
        contactNumbers: ['+1-555-0100'],
        eventDate: '2024-02-01',
        eventTime: '09:00 AM',
        steps: [
            'Create company email',
            'Send welcome email',
            'Share first-day agenda'
        ]
    },
    {
        id: 'stage-2',
        title: 'Personal Information',
        description: 'Complete your HR profile.',
        location: 'HR Department',
        requiresUpload: true,
        contactNumbers: ['+1-555-0101', '+1-555-0102'],
        documents: [
            {
                id: 'doc-1',
                name: 'Employee_Handbook_2024.pdf',
                url: '/sample.pdf', // Using a dummy path, in real app this would be a real URL
                type: 'pdf',
                size: '2.4 MB'
            },
            {
                id: 'doc-2',
                name: 'NDA_Agreement_Form.pdf',
                url: '/sample.pdf',
                type: 'pdf',
                size: '1.1 MB'
            }
        ],
        steps: [
            'Fill personal information',
            'Upload ID / Documents',
            'Emergency contact'
        ]
    },
    {
        id: 'stage-3',
        title: 'IT Setup',
        description: 'Get your tools ready.',
        contactNumbers: ['+1-555-0103'],
        steps: [
            'Laptop request',
            'System access',
            'Tools accounts (Email, Slack, etc.)'
        ]
    },
    {
        id: 'stage-4',
        title: 'Company Orientation',
        description: 'Understand our culture and policies.',
        location: 'Conference Room A - 1st Floor',
        requiresUpload: true,
        eventDate: '2024-02-05',
        eventTime: '10:00 AM',
        contactNumbers: ['+1-555-0104'],
        steps: [
            'Company policies',
            'Code of conduct',
            'HR orientation session'
        ]
    },
    {
        id: 'stage-5',
        title: 'Team & Manager',
        description: 'Meet the people you will work with.',
        location: 'Team Area - 2nd Floor',
        contactNumbers: ['+1-555-0105'],
        steps: [
            'Meet team',
            'Meet manager',
            'Role overview'
        ]
    },
    {
        id: 'stage-6',
        title: 'First Tasks',
        description: 'Start your journey.',
        additionalDetails: 'Your manager will assign your first task during the meeting',
        steps: [
            'Assign first task',
            'Training material',
            '1-week check-in'
        ]
    }
];

// Mock Employees - Updated with valid stage IDs
export const EMPLOYEES: Employee[] = [
    {
        id: 'emp-1',
        name: 'John Doe',
        role: 'Software Engineer',
        email: 'john@example.com',
        startDate: '2024-02-01',
        currentStageId: 'stage-3', // IT Setup
        progress: [
            { stageId: 'stage-1', status: 'COMPLETED', completedAt: '2024-01-15' },
            { stageId: 'stage-2', status: 'COMPLETED', completedAt: '2024-01-20' },
            { stageId: 'stage-3', status: 'PENDING' }
        ],
        status: 'online',
        profileColor: '#6366f1',
        employmentType: 'Full-time'
    },
    {
        id: 'emp-2',
        name: 'Jane Smith',
        role: 'Product Designer',
        email: 'jane@example.com',
        startDate: '2024-02-15',
        currentStageId: 'stage-1', // Pre-boarding
        progress: [
            { stageId: 'stage-1', status: 'PENDING' }
        ],
        status: 'offline',
        profileColor: '#ec4899',
        employmentType: 'Full-time'
    },
    {
        id: 'emp-3',
        name: 'Sama M. Ghazal',
        role: 'Software Engineering Intern',
        email: 'sama@example.com',
        startDate: '2024-03-01',
        currentStageId: 'stage-1',
        progress: [],
        status: 'online',
        profileColor: '#10b981',
        employmentType: 'Intern'
    }
];

export const NOTIFICATIONS: Notification[] = [
    {
        id: 'notif-1',
        employeeId: 'emp-1',
        stageId: 'stage-2',
        title: 'ID Document Required',
        message: 'Please ensure your ID scan is in PDF format.',
        date: '2024-02-01T10:00:00Z',
        isRead: false
    },
    {
        id: 'notif-2',
        employeeId: 'emp-1',
        stageId: 'stage-1',
        title: 'Welcome Aboard!',
        message: 'We are excited to have you join the team.',
        date: '2024-01-15T09:00:00Z',
        isRead: true
    }
];

import { getFromDB, saveToDB } from './storage';
export { getFromDB, saveToDB };

export interface AppEvent {
    id: string;
    title: string;
    description: string;
    date: string;
    time: string;
    location?: string;
    type: 'all' | 'group' | 'individual';
    targetId?: string; // groupId or employeeId if not 'all'
    createdBy: string;
    createdAt: string;
}

// Initial data keys
const EMPLOYEES_KEY = 'workflow_employees';
const STAGES_KEY = 'workflow_stages';
const GROUPS_KEY = 'workflow_groups';
const EVENTS_KEY = 'app_events';
const REMINDERS_KEY = 'overdue_reminders_sent';
const MESSAGES_KEY = 'chat_messages';
const CHANNELS_KEY = 'chat_channels';
const NEXT_WAVE_DOCS_KEY = 'next_wave_documents';
const HR_ACCOUNTS_KEY = 'hr_accounts';

// HR Account interface
export interface HRAccount {
    id: string;
    username: string;
    password: string;
    name: string;
    email?: string;
    createdAt: string;
}

export const GROUPS: EmployeeGroup[] = [
    {
        id: 'group-1',
        name: 'Engineering Team',
        description: 'All software engineers',
        memberIds: []
    }
];

// Helpers to get/set data (Async now)
const getPersistedEmployees = async (): Promise<Employee[]> => {
    if (typeof window === 'undefined') return EMPLOYEES;

    let data = await getFromDB<Employee[]>(EMPLOYEES_KEY);
    if (!data) {
        await saveToDB(EMPLOYEES_KEY, EMPLOYEES);
        return EMPLOYEES;
    }
    return data;
};

const getPersistedStages = async (): Promise<WorkflowStage[]> => {
    if (typeof window === 'undefined') return WORKFLOW_STAGES;

    let data = await getFromDB<WorkflowStage[]>(STAGES_KEY);
    if (!data) {
        await saveToDB(STAGES_KEY, WORKFLOW_STAGES);
        return WORKFLOW_STAGES;
    }

    // Merge defaults to ensure new properties like requiresUpload are applied to existing data
    const mergedData = data.map(stage => {
        const defaultStage = WORKFLOW_STAGES.find(s => s.id === stage.id);
        if (defaultStage) {
            return { ...stage, requiresUpload: defaultStage.requiresUpload };
        }
        return stage;
    });

    return mergedData;
};

const getPersistedGroups = async (): Promise<EmployeeGroup[]> => {
    if (typeof window === 'undefined') return GROUPS;

    let data = await getFromDB<EmployeeGroup[]>(GROUPS_KEY);
    if (!data) {
        await saveToDB(GROUPS_KEY, GROUPS);
        return GROUPS;
    }
    return data;
};

const savePersistedEmployees = async (employees: Employee[]): Promise<boolean> => {
    return saveToDB(EMPLOYEES_KEY, employees);
};

const savePersistedStages = async (stages: WorkflowStage[]): Promise<boolean> => {
    return saveToDB(STAGES_KEY, stages);
};

const savePersistedGroups = async (groups: EmployeeGroup[]): Promise<boolean> => {
    return saveToDB(GROUPS_KEY, groups);
};

export const DataService = {
    getEmployees: async () => {
        return getPersistedEmployees();
    },
    saveEmployees: async (employees: Employee[]) => {
        return savePersistedEmployees(employees);
    },
    updateEmployee: async (employeeId: string, updates: Partial<Employee>) => {
        const employees = await getPersistedEmployees();
        const index = employees.findIndex(e => e.id === employeeId);
        if (index >= 0) {
            employees[index] = { ...employees[index], ...updates };
            await savePersistedEmployees(employees);
            window.dispatchEvent(new CustomEvent('employee_updated', { detail: { employeeId } }));
            return true;
        }
        return false;
    },
    updateEmployeeStatus: async (employeeId: string, status: UserStatus) => {
        const employees = await getPersistedEmployees();
        const index = employees.findIndex(e => e.id === employeeId);
        if (index >= 0) {
            employees[index].status = status;
            await savePersistedEmployees(employees);
            window.dispatchEvent(new CustomEvent('statusUpdate', { detail: { employeeId, status } }));
            return true;
        }
        return false;
    },
    getWorkflowStages: async () => {
        return getPersistedStages();
    },
    saveWorkflowStages: async (stages: WorkflowStage[]) => {
        // With IndexedDB, we can handle much larger files, so basic error handling is enough
        return savePersistedStages(stages);
    },
    addWorkflowStage: async (stage: WorkflowStage) => {
        const stages = await getPersistedStages();
        const updated = [...stages, stage];
        return savePersistedStages(updated);
    },
    getEmployeeProgress: async (employeeId: string) => {
        const employees = await getPersistedEmployees();
        const emp = employees.find(e => e.id === employeeId);
        return emp || null;
    },
    getNotifications: async (employeeId: string) => {
        return NOTIFICATIONS.filter(n => n.employeeId === employeeId);
    },
    updateStageStatus: async (employeeId: string, stageId: string, status: StageStatus, uploadedDocument?: { name: string, url: string }) => {
        const employees = await getPersistedEmployees();
        const empIndex = employees.findIndex(e => e.id === employeeId);
        if (empIndex >= 0) {
            const updated = [...employees];
            const progress = [...updated[empIndex].progress];
            const stageIndex = progress.findIndex(p => p.stageId === stageId);

            const newProgressItem: EmployeeProgress = {
                stageId,
                status,
                completedAt: status === 'COMPLETED' ? new Date().toISOString() : undefined,
                uploadedDocument
            };

            if (stageIndex >= 0) {
                // Preserve existing document if not provided in update, but typically we overwrite on completion
                const existingDoc = progress[stageIndex].uploadedDocument;
                progress[stageIndex] = {
                    ...progress[stageIndex],
                    ...newProgressItem,
                    uploadedDocument: uploadedDocument || existingDoc
                };
            } else {
                progress.push(newProgressItem);
            }

            updated[empIndex] = { ...updated[empIndex], progress };

            // Also update currentStageId if status is COMPLETED
            if (status === 'COMPLETED') {
                const stages = await getPersistedStages();
                const currentIndex = stages.findIndex(s => s.id === stageId);
                const nextStage = stages[currentIndex + 1];
                updated[empIndex].currentStageId = nextStage ? nextStage.id : 'COMPLETED';
            }

            await savePersistedEmployees(updated);
        }
        console.log(`Updated ${employeeId} stage ${stageId} to ${status}`);
        return true;
    },

    updateStageSteps: async (employeeId: string, stageId: string, completedSteps: string[]) => {
        const employees = await getPersistedEmployees();
        const empIndex = employees.findIndex(e => e.id === employeeId);
        if (empIndex >= 0) {
            const updated = [...employees];
            const progress = [...updated[empIndex].progress];
            const stageIndex = progress.findIndex(p => p.stageId === stageId);

            if (stageIndex >= 0) {
                progress[stageIndex] = { ...progress[stageIndex], completedSteps };
            } else {
                progress.push({ stageId, status: 'PENDING', completedSteps });
            }

            updated[empIndex] = { ...updated[empIndex], progress };
            await savePersistedEmployees(updated);
            return true;
        }
        return false;
    },
    getGroups: async () => {
        return getPersistedGroups();
    },
    saveGroups: async (groups: EmployeeGroup[]) => {
        return savePersistedGroups(groups);
    },
    addGroup: async (group: EmployeeGroup) => {
        const groups = await getPersistedGroups();
        const updated = [...groups, group];
        return savePersistedGroups(updated);
    },
    updateGroup: async (group: EmployeeGroup) => {
        const groups = await getPersistedGroups();
        const index = groups.findIndex(g => g.id === group.id);
        if (index >= 0) {
            const updated = [...groups];
            updated[index] = group;
            return savePersistedGroups(updated);
        }
        return false;
    },
    deleteGroup: async (groupId: string) => {
        const groups = await getPersistedGroups();
        const updated = groups.filter(g => g.id !== groupId);
        return savePersistedGroups(updated);
    },
    getEmployeeGroups: async (employeeId: string) => {
        const groups = await getPersistedGroups();
        return groups.filter(g => g.memberIds.includes(employeeId));
    },

    addGroupDocument: async (groupId: string, doc: GroupDocument) => {
        const groups = await getPersistedGroups();
        const index = groups.findIndex(g => g.id === groupId);
        if (index >= 0) {
            const group = groups[index];
            const documents = group.documents || [];
            const updated = [...groups];
            updated[index] = { ...group, documents: [...documents, doc] };
            await savePersistedGroups(updated);
            window.dispatchEvent(new CustomEvent('group_updated', { detail: { groupId } }));
            return true;
        }
        return false;
    },

    removeGroupDocument: async (groupId: string, docId: string) => {
        const groups = await getPersistedGroups();
        const index = groups.findIndex(g => g.id === groupId);
        if (index >= 0) {
            const group = groups[index];
            const documents = (group.documents || []).filter(d => d.id !== docId);
            const updated = [...groups];
            updated[index] = { ...group, documents };
            await savePersistedGroups(updated);
            window.dispatchEvent(new CustomEvent('group_updated', { detail: { groupId } }));
            return true;
        }
        return false;
    },

    getGroupById: async (groupId: string): Promise<EmployeeGroup | null> => {
        const groups = await getPersistedGroups();
        return groups.find(g => g.id === groupId) || null;
    },

    // --- GROUP EVENT MANAGEMENT ---
    addGroupEvent: async (groupId: string, event: GroupEvent) => {
        const groups = await getPersistedGroups();
        const index = groups.findIndex(g => g.id === groupId);
        if (index >= 0) {
            const group = groups[index];
            const events = group.events || [];
            const updated = [...groups];
            updated[index] = { ...group, events: [...events, event] };
            await savePersistedGroups(updated);
            window.dispatchEvent(new CustomEvent('group_updated', { detail: { groupId } }));
            return true;
        }
        return false;
    },

    updateGroupEvent: async (groupId: string, eventId: string, updates: Partial<GroupEvent>) => {
        const groups = await getPersistedGroups();
        const index = groups.findIndex(g => g.id === groupId);
        if (index >= 0) {
            const group = groups[index];
            const events = group.events || [];
            const eventIndex = events.findIndex(e => e.id === eventId);
            if (eventIndex >= 0) {
                events[eventIndex] = { ...events[eventIndex], ...updates };
                const updated = [...groups];
                updated[index] = { ...group, events };
                await savePersistedGroups(updated);
                window.dispatchEvent(new CustomEvent('group_updated', { detail: { groupId } }));
                return true;
            }
        }
        return false;
    },

    registerForEvent: async (groupId: string, eventId: string, registration: EventRegistration) => {
        const groups = await getPersistedGroups();
        const index = groups.findIndex(g => g.id === groupId);
        if (index >= 0) {
            const group = groups[index];
            const events = group.events || [];
            const eventIndex = events.findIndex(e => e.id === eventId);
            if (eventIndex >= 0) {
                const existingRegIndex = events[eventIndex].registrations.findIndex(r => r.memberId === registration.memberId);
                if (existingRegIndex >= 0) {
                    events[eventIndex].registrations[existingRegIndex] = registration;
                } else {
                    events[eventIndex].registrations.push(registration);
                }
                const updated = [...groups];
                updated[index] = { ...group, events };
                await savePersistedGroups(updated);
                window.dispatchEvent(new CustomEvent('group_updated', { detail: { groupId } }));
                return true;
            }
        }
        return false;
    },

    deleteGroupEvent: async (groupId: string, eventId: string) => {
        const groups = await getPersistedGroups();
        const index = groups.findIndex(g => g.id === groupId);
        if (index >= 0) {
            const group = groups[index];
            const events = (group.events || []).filter(e => e.id !== eventId);
            const updated = [...groups];
            updated[index] = { ...group, events };
            await savePersistedGroups(updated);
            window.dispatchEvent(new CustomEvent('group_updated', { detail: { groupId } }));
            return true;
        }
        return false;
    },

    // --- EVENT MANAGEMENT ---
    getEvents: async () => {
        const events = await getFromDB<AppEvent[]>(EVENTS_KEY);
        return events || [];
    },
    saveEvents: async (events: AppEvent[]) => {
        return saveToDB(EVENTS_KEY, events);
    },
    addEvent: async (event: AppEvent) => {
        const events = await DataService.getEvents();
        await DataService.saveEvents([...events, event]);
        return true;
    },
    deleteEvent: async (eventId: string) => {
        const events = await DataService.getEvents();
        await DataService.saveEvents(events.filter(e => e.id !== eventId));
        return true;
    },

    getGroupCalendarEvents: async (groupId: string): Promise<AppEvent[]> => {
        const events = await DataService.getEvents();
        // Return events that are either for this specific group or for all
        return events.filter(e => e.type === 'group' && e.targetId === groupId);
    },

    // --- AUTOMATIC REMINDERS ---
    checkOverdueTasks: async () => {
        const employees = await DataService.getEmployees();
        const stages = await DataService.getWorkflowStages();
        const now = new Date();
        const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

        const remindersSent = await getFromDB<Record<string, boolean>>(REMINDERS_KEY) || {};
        const newNotifications: Notification[] = [];
        let updatedReminders = { ...remindersSent };
        let count = 0;

        for (const emp of employees) {
            for (const stage of stages) {
                if (stage.eventDate) {
                    const dueDate = new Date(stage.eventDate);
                    const progress = emp.progress.find(p => p.stageId === stage.id);
                    const isPending = !progress || progress.status === 'PENDING';

                    // Task is overdue by 24h+ and not completed
                    if (isPending && dueDate < twentyFourHoursAgo) {
                        const reminderId = `overdue-${emp.id}-${stage.id}-${stage.eventDate}`;

                        if (!remindersSent[reminderId]) {
                            // Create "Email" notification
                            newNotifications.push({
                                id: `notif-rem-${Date.now()}-${count++}`,
                                employeeId: emp.id,
                                stageId: stage.id,
                                title: '🚨 OVERDUE REMINDER',
                                message: `Your task "${stage.title}" was due on ${stage.eventDate}. Action required immediately.`,
                                date: new Date().toISOString(),
                                isRead: false
                            });
                            updatedReminders[reminderId] = true;
                        }
                    }
                }
            }
        }

        if (newNotifications.length > 0) {
            // In a real app we'd save notifications. Here we'll append to existing STORAGE_KEY for notifications if we had one.
            // Since NOTIFICATIONS is a static array in this mock, we'll use our custom read system.
            const existingReadStatus = localStorage.getItem('notification_read_status');
            const readStatus = existingReadStatus ? JSON.parse(existingReadStatus) : {};

            // We'll store these in a special 'manual_notifications' key since data.ts NOTIFICATIONS is static
            const manualNotifs = await getFromDB<Notification[]>('manual_notifications') || [];
            await saveToDB('manual_notifications', [...manualNotifs, ...newNotifications]);
            await saveToDB(REMINDERS_KEY, updatedReminders);

            // Trigger badge update
            window.dispatchEvent(new CustomEvent('notificationUpdate'));
        }
    },

    // --- MESSAGING ---
    getMessages: async (user1Id: string, user2Id: string) => {
        const allMessages = await getFromDB<ChatMessage[]>(MESSAGES_KEY) || [];
        return allMessages.filter(m =>
            (m.senderId === user1Id && m.receiverId === user2Id) ||
            (m.senderId === user2Id && m.receiverId === user1Id)
        ).sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    },
    markMessagesAsRead: async (readerId: string, senderId: string) => {
        const allMessages = await getFromDB<ChatMessage[]>(MESSAGES_KEY) || [];
        let changed = false;
        const now = new Date().toISOString();
        const updated = allMessages.map(m => {
            if (m.receiverId === readerId && m.senderId === senderId && m.isRead === false) {
                changed = true;
                return { ...m, isRead: true, readAt: now };
            }
            return m;
        });
        if (changed) {
            await saveToDB(MESSAGES_KEY, updated);
            window.dispatchEvent(new CustomEvent('unread_count_update'));
            window.dispatchEvent(new CustomEvent('messages_read', { detail: { readerId, senderId } }));
        }
        return changed;
    },
    sendMessage: async (message: ChatMessage) => {
        const allMessages = await getFromDB<ChatMessage[]>(MESSAGES_KEY) || [];
        const msgWithRead = { ...message, isRead: false };
        await saveToDB(MESSAGES_KEY, [...allMessages, msgWithRead]);
        window.dispatchEvent(new CustomEvent('new_message', { detail: msgWithRead }));
        window.dispatchEvent(new CustomEvent('unread_count_update'));
        return true;
    },
    deleteMessage: async (messageId: string) => {
        const allMessages = await getFromDB<ChatMessage[]>(MESSAGES_KEY) || [];
        const filtered = allMessages.filter(m => m.id !== messageId);
        await saveToDB(MESSAGES_KEY, filtered);
        window.dispatchEvent(new CustomEvent('message_deleted', { detail: messageId }));
        return true;
    },
    editMessage: async (messageId: string, newText: string) => {
        const allMessages = await getFromDB<ChatMessage[]>(MESSAGES_KEY) || [];
        const index = allMessages.findIndex(m => m.id === messageId);
        if (index >= 0) {
            allMessages[index].text = newText;
            allMessages[index].isEdited = true;
            await saveToDB(MESSAGES_KEY, allMessages);
            window.dispatchEvent(new CustomEvent('message_edited', { detail: allMessages[index] }));
            return true;
        }
        return false;
    },
    getUnreadMessageCount: async (userId: string) => {
        const allMessages = await getFromDB<ChatMessage[]>(MESSAGES_KEY) || [];
        return allMessages.filter(m => m.receiverId === userId && m.isRead === false).length;
    },
    getAllUnreadCounts: async (userId: string) => {
        const allMessages = await getFromDB<ChatMessage[]>(MESSAGES_KEY) || [];
        const counts: Record<string, number> = {};
        allMessages.forEach(m => {
            if (m.receiverId === userId && m.isRead === false) {
                counts[m.senderId] = (counts[m.senderId] || 0) + 1;
            }
        });
        return counts;
    },
    getLastMessageMap: async (userId: string) => {
        const allMessages = await getFromDB<ChatMessage[]>(MESSAGES_KEY) || [];
        const map: Record<string, string> = {};
        allMessages.forEach(m => {
            const otherId = m.senderId === userId ? m.receiverId : m.senderId;
            if (otherId && (!map[otherId] || new Date(m.timestamp) > new Date(map[otherId]))) {
                map[otherId] = m.timestamp;
            }
        });
        return map;
    },
    // Reactions
    addReaction: async (messageId: string, emoji: string, userId: string) => {
        const allMessages = await getFromDB<ChatMessage[]>(MESSAGES_KEY) || [];
        const index = allMessages.findIndex(m => m.id === messageId);
        if (index >= 0) {
            const msg = allMessages[index];
            const reactions = msg.reactions || [];
            const rIndex = reactions.findIndex(r => r.emoji === emoji);
            if (rIndex >= 0) {
                if (!reactions[rIndex].userIds.includes(userId)) {
                    reactions[rIndex].userIds.push(userId);
                } else {
                    reactions[rIndex].userIds = reactions[rIndex].userIds.filter(id => id !== userId);
                    if (reactions[rIndex].userIds.length === 0) reactions.splice(rIndex, 1);
                }
            } else {
                reactions.push({ emoji, userIds: [userId] });
            }
            allMessages[index].reactions = reactions;
            await saveToDB(MESSAGES_KEY, allMessages);
            window.dispatchEvent(new CustomEvent('message_updated', { detail: allMessages[index] }));
            return true;
        }
        return false;
    },
    // Pinning
    togglePin: async (messageId: string) => {
        const allMessages = await getFromDB<ChatMessage[]>(MESSAGES_KEY) || [];
        const index = allMessages.findIndex(m => m.id === messageId);
        if (index >= 0) {
            allMessages[index].isPinned = !allMessages[index].isPinned;
            await saveToDB(MESSAGES_KEY, allMessages);
            window.dispatchEvent(new CustomEvent('message_updated', { detail: allMessages[index] }));
            return true;
        }
        return false;
    },
    // Channels & Groups
    getChannels: async (userId: string) => {
        let channels = await getFromDB<ChatChannel[]>(CHANNELS_KEY) || [];

        // Cleanup legacy channels (IT Support)
        const legacyCount = channels.length;
        channels = channels.filter(c => c.id !== 'chan-2' && c.name !== 'IT Support');
        if (channels.length !== legacyCount) {
            await saveToDB(CHANNELS_KEY, channels);
        }

        if (channels.length === 0) {
            channels = [
                { id: 'chan-all', name: 'Announcements', description: 'All-employee broadcast', memberIds: [], type: 'announcement' }
            ];
            await saveToDB(CHANNELS_KEY, channels);
        }

        // Return only channels where user is a member OR 'all' types
        return channels.filter(c => c.type === 'announcement' || c.memberIds.includes(userId));
    },
    createChannel: async (channel: ChatChannel) => {
        const channels = await getFromDB<ChatChannel[]>(CHANNELS_KEY) || [];
        const updated = [...channels, channel];
        await saveToDB(CHANNELS_KEY, updated);
        window.dispatchEvent(new CustomEvent('channels_updated'));
        return true;
    },
    getChannelMessages: async (channelId: string) => {
        const allMessages = await getFromDB<ChatMessage[]>(MESSAGES_KEY) || [];
        return allMessages.filter(m => m.channelId === channelId)
            .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    },

    // --- NEXT WAVE PROGRAM ---
    getProgramDocs: async () => {
        return await getFromDB<ProgramDocument[]>(NEXT_WAVE_DOCS_KEY) || [];
    },
    addProgramDoc: async (doc: ProgramDocument) => {
        const docs = await DataService.getProgramDocs();
        const updated = [doc, ...docs];
        await saveToDB(NEXT_WAVE_DOCS_KEY, updated);
        window.dispatchEvent(new CustomEvent('program_docs_updated'));
        return true;
    },
    deleteProgramDoc: async (docId: string) => {
        const docs = await DataService.getProgramDocs();
        const updated = docs.filter(d => d.id !== docId);
        await saveToDB(NEXT_WAVE_DOCS_KEY, updated);
        window.dispatchEvent(new CustomEvent('program_docs_updated'));
        return true;
    },

    // --- HR ACCOUNTS ---
    getHRAccounts: async (): Promise<HRAccount[]> => {
        return await getFromDB<HRAccount[]>(HR_ACCOUNTS_KEY) || [];
    },

    createHRAccount: async (account: Omit<HRAccount, 'id' | 'createdAt'>): Promise<{ success: boolean; account?: HRAccount; error?: string }> => {
        const accounts = await DataService.getHRAccounts();

        // Check if username already exists
        if (accounts.some(a => a.username.toLowerCase() === account.username.toLowerCase())) {
            return { success: false, error: 'Username already exists' };
        }

        const newAccount: HRAccount = {
            id: `hr-${Date.now()}`,
            username: account.username,
            password: account.password,
            name: account.name,
            email: account.email,
            createdAt: new Date().toISOString()
        };

        await saveToDB(HR_ACCOUNTS_KEY, [...accounts, newAccount]);
        return { success: true, account: newAccount };
    },

    loginHR: async (username: string, password: string): Promise<{ success: boolean; account?: HRAccount; error?: string }> => {
        const accounts = await DataService.getHRAccounts();
        const account = accounts.find(
            a => a.username.toLowerCase() === username.toLowerCase() && a.password === password
        );

        if (account) {
            return { success: true, account };
        }
        return { success: false, error: 'Invalid username or password' };
    },

    getHRAccountById: async (id: string): Promise<HRAccount | null> => {
        const accounts = await DataService.getHRAccounts();
        return accounts.find(a => a.id === id) || null;
    }
};
