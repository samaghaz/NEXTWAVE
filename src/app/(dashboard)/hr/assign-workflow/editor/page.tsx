"use client";

import React, { useState, useEffect } from 'react';
import { Plus, Save, ArrowLeft, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/Button/Button';
import { DataService, WorkflowStage } from '@/lib/data';
import styles from './editor.module.css';

export default function WorkflowEditorPage() {
    const router = useRouter();
    const [stages, setStages] = useState<WorkflowStage[]>([]); // Initialize empty, load from DB
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const loadStages = async () => {
            try {
                const data = await DataService.getWorkflowStages();
                setStages(data);
            } catch (error) {
                console.error("Failed to load stages", error);
            } finally {
                setIsLoading(false);
            }
        };
        loadStages();
    }, []);

    const handleAddStage = () => {
        const newStage: WorkflowStage = {
            id: `stage-${Date.now()}`,
            title: 'New Stage',
            description: 'Description of what happens in this stage',
            steps: ['First step']
        };
        setStages([...stages, newStage]);
    };

    const handleDeleteStage = (id: string) => {
        if (confirm('Are you sure you want to delete this stage?')) {
            setStages(stages.filter(s => s.id !== id));
        }
    };

    const handleSave = async () => {
        try {
            await DataService.saveWorkflowStages(stages);
            alert('Workflow saved successfully!');
            router.push('/hr/assign-workflow');
        } catch (error) {
            console.error("Failed to save workflow", error);
            alert('Failed to save workflow. Please try again.');
        }
    };

    if (isLoading) {
        return <div className={styles.container}>Loading...</div>;
    }

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <div>
                    <Button variant="ghost" onClick={() => router.back()} style={{ marginBottom: '1rem', paddingLeft: 0 }}>
                        <ArrowLeft size={16} style={{ marginRight: '0.5rem' }} />
                        Back to Templates
                    </Button>
                    <h1 className={styles.title}>Edit Workflow</h1>
                    <p className={styles.subtitle}>Standard Onboarding</p>
                </div>
                <div style={{ display: 'flex', gap: '1rem' }}>
                    <Button variant="secondary" onClick={() => router.push('/hr/assign-workflow')}>
                        Cancel
                    </Button>
                    <Button onClick={handleSave}>
                        <Save size={16} style={{ marginRight: '0.5rem' }} />
                        Save Changes
                    </Button>
                </div>
            </header>

            <div className={styles.stageList}>
                {stages.map((stage, index) => (
                    <div key={stage.id} className={styles.stageCard}>
                        <div className={styles.stageNumber}>
                            {index + 1}
                        </div>
                        <div className={styles.stageContent}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                <div>
                                    <h3 className={styles.stageTitle}>{stage.title}</h3>
                                    <p className={styles.stageDescription}>{stage.description}</p>
                                </div>
                                <button
                                    onClick={() => handleDeleteStage(stage.id)}
                                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', padding: '0.5rem' }}
                                    title="Delete Stage"
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>

                            {stage.steps && (
                                <ul className={styles.stepsList}>
                                    {stage.steps.map((step, i) => (
                                        <li key={i} className={styles.stepItem}>• {step}</li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </div>
                ))}

                <button className={styles.addStepButton} onClick={handleAddStage}>
                    <Plus size={20} />
                    Add New Stage
                </button>
            </div>
        </div>
    );
}
