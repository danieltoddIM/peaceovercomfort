"use client";

// These are the public account/list identifiers used by the existing website.
// No private API key belongs in this module or in the browser.
export const KLAVIYO_SIGNUP_CONFIG = Object.freeze({
  companyId: "XMvydf",
  listId: "ViqaYh",
  revision: "2026-10-15",
  timeoutMs: 20000,
});

const SOURCE_LABELS = {
  sales: "Peace Over Comfort sales signup",
  bookresources: "Peace Over Comfort reader resources signup",
};

function failure(code, message, field) {
  return { ok: false, code, message, ...(field ? { field } : {}) };
}

/**
 * Call from the browser after a deliberate form submission under its visible
 * email-consent notice. First name, last name and email remain required.
 * The Amazon order number remains optional and is recorded without verification.
 * Only HTTP 202 is accepted as a successful handoff to Klaviyo. It does not mean
 * that a double-opt-in subscription has been confirmed or an email delivered.
 */
export async function submitReaderSignup(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return failure("invalid_input", "Please check your details and try again.");
  }

  const values = {};
  for (const key of ["firstName", "lastName", "email", "orderNumber"]) {
    const value = input[key];
    if (value != null && typeof value !== "string") {
      return failure("invalid_input", "Please check this field and try again.", key);
    }
    values[key] = (value || "").trim();
  }

  for (const key of ["firstName", "lastName"]) {
    if (!values[key]) {
      return failure(
        "invalid_input",
        `Please enter your ${key === "firstName" ? "first" : "last"} name.`,
        key,
      );
    }
    if (values[key].length > 100) {
      return failure("invalid_input", "Please keep this name to 100 characters or fewer.", key);
    }
  }

  if (
    values.email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)
  ) {
    return failure("invalid_input", "Please enter a valid email address.", "email");
  }
  if (values.orderNumber.length > 128) {
    return failure("invalid_input", "Please check your order number.", "orderNumber");
  }

  const source = input.source === "sales" ? "sales" : "bookresources";
  const properties = { poc_signup_source: source };
  // Omit an empty order number so a later signup does not erase a prior value.
  if (values.orderNumber) properties.poc_amazon_order_number = values.orderNumber;

  const payload = {
    data: {
      type: "subscription",
      attributes: {
        custom_source: SOURCE_LABELS[source],
        profile: {
          data: {
            type: "profile",
            attributes: {
              email: values.email,
              first_name: values.firstName,
              last_name: values.lastName,
              properties,
              subscriptions: { email: { marketing: { consent: "SUBSCRIBED" } } },
            },
          },
        },
      },
      relationships: { list: { data: { type: "list", id: KLAVIYO_SIGNUP_CONFIG.listId } } },
    },
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), KLAVIYO_SIGNUP_CONFIG.timeoutMs);
  try {
    const response = await fetch(
      `https://a.klaviyo.com/client/subscriptions/?company_id=${KLAVIYO_SIGNUP_CONFIG.companyId}`,
      {
        method: "POST",
        mode: "cors",
        credentials: "omit",
        headers: {
          accept: "application/vnd.api+json",
          "content-type": "application/vnd.api+json",
          revision: KLAVIYO_SIGNUP_CONFIG.revision,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      },
    );

    if (response.status === 202) {
      // This response has no body. Never call response.json() here.
      return { ok: true, status: "accepted" };
    }
    if (response.status === 429) {
      return failure("rate_limited", "Too many attempts right now. Please wait a few minutes and try again.");
    }
    if (response.status === 400 || response.status === 422) {
      return failure("rejected", "We could not accept this signup. Check your details and try again.");
    }
    return failure("unavailable", "Signup is temporarily unavailable. Please try again later.");
  } catch (error) {
    if (error?.name === "AbortError" || controller.signal.aborted) {
      return failure("timeout", "The request took too long. Check your inbox before trying again in a few minutes.");
    }
    return failure("connection_failed", "We could not connect. Check your connection or try opening this page in your regular browser.");
  } finally {
    clearTimeout(timer);
  }
}
