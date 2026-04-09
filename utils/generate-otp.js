export const generateOTP = () => {
  const oneTimePassword = Math.floor(100000 + Math.random() * 900000);
  return oneTimePassword;
};
