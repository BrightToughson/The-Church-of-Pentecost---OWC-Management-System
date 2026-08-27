import { Platform } from 'react-native';

const RESEND_API_KEY = process.env.EXPO_PUBLIC_RESEND_API_KEY;

// Resend blocks client-side web requests (CORS). 
// For local testing on web, you can use a "CORS Unblock" browser extension.
const resendUrl = 'https://api.resend.com/emails';

export const sendAdminApplicationEmail = async (name: string, email: string, phone: string, reason: string) => {
  try {
    const response = await fetch(resendUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: 'OWC Management <onboarding@resend.dev>', // Resend test domain
        to: ['delivery@resend.dev'], // Send to yourself in test mode, or change to a real admin email
        subject: 'New Admin Application - OWC Management System',
        html: `
          <h2>New Admin Application Received</h2>
          <p><strong>Name:</strong> ${name}</p>
          <p><strong>Email:</strong> ${email}</p>
        <p><strong>Phone:</strong> ${phone}</p>
        <p><strong>Reason/Role:</strong> ${reason}</p>
        <br/>
        <p>Please review this application in your Supabase dashboard or reply to this email.</p>
      `,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to send email');
  }

  return await response.json();
  } catch (error) {
    console.error('Error sending email:', error);
    throw error;
  }
};

export const sendEmailOtp = async (email: string, otp: string, name: string) => {
  const response = await fetch(resendUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${RESEND_API_KEY}`,
    },
    body: JSON.stringify({
      from: 'OWC Management <onboarding@resend.dev>',
      to: [email], // Note: Free tier restricts sending to verified emails only
      subject: 'Your Verification Code - OWC Management',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #333;">
          <h2 style="color: #003366;">Verification Code</h2>
          <p>Hello ${name ? name : "there"},</p>
          <p>Your verification code is: <strong><span style="font-size: 24px; color: #003366;">${otp}</span></strong></p>
          <p>If you did not request this code, please ignore this email.</p>
          <br/>
          <p style="color: #888; font-size: 12px;">Church of Pentecost — Oyarifa Worship Centre</p>
        </div>
      `,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to send OTP email');
  }

  return await response.json();
};
