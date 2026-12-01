import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Leaf } from 'lucide-react';
import { Brand } from '@/components/brand';

export const metadata: Metadata = {
  title: 'Privacy Policy — Savor Cookbook',
  description: 'How Savor Cookbook handles account information, Google sign-in, recipes, AI processing, payments, cookies, and privacy requests.',
};

export default function PrivacyPage() {
  return <div className="account-page">
    <header className="container account-header">
      <Brand/>
      <Link className="account-back" href="/"><ArrowLeft size={15}/> Back to Savor</Link>
    </header>
    <main className="container privacy-main" id="main">
      <div className="eyebrow"><Leaf size={14}/> SAVOR COOKBOOK</div>
      <h1>Privacy Policy</h1>
      <p className="privacy-intro">A clear look at the information behind your account and cookbook.</p>
      <p className="privacy-date">Proposed policy for review · Updated November 30, 2026</p>

      <aside className="privacy-review" aria-label="Details awaiting confirmation">
        <strong>Publication review: decisions still required</strong>
        <p>This draft describes Savor&apos;s current functionality. Owner review is still required for provider terms, retention, international processing, and the production OpenAI project. The 18+ checkbox is self-attestation, not age verification. This notice remains while material publication questions are unresolved.</p>
      </aside>

      <nav className="privacy-contents" aria-label="Privacy policy sections">
        <a href="#about">About Savor</a>
        <a href="#accounts">Accounts and Google</a>
        <a href="#recipes">Recipes and AI</a>
        <a href="#payments">Payments</a>
        <a href="#cookies">Cookies and technical data</a>
        <a href="#providers">Service providers</a>
        <a href="#retention">Storage and retention</a>
        <a href="#choices">Your choices and contact</a>
        <a href="#international">US and international review</a>
      </nav>

      <section id="about">
        <h2>1. About Savor</h2>
        <p>Savor Cookbook is a recipe-organizing web application currently operated in the United States as a college SaaS project by José Andrés Rodríguez Bonnin. It provides personal cookbooks, AI-assisted recipe extraction from pasted text and supported public video descriptions or captions, account sign-in, and a test-mode Premium membership. Meal planning and grocery lists are not implemented yet. Savor is intended for adults aged 18 years and older and is available to users internationally, with a worldwide intended audience.</p>
        <p>Savor asks for an 18+ self-declaration before email/password signup and before Google sign-in, which can also create a new account. We do not collect full dates of birth or verify age. This confirmation is checked for the request through Savor&apos;s authentication interface and is not saved as a permanent age-verification or consent record. Existing password accounts are not re-verified. If you believe a person under 18 has an account, contact the project owner for review.</p>
        <p>Contact the project owner at <a href="mailto:jrodbonnin@gmail.com">jrodbonnin@gmail.com</a> with privacy questions or requests about your information.</p>
      </section>

      <section id="accounts">
        <h2>2. Accounts and Google sign-in</h2>
        <p>When you create an account, Savor and its authentication provider, Neon Managed Better Auth, process your name, email address, account identifier, verification status, and account timestamps. Neon manages password credentials when you use email and password.</p>
        <p>If you choose Google sign-in, Google provides your basic account identity, email address, and profile information, which may include your name and profile image. The sign-in request uses the openid, email, and profile permissions. We use this information to authenticate you and associate your cookbook and membership with your Neon user ID.</p>
        <p>Neon&apos;s authentication records can contain provider account identifiers, OAuth tokens and their expiry information, and granted scopes. Session records contain session identifiers, expiry information, and technical fields such as IP address and browser user agent. These records support authentication and account security.</p>
        <p>Connecting Google to an existing password account is currently unavailable. Continue using your existing sign-in method if Google reports that the account is not linked.</p>
      </section>

      <section id="recipes">
        <h2>3. Recipes and AI processing</h2>
        <p>When you use the recipe importer, your pasted caption, transcript, or recipe description—or the retrieved video title and public description/caption—is sent to OpenAI with recipe-extraction instructions. The source sent to the extractor is limited to 6,000 characters; long retrieved sources are shortened and labeled. Review what you submit and avoid sensitive information or other people&apos;s personal information.</p>
        <p>For YouTube videos and Shorts, Savor uses YouTube API Services to retrieve the public video title, description, and availability/duration metadata. Your submitted video ID is sent to Google from Savor&apos;s server. This lookup uses the project&apos;s API access, not additional permissions to your Google account. It does not retrieve spoken audio, subtitles, or video frames. Descriptions without sufficient ingredients and cooking directions require manual caption/transcript entry. See the <a href="https://www.youtube.com/t/terms">YouTube Terms of Service</a> and <a href="https://policies.google.com/privacy">Google Privacy Policy</a>.</p>
        <p>For full public TikTok video URLs, Savor requests the video page from its server and uses the creator caption when accessible; platform restrictions may prevent retrieval. Shortened TikTok share links must first be opened and replaced with the full video URL. Instagram importing requires you to paste the caption or transcript. Savor does not automatically retrieve Instagram content, download video/audio, inspect frames, or follow links to external recipe pages. Visiting an original video link sends a browser request to that platform under its own terms and privacy practices.</p>
        <p>Savor uses OpenAI&apos;s Responses API and sends store: false to request that responses not be stored for later API retrieval. This is separate from abuse-monitoring retention. OpenAI&apos;s published documentation describes default abuse-monitoring logs that may include prompts and responses and are retained for up to 30 days, with longer retention possible for legal or safety reasons. Savor does not claim Zero Data Retention or special abuse-monitoring controls. See <a href="https://developers.openai.com/api/docs/guides/your-data">OpenAI&apos;s data controls</a>.</p>
        <p>Optional API data sharing is disabled in the owner&apos;s reviewed Personal organization, including its Savor project. However, the project associated with Savor&apos;s production API credential has not been conclusively matched to that reviewed project. Until that match is verified, we do not claim that production inputs and outputs are excluded from optional training data sharing. The store: false setting does not determine optional data-sharing settings.</p>
        <p>Savor stores generated drafts in Neon for retry protection, even before you select Save. Import records include your user ID, request ID, a hash of the import input, processing status, error codes, timestamps, the generated recipe, and the source text used for extraction. Video imports also store the normalized original URL, platform, title, retrieval/pasted-source labels, and whether the source was shortened. Retrieved text can include information about the creator. Usage records track daily attempts and the time of the last attempt to control costs and abuse.</p>
        <p>When you save a recipe, Savor stores its title, ingredients, quantities, instructions, cooking time, notes, AI-inference labels, original source text, video-source information when present, your user ID, and creation and update times. Editing a saved recipe updates that stored record. Cookbook access is checked against the signed-in user ID. AI output and estimates are Savor-generated content, not statements or endorsements from YouTube, TikTok, Instagram, or a video creator.</p>
        <p>The professor&apos;s demo account is shared. Anyone with its login can see that account&apos;s saved recipes and use its shared import allowance. Avoid saving personal information in the demo cookbook.</p>
      </section>

      <section id="payments">
        <h2>4. Stripe and Premium membership</h2>
        <p>The current $7.99/month Premium subscription integration uses Stripe Sandbox and accepts test payment details, not real charges. Use Stripe&apos;s test card information when trying this subscription checkout. Stripe hosts the checkout and customer portal pages and processes the information you enter there.</p>
        <p>Savor sends your Neon user ID to Stripe as customer, checkout, and subscription metadata so membership can be matched to your account. Savor stores Stripe customer, checkout, subscription, price, and processed-event identifiers, along with subscription status, invoice status, billing-period dates, and cancellation information. Full card details are entered on Stripe&apos;s hosted pages rather than stored in Savor&apos;s application tables.</p>
        <p>Stripe&apos;s handling of information and cookies on its pages is described in the <a href="https://stripe.com/privacy">Stripe Privacy Policy</a>.</p>
      </section>

      <section id="cookies">
        <h2>5. Cookies, sessions, and technical data</h2>
        <p>Savor uses session cookies, a signed session cache, and temporary OAuth state and challenge information to keep you signed in and protect the sign-in process. Neon&apos;s SDK manages authentication cookies; server session cookies use HttpOnly protections and Secure protections in HTTPS production. Sessions can remain active between visits until they expire or you log out. Clearing or blocking cookies can prevent sign-in from working.</p>
        <p>Hosting and authentication services process technical request information, which can include IP addresses, browser information, request paths, timestamps, and error or security logs. Savor&apos;s application error handlers use general error messages, but infrastructure logging and retention are controlled separately by the providers.</p>
        <p>The application currently includes no advertising or analytics SDK. Google and Stripe apply their own cookie practices on their pages. Homepage photographs load from Unsplash, which receives the browser request and associated technical information, such as IP address and browser or referrer headers sent by your browser.</p>
      </section>

      <section id="providers">
        <h2>6. Who processes information</h2>
        <p>Savor uses service providers to deliver the features you choose. Vercel hosts the website, Neon provides the database and authentication, Google provides Google sign-in, YouTube API Services, and Gmail for the published contact inbox, TikTok receives server requests for public creator captions, OpenAI processes pasted or retrieved recipe text, Stripe provides test subscription checkout and membership management, and Unsplash serves homepage images. Instagram receives a browser request if you choose to visit a source link; Savor&apos;s current Instagram fallback does not fetch its content.</p>
        <p>The project owner has administrative access to support and maintain the service. Provider operations, security processes, support access, and legal obligations are governed by their applicable terms and policies. Personal data may be processed by providers in different countries, including countries outside your own and outside the European Economic Area or United Kingdom. Privacy protections may differ between countries. This policy does not specify provider processing locations, backup retention periods, or contractual transfer safeguards that have not been verified. Refer to the providers’ current notices for their practices.</p>
        <ul className="privacy-provider-links">
          <li><a href="https://vercel.com/legal/privacy-notice">Vercel Privacy Notice</a></li>
          <li><a href="https://neon.com/privacy-policy">Neon&apos;s privacy notice</a></li>
          <li><a href="https://policies.google.com/privacy">Google Privacy Policy</a></li>
          <li><a href="https://www.tiktok.com/legal/page/us/privacy-policy/en">TikTok Privacy Policy</a></li>
          <li><a href="https://privacycenter.instagram.com/policy">Instagram Privacy Policy</a></li>
          <li><a href="https://developers.openai.com/api/docs/guides/your-data">OpenAI API data controls</a></li>
          <li><a href="https://stripe.com/privacy">Stripe Privacy Policy</a></li>
          <li><a href="https://unsplash.com/privacy">Unsplash Privacy Policy</a></li>
        </ul>
      </section>

      <section id="retention">
        <h2>7. Storage and retention</h2>
        <p>Account and recipe records are currently retained without an automatic deletion schedule. The application also has no automatic purge schedule for cached imports, retained video-source descriptions/metadata, usage records, or billing records, and no scheduled refresh of stored YouTube API data. A separate retention schedule for privacy-request correspondence has not yet been established. Its interface currently has no account or recipe deletion control. Logging out or revoking Google access does not remove these records. You can contact the project owner to request access, correction, or deletion. These statements describe current behavior; they do not assert that the retention practices meet every applicable legal or provider requirement.</p>
        <p>Privacy requests are reviewed manually, and deletion requires administrator assistance after ownership is verified. The owner reviews the account and associated recipe, import, usage, authentication, and billing records, including copies in testing branches where applicable. Some records may need to be retained for security, billing reconciliation, or applicable legal obligations; any limits on a request will be explained. Provider logs, backups, and recovery history may remain after active application records are removed. We do not promise a specific deletion deadline or that all backups or provider records can be immediately erased.</p>
      </section>

      <section id="choices">
        <h2>8. Your choices and privacy requests</h2>
        <p>You can review and edit saved recipes, choose whether to use the AI importer, log out, and manage or cancel a test subscription through Stripe&apos;s customer portal. You can also review or revoke Savor&apos;s Google access in your <a href="https://myaccount.google.com/connections">Google Account connections</a>. Revoking access may prevent future Google sign-in while leaving your Savor records in place.</p>
        <p>For access, correction, deletion, or other privacy requests, email <a href="mailto:jrodbonnin@gmail.com">jrodbonnin@gmail.com</a>. Include the email associated with your account and describe your request. Keep passwords, authentication codes, and payment details out of the message. The project owner verifies account ownership before disclosing or changing private account data. Verification may involve confirmation through the email already registered to the account and, where available, a fresh sign-in through the normal Savor login page. Do not send your password or login codes to the project owner. If ownership cannot be established safely, the request may require further review. No voluntary completion deadline is promised here; any applicable statutory response obligations still need to be followed.</p>
        <p>If you contact the project owner, your email address, message, request details, and ownership-verification correspondence are processed to respond and keep a record of how the request was handled. Messages sent to the published Gmail address are processed by Google&apos;s email service. Avoid including unnecessary sensitive information.</p>
        <p>Depending on applicable law and the circumstances, you may have rights to access, correct, or delete your data; restrict processing; obtain a portable copy; or object to processing. Where processing relies on consent, you may be able to withdraw it without affecting earlier lawful processing. You may also have the right to complain to a relevant data-protection authority. Contact the project owner to exercise a right or ask which authority is relevant. These rights can have conditions and exceptions; this policy does not claim compliance with a particular privacy law.</p>
      </section>

      <section id="international">
        <h2>9. US and international users: publication review</h2>
        <p>Savor is operated in the United States. The owner must review the privacy and consumer-protection requirements applicable to the operating state, user locations, and actual service activities. A college-project label or small user base does not by itself establish an exemption from every privacy obligation.</p>
        <p>Savor&apos;s worldwide audience may include people in the European Economic Area and the United Kingdom. Whether EU or UK data-protection law applies requires review of the owner&apos;s establishment and how the service is offered. Describing Savor as a college project does not by itself establish an exemption.</p>
        <p>The processing purposes described above are providing accounts and sessions, storing and editing cookbooks, extracting recipes when requested, managing test memberships, protecting the service, limiting API costs and abuse, and responding to privacy requests. Account identity and session information are needed for private cookbook access; recipe text is needed for the AI importer; Stripe identifiers are needed for test membership management. You can browse public pages without an account and choose not to use Google, AI importing, or test checkout.</p>
        <p>Before publication, the owner must establish and document the applicable legal basis for each purpose. Potential bases such as performing a contract, legitimate interests, consent, or legal obligations must be assessed against actual circumstances rather than assumed. An age checkbox, Google OAuth permission, or reading this policy is not blanket consent to all processing.</p>
        <p>Owner or legal review is also needed for controller identity and operating address, any required EU/UK representative or data-protection contact, applicable request-handling obligations, meaningful retention periods or criteria, and provider processing agreements. If international-transfer rules apply, the actual destinations, valid transfer mechanism and safeguards, and how users can obtain relevant information must be established. No adequacy decision, standard contractual clauses, UK transfer arrangement, or other safeguard is claimed to be in place without verification.</p>
        <p>These unresolved items are publication review requirements, not completed compliance measures. Provider privacy links alone do not establish Savor&apos;s legal basis or international-transfer arrangements.</p>
      </section>

      <section>
        <h2>10. Changes to this policy</h2>
        <p>Changes to Savor&apos;s features or data practices will be reflected on this page with an updated date. Material changes may require additional notice. Review this policy when deciding what information to share with Savor.</p>
      </section>
    </main>
    <footer className="container account-footer">
      <span>Created by José Andrés Rodríguez Bonnin</span>
      <span><Link href="/">Savor Cookbook</Link> · Privacy Policy · <Link href="/terms">Terms of Service</Link></span>
    </footer>
  </div>;
}
