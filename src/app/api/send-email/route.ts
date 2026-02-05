import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { employee, qrCodeUrl, config } = body;

        if (config.authMethod === 'graph') {
            const { tenantId, clientId, clientSecret, user } = config;
            if (!tenantId || !clientId || !clientSecret) {
                return NextResponse.json({ error: 'Missing Microsoft Graph credentials (Tenant ID, Client ID, Secret)' }, { status: 400 });
            }

            // 1. Get Access Token
            const tokenParams = new URLSearchParams();
            tokenParams.append('client_id', clientId);
            tokenParams.append('scope', 'https://graph.microsoft.com/.default');
            tokenParams.append('client_secret', clientSecret);
            tokenParams.append('grant_type', 'client_credentials');

            const tokenRes = await fetch(`https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: tokenParams
            });

            const tokenData = await tokenRes.json();
            if (!tokenRes.ok || !tokenData.access_token) {
                console.error('Graph Token Error:', tokenData);
                return NextResponse.json({ error: `Failed to authenticate with Microsoft: ${tokenData.error_description || tokenData.error}` }, { status: 401 });
            }

            const accessToken = tokenData.access_token;

            if (body.verifyOnly) {
                return NextResponse.json({ success: true, message: 'Microsoft Graph Connection Verified ✅' });
            }

            // 2. Send Email via Graph API
            const base64Data = qrCodeUrl.split('base64,')[1];

            const emailPayload = {
                message: {
                    subject: 'Your Onboarding QR Code',
                    body: {
                        contentType: 'HTML',
                        content: `
                            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 12px; padding: 40px; color: #111827;">
                                <h2 style="color: #3b82f6; margin-bottom: 24px;">We’re excited to have you join us, ${employee.name}!</h2>
                                <p style="font-size: 16px; line-height: 1.6;">Please use the QR code sent to you to log in to your employee onboarding account.</p>
                                
                                <div style="text-align: center; margin: 40px 0;">
                                    <img src="cid:qrcode" alt="QR Code" style="width: 250px; height: 250px; border: 4px solid #f3f4f6; border-radius: 8px;" />
                                </div>

                                ${config.appUrl ? `
                                <div style="text-align: center; margin-bottom: 30px;">
                                    <a href="${config.appUrl}/login?role=employee&id=${employee.id}" style="display: inline-block; background-color: #3b82f6; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: bold; font-size: 16px;">
                                        Access Onboarding Portal
                                    </a>
                                </div>
                                ` : ''}
                                
                                <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 40px 0;" />
                                <p style="font-size: 12px; color: #9ca3af; text-align: center;">This is an automated message.</p>
                            </div>
                        `
                    },
                    toRecipients: [
                        {
                            emailAddress: {
                                address: employee.email
                            }
                        }
                    ],
                    attachments: [
                        {
                            "@odata.type": "#microsoft.graph.fileAttachment",
                            name: "qrcode.png",
                            contentType: "image/png",
                            contentBytes: base64Data,
                            isInline: true,
                            contentId: "qrcode"
                        }
                    ]
                },
                saveToSentItems: "true"
            };

            const sendRes = await fetch(`https://graph.microsoft.com/v1.0/users/${user}/sendMail`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(emailPayload)
            });

            if (!sendRes.ok) {
                const sendError = await sendRes.json();
                console.error('Graph Send Error:', sendError);
                return NextResponse.json({ error: `Graph API Error: ${sendError.error?.message}` }, { status: 500 });
            }

            return NextResponse.json({ success: true, message: `QR code sent to ${employee.email} via Microsoft Graph` });
        }

        // --- Standard SMTP / Nodemailer Fallback ---

        // Check verification for SMTP (Verify Connection)
        if (body.verifyOnly && config) {
            const isOAuth = config.authMethod === 'oauth' && config.provider === 'gmail';
            const isSecure = config.secure ?? (config.port === '465');

            let authConfig: any = {};
            if (isOAuth) {
                authConfig = {
                    type: 'OAuth2',
                    user: config.user,
                    clientId: config.clientId,
                    clientSecret: config.clientSecret,
                    refreshToken: config.refreshToken,
                };
            } else {
                authConfig = {
                    user: config.user,
                    pass: config.pass,
                };
            }

            const transporter = nodemailer.createTransport({
                host: config.host || 'smtp.gmail.com',
                port: parseInt(config.port) || 465,
                secure: isSecure,
                auth: authConfig,
                tls: {
                    // ciphers: 'SSLv3', // Removing this as it can break connection to modern Office 365
                    rejectUnauthorized: false
                }
            } as any);

            await transporter.verify();
            return NextResponse.json({ success: true, message: 'SMTP Connection verified successfully' });
        }

        if (!employee || !qrCodeUrl || !config) {
            return NextResponse.json({ error: 'Missing required configuration' }, { status: 400 });
        }

        const isOAuth = config.authMethod === 'oauth' && config.provider === 'gmail';
        const isSecure = config.secure ?? (config.port === '465');

        let authConfig: any = {};
        if (isOAuth) {
            authConfig = {
                type: 'OAuth2',
                user: config.user,
                clientId: config.clientId,
                clientSecret: config.clientSecret,
                refreshToken: config.refreshToken,
            };
        } else {
            authConfig = {
                user: config.user,
                pass: config.pass,
            };
        }

        const transporter = nodemailer.createTransport({
            host: config.host || 'smtp.gmail.com',
            port: parseInt(config.port) || 465,
            secure: isSecure,
            auth: authConfig,
            tls: {
                rejectUnauthorized: false
            }
        } as any);

        // Split the Base64 URL to get the actual data
        const base64Data = qrCodeUrl.split('base64,')[1];

        const mailOptions = {
            from: `"Onboarding System" <${config.user}>`,
            to: employee.email,
            subject: 'Your Onboarding QR Code',
            html: `
                <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 12px; padding: 40px; color: #111827;">
                    <h2 style="color: #3b82f6; margin-bottom: 24px;">We’re excited to have you join us, ${employee.name}!</h2>
                    <p style="font-size: 16px; line-height: 1.6;">Please use the QR code sent to you to log in to your employee onboarding account.</p>
                    
                    <div style="text-align: center; margin: 40px 0;">
                        <img src="cid:qrcode" alt="QR Code" style="width: 250px; height: 250px; border: 4px solid #f3f4f6; border-radius: 8px;" />
                    </div>

                    ${config.appUrl ? `
                    <div style="text-align: center; margin-bottom: 30px;">
                        <a href="${config.appUrl}/login?role=employee&id=${employee.id}" style="display: inline-block; background-color: #3b82f6; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: bold; font-size: 16px;">
                            Access Onboarding Portal
                        </a>
                        <p style="margin-top: 10px; font-size: 13px; color: #6b7280;">or manually visit: ${config.appUrl}/login</p>
                    </div>
                    ` : ''}


                    
                    <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 40px 0;" />
                    <p style="font-size: 12px; color: #9ca3af; text-align: center;">This is an automated message. If you have any questions, please contact the HR department.</p>
                </div>
            `,
            attachments: [
                {
                    filename: 'qrcode.png',
                    content: base64Data,
                    encoding: 'base64',
                    cid: 'qrcode' // Matches the src="cid:qrcode" in HTML
                }
            ]
        };

        try {
            await transporter.sendMail(mailOptions);

            return NextResponse.json({
                success: true,
                message: `QR code sent to ${employee.email}`
            });
        } catch (sendError: any) {
            console.error('Nodemailer Send Error:', sendError);

            let errorMessage = sendError.message || 'Failed to send email';

            // Handle specific SMTP Auth errors
            if (sendError.code === 'EAUTH' || sendError.response?.includes('535') || sendError.response?.includes('5.7.3')) {
                errorMessage = 'Authentication Failed. Please check: 1) Your password is correct. 2) If 2FA is on, use an App Password. 3) For Work/School accounts, SMTP might be disabled by admin.';
            }

            return NextResponse.json({ error: errorMessage }, { status: 401 });
        }

    } catch (error: any) {
        console.error('Email API Error:', error);
        return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
    }
}
