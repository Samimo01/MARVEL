"""Envoi d'emails professionnels - Thème MARVEL Solidarité."""

import smtplib
from email.message import EmailMessage
from email.utils import formataddr

from app.config import settings

# Template HTML - Thème MARVEL (Orange/Corail sur Noir)
HTML_TEMPLATE = """\
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{subject}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0a0a0a;
 font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
    <table role="presentation" style="width: 100%; border-collapse: collapse;
      background-color: #0a0a0a;">
        <tr>
            <td style="padding: 40px 20px;">
                <table role="presentation" style="max-width: 600px;
                  margin: 0 auto; background-color: #141414;
                  border-radius: 12px; border: 1px solid #2a2a2a;
                    box-shadow: 0 4px 20px rgba(255, 107, 74, 0.1);">
                    
                    <!-- Header avec logo MARVEL -->
                    <tr>
                        <td style="background: linear-gradient(135deg, #1a1a1a 0%, #0f0f0f 100%);
                          padding: 30px 40px; border-radius: 12px 12px 0 0; text-align: center;
                            border-bottom: 3px solid #ff6b4a;">
                            <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 800;
                              letter-spacing: 2px; text-transform: uppercase;">
                                <span style="color: #ff6b4a;">MARVEL</span>
                            </h1>
                            <p style="margin: 5px 0 0 0; color: #888888; font-size: 11px;
                              letter-spacing: 3px; text-transform: uppercase;">
                                Association de Solidarité
                            </p>
                        </td>
                    </tr>
                    
                    <!-- Contenu principal -->
                    <tr>
                        <td style="padding: 40px;">
                            <!-- Titre impactant -->
                            <h2 style="margin: 0 0 20px 0; color: #ffffff; font-size: 24px;
                              font-weight: 700; line-height: 1.3;">
                                {title}
                            </h2>
                            
                            <!-- Ligne décorative -->
                            <div style="width: 60px; height: 4px; background: #ff6b4a;
                              margin-bottom: 25px; border-radius: 2px;"></div>
                            
                            <!-- Contenu -->
                            <div style="color: #cccccc; font-size: 16px; line-height: 1.7;">
                                {content}
                            </div>
                            
                            <!-- Bouton d'action (si lien présent) -->
                            {button_section}
                        </td>
                    </tr>
                    
                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #0f0f0f;
                          padding: 25px 40px;
                          border-radius: 0 0 12px 12px; 
                          border-top: 1px solid #2a2a2a;
                            text-align: center;">
                            <p style="margin: 0 0 10px 0; color: #666666; font-size: 12px;
                              line-height: 1.5;">
                            <strong style="color: #ff6b4a;
                            ">MARVEL</strong> — Association de Solidarité<br>
                                Chaque geste compte. Chaque main tendue peut changer une vie.
                            </p>
                            <p style="margin: 0; color: #444444; font-size: 11px;">
                                © {year} MARVEL. Tous droits réservés.
                            </p>
                        </td>
                    </tr>
                    
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
"""


def create_button(url: str, text: str) -> str:
    """Crée un bouton style MARVEL (orange/corail)."""
    return f"""
    <table role="presentation" style="margin: 30px auto;">
        <tr>
            <td style="border-radius: 50px;
              background: linear-gradient(135deg, #ff6b4a 0%, #ff8c42 100%); 
            box-shadow: 0 4px 15px rgba(255, 107, 74, 0.4);">
                <a href="{url}" target="_blank" style="display: inline-block; padding: 16px 40px;
                  color: #ffffff; text-decoration: none; font-weight: bold; font-size: 16px;
                    letter-spacing: 0.5px;">
                    {text} →
                </a>
            </td>
        </tr>
    </table>
    """


def send_email(
    to: str,
    subject: str,
    body: str,
    html_content: str | None = None,
    title: str | None = None,
    action_url: str | None = None,
    action_text: str | None = None,
) -> None:
    """
    Envoie un email au thème MARVEL.

    Args:
        to: Destinataire
        subject: Objet de l'email
        body: Corps du message (texte brut)
        html_content: HTML personnalisé (optionnel)
        title: Titre principal
        action_url: URL pour le bouton d'action (optionnel)
        action_text: Texte du bouton (ex: "Rejoindre maintenant")
    """
    display_title = title or subject

    # Construction du bouton si URL fournie
    button_html = ""
    if action_url and action_text:
        button_html = create_button(action_url, action_text)

    # Construction du HTML final
    if html_content:
        html_body = html_content
    else:
        formatted_body = body.replace("\n", "<br>")
        html_body = HTML_TEMPLATE.format(
            subject=subject,
            title=display_title,
            content=formatted_body,
            button_section=button_html,
            year="2027",
            app_name="MARVEL",
        )

    # Mode console (développement)
    if settings.EMAIL_BACKEND == "console":
        print(f"\n{'=' * 60}")
        print("📧 EMAIL MARVEL (Mode Console)")
        print(f"{'=' * 60}")
        print(f"À      : {to}")
        print(f"Objet  : {subject}")
        print(f"{'-' * 60}")
        if action_url:
            print(f"🔘 Bouton: {action_text} -> {action_url}")
        print(body)
        print(f"{'=' * 60}\n")
        return

    # Envoi SMTP
    try:
        msg = EmailMessage()
        msg["From"] = formataddr(("MARVEL Solidarité", settings.SMTP_FROM))
        msg["To"] = to
        msg["Subject"] = subject

        msg.set_content(body)
        msg.add_alternative(html_body, subtype="html")

        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as smtp:
            smtp.starttls()
            smtp.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            smtp.send_message(msg)

        print(f"✅ Email envoyé à {to}")

    except (OSError, smtplib.SMTPException) as exc:
        print(f"⚠️  Échec envoi email à {to} : {exc}")


# Exemples prêts à l'emploi


def send_welcome_email(to: str, username: str) -> None:
    """Email de bienvenue style MARVEL."""
    subject = "Bienvenue dans la communauté MARVEL 🧡"

    body = f"""Bonjour {username},

Le monde change quand nous décidons d'agir. 

Bienvenue dans l'association MARVEL ! \
Vous faites désormais partie d'une communauté solidaire \
où chaque geste compte.

Votre compte est prêt. Rejoignez-nous pour transformer des vies.

Ensemble, faisons de la solidarité une force qui transforme le monde.

L'équipe MARVEL"""

    send_email(
        to=to,
        subject=subject,
        body=body,
        title=f"Bienvenue {username} !",
        action_url="https://marvel-association.org/dashboard",
        action_text="Rejoindre l'action",
    )


def send_reset_password_email(to: str, reset_link: str) -> None:
    """Email de réinitialisation avec bouton."""
    subject = "Réinitialisation de votre mot de passe"

    body = f"""Bonjour,

Vous avez demandé à réinitialiser votre mot de passe.

Cliquez sur le bouton ci-dessous pour créer un nouveau mot de passe :
{reset_link}

Ce lien expire dans 24 heures.

Si vous n'avez pas fait cette demande, ignorez cet email.

L'équipe MARVEL"""

    send_email(
        to=to,
        subject=subject,
        body=body,
        title="Sécurité du compte",
        action_url=reset_link,
        action_text="Réinitialiser",
    )


def send_campaign_email(to: str, campaign_name: str, campaign_url: str) -> None:
    """Email pour une campagne de solidarité."""
    subject = f"Nouvelle campagne : {campaign_name}"

    body = f"""Bonjour,

Une nouvelle campagne de solidarité vient de lancer :

{campaign_name}

Chaque main tendue peut changer une vie. Rejoignez-nous dans cette action solidaire.

L'équipe MARVEL"""

    send_email(
        to=to,
        subject=subject,
        body=body,
        title=campaign_name,
        action_url=campaign_url,
        action_text="Découvrir la campagne",
    )
