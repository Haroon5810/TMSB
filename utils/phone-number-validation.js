import {
  getCountries,
  getCountryCallingCode,
  isValidPhoneNumber,
} from "libphonenumber-js";

// Convert '+92' to 'PK'
export function getCountryFromCallingCode(callingCode) {
  const code = callingCode.replace("+", "");
  const country = getCountries().find(
    (country) => getCountryCallingCode(country) === code
  );
  console.log("Matched country: ", country); // Log matched country
  return country;
}

// Validate phone number for a given calling code
export function isValidPhoneNumberWithCode(callingCode, phoneNumber) {
  console.log("data Phone Number", callingCode, phoneNumber);
  const country = getCountryFromCallingCode(callingCode);
  console.log("Country", country);
  if (!country) return false;
  const fullNumber = `${callingCode}${phoneNumber}`;
  console.log(isValidPhoneNumber(fullNumber, country));

  return isValidPhoneNumber(fullNumber, country) ?? false;
}
