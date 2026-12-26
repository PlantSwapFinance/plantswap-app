import { postJson } from './netlifyFunctions'

export interface ContactMessage {
  clientName: string
  email: string
  sujet: string
  message: string
  honeypot: string
}

const submitContact = (data: ContactMessage) => postJson<{ ok: boolean }>('contact-us', data)

export default {
  submitContact,
}
