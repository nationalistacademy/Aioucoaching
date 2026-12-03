# AIOU Coaching OTP animation (Blogger)

## What this adds
- A self-contained four-field OTP-style animation in the orange, black and white AIOU Coaching palette.
- Four-digit input, auto-advance, numeric filtering, paste support, backspace navigation, square/merge animation, success state and replay/reset.
- Theme CSS is scoped under \`.aio-otp\`; no global \`body\`, heading, input or form styles are changed.
- The theme script initializes only when a page contains \`.aio-otp\`.

## Add it to a Blogger Page
1. In Blogger, create or edit a Page and switch the editor to HTML view.
2. Copy the contents of the \`<div class="aio-otp"> ... </div>\` block from this document's companion preview file, \`otp-preview.html\`.
3. Paste it into the page body and save as a draft first.
4. Preview the Blogger page. Do not publish until the visual and mobile checks are complete.

The theme file already contains the scoped CSS and JavaScript. Do not paste the CSS or JavaScript a second time into the page.

## Important security boundary
This is a visual interaction demo only. Any four digits trigger the success animation. It does not send SMS, validate a one-time password, prove identity, or authenticate a user. Real OTP requires a trusted server/provider, short expiry, attempt limits, resend throttling, and server-side verification. Never use this demo as an authentication control.

## Preview
The standalone repository preview is \`/otp-preview.html\`. It can be used to review the animation independently of Blogger's rendering engine. Blogger XML parsing and live Blogger page rendering still require a Blogger draft preview.


## Login animation demo
The Blogger theme also includes a scoped `.aio-login-demo` component. To preview it, copy the `<div class="aio-login-demo">...</div>` markup from `otp-preview.html` into a Blogger Page in HTML view. Its CSS and JavaScript are already in the theme branch. The submit action only shows a demo success screen; it does not authenticate, send, or store credentials. Forgot Password and Create Account links are demo reset controls, not real account flows.


## Smooth fan-out cards component
- The Blogger homepage includes a self-contained `aio-fanout` card stack in the AIOU Coaching orange, charcoal and white palette.
- Five cards introduce Learn, Plan, Practice, Create and Progress; cards fan out on hover/focus and can be toggled by touch on mobile.
- All styles are scoped under `.aio-fanout`; no global body, heading, link or form styles are changed.
- Reduced-motion preferences disable floating and transition effects.
- The card markup is conditionally rendered on the Blogger homepage; the standalone preview is in `otp-preview.html` under “AIOU Coaching — Explore Academy”. Blogger XML import and draft rendering still need a manual check.
