// Email service for OTP delivery
export const sendOTP = async (email, otp) => {
  console.log(`OTP for ${email}: ${otp}`);
  return Promise.resolve();
};
