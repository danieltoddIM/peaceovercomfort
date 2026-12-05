"use client";

import { useEffect } from "react";
import { submitReaderSignup } from "./klaviyo-client";

const THANK_YOU_PATH = "/bookthankyou";

const REVEAL_SELECTOR =
  'section > :not(img):not([style*="position: absolute"]), section [style*="grid-template-columns"] > *';

function setupForms() {
  const forms = Array.from(document.querySelectorAll("form[data-funnel-form]"));
  const removers = forms.map((form) => {
    let pending = false;
    let active = true;
    const feedback = document.createElement("div");
    feedback.className = "poc-signup-feedback";
    feedback.hidden = true;
    const status = document.createElement("p");
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.setAttribute("tabindex", "-1");
    const fallback = document.createElement("a");
    fallback.href = THANK_YOU_PATH;
    fallback.textContent = "You can still open the reader extras.";
    fallback.hidden = true;
    feedback.append(status, fallback);
    form.append(feedback);

    const clearFieldError = (event) => {
      event.target.removeAttribute("aria-invalid");
    };
    const onSubmit = async (event) => {
      event.preventDefault();
      if (pending) return;
      form.querySelectorAll("input").forEach((input) => {
        input.value = input.value.trim();
        input.removeAttribute("aria-invalid");
      });
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      pending = true;
      form.setAttribute("aria-busy", "true");
      const button = form.querySelector('button[type="submit"]');
      if (button) {
        button.disabled = true;
      }
      feedback.hidden = false;
      fallback.hidden = true;
      status.textContent = "Submitting your details...";
      const data = Object.fromEntries(new FormData(form).entries());
      let navigating = false;
      try {
        const result = await submitReaderSignup({
          ...data,
          source: form.dataset.funnelForm,
        });
        if (!active) return;
        if (result.ok) {
          status.textContent = "Opening your reader extras...";
          window.location.assign(THANK_YOU_PATH);
          navigating = true;
          return;
        }
        status.textContent = result.message;
        fallback.hidden = result.code === "invalid_input";
        const field = result.field && form.elements.namedItem(result.field);
        if (field instanceof HTMLInputElement) {
          field.setAttribute("aria-invalid", "true");
          field.focus();
        } else {
          status.focus();
        }
      } catch {
        if (!active) return;
        status.textContent = "Signup is temporarily unavailable. Please try again later.";
        fallback.hidden = false;
        status.focus();
      } finally {
        if (!navigating) pending = false;
        if (active && !navigating) {
          form.removeAttribute("aria-busy");
          if (button) button.disabled = false;
        }
      }
    };
    form.addEventListener("submit", onSubmit);
    form.addEventListener("input", clearFieldError);
    return () => {
      active = false;
      form.removeEventListener("submit", onSubmit);
      form.removeEventListener("input", clearFieldError);
      feedback.remove();
    };
  });
  return () => removers.forEach((remove) => remove());
}

function countUp(el) {
  const target = Number(el.dataset.count);
  const prefix = el.dataset.prefix || "";
  const suffix = el.dataset.suffix || "";
  const duration = target > 10 ? 1800 : 900;
  const start = performance.now();
  const step = (now) => {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = prefix + Math.round(target * eased) + suffix;
    if (progress < 1) requestAnimationFrame(step);
  };
  el.textContent = prefix + "0" + suffix;
  requestAnimationFrame(step);
}

function setupMotion() {
  const root = document.documentElement;
  if (!root.classList.contains("fx")) return () => {};
  root.classList.add("fx-ready");

  const revealItems = Array.from(document.querySelectorAll(REVEAL_SELECTOR));
  // Stagger items that sit side by side, like cards in a row.
  revealItems.forEach((el) => {
    const siblings = Array.from(el.parentElement.children).filter((c) => revealItems.includes(c));
    const index = siblings.indexOf(el);
    const inGrid = el.parentElement.matches('[style*="grid-template-columns"]');
    el.style.setProperty("--rv-delay", `${Math.min(index, 4) * (inGrid ? 90 : 50)}ms`);
  });

  const strikes = Array.from(document.querySelectorAll(".strike"));
  strikes.forEach((el, i) => el.style.setProperty("--strike-delay", `${350 + i * 450}ms`));

  const counters = Array.from(document.querySelectorAll("[data-count]"));

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        el.classList.add("is-in");
        if (el.matches(REVEAL_SELECTOR)) {
          const delay = parseInt(el.style.getPropertyValue("--rv-delay"), 10) || 0;
          setTimeout(() => el.classList.add("rv-done"), delay + 700);
        }
        if (el.dataset.count) countUp(el);
        observer.unobserve(el);
      });
    },
    { rootMargin: "0px 0px 6% 0px", threshold: 0 }
  );
  [...revealItems, ...strikes, ...counters].forEach((el) => observer.observe(el));

  return () => observer.disconnect();
}

// Small behaviors the static design needs: the footer year, the signup forms and page motion.
export default function FunnelScripts() {
  useEffect(() => {
    const year = String(new Date().getFullYear());
    document.querySelectorAll("[data-year]").forEach((el) => {
      el.textContent = year;
    });
    const cleanForms = setupForms();
    const cleanMotion = setupMotion();
    return () => {
      cleanForms();
      cleanMotion();
    };
  }, []);

  return null;
}
