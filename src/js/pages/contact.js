import { lazyMount } from '../main.js'
import '../../css/contact.css'
import { sendContact } from '../contact-service.js'

// Ambiente oscuro con geometría luminosa que sigue al cursor
lazyMount(document.querySelector('[data-contact-art]'), async () => {
  const { mountWireKnot } = await import('../three/scenes.js')
  mountWireKnot(document.querySelector('[data-contact-art]'), { variant: 'glow' })
})

const form = document.querySelector('[data-form]')
const fields = form.querySelector('[data-fields]')
const success = form.querySelector('[data-success]')
const alertBox = form.querySelector('[data-alert]')
const submit = form.querySelector('[data-submit]')
const submitLabel = form.querySelector('[data-submit-label]')

// Preselecciona el servicio si llega en la URL (?servicio=...)
const pre = new URLSearchParams(location.search).get('servicio')
if (pre) {
  const opt = [...form.service.options].find((o) => o.value.toLowerCase() === pre.toLowerCase())
  if (opt) opt.selected = true
}

// Textos según el idioma de la página (/en/contact/ usa inglés)
const en = document.documentElement.lang === 'en'
const t = en
  ? { check: 'Please check this field.', sending: 'Sending…', send: 'Send message', error: 'The message could not be sent. Please try again or email me at jerminvasquez13@gmail.com.' }
  : { check: 'Revisa este campo.', sending: 'Enviando…', send: 'Enviar mensaje', error: 'No se pudo enviar el mensaje. Inténtalo de nuevo o escríbeme a jerminvasquez13@gmail.com.' }
const messages = en ? {
  name: { valueMissing: 'Please enter your name.', tooShort: 'That name is too short.' },
  email: { valueMissing: 'Please enter your email.', typeMismatch: 'Please check the email format.' },
  service: { valueMissing: 'Please choose a service.' },
  message: { valueMissing: 'Briefly tell me about your project.', tooShort: 'Please add a bit more detail (at least 10 characters).' },
} : {
  name: { valueMissing: 'Escribe tu nombre.', tooShort: 'El nombre es muy corto.' },
  email: { valueMissing: 'Escribe tu correo.', typeMismatch: 'Revisa el formato del correo.' },
  service: { valueMissing: 'Elige un servicio.' },
  message: { valueMissing: 'Cuéntame brevemente tu proyecto.', tooShort: 'Agrega un poco más de detalle (mínimo 10 caracteres).' },
}

function validateField(el) {
  const box = form.querySelector(`[data-error-for="${el.name}"]`)
  const wrap = el.closest('.field')
  let msg = ''
  if (!el.validity.valid) {
    const key = Object.keys(messages[el.name] || {}).find((k) => el.validity[k])
    msg = (key && messages[el.name][key]) || t.check
  }
  if (box) box.textContent = msg
  wrap?.classList.toggle('has-error', Boolean(msg))
  el.setAttribute('aria-invalid', String(Boolean(msg)))
  return !msg
}

;['name', 'email', 'service', 'message'].forEach((n) => {
  const el = form.elements[n]
  el.addEventListener('blur', () => validateField(el))
  el.addEventListener('input', () => { if (el.closest('.field').classList.contains('has-error')) validateField(el) })
})

let sending = false
form.addEventListener('submit', async (e) => {
  e.preventDefault()
  if (sending) return // evita envíos duplicados
  alertBox.hidden = true
  const els = ['name', 'email', 'service', 'message'].map((n) => form.elements[n])
  const ok = els.map(validateField).every(Boolean)
  if (!ok) { els.find((el) => el.getAttribute('aria-invalid') === 'true')?.focus(); return }
  if (form.elements.company.value) return // bot

  sending = true
  submit.disabled = true
  submit.classList.add('is-loading')
  submitLabel.textContent = t.sending
  try {
    await sendContact({
      name: form.elements.name.value.trim(),
      email: form.elements.email.value.trim(),
      service: form.elements.service.value,
      message: form.elements.message.value.trim(),
    })
    form.reset()
    fields.hidden = true
    success.hidden = false
    window.gtag?.('event', 'generate_lead', { method: 'contact_form' })
  } catch (err) {
    alertBox.textContent = t.error
    alertBox.hidden = false
  } finally {
    sending = false
    submit.disabled = false
    submit.classList.remove('is-loading')
    submitLabel.textContent = t.send
  }
})
