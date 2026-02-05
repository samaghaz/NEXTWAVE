"use client";

import React, { useState, Suspense, useRef, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { User, Users, ChevronLeft, Loader2, UserPlus, LogIn } from "lucide-react";
import { Button } from "@/components/Button/Button";
import { Input } from "@/components/Input/Input";
import { AuthService } from "@/lib/auth";
import { DataService } from "@/lib/data";
import { Html5Qrcode } from "html5-qrcode";
import styles from "./login.module.css";

function LoginForm() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const role = searchParams.get("role") || "employee";
    const isHR = role.toLowerCase() === "hr";

    // ---------------- STATE ----------------
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [fullName, setFullName] = useState("");
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [autoLoginStatus, setAutoLoginStatus] = useState<string | null>(null);
    const [showManual, setShowManual] = useState(false);
    const [cameraActive, setCameraActive] = useState(false);
    const [scanTimeout, setScanTimeout] = useState(false);

    // HR Mode: 'signin' or 'signup'
    const [hrMode, setHrMode] = useState<'signin' | 'signup'>('signin');

    const scannerRef = useRef<Html5Qrcode | null>(null);
    const isProcessingRef = useRef(false);
    const timerRef = useRef<NodeJS.Timeout | null>(null);

    // ---------------- CAMERA INIT ----------------
    useEffect(() => {
        if (isHR || showManual || autoLoginStatus || scanTimeout) return;

        let isMounted = true;
        let startTimeoutId: NodeJS.Timeout;

        // Reset processing state on mount
        isProcessingRef.current = false;

        const initCamera = async () => {
            // Small delay to allow layout to settle and handle Strict Mode double-mount
            await new Promise(resolve => setTimeout(resolve, 100));

            if (!isMounted) return;

            // Cleanup any existing instance just in case
            if (scannerRef.current) {
                try {
                    await stopCamera();
                } catch (e) { console.warn("Cleanup error", e); }
            }
            // Double check mounted after cleanup
            if (!isMounted) return;

            const reader = document.getElementById("reader");
            if (!reader) return;

            // Safe clear
            reader.innerHTML = "";

            const scanner = new Html5Qrcode("reader");
            scannerRef.current = scanner;

            try {
                // Use facingMode: "environment" by default which is more robust
                await scanner.start(
                    { facingMode: "environment" },
                    { fps: 10, aspectRatio: 1.0 },
                    onScanSuccess,
                    onScanFailure
                );

                if (isMounted) {
                    setCameraActive(true);
                    setError("");

                    if (timerRef.current) clearTimeout(timerRef.current);
                    timerRef.current = setTimeout(handleScanTimeout, 20000); // 20s timeout
                } else {
                    // If unmounted during start, stop immediately
                    // checking isScanning might throw if not fully started, but stop() wraps it usually
                    cleanupScanner(scanner);
                }
            } catch (err: any) {
                if (isMounted) {
                    // Check for AbortError or the specific message
                    const errorMessage = err?.message || "";
                    if (err.name === 'AbortError' || errorMessage.includes("interrupted")) {
                        // These are expected during rapid navigation/unmounts
                        console.log("Camera access interrupted (benign)");
                    } else {
                        console.warn("Camera start failed", err);
                        setError("Camera access failed. Please check permissions.");
                        setScanTimeout(true);
                    }
                }
            }
        };

        // Trigger initialization
        startTimeoutId = setTimeout(initCamera, 50);

        return () => {
            isMounted = false;
            clearTimeout(startTimeoutId);
            // We use a separate cleanup function that doesn't depend on state closure
            if (scannerRef.current) {
                cleanupScanner(scannerRef.current);
                scannerRef.current = null;
            }
        };
    }, [isHR, showManual, autoLoginStatus, scanTimeout]);

    // ---------------- STOP CAMERA ----------------
    // logic separated for use in effect cleanup
    const cleanupScanner = async (scannerInstance: Html5Qrcode) => {
        try {
            // Try to stop if it thinks it's scanning
            if (scannerInstance && scannerInstance.isScanning) {
                await scannerInstance.stop();
            }
            await scannerInstance.clear();
        } catch (err) {
            console.warn("Scanner cleanup warning:", err);
        }
    };

    const stopCamera = async () => {
        if (timerRef.current) clearTimeout(timerRef.current);

        // 1. Capture ANY video elements currently in the DOM *before* we stop the library.
        const videos = Array.from(document.querySelectorAll('video'));
        const streamsToStop: MediaStream[] = [];

        videos.forEach(video => {
            if (video.srcObject) {
                streamsToStop.push(video.srcObject as MediaStream);
            }
        });

        // 2. Force stop the library instance we have
        if (scannerRef.current) {
            await cleanupScanner(scannerRef.current);
            scannerRef.current = null;
        }

        // 3. Brute-force kill: Stop all tracks
        streamsToStop.forEach(stream => {
            try {
                stream.getTracks().forEach(track => {
                    track.stop();
                    track.enabled = false;
                });
            } catch (e) { console.warn("Stream stop error", e) }
        });

        setCameraActive(false);
        isProcessingRef.current = false;
    };

    // ---------------- TIMEOUT ----------------
    const handleScanTimeout = async () => {
        await stopCamera();
        setScanTimeout(true);
    };

    const handleRetry = () => {
        setScanTimeout(false);
        setError("");
        isProcessingRef.current = false;
    };

    // ---------------- QR SUCCESS ----------------
    const onScanSuccess = async (decodedText: string) => {
        if (isProcessingRef.current) return;
        isProcessingRef.current = true;

        if (timerRef.current) clearTimeout(timerRef.current);

        try {
            const url = new URL(decodedText);
            const id = url.searchParams.get("id");
            if (id) await handleAutoLogin(id);
            else throw new Error();
        } catch {
            if (decodedText.startsWith("emp-")) {
                await handleAutoLogin(decodedText);
            } else {
                setError("Invalid QR Code");
                isProcessingRef.current = false;
            }
        }
    };

    // ---------------- QR FAILURE ----------------
    const onScanFailure = (error: any) => {
        // no-op
    };

    // ---------------- AUTO LOGIN ----------------
    const handleAutoLogin = async (id: string) => {
        // Update UI immediately
        setAutoLoginStatus("Logging in...");
        setIsLoading(true);

        // Stop camera hardware
        await stopCamera();

        try {
            const result = await AuthService.loginById(id);
            if (result.success && result.user) {
                localStorage.setItem("current_user_id", result.user.id);
                router.push("/employee");
            } else {
                setError(`Employee not found (${id})`);
                setAutoLoginStatus(null);
                setScanTimeout(true); // Stop scanning so user sees error
                isProcessingRef.current = false;
            }
        } catch {
            setError("Login failed. Please try again.");
            setAutoLoginStatus(null);
            setScanTimeout(true); // Stop scanning so user sees error
            isProcessingRef.current = false;
        } finally {
            setIsLoading(false);
        }
    };

    // ---------------- HR SIGN UP ----------------
    const handleHRSignup = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        // Validation
        if (!fullName.trim()) {
            setError("Please enter your full name");
            return;
        }
        if (!username.trim()) {
            setError("Please enter a username");
            return;
        }
        if (password.length < 4) {
            setError("Password must be at least 4 characters");
            return;
        }
        if (password !== confirmPassword) {
            setError("Passwords do not match");
            return;
        }

        setIsLoading(true);

        try {
            const result = await DataService.createHRAccount({
                username: username.trim(),
                password,
                name: fullName.trim(),
            });

            if (result.success && result.account) {
                localStorage.setItem("current_user_id", result.account.id);
                localStorage.setItem("current_user_name", result.account.name);
                router.push("/hr");
            } else {
                setError(result.error || "Failed to create account");
            }
        } catch {
            setError("Unexpected error. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    // ---------------- HR SIGN IN ----------------
    const handleHRLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        if (!username.trim() || !password.trim()) {
            setError("Please enter username and password");
            return;
        }

        setIsLoading(true);

        try {
            const result = await DataService.loginHR(username.trim(), password);
            if (result.success && result.account) {
                localStorage.setItem("current_user_id", result.account.id);
                localStorage.setItem("current_user_name", result.account.name);
                router.push("/hr");
            } else {
                setError(result.error || "Invalid credentials");
            }
        } catch {
            setError("Unexpected error. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    // ---------------- EMPLOYEE MANUAL LOGIN ----------------
    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError("");

        try {
            const result = await AuthService.login(username, role);
            if (result.success && result.user) {
                localStorage.setItem("current_user_id", result.user.id);
                router.push(result.user.role === "HR" ? "/hr" : "/employee");
            } else setError("Login failed");
        } catch {
            setError("Unexpected error");
        } finally {
            setIsLoading(false);
        }
    };

    // Reset form when switching modes
    const switchMode = (mode: 'signin' | 'signup') => {
        setHrMode(mode);
        setError("");
        setUsername("");
        setPassword("");
        setConfirmPassword("");
        setFullName("");
    };

    // ---------------- UI ----------------
    return (
        <div className={styles.container}>
            <Link href="/" className={styles.backLink}>
                <ChevronLeft size={20} /> Back
            </Link>

            <div className={styles.card}>
                <div className={styles.header}>
                    {isHR ? <Users size={32} /> : <User size={32} />}
                    <h1>{isHR ? "HR Portal" : "Employee Login"}</h1>
                </div>

                {/* HR Mode Toggle */}
                {isHR && (
                    <div className={styles.modeToggle}>
                        <button
                            className={`${styles.modeBtn} ${hrMode === 'signin' ? styles.active : ''}`}
                            onClick={() => switchMode('signin')}
                        >
                            <LogIn size={16} />
                            Sign In
                        </button>
                        <button
                            className={`${styles.modeBtn} ${hrMode === 'signup' ? styles.active : ''}`}
                            onClick={() => switchMode('signup')}
                        >
                            <UserPlus size={16} />
                            Create Account
                        </button>
                    </div>
                )}

                {/* QR Scanner */}
                {!isHR && !showManual && !autoLoginStatus && !scanTimeout && (
                    <div className={styles.scannerWrapper}>
                        {error && (
                            <div className={styles.errorMessage} style={{ marginBottom: '1rem', maxWidth: '300px' }}>
                                {error}
                            </div>
                        )}
                        <div className={styles.scannerCard}>
                            <div className={styles.cameraBox}>
                                <div id="reader" className={styles.camera} />

                                {!cameraActive && (
                                    <div className={styles.cameraLoading}>
                                        <Loader2 className="animate-spin" size={28} />
                                    </div>
                                )}
                            </div>

                            <p className={styles.scannerHint}>
                                Place the QR code inside the frame
                            </p>
                        </div>
                    </div>
                )}

                {/* Timeout */}
                {scanTimeout && (
                    <div className={styles.timeoutCard}>
                        <p className={styles.timeoutTitle}>Scanning timed out</p>
                        <p className={styles.timeoutDesc}>Could not detect a QR code. Please ensure it is well-lit and within the frame.</p>
                        <Button onClick={handleRetry} size="sm" variant="outline">
                            Retry scanning
                        </Button>
                    </div>
                )}

                {/* HR Sign In Form */}
                {isHR && hrMode === 'signin' && (
                    <form onSubmit={handleHRLogin} className={styles.form}>
                        {error && <div className={styles.errorMessage}>{error}</div>}
                        <Input
                            label="Username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="Enter your username"
                        />
                        <Input
                            label="Password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter your password"
                        />
                        <Button type="submit" isLoading={isLoading} className={styles.submitButton}>
                            Sign In
                        </Button>
                    </form>
                )}

                {/* HR Sign Up Form */}
                {isHR && hrMode === 'signup' && (
                    <form onSubmit={handleHRSignup} className={styles.form}>
                        {error && <div className={styles.errorMessage}>{error}</div>}
                        <Input
                            label="Full Name"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="e.g. Sarah Johnson"
                        />
                        <Input
                            label="Username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="Choose a username"
                        />
                        <Input
                            label="Password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Create a password"
                        />
                        <Input
                            label="Confirm Password"
                            type="password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Confirm your password"
                        />
                        <Button type="submit" isLoading={isLoading} className={styles.submitButton}>
                            Create Account
                        </Button>
                    </form>
                )}

                {/* Employee Manual Login */}
                {!isHR && showManual && (
                    <form onSubmit={handleLogin} className={styles.form}>
                        {error && <div className={styles.errorMessage}>{error}</div>}
                        <Input label="Username" value={username} onChange={(e) => setUsername(e.target.value)} />
                        <Input label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
                        <Button type="submit" isLoading={isLoading} className={styles.submitButton}>Sign In</Button>
                    </form>
                )}
            </div>
        </div>
    );
}

export default function LoginPage() {
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <LoginForm />
        </Suspense>
    );
}
