"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Send, Paperclip, FileText, Download, X, Search, MessageSquare, User, Edit2, Trash2, Pin, Smile, Mic, StopCircle, Hash, Volume2, ChevronDown, Check, CheckCheck } from 'lucide-react';
import { DataService, ChatMessage, ChatAttachment, Employee, ChatChannel, UserStatus } from '@/lib/data';
import styles from './messages.module.css';

const getProfileColor = (id: string) => {
    const colors = [
        { bg: '#E0F2FE', text: '#0369A1' }, // Baby Blue
        { bg: '#ECFDF5', text: '#047857' }, // Mint
        { bg: '#F5F3FF', text: '#6D28D9' }, // Lavender
        { bg: '#F0F9FF', text: '#0284C7' }, // Sky
        { bg: '#F1F5F9', text: '#475569' }, // Cool Grey
        { bg: '#F0FDFA', text: '#0D9488' }, // Mint Teal
        { bg: '#E0E7FF', text: '#4338CA' }, // Cool Indigo
    ];
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
        hash = id.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
};

export default function EmployeeMessagesPage() {
    const [employee, setEmployee] = useState<Employee | null>(null);
    const [allEmployees, setAllEmployees] = useState<Employee[]>([]);
    const [channels, setChannels] = useState<ChatChannel[]>([]);
    const [selectedChannel, setSelectedChannel] = useState<ChatChannel | null>(null);
    const [isDirectHR, setIsDirectHR] = useState(true);

    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [inputText, setInputText] = useState('');
    const [attachments, setAttachments] = useState<File[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showStatusMenu, setShowStatusMenu] = useState(false);
    const [showEmojiPicker, setShowEmojiPicker] = useState<string | null>(null);
    const [editingMessageId, setEditingMessageId] = useState<string | null>(null);

    const [isRecording, setIsRecording] = useState(false);
    const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const [recordingTime, setRecordingTime] = useState(0);
    const timerRef = useRef<any>(null);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const listRef = useRef<HTMLDivElement>(null);
    const currentUserId = typeof window !== 'undefined' ? localStorage.getItem('current_user_id') || 'emp-1' : 'emp-1';
    const hrId = 'hr-1';
    const hrColor = '#1a1e2e';

    const fetchInitialData = async () => {
        const currentId = localStorage.getItem('current_user_id') || 'emp-1';
        const [empData, allEmpData, channelData] = await Promise.all([
            DataService.getEmployeeProgress(currentId),
            DataService.getEmployees(),
            DataService.getChannels(currentId)
        ]);
        setEmployee(empData);
        setAllEmployees(allEmpData);
        setChannels(channelData);
        setIsLoading(false);
    };

    const scrollToBottom = React.useCallback(() => {
        if (listRef.current) {
            listRef.current.scrollTop = listRef.current.scrollHeight;
        }
    }, []);

    useEffect(() => {
        fetchInitialData();

        const handleNewMessage = (e: any) => {
            const msg = e.detail;
            const currentId = localStorage.getItem('current_user_id') || 'emp-1';

            const isForSelectedHR = isDirectHR && ((msg.senderId === hrId && msg.receiverId === currentId) || (msg.senderId === currentId && msg.receiverId === hrId));
            const isForSelectedChannel = selectedChannel && msg.channelId === selectedChannel.id;

            if (isForSelectedHR || isForSelectedChannel) {
                setMessages(prev => {
                    if (prev.find(m => m.id === msg.id)) return prev;
                    return [...prev, msg];
                });
                if (msg.senderId !== currentId) DataService.markMessagesAsRead(currentId, msg.senderId);
            }

            // Background sync
            fetchInitialData();
        };

        const handleUpdate = (e: any) => {
            const updatedMsg = e.detail;
            setMessages(prev => prev.map(m => m.id === updatedMsg.id ? updatedMsg : m));
        };

        const handleDeleted = (e: any) => setMessages(prev => prev.filter(m => m.id !== e.detail));

        const handleMessagesRead = async (e: any) => {
            // Refresh messages to get updated read status
            const currentId = localStorage.getItem('current_user_id') || 'emp-1';
            if (isDirectHR) {
                const data = await DataService.getMessages(currentId, hrId);
                setMessages(data);
            }
        };

        window.addEventListener('new_message', handleNewMessage);
        window.addEventListener('message_updated', handleUpdate);
        window.addEventListener('message_deleted', handleDeleted);
        window.addEventListener('channels_updated', fetchInitialData);
        window.addEventListener('unread_count_update', fetchInitialData);
        window.addEventListener('messages_read', handleMessagesRead);

        return () => {
            window.removeEventListener('new_message', handleNewMessage);
            window.removeEventListener('message_updated', handleUpdate);
            window.removeEventListener('message_deleted', handleDeleted);
            window.removeEventListener('channels_updated', fetchInitialData);
            window.removeEventListener('unread_count_update', fetchInitialData);
            window.removeEventListener('messages_read', handleMessagesRead);
        };
    }, [isDirectHR, selectedChannel, scrollToBottom]);

    useEffect(() => {
        const fetchMessagesByContext = async () => {
            const currentId = localStorage.getItem('current_user_id') || 'emp-1';
            if (isDirectHR) {
                const data = await DataService.getMessages(currentId, hrId);
                setMessages(data);
                DataService.markMessagesAsRead(currentId, hrId);
            } else if (selectedChannel) {
                const data = await DataService.getChannelMessages(selectedChannel.id);
                setMessages(data);
            }
        };
        fetchMessagesByContext();
    }, [isDirectHR, selectedChannel]);

    // Scroll whenever messages change
    useEffect(() => {
        scrollToBottom();
    }, [messages, scrollToBottom]);

    const renderedSidebar = React.useMemo(() => (
        <>
            <div className={styles.sidebarSection}>
                <p className={styles.sectionTitle}>Support</p>
                <div className={`${styles.channelItem} ${isDirectHR ? styles.active : ''}`} onClick={() => { setIsDirectHR(true); setSelectedChannel(null); }}>
                    <div className={styles.channelIcon} style={{ background: hrColor, color: 'white' }}>HR</div>
                    <span>HR Department</span>
                </div>
            </div>

            <div className={styles.sidebarSection} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
                <p className={styles.sectionTitle}>Groups</p>
                <div className={styles.employeeList}>
                    {channels.map(chan => (
                        <div key={chan.id} className={`${styles.channelItem} ${selectedChannel?.id === chan.id ? styles.active : ''}`} onClick={() => { setSelectedChannel(chan); setIsDirectHR(false); }}>
                            <div className={styles.channelIcon}>{chan.id === 'chan-all' ? <Volume2 size={16} /> : <Hash size={16} />}</div>
                            <span>{chan.name}</span>
                        </div>
                    ))}
                </div>
            </div>
        </>
    ), [channels, isDirectHR, selectedChannel, hrColor]);

    const renderedMessages = React.useMemo(() => {
        return messages.map((msg) => (
            <div key={msg.id} className={`${styles.messageRow} ${msg.senderId === currentUserId ? styles.sent : styles.received}`}>
                <div className={styles.messageRowInner}>
                    <div className={styles.empAvatar} style={{
                        width: '32px', height: '32px', fontSize: '0.75rem', flexShrink: 0,
                        background: msg.senderId === currentUserId ? hrColor : getProfileColor(msg.senderId).bg,
                        color: msg.senderId === currentUserId ? '#ffffff' : getProfileColor(msg.senderId).text
                    }}>
                        {msg.senderId === hrId ? 'HR' : (msg.senderId === currentUserId ? employee?.name.charAt(0) : (allEmployees.find(e => e.id === msg.senderId)?.name.charAt(0) || 'U'))}
                    </div>
                    <div className={`${styles.messageBubble} ${msg.isPinned ? styles.pinned : ''}`}>
                        {msg.channelId && msg.senderId !== currentUserId && msg.senderId !== hrId && <div style={{ fontSize: '0.65rem', fontWeight: 700, opacity: 0.6, marginBottom: '0.2rem' }}>{allEmployees.find(e => e.id === msg.senderId)?.name}</div>}
                        {msg.isPinned && <div style={{ fontSize: '0.65rem', color: '#ef4444', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}><Pin size={10} /> Pinned</div>}
                        {msg.text && (
                            <div className={styles.messageText}>
                                {msg.text}
                                {msg.isEdited && <span className={styles.editedTag}>(edited)</span>}
                            </div>
                        )}
                        {msg.audioUrl && (
                            <div className={styles.audioPlayer}>
                                <Volume2 size={16} />
                                <audio controls src={msg.audioUrl} style={{ height: '30px', width: '180px' }} />
                            </div>
                        )}
                        {msg.attachments?.map((at, i) => (
                            <a key={i} href={at.url} target="_blank" rel="noopener noreferrer" className={styles.attachmentItem}>
                                <FileText size={14} /> <span>{at.name}</span> <Download size={14} style={{ marginLeft: 'auto' }} />
                            </a>
                        ))}

                        {msg.reactions && msg.reactions.length > 0 && (
                            <div className={styles.reactions}>
                                {msg.reactions.map(r => (
                                    <div key={r.emoji} className={`${styles.reactionBubble} ${r.userIds.includes(currentUserId) ? styles.active : ''}`} onClick={() => DataService.addReaction(msg.id, r.emoji, currentUserId)}>
                                        <span>{r.emoji}</span>
                                        <span>{r.userIds.length}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                        <div className={styles.messageTime}>
                            {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            {msg.senderId === currentUserId && !msg.channelId && (
                                <span style={{ marginLeft: '4px', display: 'inline-flex', alignItems: 'center' }} title={msg.isRead ? `Read ${msg.readAt ? new Date(msg.readAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}` : 'Sent'}>
                                    {msg.isRead ? <CheckCheck size={14} color="#34d399" /> : <Check size={14} color="#94a3b8" />}
                                </span>
                            )}
                        </div>
                    </div>
                    <div className={styles.messageActions}>
                        <button className={styles.actionIconBtn} onClick={() => setShowEmojiPicker(showEmojiPicker === msg.id ? null : msg.id)} title="React"><Smile size={14} /></button>
                        {msg.senderId === currentUserId && (
                            <>
                                <button className={styles.actionIconBtn} onClick={() => { setEditingMessageId(msg.id); setInputText(msg.text); }} title="Edit"><Edit2 size={14} /></button>
                                <button className={`${styles.actionIconBtn} ${styles.delete}`} onClick={() => DataService.deleteMessage(msg.id)} title="Delete"><Trash2 size={14} /></button>
                            </>
                        )}
                        {showEmojiPicker === msg.id && (
                            <div className={styles.reactionPicker}>
                                {['👍', '❤️', '✅', '🔥', '🎉'].map(emoji => (
                                    <button key={emoji} className={styles.pickerEmoji} onClick={() => { DataService.addReaction(msg.id, emoji, currentUserId); setShowEmojiPicker(null); }}>{emoji}</button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        ));
    }, [messages, currentUserId, employee, allEmployees, showEmojiPicker, hrColor]);

    const handleSendMessage = async (e?: React.FormEvent | React.KeyboardEvent) => {
        e?.preventDefault();
        const currentId = localStorage.getItem('current_user_id') || 'emp-1';
        if (!inputText.trim() && attachments.length === 0 && !audioBlob) return;

        if (editingMessageId) {
            await DataService.editMessage(editingMessageId, inputText);
            setEditingMessageId(null);
        } else {
            const processedAttachments: ChatAttachment[] = attachments.map(file => ({
                name: file.name,
                url: URL.createObjectURL(file),
                type: file.type.includes('image') ? 'image' : 'other'
            }));

            const newMessage: ChatMessage = {
                id: `msg-${Date.now()}`,
                senderId: currentId,
                receiverId: isDirectHR ? hrId : '',
                channelId: selectedChannel?.id,
                text: inputText,
                timestamp: new Date().toISOString(),
                attachments: processedAttachments.length > 0 ? processedAttachments : undefined,
                audioUrl: audioBlob ? URL.createObjectURL(audioBlob) : undefined
            };

            await DataService.sendMessage(newMessage);
        }

        setInputText('');
        setAttachments([]);
        setAudioBlob(null);
    };

    // Voice Recording Functions
    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;
            const chunks: BlobPart[] = [];
            mediaRecorder.ondataavailable = (e) => chunks.push(e.data);
            mediaRecorder.onstop = () => {
                const blob = new Blob(chunks, { type: 'audio/ogg; codecs=opus' });
                setAudioBlob(blob);
                stream.getTracks().forEach(track => track.stop());
            };
            mediaRecorder.start();
            setIsRecording(true);
            setRecordingTime(0);
            timerRef.current = setInterval(() => setRecordingTime(t => t + 1), 1000);
        } catch (err) {
            alert("Microphone access denied");
        }
    };

    const stopRecording = () => {
        mediaRecorderRef.current?.stop();
        setIsRecording(false);
        clearInterval(timerRef.current);
    };

    const handleStatusChange = async (status: UserStatus) => {
        const currentId = localStorage.getItem('current_user_id') || 'emp-1';
        await DataService.updateEmployeeStatus(currentId, status);
        setEmployee(prev => prev ? { ...prev, status } : null);
        setShowStatusMenu(false);
    };

    if (isLoading) return <div className={styles.loading}>Loading chat...</div>;

    const currentStatus = employee?.status || 'online';
    const pinnedMessages = messages.filter(m => m.isPinned);

    return (
        <div className={styles.container}>
            <div className={styles.layout}>
                <div className={styles.sidebar}>
                    <div className={styles.sidebarHeader}>
                        <div className={styles.headerRow}>
                            <h2>Messages</h2>
                            <div style={{ position: 'relative' }}>
                                <button className={styles.statusToggle} onClick={() => setShowStatusMenu(!showStatusMenu)} style={{ padding: '0.4rem', borderRadius: '8px', border: '1px solid #e2e8f0', background: 'transparent', display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                                    <div className={`${styles.statusIndicator} ${styles[currentStatus]}`} />
                                    <ChevronDown size={14} color="#64748b" />
                                </button>
                                {showStatusMenu && (
                                    <div style={{ position: 'absolute', top: '120%', right: 0, background: 'white', border: '1px solid #e2e8f0', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', zIndex: 100, minWidth: '140px' }}>
                                        {(['online', 'busy', 'offline'] as UserStatus[]).map(status => (
                                            <button key={status} onClick={() => handleStatusChange(status)} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', width: '100%', padding: '0.75rem 1rem', border: 'none', background: 'none', cursor: 'pointer', textAlign: 'left', fontSize: '0.9rem' }}>
                                                <div className={`${styles.statusIndicator} ${styles[status]}`} />
                                                <span style={{ textTransform: 'capitalize' }}>{status}</span>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {renderedSidebar}
                </div>

                <div className={styles.chatArea}>
                    <div className={styles.chatHeader}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                            <div className={styles.empAvatar} style={{ background: isDirectHR ? hrColor : '#f1f5f9', color: isDirectHR ? 'white' : '#0f172a' }}>
                                {isDirectHR ? 'HR' : (selectedChannel?.id === 'chan-all' ? <Volume2 size={20} /> : <Hash size={20} />)}
                            </div>
                            <div>
                                <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{isDirectHR ? 'HR Department' : selectedChannel?.name}</h3>
                                <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748b' }}>{isDirectHR ? 'Active Support' : selectedChannel?.description || `${selectedChannel?.memberIds.length} members`}</p>
                            </div>
                        </div>
                    </div>

                    {pinnedMessages.length > 0 && (
                        <div className={styles.pinnedHeader}>
                            <Pin size={14} className={styles.pinIcon} />
                            <span>{pinnedMessages.length} Pinned {pinnedMessages.length === 1 ? 'Message' : 'Messages'}</span>
                        </div>
                    )}

                    <div className={styles.messagesList} ref={listRef}>
                        {renderedMessages}
                        <div ref={messagesEndRef} />
                    </div>

                    <div className={styles.inputArea}>
                        {audioBlob && (
                            <div style={{ padding: '0.5rem 1rem', background: '#f8fafc', borderRadius: '12px', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                <Volume2 size={16} />
                                <span style={{ fontSize: '0.85rem' }}>Voice Message Recorded</span>
                                <button onClick={() => setAudioBlob(null)} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer' }}><X size={16} /></button>
                            </div>
                        )}
                        <form className={styles.inputWrapper} onSubmit={handleSendMessage}>
                            <label className={styles.actionBtn}><Paperclip size={20} /><input type="file" multiple style={{ display: 'none' }} onChange={(e) => e.target.files && setAttachments(prev => [...prev, ...Array.from(e.target.files!)])} /></label>
                            <textarea
                                className={styles.textInput}
                                placeholder={isRecording ? "Listening..." : "Type a message..."}
                                value={inputText}
                                onChange={(e) => setInputText(e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(e); } }}
                                disabled={isRecording}
                            />
                            {isRecording ? (
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', paddingRight: '0.5rem' }}>
                                    <span style={{ fontSize: '0.85rem', color: '#ef4444', fontWeight: 600 }}>{Math.floor(recordingTime / 60)}:{(recordingTime % 60).toString().padStart(2, '0')}</span>
                                    <button type="button" className={styles.actionBtn} onClick={stopRecording}><StopCircle size={24} color="#ef4444" /></button>
                                </div>
                            ) : (
                                <button type="button" className={styles.actionBtn} onClick={startRecording} title="Record Voice"><Mic size={20} /></button>
                            )}
                            <button type="submit" className={`${styles.actionBtn} ${styles.sendBtn}`} disabled={(!inputText.trim() && attachments.length === 0 && !audioBlob) || isRecording}><Send size={20} /></button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}
