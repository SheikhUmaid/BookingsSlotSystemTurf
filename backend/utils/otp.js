const OTP_API_URL = "https://apitxt.com/api/sendOTP";

class OTPServiceError extends Error {
  constructor(message, options) {
    super(message, options);
    this.name = "OTPServiceError";
  }
}

/**
 * Send an OTP using the apitxt.com API.
 *
 * @param {string} mobile - Recipient mobile number.
 * @param {string} otp - OTP to send.
 * @param {object} [options]
 * @param {string} [options.channel] - Optional SMS channel.
 * @param {string} [options.templateId] - Optional template ID.
 * @param {string} [options.country] - Optional country code.
 * @param {string} [options.templateName] - Optional template name.
 * @param {string} [options.projectRefId] - Optional project reference ID.
 * @param {number} [options.timeout=10] - HTTP request timeout in seconds.
 * @returns {Promise<object>} Parsed JSON response from the API.
 * @throws {TypeError|RangeError} If required inputs are invalid.
 * @throws {OTPServiceError} If the API request fails.
 */
async function sendOtp(
  mobile,
  otp,
  {
    channel,
    templateId,
    country,
    templateName,
    projectRefId,
    timeout = 10,
  } = {}
) {
  const authkey = process.env.APITXT_AUTHKEY;

  if (!authkey) {
    throw new OTPServiceError(
      "APITXT_AUTHKEY environment variable is not configured."
    );
  }

  // Basic validation
  mobile = String(mobile).trim();
  otp = String(otp).trim();

  if (!/^\d+$/.test(mobile)) {
    throw new TypeError("Mobile number must contain only digits.");
  }

  if (!/^\d{6,8}$/.test(otp)) {
    throw new RangeError("OTP must be a numeric value between 6 and 8 digits.");
  }

  const params = new URLSearchParams({ authkey, mobile, otp });

  // Add optional parameters only when provided
  const optionalParams = {
    channel,
    template_id: templateId,
    country,
    template_name: templateName,
    project_ref_id: projectRefId,
  };

  for (const [key, value] of Object.entries(optionalParams)) {
    if (value !== undefined && value !== null) {
      params.append(key, value);
    }
  }

  let response;
  try {
    response = await fetch(`${OTP_API_URL}?${params.toString()}`, {
      method: "GET",
      signal: AbortSignal.timeout(timeout * 1000),
    });
  } catch (err) {
    if (err.name === "TimeoutError" || err.name === "AbortError") {
      throw new OTPServiceError("OTP API request timed out.", { cause: err });
    }
    throw new OTPServiceError(`OTP API request failed: ${err.message}`, {
      cause: err,
    });
  }

  // Equivalent of response.raise_for_status()
  if (!response.ok) {
    throw new OTPServiceError(
      `OTP API request failed: ${response.status} ${response.statusText}`
    );
  }

  try {
    return await response.json();
  } catch (err) {
    throw new OTPServiceError("OTP API returned an invalid JSON response.", {
      cause: err,
    });
  }
}

export { sendOtp, OTPServiceError };