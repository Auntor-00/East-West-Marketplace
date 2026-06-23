import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
});

export async function sendOTPEmail(to: string, otp: string): Promise<boolean> {
  try {
    await transporter.sendMail({
      from: `"East West Marketplace" <${process.env.GMAIL_USER}>`,
      to,
      subject: 'Your EWU Marketplace Login Code',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
          <div style="text-align: center; margin-bottom: 24px;">
            <h1 style="color: #1e40af; margin: 0;">East West Marketplace</h1>
            <p style="color: #64748b; margin-top: 4px;">Campus Marketplace for EWU Students</p>
          </div>
          <div style="background: #f8fafc; border-radius: 12px; padding: 24px; text-align: center;">
            <p style="margin: 0 0 16px; color: #334155;">Your verification code is:</p>
            <div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #1e40af; padding: 16px; background: white; border-radius: 8px; display: inline-block;">
              ${otp}
            </div>
            <p style="margin: 16px 0 0; color: #64748b; font-size: 14px;">
              This code expires in 5 minutes. Do not share it with anyone.
            </p>
          </div>
          <p style="text-align: center; color: #94a3b8; font-size: 12px; margin-top: 24px;">
            If you didn't request this code, please ignore this email.
          </p>
        </div>
      `,
    });
    return true;
  } catch (error) {
    console.error('Failed to send OTP email:', error);
    return false;
  }
}
