/**
 * Email templates for TaskFlow
 */

const otpEmailTemplate = (name, otp) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0;padding:0;background-color:#0a0a0f;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
  <div style="max-width:560px;margin:40px auto;background:#12121a;border:1px solid rgba(255,255,255,0.06);border-radius:16px;overflow:hidden;">
    <div style="background:linear-gradient(135deg,#6c5ce7,#a29bfe);padding:32px;text-align:center;">
      <h1 style="margin:0;color:#fff;font-size:24px;">✦ TaskFlow</h1>
    </div>
    <div style="padding:32px;">
      <h2 style="color:#f0f0f5;margin:0 0 16px;">Verify your email</h2>
      <p style="color:#a0a0b8;line-height:1.6;margin:0 0 24px;">
        Hi <strong style="color:#f0f0f5;">${name}</strong>, thanks for signing up! Use the code below to verify your email address.
      </p>
      <div style="text-align:center;margin:32px 0;">
        <div style="display:inline-block;padding:16px 40px;background:rgba(108,92,231,0.12);border:2px dashed rgba(108,92,231,0.4);border-radius:12px;">
          <span style="font-size:36px;font-weight:700;letter-spacing:8px;color:#a29bfe;font-family:'Courier New',Courier,monospace;">${otp}</span>
        </div>
      </div>
      <p style="color:#6b6b80;font-size:13px;line-height:1.5;margin:0;">
        This code expires in <strong>10 minutes</strong>. If you didn't create an account, you can safely ignore this email.
      </p>
    </div>
  </div>
</body>
</html>
`;

const resetPasswordEmailTemplate = (name, resetUrl) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0;padding:0;background-color:#0a0a0f;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
  <div style="max-width:560px;margin:40px auto;background:#12121a;border:1px solid rgba(255,255,255,0.06);border-radius:16px;overflow:hidden;">
    <div style="background:linear-gradient(135deg,#6c5ce7,#a29bfe);padding:32px;text-align:center;">
      <h1 style="margin:0;color:#fff;font-size:24px;">✦ TaskFlow</h1>
    </div>
    <div style="padding:32px;">
      <h2 style="color:#f0f0f5;margin:0 0 16px;">Reset your password</h2>
      <p style="color:#a0a0b8;line-height:1.6;margin:0 0 24px;">
        Hi <strong style="color:#f0f0f5;">${name}</strong>, we received a password reset request for your account. Click the button below to choose a new password.
      </p>
      <div style="text-align:center;margin:32px 0;">
        <a href="${resetUrl}" style="display:inline-block;padding:14px 32px;background:linear-gradient(135deg,#6c5ce7,#a29bfe);color:#fff;text-decoration:none;border-radius:8px;font-weight:600;font-size:15px;">
          Reset Password
        </a>
      </div>
      <p style="color:#6b6b80;font-size:13px;line-height:1.5;margin:0;">
        This link expires in <strong>1 hour</strong>. If you didn't request a password reset, you can safely ignore this email.
      </p>
      <hr style="border:none;border-top:1px solid rgba(255,255,255,0.06);margin:24px 0;">
      <p style="color:#6b6b80;font-size:12px;margin:0;word-break:break-all;">
        If the button doesn't work, copy and paste this link: ${resetUrl}
      </p>
    </div>
  </div>
</body>
</html>
`;

module.exports = { otpEmailTemplate, resetPasswordEmailTemplate };
