import './highlightWhatsApp.css';

/** Renders every "WhatsApp" in a translated string in WhatsApp green. */
export function highlightWhatsApp(text: string) {
  return text.split(/(WhatsApp)/).map((part, index) =>
    part === 'WhatsApp' ? (
      <strong key={index} className="highlight-whatsapp">
        {part}
      </strong>
    ) : (
      part
    ),
  );
}
