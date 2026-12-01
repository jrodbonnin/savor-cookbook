import assert from 'node:assert/strict';
import test from 'node:test';
import {
  GOOGLE_CALLBACK_PATH,
  googleAuthEnabled,
  googleAuthError,
  googleSignInOptions,
  isGoogleSignInRequest,
} from '../lib/auth/google.ts';

test('Google sign-in requires explicit opt-in', () => {
  for (const value of [undefined, '', '1', 'TRUE', 'false']) {
    assert.equal(googleAuthEnabled(value), false);
  }
  assert.equal(googleAuthEnabled('true'), true);
});

test('both forms use the same session callback and return errors to their own page', () => {
  for (const mode of ['login', 'signup']) {
    const options = googleSignInOptions(mode);
    assert.equal(options.callbackURL, GOOGLE_CALLBACK_PATH);
    assert.equal(options.errorCallbackURL, `/${mode}?google=failed`);
    assert.equal('disableRedirect' in options, false);
    assert.ok(isGoogleSignInRequest(options));
  }
});

test('the app proxy only accepts the Google authorization-code flow with fixed callbacks', () => {
  const options = googleSignInOptions('login');
  for (const body of [
    null,
    [],
    { ...options, provider: 'github' },
    { ...options, callbackURL: 'https://other.example' },
    { ...options, errorCallbackURL: '//other.example' },
    { ...options, newUserCallbackURL: '//other.example' },
    { ...options, idToken: { token: 'untrusted' } },
    { ...options, scopes: ['https://www.googleapis.com/auth/drive.readonly'] },
    { ...options, disableRedirect: true },
    { ...options, additionalParams: { prompt: 'none' } },
    { ...options, additionalParams: { prompt: 'select_account', redirect_uri: 'https://other.example' } },
  ]) {
    assert.equal(isGoogleSignInRequest(body), false);
  }
});

test('OAuth errors display fixed copy without reflecting provider data', () => {
  assert.equal(googleAuthError(undefined, 'access_denied'), '');
  assert.match(googleAuthError('failed', 'access_denied'), /canceled/);
  assert.match(googleAuthError('failed', 'account_not_linked'), /existing Savor account/);
  assert.match(googleAuthError('failed', 'account_not_linked'), /temporarily unavailable/);
  assert.doesNotMatch(googleAuthError('failed', 'account_not_linked'), /select Connect Google/);
  assert.doesNotMatch(googleAuthError('failed', 'private provider detail'), /private provider detail/);
});


// These gates run in the same-origin auth route before the Neon handler.
const { ADULT_ATTESTATION_HEADER, adultAttestationError, adultAttestationOptions } = await import('../lib/auth/age.ts');

test('email signup and both Google entry points require explicit adult self-attestation', async () => {
  for (const endpoint of ['sign-up/email', 'sign-in/social']) {
    for (const value of [undefined, '', 'true', 'false', '17', '18', '18-or-older, false']) {
      const headers = new Headers(value === undefined ? {} : { [ADULT_ATTESTATION_HEADER]: value });
      const response = adultAttestationError(endpoint, headers);
      assert.equal(response.status, 400);
      assert.equal(response.headers.get('cache-control'), 'no-store');
      assert.equal((await response.json()).code, 'ADULT_ATTESTATION_REQUIRED');
    }
    assert.equal(adultAttestationError(endpoint, new Headers(adultAttestationOptions().headers)), null);
  }
});

test('adult gate preserves existing password login, OTP, session restoration, and logout', () => {
  for (const endpoint of ['sign-in/email', 'email-otp/verify-email', 'get-session', 'sign-out']) {
    assert.equal(adultAttestationError(endpoint, new Headers()), null);
  }
});
