"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Send, Paperclip, FileText, Download, X, Search, MessageSquare, User, Edit2, Trash2, Pin, Smile, Mic, StopCircle, Hash, Volume2, Plus, Check, CheckCheck } from 'lucide-react';
import { DataService, ChatMessage, ChatAttachment, Employee, ChatChannel, ChatReaction } from '@/lib/data';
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

export default function HRMessagesPage() {
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [channels, setChannels] = useState<ChatChannel[]>([]);
    const [selectedEmp, setSelectedEmp] = useState<Employee | null>(null);
    const [selectedChannel, setSelectedChannel] = useState<ChatChannel | null>(null);

    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [inputText, setInputText] = useState('');
    const [attachments, setAttachments] = useState<File[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});
    const [lastMessageMap, setLastMessageMap] = useState<Record<string, string>>({});
    const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
    const [showEmojiPicker, setShowEmojiPicker] = useState<string | null>(null);

    // Group Creation State
    const [isCreatingGroup, setIsCreatingGroup] = useState(false);
    const [newGroupName, setNewGroupName] = useState('');
    const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);

    // Voice Recording State
    const [isRecording, setIsRecording] = useState(false);
    const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const [recordingTime, setRecordingTime] = useState(0);
    const timerRef = useRef<any>(null);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const listRef = useRef<HTMLDivElement>(null);
    const hrId = 'hr-1';
    const hrColor = '#1a1e2e';

    const loadSidebarData = async () => {
        try {
            const [empData, channelData, counts, lastMsgs] = await Promise.all([
                DataService.getEmployees(),
                DataService.getChannels(hrId),
                DataService.getAllUnreadCounts(hrId),
                DataService.getLastMessageMap(hrId)
            ]);
            setEmployees(empData);
            setChannels(channelData);
            setUnreadCounts(counts);
            setLastMessageMap(lastMsgs);
        } catch (err) {
            console.error("Failed to load sidebar data", err);
        }
    };

    const scrollToBottom = React.useCallback(() => {
        if (listRef.current) {
            listRef.current.scrollTop = listRef.current.scrollHeight;
        }
    }, []);

    useEffect(() => {
        loadSidebarData();

        const handleNewMessage = (e: any) => {
            const msg = e.detail;

            // Sync counts and last message markers always
            loadSidebarData();

            const isForSelectedEmp = selectedEmp && ((msg.senderId === hrId && msg.receiverId === selectedEmp.id) || (msg.senderId === selectedEmp.id && msg.receiverId === hrId));
            const isForSelectedChannel = selectedChannel && msg.channelId === selectedChannel.id;

            if (isForSelectedEmp || isForSelectedChannel) {
                setMessages(prev => {
                    if (prev.find(m => m.id === msg.id)) return prev;
                    return [...prev, msg];
                });
                if (msg.senderId !== hrId) {
                    DataService.markMessagesAsRead(hrId, msg.senderId);
                }
            }
        };

        const handleUpdate = (e: any) => {
            const updatedMsg = e.detail;
            setMessages(prev => prev.map(m => m.id === updatedMsg.id ? updatedMsg : m));
        };

        const handleMessagesRead = async (e: any) => {
            // Refresh messages to get updated read status
            if (selectedEmp) {
                const data = await DataService.getMessages(hrId, selectedEmp.id);
                setMessages(data);
            }
        };

        window.addEventListener('new_message', handleNewMessage);
        window.addEventListener('message_updated', handleUpdate);
        window.addEventListener('channels_updated', loadSidebarData);
        window.addEventListener('message_deleted', loadSidebarData);
        window.addEventListener('unread_count_update', loadSidebarData);
        window.addEventListener('messages_read', handleMessagesRead);

        return () => {
            window.removeEventListener('new_message', handleNewMessage);
            window.removeEventListener('message_updated', handleUpdate);
            window.removeEventListener('channels_updated', loadSidebarData);
            window.removeEventListener('message_deleted', loadSidebarData);
            window.removeEventListener('unread_count_update', loadSidebarData);
            window.removeEventListener('messages_read', handleMessagesRead);
        };
    }, [selectedEmp, selectedChannel, scrollToBottom]);

    useEffect(() => {
        const fetchMessagesByContext = async () => {
            if (selectedEmp) {
                const data = await DataService.getMessages(hrId, selectedEmp.id);
                setMessages(data);
                DataService.markMessagesAsRead(hrId, selectedEmp.id);
            } else if (selectedChannel) {
                const data = await DataService.getChannelMessages(selectedChannel.id);
                setMessages(data);
            } else {
                setMessages([]);
            }
        };
        fetchMessagesByContext();
    }, [selectedEmp, selectedChannel]); // Removed scrollToBottom from deps, handled by separate useEffect

    // Scroll to bottom whenever messages change
    useEffect(() => {
        scrollToBottom();
    }, [messages, scrollToBottom]);

    const sortedEmployees = React.useMemo(() => {
        return [...employees]
            .filter(emp => emp.name.toLowerCase().includes(searchQuery.toLowerCase()))
            .sort((a, b) => {
                const timeA = lastMessageMap[a.id] ? new Date(lastMessageMap[a.id]).getTime() : 0;
                const timeB = lastMessageMap[b.id] ? new Date(lastMessageMap[b.id]).getTime() : 0;
                return timeB - timeA;
            });
    }, [employees, lastMessageMap, searchQuery]);

    const renderedSidebar = React.useMemo(() => (
        <>
            <div className={styles.sidebarSection}>
                <p className={styles.sectionTitle}>Town Hall & Groups</p>
                {channels.map(chan => (
                    <div key={chan.id} className={`${styles.channelItem} ${selectedChannel?.id === chan.id ? styles.active : ''}`} onClick={() => { setSelectedChannel(chan); setSelectedEmp(null); }}>
                        <div className={styles.channelIcon}>{chan.id === 'chan-all' ? <Volume2 size={16} /> : <Hash size={18} />}</div>
                        <span>{chan.name}</span>
                    </div>
                ))}
            </div>

            <div className={styles.sidebarSection}>
                <p className={styles.sectionTitle}>Direct Messages</p>
                <div className={styles.employeeList}>
                    {sortedEmployees.map(emp => (
                        <div key={emp.id} className={`${styles.employeeItem} ${selectedEmp?.id === emp.id ? styles.active : ''}`} onClick={() => { setSelectedEmp(emp); setSelectedChannel(null); }}>
                            <div className={styles.empAvatar} style={{ background: getProfileColor(emp.id).bg, color: getProfileColor(emp.id).text }}>{emp.name.charAt(0)}</div>
                            <div className={styles.empInfo}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                    <h4>{emp.name}</h4>
                                    {lastMessageMap[emp.id] && <span style={{ fontSize: '0.65rem', color: '#94a3b8', marginLeft: '0.5rem', flexShrink: 0 }}>{new Date(lastMessageMap[emp.id]).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>}
                                </div>
                                <div className={styles.empInfoText}>
                                    <div className={`${styles.statusIndicator} ${styles[emp.status || 'offline']}`} />
                                    <span>{emp.status || 'offline'}</span>
                                </div>
                            </div>
                            {unreadCounts[emp.id] > 0 && <div className={styles.notificationBadge}>{unreadCounts[emp.id]}</div>}
                        </div>
                    ))}
                </div>
            </div>
        </>
    ), [channels, selectedChannel, sortedEmployees, selectedEmp, unreadCounts, lastMessageMap]);

    const renderedMessages = React.useMemo(() => {
        return messages.map((msg) => (
            <div key={msg.id} className={`${styles.messageRow} ${msg.senderId === hrId ? styles.sent : styles.received}`}>
                <div className={styles.messageRowInner}>
                    <div className={styles.empAvatar} style={{
                        width: '32px', height: '32px', fontSize: '0.75rem', flexShrink: 0,
                        background: msg.senderId === hrId ? hrColor : getProfileColor(msg.senderId).bg,
                        color: msg.senderId === hrId ? '#ffffff' : getProfileColor(msg.senderId).text
                    }}>{msg.senderId === hrId ? 'HR' : (employees.find(e => e.id === msg.senderId)?.name.charAt(0) || 'U')}</div>
                    <div className={`${styles.messageBubble} ${msg.isPinned ? styles.pinned : ''}`}>
                        {msg.channelId && msg.senderId !== hrId && <div style={{ fontSize: '0.65rem', fontWeight: 700, opacity: 0.6, marginBottom: '0.2rem' }}>{employees.find(e => e.id === msg.senderId)?.name}</div>}
                        {msg.isPinned && <div style={{ fontSize: '0.65rem', color: '#ef4444', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}><Pin size={10} /> Pinned</div>}
                        {msg.text && <div className={styles.messageText}>{msg.text}{msg.isEdited && <span className={styles.editedTag}>(edited)</span>}</div>}
                        {msg.audioUrl && (
                            <div className={styles.audioPlayer}>
                                <Volume2 size={16} />
                                <audio controls src={msg.audioUrl} style={{ height: '30px', width: '200px' }} />
                            </div>
                        )}
                        {msg.attachments?.map((at, i) => (
                            <a key={i} href={at.url} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: 'inherit', textDecoration: 'none', background: 'rgba(0,0,0,0.05)', padding: '0.5rem', borderRadius: '8px', marginTop: '0.5rem' }}>
                                <FileText size={14} /> <span>{at.name}</span> <Download size={14} style={{ marginLeft: 'auto' }} />
                            </a>
                        ))}

                        {msg.reactions && msg.reactions.length > 0 && (
                            <div className={styles.reactions}>
                                {msg.reactions.map(r => (
                                    <div key={r.emoji} className={`${styles.reactionBubble} ${r.userIds.includes(hrId) ? styles.active : ''}`} onClick={() => DataService.addReaction(msg.id, r.emoji, hrId)}>
                                        <span>{r.emoji}</span>
                                        <span>{r.userIds.length}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                        <div className={styles.messageTime}>
                            {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            {msg.senderId === hrId && !msg.channelId && (
                                <span style={{ marginLeft: '4px', display: 'inline-flex', alignItems: 'center' }} title={msg.isRead ? `Read ${msg.readAt ? new Date(msg.readAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}` : 'Sent'}>
                                    {msg.isRead ? <CheckCheck size={14} color="#34d399" /> : <Check size={14} color="#94a3b8" />}
                                </span>
                            )}
                        </div>
                    </div>
                    <div className={styles.messageActions}>
                        <button className={styles.actionIconBtn} onClick={() => setShowEmojiPicker(showEmojiPicker === msg.id ? null : msg.id)} title="React"><Smile size={14} /></button>
                        <button className={styles.actionIconBtn} onClick={() => DataService.togglePin(msg.id)} title="Pin"><Pin size={14} /></button>
                        {msg.senderId === hrId && (
                            <>
                                <button className={styles.actionIconBtn} onClick={() => { setEditingMessageId(msg.id); setInputText(msg.text); }} title="Edit"><Edit2 size={14} /></button>
                                <button className={`${styles.actionIconBtn} ${styles.delete}`} onClick={() => DataService.deleteMessage(msg.id)} title="Delete"><Trash2 size={14} /></button>
                            </>
                        )}
                        {showEmojiPicker === msg.id && (
                            <div className={styles.reactionPicker}>
                                {['👍', '❤️', '✅', '🔥', '🎉'].map(emoji => (
                                    <button key={emoji} className={styles.pickerEmoji} onClick={() => { DataService.addReaction(msg.id, emoji, hrId); setShowEmojiPicker(null); }}>{emoji}</button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        ));
    }, [messages, hrId, employees, showEmojiPicker]);

    const handleSendMessage = async (e?: React.FormEvent | React.KeyboardEvent) => {
        e?.preventDefault();
        if ((!selectedEmp && !selectedChannel) || (!inputText.trim() && attachments.length === 0 && !audioBlob)) return;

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
                senderId: hrId,
                receiverId: selectedEmp?.id || '',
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

    const handleCreateGroup = async () => {
        if (!newGroupName.trim() || selectedMemberIds.length === 0) return;
        const newChan: ChatChannel = {
            id: `chan-${Date.now()}`,
            name: newGroupName,
            memberIds: [...selectedMemberIds, hrId],
            type: 'group'
        };
        await DataService.createChannel(newChan);
        setIsCreatingGroup(false);
        setNewGroupName('');
        setSelectedMemberIds([]);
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



    return (
        <div className={styles.container}>
            <div className={styles.layout}>
                <div className={styles.sidebar}>
                    <div className={styles.sidebarHeader}>
                        <div className={styles.headerRow}>
                            <h2>Messages</h2>
                            <button className={styles.createGroupBtn} onClick={() => setIsCreatingGroup(true)} title="Create Group"><Plus size={18} /></button>
                        </div>
                        <div style={{ position: 'relative', marginTop: '1rem' }}>
                            <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                            <input
                                type="text"
                                placeholder="Search everything..."
                                className={styles.searchInput}
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                    </div>

                    {renderedSidebar}
                </div>

                <div className={styles.chatArea}>
                    {(selectedEmp || selectedChannel) ? (
                        <>
                            <div className={styles.chatHeader}>
                                <div className={styles.activeEmpInfo}>
                                    <div className={styles.empAvatar} style={{
                                        background: selectedEmp ? getProfileColor(selectedEmp.id).bg : '#f1f5f9',
                                        color: selectedEmp ? getProfileColor(selectedEmp.id).text : '#0f172a'
                                    }}>
                                        {selectedEmp ? selectedEmp.name.charAt(0) : (selectedChannel?.id === 'chan-all' ? <Volume2 size={20} /> : <Hash size={20} />)}
                                    </div>
                                    <div>
                                        <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{selectedEmp ? selectedEmp.name : selectedChannel?.name}</h3>
                                        <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748b' }}>{selectedEmp ? selectedEmp.role : selectedChannel?.description || `${selectedChannel?.memberIds.length} members`}</p>
                                    </div>
                                </div>
                            </div>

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
                        </>
                    ) : (
                        <div className={styles.noChatSelected}><User size={64} style={{ opacity: 0.1 }} /><h3>Select a channel or employee to start chatting</h3></div>
                    )}
                </div>
            </div>

            {isCreatingGroup && (
                <div className={styles.modalOverlay}>
                    <div className={styles.modalContent}>
                        <h3>Create New Group</h3>
                        <input
                            type="text"
                            className={styles.modalInput}
                            placeholder="Group Name (e.g. Design Team)"
                            value={newGroupName}
                            onChange={(e) => setNewGroupName(e.target.value)}
                        />
                        <div className={styles.selectionList}>
                            {employees.map(emp => (
                                <label key={emp.id} className={styles.selectionItem}>
                                    <input
                                        type="checkbox"
                                        checked={selectedMemberIds.includes(emp.id)}
                                        onChange={(e) => {
                                            if (e.target.checked) setSelectedMemberIds([...selectedMemberIds, emp.id]);
                                            else setSelectedMemberIds(selectedMemberIds.filter(id => id !== emp.id));
                                        }}
                                    />
                                    <div className={styles.empAvatar} style={{ width: '32px', height: '32px', fontSize: '0.75rem', background: getProfileColor(emp.id).bg, color: getProfileColor(emp.id).text }}>{emp.name.charAt(0)}</div>
                                    <span>{emp.name}</span>
                                </label>
                            ))}
                        </div>
                        <div className={styles.modalActions}>
                            <button className={styles.cancelBtn} onClick={() => setIsCreatingGroup(false)}>Cancel</button>
                            <button className={styles.confirmBtn} disabled={!newGroupName.trim() || selectedMemberIds.length === 0} onClick={handleCreateGroup}>Create Group</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
