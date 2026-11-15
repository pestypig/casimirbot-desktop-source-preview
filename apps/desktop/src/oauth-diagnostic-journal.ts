import { appendFileSync, existsSync, statSync, writeFileSync } from 'node:fs';

export type OAuthDiagnosticEvent =
  | 'received' | 'step_up_handled' | 'rejected' | 'completion_published' | 'transport_failed'
  | 'rejected_authorization_denied' | 'rejected_link_intent_expired'
  | 'rejected_link_intent_not_found' | 'rejected_verified_identity_mismatch'
  | 'rejected_provider_subject_conflict' | 'rejected_other'
  | 'rejected_room_account_identity_mismatch' | 'rejected_account_link_identity_mismatch'
  | 'rejected_signed_tenant_claim_missing' | 'rejected_invalid_callback'
  | 'process_entry' | 'second_instance' | 'callback_unrecognized';

const events = new Set<OAuthDiagnosticEvent>([
  'received', 'step_up_handled', 'rejected', 'completion_published', 'transport_failed',
  'rejected_authorization_denied', 'rejected_link_intent_expired',
  'rejected_link_intent_not_found', 'rejected_verified_identity_mismatch',
  'rejected_provider_subject_conflict', 'rejected_other',
  'rejected_room_account_identity_mismatch', 'rejected_account_link_identity_mismatch',
  'rejected_signed_tenant_claim_missing', 'rejected_invalid_callback',
  'process_entry', 'second_instance', 'callback_unrecognized',
]);

export function oauthRejectionDiagnosticEvent(code: unknown): OAuthDiagnosticEvent {
  switch (code) {
    case 'authorization_denied': return 'rejected_authorization_denied';
    case 'link_intent_expired': return 'rejected_link_intent_expired';
    case 'link_intent_not_found': return 'rejected_link_intent_not_found';
    case 'verified_identity_mismatch': return 'rejected_verified_identity_mismatch';
    case 'provider_subject_conflict': return 'rejected_provider_subject_conflict';
    case 'room_account_identity_mismatch': return 'rejected_room_account_identity_mismatch';
    case 'account_link_identity_mismatch': return 'rejected_account_link_identity_mismatch';
    case 'signed_tenant_claim_missing': return 'rejected_signed_tenant_claim_missing';
    case 'invalid_callback': return 'rejected_invalid_callback';
    default: return 'rejected_other';
  }
}

export function appendOAuthDiagnostic(filePath: string, event: OAuthDiagnosticEvent): void {
  if (!events.has(event)) return;
  try {
    // Independent of noisy service output. Only fixed events enter this journal.
    if (existsSync(filePath) && statSync(filePath).size >= 64 * 1024) {
      writeFileSync(filePath, '', { mode: 0o600 });
    }
    appendFileSync(filePath, `${new Date().toISOString()} ${event}\n`, { mode: 0o600 });
  } catch {
    // Diagnostic I/O cannot interrupt authorization handling.
  }
}
