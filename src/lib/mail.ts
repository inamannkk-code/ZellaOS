import nodemailer from 'nodemailer';

const smtpHost = process.env.SMTP_HOST || 'smtp.hostinger.com';
const smtpPort = parseInt(process.env.SMTP_PORT || '465');
const smtpSecure = process.env.SMTP_SECURE !== 'false';
const smtpUser = process.env.SMTP_USER || 'services@itcraact.com';
const smtpPass = process.env.SMTP_PASS || '[AvaBkjF7';
const smtpFromName = process.env.SMTP_FROM_NAME || 'ZellaOS Operator';

const transporter = nodemailer.createTransport({
  host: smtpHost,
  port: smtpPort,
  secure: smtpSecure,
  auth: {
    user: smtpUser,
    pass: smtpPass
  }
});

async function sendMail(to: string, subject: string, htmlContent: string) {
  try {
    const info = await transporter.sendMail({
      from: `"${smtpFromName}" <${smtpUser}>`,
      to,
      subject,
      html: htmlContent
    });
    console.log(`Mail dispatched to ${to}: MessageID=${info.messageId}`);
    return true;
  } catch (err) {
    console.error(`Failed to dispatch mail to ${to}:`, err);
    return false;
  }
}

export async function sendWelcomeEmail(to: string, username: string) {
  const subject = 'Welcome to ZellaOS Enterprise!';
  const htmlContent = `
    <div style="font-family: Arial, sans-serif; background-color: #0d0f12; color: #f3f4f6; padding: 40px; border-radius: 12px; max-width: 600px; margin: 0 auto; border: 1px solid #1f2937;">
      <h1 style="color: #6366f1; border-bottom: 2px solid #1f2937; padding-bottom: 20px;">Welcome to ZellaOS</h1>
      <p style="font-size: 16px; line-height: 1.6;">Hello ${username},</p>
      <p style="font-size: 16px; line-height: 1.6;">Your ZellaOS account has been successfully created. You now have access to our secure enterprise-grade trading operating system.</p>
      <p style="font-size: 16px; line-height: 1.6;">Use your dashboard to sync broker accounts, run advanced portfolio metrics, and access our AI trading assistant.</p>
      <div style="margin-top: 30px; border-top: 1px solid #1f2937; padding-top: 20px; font-size: 12px; color: #9ca3af;">
        This email was sent automatically by ZellaOS Operator. If you did not sign up, please contact security@zellaos.local.
      </div>
    </div>
  `;
  return await sendMail(to, subject, htmlContent);
}

export async function sendVerificationOTPEmail(to: string, code: string) {
  const subject = 'Verify your ZellaOS Account';
  const htmlContent = `
    <div style="font-family: Arial, sans-serif; background-color: #0d0f12; color: #f3f4f6; padding: 40px; border-radius: 12px; max-width: 600px; margin: 0 auto; border: 1px solid #1f2937;">
      <h1 style="color: #6366f1; text-align: center;">Account Verification</h1>
      <p style="font-size: 16px; line-height: 1.6; text-align: center;">Please use the following One-Time Password (OTP) to verify your account email address:</p>
      <div style="background-color: #1f2937; border-radius: 8px; padding: 20px; margin: 25px 0; text-align: center;">
        <span style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #6366f1;">${code}</span>
      </div>
      <p style="font-size: 14px; color: #9ca3af; text-align: center;">This code will expire in 15 minutes.</p>
    </div>
  `;
  return await sendMail(to, subject, htmlContent);
}

export async function sendPasswordResetEmail(to: string, code: string) {
  const subject = 'ZellaOS Password Reset Request';
  const htmlContent = `
    <div style="font-family: Arial, sans-serif; background-color: #0d0f12; color: #f3f4f6; padding: 40px; border-radius: 12px; max-width: 600px; margin: 0 auto; border: 1px solid #1f2937;">
      <h1 style="color: #ef4444; text-align: center;">Password Reset Request</h1>
      <p style="font-size: 16px; line-height: 1.6; text-align: center;">A password reset was requested for your ZellaOS account. Use the following reset OTP code:</p>
      <div style="background-color: #1f2937; border-radius: 8px; padding: 20px; margin: 25px 0; text-align: center;">
        <span style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #ef4444;">${code}</span>
      </div>
      <p style="font-size: 14px; color: #9ca3af; text-align: center;">If you did not request this reset, please change your credentials immediately or notify administrator.</p>
    </div>
  `;
  return await sendMail(to, subject, htmlContent);
}

export async function sendTicketNotificationEmail(to: string, ticketId: string, ticketSubject: string, status: string, details: string) {
  const subject = `[ZellaOS Support Desk] Update on Ticket ${ticketId}`;
  const htmlContent = `
    <div style="font-family: Arial, sans-serif; background-color: #0d0f12; color: #f3f4f6; padding: 40px; border-radius: 12px; max-width: 600px; margin: 0 auto; border: 1px solid #1f2937;">
      <h2 style="color: #6366f1;">Support Ticket Update</h2>
      <p style="font-size: 16px;"><strong>Ticket ID:</strong> ${ticketId}</p>
      <p style="font-size: 16px;"><strong>Subject:</strong> ${ticketSubject}</p>
      <p style="font-size: 16px;"><strong>Current Status:</strong> <span style="background-color: #1e1b4b; color: #a5b4fc; padding: 4px 8px; border-radius: 4px;">${status}</span></p>
      <div style="background-color: #1f2937; padding: 15px; border-radius: 6px; margin: 20px 0; font-size: 15px; line-height: 1.5;">
        ${details}
      </div>
      <p style="font-size: 14px; color: #9ca3af;">Please login to your ZellaOS account dashboard to reply or track ticket progress.</p>
    </div>
  `;
  return await sendMail(to, subject, htmlContent);
}

export async function sendInvoiceEmail(to: string, username: string, planName: string, amount: number, gst: number, total: number, couponApplied?: string) {
  const subject = 'Your ZellaOS Invoice & Billing Statement';
  const htmlContent = `
    <div style="font-family: Arial, sans-serif; background-color: #0d0f12; color: #f3f4f6; padding: 40px; border-radius: 12px; max-width: 600px; margin: 0 auto; border: 1px solid #1f2937;">
      <h1 style="color: #6366f1; border-bottom: 2px solid #1f2937; padding-bottom: 20px;">Payment Invoice</h1>
      <p style="font-size: 16px;">Thank you for your purchase, ${username}!</p>
      <p style="font-size: 16px;">Your subscription has been successfully activated. Here is your transaction breakdown:</p>
      
      <table style="width: 100%; border-collapse: collapse; margin: 25px 0; font-size: 16px;">
        <tr style="border-bottom: 1px solid #374151;">
          <th style="text-align: left; padding: 8px; color: #9ca3af;">Item</th>
          <th style="text-align: right; padding: 8px; color: #9ca3af;">Amount</th>
        </tr>
        <tr>
          <td style="padding: 8px;">${planName} Subscription</td>
          <td style="text-align: right; padding: 8px;">₹${amount.toFixed(2)}</td>
        </tr>
        ${couponApplied ? `
        <tr>
          <td style="padding: 8px; color: #10b981;">Discount Coupon (${couponApplied})</td>
          <td style="text-align: right; padding: 8px; color: #10b981;">Applied</td>
        </tr>
        ` : ''}
        <tr>
          <td style="padding: 8px;">GST (18%)</td>
          <td style="text-align: right; padding: 8px;">₹${gst.toFixed(2)}</td>
        </tr>
        <tr style="border-top: 2px solid #6366f1; font-weight: bold; font-size: 18px;">
          <td style="padding: 12px 8px; color: #6366f1;">Total Paid</td>
          <td style="text-align: right; padding: 12px 8px; color: #6366f1;">₹${total.toFixed(2)}</td>
        </tr>
      </table>

      <p style="font-size: 14px; color: #9ca3af; text-align: center; margin-top: 30px;">ZellaOS Enterprise Billing. All rights reserved.</p>
    </div>
  `;
  return await sendMail(to, subject, htmlContent);
}
