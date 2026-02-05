
import QRCode from 'qrcode';

/**
 * Generates a QR code for a given employee ID.
 * The QR code can point to a specific onboarding link or just contain the ID.
 */
export const generateEmployeeQRCode = async (employeeId: string): Promise<string> => {
    try {
        // Try to get configured App URL from settings
        let baseUrl = window.location.origin;
        try {
            const configStr = localStorage.getItem('email_config');
            if (configStr) {
                const config = JSON.parse(configStr);
                if (config.appUrl && config.appUrl.trim()) {
                    baseUrl = config.appUrl.trim();
                }
            }
        } catch (e) {
            console.warn('Could not read email_config for appUrl', e);
        }

        // The QR code points to the login page with the employee ID as a parameter
        const onboardingUrl = `${baseUrl}/login?role=employee&id=${employeeId}`;
        const qrCodeDataUrl = await QRCode.toDataURL(onboardingUrl, {
            width: 400,
            margin: 2,
            color: {
                dark: '#000000',
                light: '#ffffff',
            },
        });
        return qrCodeDataUrl;
    } catch (err) {
        console.error('Failed to generate QR code', err);
        throw err;
    }
};
