"""Envoi d'emails (console en dev, SMTP en prod)."""

import smtplib
from email.message import EmailMessage

from app.config import settings


def send_email(to: str, subject: str, body: str) -> None:
    """Envoie un email. En mode 'console', affiche dans le terminal."""
    if settings.EMAIL_BACKEND == "console":
        print(f"\n--- EMAIL à {to} ---\n{subject}\n{body}\n")
        return

    try:
        msg = EmailMessage()
        msg["From"] = settings.SMTP_FROM
        msg["To"] = to
        msg["Subject"] = subject
        msg.set_content(body)

        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as smtp:
            smtp.starttls()
            smtp.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            smtp.send_message(msg)
    except (OSError, smtplib.SMTPException) as exc:
        print(f"⚠️  Échec envoi email à {to} : {exc}")
        # Ne pas relever : l'email est non-fatal
