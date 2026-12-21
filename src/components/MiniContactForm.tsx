import { useState, type SubmitEvent } from "react";

interface Props {
  locale: "es" | "en";
}

const COPY = {
  es: {
    nameLabel: "Tu nombre",
    namePlaceholder: "Ej. Ana López",
    contactLabel: "Correo o medio de contacto",
    contactPlaceholder: "tu@correo.com o @usuario",
    ideaLabel: "Tu idea de proyecto",
    ideaPlaceholder: "Cuéntame brevemente qué quieres construir, resolver o mejorar…",
    submit: "Enviar idea",
    submitting: "Enviando…",
    successTitle: "Mensaje recibido.",
    successBody: "Gracias por escribir. Lo reviso y te respondo pronto por el medio que dejaste.",
    sendAnother: "Enviar otro mensaje",
    networkError: "Hubo un problema de conexión. Intenta de nuevo en un momento.",
    privacyPrefix: "Tus datos solo se usan para responderte. Consulta el ",
    privacyLink: "Aviso de Privacidad",
    privacyHref: "/privacidad",
    privacySuffix: ".",
  },
  en: {
    nameLabel: "Your name",
    namePlaceholder: "e.g. Alex Rivera",
    contactLabel: "Email or contact handle",
    contactPlaceholder: "you@email.com or @handle",
    ideaLabel: "Your project idea",
    ideaPlaceholder: "Share a quick note on what you want to build, fix, or explore…",
    submit: "Send idea",
    submitting: "Sending…",
    successTitle: "Message received.",
    successBody: "Thanks for reaching out. I will review it and reply directly using the contact you left.",
    sendAnother: "Send another message",
    networkError: "Connection error. Please try again in a moment.",
    privacyPrefix: "Your details are only used to reply to you. Read the ",
    privacyLink: "Privacy Notice",
    privacyHref: "/en/privacy",
    privacySuffix: ".",
  },
} as const;

export default function MiniContactForm({ locale }: Props) {
  const t = COPY[locale];
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);

    setStatus("submitting");
    setErrorMessage("");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.get("name"),
          contact: formData.get("contact"),
          idea: formData.get("idea"),
          website: formData.get("website"),
          locale,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };

      if (!response.ok || !payload.ok) {
        setStatus("error");
        setErrorMessage(payload.error || t.networkError);
        return;
      }

      form.reset();
      setStatus("success");
    } catch {
      setStatus("error");
      setErrorMessage(t.networkError);
    }
  }

  if (status === "success") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-xl border border-white/15 bg-white/[0.03] p-6 sm:p-8 text-left space-y-3"
      >
        <p className="text-lg font-semibold text-white tracking-tight">{t.successTitle}</p>
        <p className="text-sm sm:text-base text-gray-300 leading-relaxed max-w-[55ch]">
          {t.successBody}
        </p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="mt-2 inline-flex items-center text-sm font-medium text-white underline underline-offset-4 decoration-white/35 hover:decoration-white transition-colors cursor-pointer"
        >
          {t.sendAnother}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="text-left space-y-5" noValidate={false}>
      {/* Honeypot anti-spam field */}
      <div className="sr-only" aria-hidden="true">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-gray-200">{t.nameLabel}</span>
          <input
            type="text"
            name="name"
            required
            minLength={2}
            maxLength={120}
            autoComplete="name"
            placeholder={t.namePlaceholder}
            className="w-full rounded-lg border border-white/15 bg-white/[0.03] px-3.5 py-2.5 text-sm text-white placeholder:text-gray-400 transition-colors focus:border-white/70 focus:outline-none focus-visible:ring-1 focus-visible:ring-white/50"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-sm font-medium text-gray-200">{t.contactLabel}</span>
          <input
            type="text"
            name="contact"
            required
            minLength={3}
            maxLength={180}
            autoComplete="email"
            placeholder={t.contactPlaceholder}
            className="w-full rounded-lg border border-white/15 bg-white/[0.03] px-3.5 py-2.5 text-sm text-white placeholder:text-gray-400 transition-colors focus:border-white/70 focus:outline-none focus-visible:ring-1 focus-visible:ring-white/50"
          />
        </label>
      </div>

      <label className="block space-y-1.5">
        <span className="text-sm font-medium text-gray-200">{t.ideaLabel}</span>
        <textarea
          name="idea"
          required
          minLength={10}
          maxLength={3000}
          rows={4}
          placeholder={t.ideaPlaceholder}
          className="w-full rounded-lg border border-white/15 bg-white/[0.03] px-3.5 py-2.5 text-sm text-white placeholder:text-gray-400 leading-relaxed transition-colors focus:border-white/70 focus:outline-none focus-visible:ring-1 focus-visible:ring-white/50 resize-y"
        />
      </label>

      {status === "error" && errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          {errorMessage}
        </div>
      )}

      <div className="space-y-3 pt-1">
        <button
          type="submit"
          disabled={status === "submitting"}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-6 py-3 text-sm font-semibold text-black transition-colors hover:bg-gray-200 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
        >
          <span>{status === "submitting" ? t.submitting : t.submit}</span>
          <i className="fas fa-arrow-right text-xs" aria-hidden="true"></i>
        </button>

        <p className="text-xs text-gray-400 leading-relaxed">
          {t.privacyPrefix}
          <a
            href={t.privacyHref}
            className="text-gray-200 underline underline-offset-4 decoration-white/30 hover:decoration-white transition-colors"
          >
            {t.privacyLink}
          </a>
          {t.privacySuffix}
        </p>
      </div>
    </form>
  );
}
