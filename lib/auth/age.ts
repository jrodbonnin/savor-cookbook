// Self-attestation only: no date of birth, identity evidence, or age verification.
// Google sign-in can also create an account, even when started on /login.
export const ADULT_ATTESTATION_HEADER = 'x-savor-adult-attestation';
export const ADULT_ATTESTATION_MESSAGE = 'Please confirm that you are 18 or older before creating an account or continuing with Google.';

export function adultAttestationRequired(endpoint: string) {
  return endpoint === 'sign-up/email' || endpoint === 'sign-in/social';
}

export function adultAttestationError(endpoint: string, headers: Headers) {
  if (!adultAttestationRequired(endpoint) || headers.get(ADULT_ATTESTATION_HEADER) === '18-or-older') return null;
  return Response.json({ code: 'ADULT_ATTESTATION_REQUIRED', message: ADULT_ATTESTATION_MESSAGE }, {
    status: 400,
    headers: { 'Cache-Control': 'no-store' },
  });
}

export function adultAttestationOptions() {
  return { headers: { [ADULT_ATTESTATION_HEADER]: '18-or-older' } };
}
