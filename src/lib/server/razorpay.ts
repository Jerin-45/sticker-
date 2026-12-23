import crypto from "node:crypto";
import Razorpay from "razorpay";

export function getRazorpayServerConfig() {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || "";
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || "";
  const publicKeyId =
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim() ||
    (keyId.startsWith("rzp_") ? keyId : "");

  const isConfigured = Boolean(
    keyId &&
      keySecret &&
      !keyId.includes("your_") &&
      !keySecret.includes("your_")
  );
  const isTestMode = keyId.startsWith("rzp_test_");
  const isLiveKey = keyId.startsWith("rzp_live_");

  return {
    keyId,
    keySecret,
    webhookSecret,
    publicKeyId,
    isConfigured,
    isTestMode,
    isLiveKey,
  };
}

export function createRazorpayClient(): Razorpay {
  const cfg = getRazorpayServerConfig();
  if (!cfg.isConfigured) {
    throw new Error(
      "Razorpay test credentials (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET) are not configured."
    );
  }
  if (cfg.isLiveKey && process.env.ALLOW_LIVE_RAZORPAY !== "true") {
    throw new Error(
      "Live Razorpay keys are blocked until test transactions pass and ALLOW_LIVE_RAZORPAY=true is set."
    );
  }
  return new Razorpay({
    key_id: cfg.keyId,
    key_secret: cfg.keySecret,
  });
}

export function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): boolean {
  const { keySecret, isConfigured } = getRazorpayServerConfig();
  if (!isConfigured || !keySecret) return false;

  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${params.razorpayOrderId}|${params.razorpayPaymentId}`)
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(params.razorpaySignature.trim(), "utf8");
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signatureHeader: string
): boolean {
  const { webhookSecret } = getRazorpayServerConfig();
  if (!webhookSecret || webhookSecret.includes("your_") || !signatureHeader) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(signatureHeader.trim(), "utf8");
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}
