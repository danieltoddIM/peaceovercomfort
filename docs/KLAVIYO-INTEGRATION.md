# Signup integration

The updated browser forms use the existing Peace Over Comfort Klaviyo account and list. No private API key or new Vercel environment variable is required.

- Public company/site ID: `XMvydf`
- Destination list: `ViqaYh` (the existing Peace Over Comfort Updates list)
- API revision: `2026-10-15`
- Browser endpoint: `https://a.klaviyo.com/client/subscriptions/?company_id=XMvydf`

The public identifiers are configured in `components/klaviyo-client.js`. They are not secrets. Never put a private Klaviyo API key in this file or a `NEXT_PUBLIC_` variable.

## Form contract

The client-side `FunnelScripts` component imports `submitReaderSignup` and calls it only after the reader submits a form with the visible email-consent notice. It supplies the publisher's existing `firstName`, `lastName`, `email`, optional `orderNumber`, and `source` (`sales` or `bookresources`).

The helper returns `{ ok: true, status: "accepted" }` only for Klaviyo's empty HTTP 202 response. It returns `{ ok: false, code, message, field? }` for validation, HTTP, connection, or timeout failures. The form displays an unsuccessful result, restores the submit button, and allows retry. It offers a direct extras link after a provider or connection failure, without claiming the signup was saved. Button locking prevents duplicate in-flight submissions. Navigation happens automatically only after acceptance.

First and last names and email remain required. The Amazon order number remains optional, with no format-based purchase validation added. The nonempty number is recorded as the custom Klaviyo profile property `poc_amazon_order_number`. The form source is recorded as `poc_signup_source`, and the consent record gets a descriptive `custom_source`. An empty order-number field is omitted so it does not overwrite a previously supplied number. These values document a reader's submission; they do not verify an Amazon order or establish a purchase record.

Only email marketing consent is requested. This implementation does not add SMS or tracking consent. The existing list's single/double-opt-in setting remains in control. HTTP 202 confirms acceptance for processing, not confirmed subscription, list membership, or email delivery. No flows or automations are created or changed by this code.

## Old server route

The old `/api/subscribe` implementation reported success without saving anything. The updated forms no longer call it. It now returns HTTP 410 with an honest error so an outdated client cannot mistake that placeholder for a working signup integration.

Klaviyo explicitly requires its `/client` APIs to be called from the browser. Do not proxy this client endpoint through a server route. A future server integration must use Klaviyo's server API with an appropriately scoped private key stored only on the server.

## Verification

Run `node --test tests/klaviyo-client.test.mjs` from the repository root. The suite uses mocked network responses and covers the real request envelope, destination list, email-only consent, names, source and optional order number, empty 202 responses, input validation, HTTP failures, no automatic retries, network failure, actual abort-signal behavior, and the retired endpoint.

No real subscriber request was submitted during packaging. After deploying a preview, use an email address you control to verify acceptance, confirmation delivery if the list uses double opt-in, and the profile/list details in Klaviyo. Also confirm that any existing Klaviyo flows are still appropriate for this book's subscribers. A 202 response alone does not prove those account-level outcomes. A custom Content Security Policy must allow `https://a.klaviyo.com` in `connect-src`.

## References

- Existing live-site integration: https://github.com/danieltoddIM/peaceovercomfort/blob/main/assets/signup.js
- Client subscriptions and current request schema: https://developers.klaviyo.com/en/reference/create_client_subscription
- Authentication and public/server distinction: https://developers.klaviyo.com/en/docs/authenticate_
- List opt-in behavior: https://developers.klaviyo.com/en/docs/guide_to_integrating_a_forms_and_popups_platform
