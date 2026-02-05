"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { DataService, EmployeeGroup, Employee } from '@/lib/data';
import { Plus, Users, Pencil, Trash2, Search, Settings, Mail, Copy, CheckSquare, Square, ExternalLink } from 'lucide-react';
import { Button } from '@/components/Button/Button';
import { Input } from '@/components/Input/Input';
import { Modal } from '@/components/Modal/Modal';

export default function GroupsPage() {
    const [groups, setGroups] = useState<EmployeeGroup[]>([]);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [filteredGroups, setFilteredGroups] = useState<EmployeeGroup[]>([]);
    const [searchQuery, setSearchQuery] = useState('');

    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<'info' | 'members'>('info');
    const [editingGroup, setEditingGroup] = useState<EmployeeGroup | null>(null);
    const [formData, setFormData] = useState({ name: '', description: '', memberIds: [] as string[] });

    // Member Management State
    const [memberSearchQuery, setMemberSearchQuery] = useState('');

    useEffect(() => {
        loadData();
    }, []);

    useEffect(() => {
        const filtered = groups.filter(g =>
            g.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (g.description || '').toLowerCase().includes(searchQuery.toLowerCase())
        );
        setFilteredGroups(filtered);
    }, [searchQuery, groups]);

    const loadData = async () => {
        const [g, e] = await Promise.all([
            DataService.getGroups(),
            DataService.getEmployees()
        ]);
        setGroups(g);
        setFilteredGroups(g);
        setEmployees(e);
    };

    // --- Actions ---

    const handleOpenCreate = () => {
        setEditingGroup(null);
        setFormData({ name: '', description: '', memberIds: [] });
        setActiveTab('info');
        setMemberSearchQuery('');
        setIsModalOpen(true);
    };

    const handleOpenEdit = (group: EmployeeGroup, tab: 'info' | 'members' = 'info') => {
        setEditingGroup(group);
        setFormData({
            name: group.name,
            description: group.description || '',
            memberIds: [...group.memberIds]
        });
        setActiveTab(tab);
        setMemberSearchQuery('');
        setIsModalOpen(true);
    };

    const handleDuplicate = async (group: EmployeeGroup) => {
        const newGroup: EmployeeGroup = {
            id: 'group-' + Date.now(),
            name: `${group.name} (Copy)`,
            description: group.description,
            memberIds: [...group.memberIds]
        };
        await DataService.addGroup(newGroup);
        setGroups([...groups, newGroup]);
    };

    const handleEmailGroup = (group: EmployeeGroup) => {
        const groupMembers = employees.filter(e => group.memberIds.includes(e.id));
        const emails = groupMembers.map(e => e.email).filter(Boolean);
        if (emails.length > 0) {
            window.location.href = `mailto:?bcc=${emails.join(',')}&subject=${encodeURIComponent(group.name)} Team Update`;
        } else {
            alert('No members with email addresses found in this group.');
        }
    };

    const handleDelete = async (groupId: string, groupName: string) => {
        if (confirm(`Are you sure you want to delete "${groupName}"?`)) {
            await DataService.deleteGroup(groupId);
            const newGroups = groups.filter(g => g.id !== groupId);
            setGroups(newGroups);
        }
    };

    const handleSubmit = async () => {
        if (!formData.name) return;

        if (editingGroup) {
            // Update existing
            const updatedGroup: EmployeeGroup = {
                ...editingGroup,
                name: formData.name,
                description: formData.description,
                memberIds: formData.memberIds
            };
            await DataService.updateGroup(updatedGroup);
            setGroups(groups.map(g => g.id === updatedGroup.id ? updatedGroup : g));
        } else {
            // Create new
            const newGroup: EmployeeGroup = {
                id: 'group-' + Date.now(),
                name: formData.name,
                description: formData.description,
                memberIds: formData.memberIds
            };
            await DataService.addGroup(newGroup);
            setGroups([...groups, newGroup]);
        }

        setIsModalOpen(false);
    };

    // --- Member Logic ---

    const toggleMember = (empId: string) => {
        if (formData.memberIds.includes(empId)) {
            setFormData({ ...formData, memberIds: formData.memberIds.filter(id => id !== empId) });
        } else {
            setFormData({ ...formData, memberIds: [...formData.memberIds, empId] });
        }
    };

    const toggleRoleGroup = (role: string, roleMemberIds: string[]) => {
        const allSelected = roleMemberIds.every(id => formData.memberIds.includes(id));

        if (allSelected) {
            // Deselect all
            setFormData({
                ...formData,
                memberIds: formData.memberIds.filter(id => !roleMemberIds.includes(id))
            });
        } else {
            // Select all
            const newIds = new Set([...formData.memberIds, ...roleMemberIds]);
            setFormData({
                ...formData,
                memberIds: Array.from(newIds)
            });
        }
    };

    // --- Helpers ---

    const getInitials = (name: string) => {
        return name
            .split(' ')
            .map(part => part[0])
            .join('')
            .toUpperCase()
            .slice(0, 2);
    };

    const getMemberPreview = (memberIds: string[]) => {
        if (memberIds.length === 0) return null;
        const previewMembers = memberIds.slice(0, 4);
        const remaining = memberIds.length - 4;

        // Get names of remaining members for tooltip
        const remainingNames = memberIds.slice(4)
            .map(id => employees.find(e => e.id === id)?.name)
            .filter(Boolean)
            .join('\n');

        return (
            <div style={{ display: 'flex', alignItems: 'center' }}>
                <div style={{ display: 'flex', marginLeft: '10px' }}>
                    {previewMembers.map((id, index) => {
                        const emp = employees.find(e => e.id === id);
                        if (!emp) return null;
                        return (
                            <div key={id} style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '50%',
                                background: `hsl(${index * 60 + 200}, 70%, 85%)`,
                                color: `hsl(${index * 60 + 200}, 80%, 30%)`,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '0.75rem',
                                fontWeight: '600',
                                border: '2px solid white',
                                marginLeft: '-10px',
                                position: 'relative',
                                zIndex: 10 - index
                            }}
                                title={emp.name}
                            >
                                {getInitials(emp.name)}
                            </div>
                        );
                    })}
                    {remaining > 0 && (
                        <div style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            background: '#f1f5f9',
                            color: '#64748b',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '0.75rem',
                            fontWeight: '600',
                            border: '2px solid white',
                            marginLeft: '-10px',
                            zIndex: 1,
                            cursor: 'help'
                        }}
                            title={remainingNames}
                        >
                            +{remaining}
                        </div>
                    )}
                </div>
            </div>
        );
    };

    // Filter and group employees for the member selection list
    const filteredEmployees = employees.filter(emp =>
        emp.name.toLowerCase().includes(memberSearchQuery.toLowerCase()) ||
        emp.email.toLowerCase().includes(memberSearchQuery.toLowerCase()) ||
        (emp.role || '').toLowerCase().includes(memberSearchQuery.toLowerCase())
    );

    // Group employees by role
    const employeesByRole: Record<string, Employee[]> = filteredEmployees.reduce((acc, emp) => {
        const role = emp.role || 'Unassigned';
        if (!acc[role]) acc[role] = [];
        acc[role].push(emp);
        return acc;
    }, {} as Record<string, Employee[]>);

    const sortedRoles = Object.keys(employeesByRole).sort();

    return (
        <div style={{ padding: '2.5rem', maxWidth: '1200px', margin: '0 auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <div>
                    <h1 style={{ fontSize: '1.8rem', fontWeight: 'bold', marginBottom: '0.5rem' }}>Employee Groups</h1>
                    <p style={{ color: '#64748b' }}>Manage groups of employees for easier workflow assignment.</p>
                </div>
                <Button onClick={handleOpenCreate}>
                    <Plus size={18} style={{ marginRight: '0.5rem' }} />
                    Create Group
                </Button>
            </div>

            {/* Search Bar */}
            <div style={{ marginBottom: '2rem', position: 'relative', maxWidth: '400px' }}>
                <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                <input
                    type="text"
                    placeholder="Search groups..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{
                        width: '100%',
                        padding: '0.75rem 1rem 0.75rem 2.75rem',
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                        fontSize: '0.95rem',
                        outline: 'none',
                        transition: 'border-color 0.2s'
                    }}
                    onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                    onBlur={(e) => e.target.style.borderColor = '#e2e8f0'}
                />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '1.5rem' }}>
                {filteredGroups.length === 0 ? (
                    <div style={{ gridColumn: '1 / -1', padding: '3rem', textAlign: 'center', background: '#f8fafc', borderRadius: '16px', border: '1px dashed #e2e8f0' }}>
                        <Users size={48} style={{ margin: '0 auto 1rem', color: '#cbd5e1' }} />
                        <h3 style={{ color: '#475569', fontWeight: '600' }}>No groups found</h3>
                        <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>Try adjusting your search or create a new group.</p>
                    </div>
                ) : filteredGroups.map(group => (
                    <div key={group.id} style={{
                        background: 'white',
                        padding: '0', // Removing padding for structure
                        borderRadius: '16px',
                        border: '1px solid #e2e8f0',
                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
                        transition: 'transform 0.2s, box-shadow 0.2s',
                        display: 'flex',
                        flexDirection: 'column',
                        overflow: 'hidden'
                    }}>
                        {/* Card Header */}
                        <div style={{ padding: '1.5rem 1.5rem 1rem 1.5rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                    <div style={{
                                        padding: '0.75rem',
                                        background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
                                        borderRadius: '12px',
                                        color: '#2563eb',
                                        boxShadow: '0 2px 4px rgba(37, 99, 235, 0.1)'
                                    }}>
                                        <Users size={20} />
                                    </div>
                                    <div>
                                        <h3 style={{ fontWeight: '700', fontSize: '1.1rem', color: '#1e293b' }}>{group.name}</h3>
                                        <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                                            {group.memberIds.filter(id => employees.some(e => e.id === id)).length} members
                                        </span>
                                    </div>
                                </div>
                                <div style={{ display: 'flex', gap: '0.25rem' }}>
                                    <button onClick={() => handleEmailGroup(group)} style={{ padding: '0.5rem', borderRadius: '8px', border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748b' }} title="Email Team">
                                        <Mail size={16} />
                                    </button>
                                    <button onClick={() => handleDuplicate(group)} style={{ padding: '0.5rem', borderRadius: '8px', border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748b' }} title="Duplicate Group">
                                        <Copy size={16} />
                                    </button>
                                    <button onClick={() => handleDelete(group.id, group.name)} style={{ padding: '0.5rem', borderRadius: '8px', border: 'none', background: 'transparent', cursor: 'pointer', color: '#ef4444' }} title="Delete Group">
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>

                            <p style={{ color: '#64748b', fontSize: '0.9rem', lineHeight: '1.5', marginBottom: '1rem', minHeight: '2.7rem' }}>
                                {group.description || 'No description provided.'}
                            </p>
                        </div>

                        {/* Card Footer / Actions */}
                        <div style={{
                            background: '#f8fafc',
                            padding: '1rem 1.5rem',
                            borderTop: '1px solid #f1f5f9',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginTop: 'auto'
                        }}>
                            <div style={{ flex: 1 }}>
                                {getMemberPreview(group.memberIds)}
                            </div>

                            <div style={{ display: 'flex', gap: '0.75rem' }}>
                                <button
                                    onClick={() => handleOpenEdit(group, 'info')}
                                    style={{
                                        fontSize: '0.8rem',
                                        color: '#64748b',
                                        fontWeight: '600',
                                        background: 'none',
                                        border: 'none',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.25rem'
                                    }}
                                >
                                    <Settings size={14} /> Edit
                                </button>
                                <div style={{ width: '1px', background: '#cbd5e1', height: '16px', alignSelf: 'center' }} />
                                <button
                                    onClick={() => handleOpenEdit(group, 'members')}
                                    style={{
                                        fontSize: '0.8rem',
                                        color: '#3b82f6',
                                        fontWeight: '600',
                                        background: 'none',
                                        border: 'none',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.25rem'
                                    }}
                                >
                                    <Users size={14} /> Manage Members
                                </button>
                                <div style={{ width: '1px', background: '#cbd5e1', height: '16px', alignSelf: 'center' }} />
                                <Link
                                    href={`/hr/groups/${group.id}`}
                                    style={{
                                        fontSize: '0.8rem',
                                        color: '#10b981',
                                        fontWeight: '600',
                                        background: 'none',
                                        border: 'none',
                                        cursor: 'pointer',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.25rem',
                                        textDecoration: 'none'
                                    }}
                                >
                                    <ExternalLink size={14} /> Open
                                </Link>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} maxWidth="600px">
                <div style={{ display: 'flex', flexDirection: 'column', height: '100%', maxHeight: '80vh' }}>
                    {/* Modal Header */}
                    <div style={{ padding: '1.5rem 1.5rem 1rem 1.5rem', borderBottom: '1px solid #f1f5f9' }}>
                        <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '0.5rem', color: '#1e293b' }}>
                            {editingGroup ? 'Edit Group' : 'Create New Group'}
                        </h2>

                        {/* Tabs */}
                        <div style={{ display: 'flex', gap: '1.5rem', marginTop: '1.5rem' }}>
                            <button
                                onClick={() => setActiveTab('info')}
                                style={{
                                    paddingBottom: '0.75rem',
                                    background: 'none',
                                    border: 'none',
                                    borderBottom: activeTab === 'info' ? '2px solid #3b82f6' : '2px solid transparent',
                                    color: activeTab === 'info' ? '#3b82f6' : '#64748b',
                                    fontWeight: '600',
                                    cursor: 'pointer',
                                    fontSize: '0.95rem',
                                    transition: 'all 0.2s'
                                }}
                            >
                                General Info
                            </button>
                            <button
                                onClick={() => setActiveTab('members')}
                                style={{
                                    paddingBottom: '0.75rem',
                                    background: 'none',
                                    border: 'none',
                                    borderBottom: activeTab === 'members' ? '2px solid #3b82f6' : '2px solid transparent',
                                    color: activeTab === 'members' ? '#3b82f6' : '#64748b',
                                    fontWeight: '600',
                                    cursor: 'pointer',
                                    fontSize: '0.95rem',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.5rem',
                                    transition: 'all 0.2s'
                                }}
                            >
                                Members <span style={{ background: '#eff6ff', color: '#3b82f6', fontSize: '0.7rem', padding: '2px 6px', borderRadius: '10px' }}>{formData.memberIds.filter(id => employees.some(e => e.id === id)).length}</span>
                            </button>
                        </div>
                    </div>

                    {/* Modal Body - Tab Content */}
                    <div style={{ padding: '1.5rem', overflowY: 'auto' }}>
                        {activeTab === 'info' ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', marginBottom: '0.5rem', color: '#475569' }}>Group Name</label>
                                    <Input value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} placeholder="e.g. Engineering Team" />
                                </div>
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', marginBottom: '0.5rem', color: '#475569' }}>Description</label>
                                    <Input value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} placeholder="Describe the purpose of this group" />
                                </div>
                                <div style={{ padding: '1rem', background: '#f8fafc', borderRadius: '8px', border: '1px dashed #e2e8f0' }}>
                                    <p style={{ fontSize: '0.875rem', color: '#64748b' }}>
                                        <strong>Tip:</strong> You can manage members in the "Members" tab. Groups can be used to assign workflows to specific departments or project teams.
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                                <div style={{ position: 'relative', marginBottom: '1rem' }}>
                                    <Search size={14} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                                    <input
                                        type="text"
                                        placeholder="Find employees by name, email or role..."
                                        value={memberSearchQuery}
                                        onChange={(e) => setMemberSearchQuery(e.target.value)}
                                        style={{
                                            width: '100%',
                                            padding: '0.5rem 1rem 0.5rem 2.25rem',
                                            borderRadius: '8px',
                                            border: '1px solid #e2e8f0',
                                            fontSize: '0.875rem',
                                            outline: 'none'
                                        }}
                                    />
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                    {sortedRoles.length === 0 ? (
                                        <p style={{ color: '#94a3b8', fontSize: '0.875rem', textAlign: 'center', padding: '1rem' }}>No matching employees found.</p>
                                    ) : sortedRoles.map(role => {
                                        const roleMembers = employeesByRole[role];
                                        const allSelected = roleMembers.every(m => formData.memberIds.includes(m.id));

                                        return (
                                            <div key={role}>
                                                <div style={{
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    alignItems: 'center',
                                                    marginBottom: '0.75rem',
                                                    paddingBottom: '0.5rem',
                                                    borderBottom: '1px solid #f1f5f9'
                                                }}>
                                                    <h4 style={{ fontSize: '0.8rem', fontWeight: '700', textTransform: 'uppercase', color: '#94a3b8', letterSpacing: '0.05em' }}>
                                                        {role} <span style={{ fontWeight: '400', color: '#cbd5e1' }}>({roleMembers.length})</span>
                                                    </h4>
                                                    <button
                                                        onClick={() => toggleRoleGroup(role, roleMembers.map(m => m.id))}
                                                        style={{
                                                            fontSize: '0.75rem',
                                                            color: '#3b82f6',
                                                            background: 'none',
                                                            border: 'none',
                                                            cursor: 'pointer',
                                                            fontWeight: '600'
                                                        }}
                                                    >
                                                        {allSelected ? 'Deselect All' : 'Select All'}
                                                    </button>
                                                </div>

                                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                                                    {roleMembers.map(emp => (
                                                        <div key={emp.id}
                                                            onClick={() => toggleMember(emp.id)}
                                                            style={{
                                                                padding: '0.5rem 0.75rem',
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                gap: '0.75rem',
                                                                cursor: 'pointer',
                                                                background: formData.memberIds.includes(emp.id) ? '#eff6ff' : 'white',
                                                                borderRadius: '8px',
                                                                border: formData.memberIds.includes(emp.id) ? '1px solid #bfdbfe' : '1px solid #e2e8f0',
                                                                transition: 'all 0.1s'
                                                            }}>
                                                            <div style={{
                                                                color: formData.memberIds.includes(emp.id) ? '#3b82f6' : '#cbd5e1',
                                                                display: 'flex',
                                                                alignItems: 'center'
                                                            }}>
                                                                {formData.memberIds.includes(emp.id) ? <CheckSquare size={18} /> : <Square size={18} />}
                                                            </div>
                                                            <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                                                                <span style={{ fontSize: '0.85rem', fontWeight: '500', color: '#1e293b', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>{emp.name}</span>
                                                                <span style={{ fontSize: '0.7rem', color: '#64748b', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>{emp.email}</span>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Modal Footer */}
                    <div style={{ padding: '1.5rem', borderTop: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fafbfc' }}>
                        <div>
                            {activeTab === 'members' && (
                                <span style={{ fontSize: '0.85rem', color: '#64748b' }}>
                                    {formData.memberIds.filter(id => employees.some(e => e.id === id)).length} employees selected
                                </span>
                            )}
                        </div>
                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <Button variant="ghost" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                            <Button onClick={handleSubmit}>{editingGroup ? 'Save Changes' : 'Create Group'}</Button>
                        </div>
                    </div>
                </div>
            </Modal>
        </div>
    );
}
