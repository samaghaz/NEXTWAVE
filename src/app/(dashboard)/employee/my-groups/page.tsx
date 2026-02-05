"use client";

import React, { useEffect, useState } from 'react';
import { DataService, EmployeeGroup, Employee, GroupDocument, ChatMessage } from '@/lib/data';
import { Users, FileText, Download, Send, MessageSquare, ChevronRight } from 'lucide-react';
import styles from './my-groups.module.css';

export default function MyGroupsPage() {
    const [groups, setGroups] = useState<EmployeeGroup[]>([]);
    const [selectedGroup, setSelectedGroup] = useState<EmployeeGroup | null>(null);
    const [members, setMembers] = useState<Employee[]>([]);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [activeTab, setActiveTab] = useState<'members' | 'documents' | 'chat'>('documents');
    const [currentUserId, setCurrentUserId] = useState<string>('');
    const [allEmployees, setAllEmployees] = useState<Employee[]>([]);

    const messagesEndRef = React.useRef<HTMLDivElement>(null);

    useEffect(() => {
        const userId = localStorage.getItem('current_user_id') || '';
        setCurrentUserId(userId);
        loadGroups(userId);
    }, []);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const loadGroups = async (userId: string) => {
        const [userGroups, emps] = await Promise.all([
            DataService.getEmployeeGroups(userId),
            DataService.getEmployees()
        ]);
        setGroups(userGroups);
        setAllEmployees(emps);

        // Auto-select first group if exists
        if (userGroups.length > 0 && !selectedGroup) {
            selectGroup(userGroups[0], emps);
        }
    };

    const selectGroup = async (group: EmployeeGroup, employees?: Employee[]) => {
        setSelectedGroup(group);
        const emps = employees || allEmployees;
        const groupMembers = emps.filter(emp => group.memberIds.includes(emp.id));
        setMembers(groupMembers);

        const msgs = await DataService.getChannelMessages(group.id);
        setMessages(msgs);
    };

    const handleSendMessage = async () => {
        if (!newMessage.trim() || !selectedGroup) return;

        const msg: ChatMessage = {
            id: `msg-${Date.now()}`,
            senderId: currentUserId,
            receiverId: '',
            channelId: selectedGroup.id,
            text: newMessage.trim(),
            timestamp: new Date().toISOString()
        };

        await DataService.sendMessage(msg);
        setNewMessage('');

        const msgs = await DataService.getChannelMessages(selectedGroup.id);
        setMessages(msgs);
    };

    const getInitials = (name: string) => {
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    if (groups.length === 0) {
        return (
            <div className={styles.container}>
                <div className={styles.emptyState}>
                    <Users size={64} />
                    <h2>No Groups Yet</h2>
                    <p>You haven't been added to any groups.</p>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <h1 className={styles.title}>My Groups</h1>
                <p className={styles.subtitle}>View your groups, shared documents, and chat with team members</p>
            </div>

            <div className={styles.layout}>
                {/* Groups Sidebar */}
                <div className={styles.sidebar}>
                    <div className={styles.sidebarTitle}>Groups ({groups.length})</div>
                    {groups.map(group => (
                        <div
                            key={group.id}
                            className={`${styles.groupItem} ${selectedGroup?.id === group.id ? styles.active : ''}`}
                            onClick={() => selectGroup(group)}
                        >
                            <div className={styles.groupIcon}>
                                <Users size={18} />
                            </div>
                            <div className={styles.groupMeta}>
                                <div className={styles.groupName}>{group.name}</div>
                                <div className={styles.groupCount}>{group.memberIds.length} members</div>
                            </div>
                            <ChevronRight size={16} className={styles.chevron} />
                        </div>
                    ))}
                </div>

                {/* Main Content */}
                {selectedGroup && (
                    <div className={styles.mainContent}>
                        <div className={styles.groupHeader}>
                            <div className={styles.groupHeaderIcon}>
                                <Users size={24} />
                            </div>
                            <div>
                                <h2 className={styles.groupTitle}>{selectedGroup.name}</h2>
                                <p className={styles.groupDesc}>
                                    {selectedGroup.description || 'No description'}
                                </p>
                            </div>
                        </div>

                        {/* Tabs */}
                        <div className={styles.tabs}>
                            <button
                                className={`${styles.tab} ${activeTab === 'documents' ? styles.active : ''}`}
                                onClick={() => setActiveTab('documents')}
                            >
                                <FileText size={16} />
                                Documents ({selectedGroup.documents?.length || 0})
                            </button>
                            <button
                                className={`${styles.tab} ${activeTab === 'members' ? styles.active : ''}`}
                                onClick={() => setActiveTab('members')}
                            >
                                <Users size={16} />
                                Members ({members.length})
                            </button>
                            <button
                                className={`${styles.tab} ${activeTab === 'chat' ? styles.active : ''}`}
                                onClick={() => setActiveTab('chat')}
                            >
                                <MessageSquare size={16} />
                                Chat
                            </button>
                        </div>

                        {/* Documents Tab */}
                        {activeTab === 'documents' && (
                            <div className={styles.tabContent}>
                                {(!selectedGroup.documents || selectedGroup.documents.length === 0) ? (
                                    <div className={styles.emptyTab}>
                                        <FileText size={40} />
                                        <h3>No Documents</h3>
                                        <p>No documents have been shared in this group yet.</p>
                                    </div>
                                ) : (
                                    <div className={styles.documentsList}>
                                        {selectedGroup.documents.map(doc => (
                                            <a
                                                key={doc.id}
                                                href={doc.url}
                                                download={doc.name}
                                                className={styles.documentCard}
                                            >
                                                <div className={styles.docIcon}>
                                                    <FileText size={20} />
                                                </div>
                                                <div className={styles.docInfo}>
                                                    <div className={styles.docName}>{doc.name}</div>
                                                    <div className={styles.docMeta}>
                                                        {doc.size} • {new Date(doc.uploadedAt).toLocaleDateString()}
                                                    </div>
                                                </div>
                                                <Download size={18} className={styles.downloadIcon} />
                                            </a>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Members Tab */}
                        {activeTab === 'members' && (
                            <div className={styles.tabContent}>
                                <div className={styles.membersList}>
                                    {members.map(member => (
                                        <div key={member.id} className={styles.memberCard}>
                                            <div
                                                className={styles.memberAvatar}
                                                style={{ backgroundColor: member.profileColor || '#255a5a' }}
                                            >
                                                {getInitials(member.name)}
                                            </div>
                                            <div className={styles.memberInfo}>
                                                <div className={styles.memberName}>
                                                    {member.name}
                                                    {member.id === currentUserId && <span className={styles.youBadge}>You</span>}
                                                </div>
                                                <div className={styles.memberRole}>{member.role}</div>
                                                {member.major && (
                                                    <div className={styles.memberDetail}>Major: {member.major}</div>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Chat Tab */}
                        {activeTab === 'chat' && (
                            <div className={styles.chatSection}>
                                <div className={styles.messagesContainer}>
                                    {messages.length === 0 ? (
                                        <div className={styles.emptyChat}>
                                            <MessageSquare size={40} />
                                            <h3>No messages yet</h3>
                                            <p>Start a conversation with the group</p>
                                        </div>
                                    ) : (
                                        messages.map(msg => {
                                            const sender = msg.senderId.startsWith('hr')
                                                ? { name: 'HR Admin' }
                                                : allEmployees.find(e => e.id === msg.senderId);
                                            const isMine = msg.senderId === currentUserId;

                                            return (
                                                <div key={msg.id} className={`${styles.message} ${isMine ? styles.sent : styles.received}`}>
                                                    <div className={styles.messageBubble}>
                                                        {!isMine && <div className={styles.senderName}>{sender?.name || 'Unknown'}</div>}
                                                        <div className={styles.messageText}>{msg.text}</div>
                                                        <div className={styles.messageTime}>
                                                            {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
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
                                        placeholder="Type a message..."
                                        className={styles.messageInput}
                                        onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                                    />
                                    <button
                                        onClick={handleSendMessage}
                                        className={styles.sendButton}
                                        disabled={!newMessage.trim()}
                                    >
                                        <Send size={18} />
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
