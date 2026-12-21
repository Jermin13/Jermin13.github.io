// Envío del formulario con EmailJS: misma configuración que el sitio anterior.
// Son claves públicas de EmailJS (pensadas para usarse en el navegador).
const EMAILJS = {
  serviceId: 'service_ncmqpg7',
  templateId: 'template_puwh38o',
  publicKey: 'F4DlgIsgTgiIv9-JM',
}

export async function sendContact({ name, email, service, message }) {
  const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      service_id: EMAILJS.serviceId,
      template_id: EMAILJS.templateId,
      user_id: EMAILJS.publicKey,
      template_params: { name, email, service, message },
    }),
  })
  if (!res.ok) throw new Error(`EmailJS respondió ${res.status}`)
  return true
}
