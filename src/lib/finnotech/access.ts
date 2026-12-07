/**
 * Scopes granted to FINNOTECH_CLIENT_ID (probed against live Finnotech via gateway).
 * Keep in sync when client scopes change in the Finnotech console.
 */
export const GRANTED_CC_SCOPES = new Set<string>([
  "billing:bill-history-inquiry:get",
  "billing:cc-inquiry-detail:get",
  "billing:cc-inquiry:get",
  "billing:cc-negative-score:get",
  "billing:driving-offense-inquiry:get",
  "card:information:get",
  "credit:ac-sayad-issue-cheque:post",
  "credit:ac-sayad-transfer-cheque:post",
  "credit:assessment-submit-json:post",
  "credit:assessment-submit-pdf:post",
  "credit:cc-assessment-inquiry:get",
  "credit:cc-assessment-submit-json:post",
  "credit:cleared-cheque:get",
  "credit:sayad-serial-inquiry:get",
  "credit:sayad-transfers-chain-inquiry:post",
  "credit:sms-back-cheques:get",
  "credit:sms-cheque-color-inquiry:get",
  "credit:sms-cheque-status-inquiry:post",
  "credit:sms-cleared-cheque:get",
  "credit:sms-facility-inquiry:get",
  "credit:sms-guaranty-inquiry:get",
  "credit:sms-sayad-accept-cheque:post",
  "credit:sms-sayad-cancel-cheque:post",
  "credit:sms-sayad-issue-cheque:post",
  "credit:sms-sayad-issuer-inquiry-cheque:post",
  "credit:sms-sayad-transfer-cheque:post",
  "credit:sms-sayad-transfers-chain-inquiry:post",
  "credit:sms-sayady-cheque-inquiry:get",
  "ecity:cc-postal-code-inquiry:get",
  "ecity:freeway-toll-inquiry:get",
  "ecity:postal-code-inquiry-coordinates:get",
  "ecity:postal-inquiry:get",
  "facility:card-to-deposit:get",
  "facility:card-to-iban:get",
  "facility:cc-deposit-iban:get",
  "facility:cc-nid-inquiry:get",
  "facility:cc-nid-verification:get",
  "facility:finnotext-inquiry:get",
  "facility:finnotext-otp:post",
  "facility:finnotext:post",
  "facility:national-card-image:get",
  "facility:receive-sms:get",
  "facility:shahkar:get",
  "facility:sms-nid-inquiry:get",
  "facility:sms-nid-verification:get",
  "facility:sms-shahkar-send:get",
  "kyb:board-members:get",
  "kyb:company-info:get",
  "kyb:corporate-journal:get",
  "kyb:enamad-inquiry:get",
  "kyb:match-legal-id-with-members:get",
  "kyc:card-owner-verification:post",
  "kyc:cc-license-check-inquiry:post",
  "kyc:compare-live-video-with-national-card-image:post",
  "kyc:compare-video-with-national-card-image:post",
  "kyc:death-status-inquiry:get",
  "kyc:foreigner-id-inquiry:get",
  "kyc:iban-owner-verification:get",
  "kyc:identification-inquiry:get",
  "kyc:ocr-verification:post",
  "kyc:sms-tax-Inquiry:get",
  "kyc:tax-Inquiry:get",
  "kyc:thirdParty-insurance-inquiry:get",
  "messaging:otp-initiate:post",
  "messaging:otp-verify:post",
  "oak:iban-inquiry:get",
  "oak:transfer-to:execute",
  "vehicle:active-plate-numbers:get",
  "vehicle:plate-number-history:get"
]);

/** SMS / AC scopes the client owns (require authorization_sms flow). */
export const GRANTED_SMS_SCOPES = new Set<string>([
  "credit:ac-sayad-issue-cheque:post",
  "credit:ac-sayad-transfer-cheque:post",
  "credit:assessment-inquiry:get",
  "credit:assessment-submit-json:post",
  "credit:assessment-submit-pdf:post",
  "credit:sms-back-cheques:get",
  "credit:sms-cheque-color-inquiry:get",
  "credit:sms-cheque-status-inquiry:post",
  "credit:sms-cleared-cheque:get",
  "credit:sms-facility-inquiry:get",
  "credit:sms-guaranty-inquiry:get",
  "credit:sms-sayad-accept-cheque:post",
  "credit:sms-sayad-cancel-cheque:post",
  "credit:sms-sayad-issue-cheque:post",
  "credit:sms-sayad-issuer-inquiry-cheque:post",
  "credit:sms-sayad-transfer-cheque:post",
  "credit:sms-sayad-transfers-chain-inquiry:post",
  "credit:sms-sayady-cheque-inquiry:get",
  "facility:sms-nid-inquiry:get",
  "facility:sms-nid-verification:get",
  "kyc:sms-tax-Inquiry:get",
  "oak:transfer-to:execute"
]);

/** Dangerous money-moving scopes — never list in the consumer app. */
export const BLOCKED_SCOPES = new Set<string>([
  "oak:transfer-to:execute",
]);

export function isScopeGranted(scope: string, grantType: "client_credentials" | "authorization_sms"): boolean {
  if (!scope || BLOCKED_SCOPES.has(scope)) return false;
  if (grantType === "authorization_sms") return GRANTED_SMS_SCOPES.has(scope) || GRANTED_CC_SCOPES.has(scope);
  return GRANTED_CC_SCOPES.has(scope);
}

/** Service ids wired through api.ir when Finnotech lacks the scope. */
export const APIIR_SERVICE_IDS = new Set<string>([
  "kyc-cc-sana-inquiry-get",
  "facility-shahkar-verify-get",
  "facility-card-to-iban-v2",
  "credit-v2-clients-client-id-users-user-back-cheques-get-cheques-get",
  "kyc-identification-inquiry",
]);
