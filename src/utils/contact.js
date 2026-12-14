import emailjs from '@emailjs/browser'
import { DEFAULT_WHATSAPP_TEXT, DEFAULT_WHATSAPP_TEXT_AR, SITE, foundUsLabel, whatsappUrl, writesArabic } from '../seo/meta.mjs'
import { trackLead } from '../analytics'

// The browser lists Arabic first. A chat started without typing anything (the
// WhatsApp button, links in the text) then opens with an Arabic first message.
export function browserArabic()
{
    const languages = typeof navigator === 'undefined' ? [] : navigator.languages || [navigator.language]
    return /^ar\b/i.test(languages[0] || '')
}

// Google adds gclid (or gbraid / wbraid) to the address when someone clicks one of our
// Google ads. Read once when the site loads and kept in memory for this visit only: no
// cookie, no storage. Such visitors' WhatsApp messages end with a visible line saying so,
// which they can delete, and Hana picks "Google search" under From ad when they book.
const FROM_GOOGLE_AD = typeof window !== 'undefined' && /[?&](gclid|gbraid|wbraid)=/.test(window.location.search || '')

export function withAdSource(text)
{
    if (!FROM_GOOGLE_AD) return text
    const arabic = writesArabic([text], browserArabic())
    return `${text || ''}\n\n${arabic ? 'لقيتكم على جوجل.' : 'I found you on Google.'}`.trim()
}

// A WhatsApp link with the first message in the visitor's language.
export function chatUrl()
{
    return whatsappUrl(withAdSource(browserArabic() ? DEFAULT_WHATSAPP_TEXT_AR : DEFAULT_WHATSAPP_TEXT))
}

// At least two characters and no digits or symbols, so names in any script
// (Arabic included) pass. A \p{L} class would add ~15 kB once Babel expands it.
const NAME_REGEX = /^[^0-9!"#$%&()*+,/:;<=>?@[\\\]^_`{|}~]{2,}$/

export function isValidName(name)
{
    return NAME_REGEX.test(String(name || '').trim())
}

// react-phone-input-2 gives digits with the country code, e.g. 201094292553.
// Egyptian numbers must be a real mobile or landline; other countries 8-15 digits.
export function isValidPhone(phone)
{
    const digits = normalizePhone(phone)
    if (digits.startsWith('20')) return /^20(1[0125]\d{8}|[2-9]\d{7,8})$/.test(digits)
    return /^[1-9]\d{7,14}$/.test(digits)
}

// Phone numbers are kept as digits with the country code. Browsers often autofill an
// Egyptian number in its national form (01001234567), and people type a trunk 0 after
// +20, so both become 20 + the number. `country` is the field's selected country,
// react-phone-input-2's second onChange argument.
export function normalizePhone(phone, country)
{
    let digits = String(phone || '').replace(/\D/g, '')
    if (digits.startsWith('00')) digits = digits.slice(2)
    const egypt = !country || country.countryCode === 'eg'
    if (egypt && /^0(1[0125]\d{8}|[2-9]\d{7,8})$/.test(digits)) return `20${digits.slice(1)}`
    if (/^200(1[0125]\d{8}|[2-9]\d{7,8})$/.test(digits)) return `20${digits.slice(3)}`
    // Other countries' national form drops the same trunk 0, except Italy's (part of the number).
    if (!egypt && country.dialCode && !['it', 'sm', 'va'].includes(country.countryCode) && /^0[1-9]\d{6,13}$/.test(digits)) return `${country.dialCode}${digits.slice(1)}`
    return digits
}

// Opens a WhatsApp chat with the practice, message pre-filled. Must be called
// straight from a click handler so the new tab is not treated as a pop-up.
// `method` names the form for analytics (only the name, never the answers).
export function openWhatsApp(text, method = 'form')
{
    trackLead(method)
    const url = whatsappUrl(withAdSource(text))
    const opened = window.open(url, '_blank')
    if (opened) opened.opener = null
    else window.location.href = url
}

function phoneForMessage(number)
{
    return `+${normalizePhone(number)}`
}

// Also emails the form through EmailJS when its IDs are set in .env
// (REACT_APP_service_id, REACT_APP_public_key and the template id). Without them
// nothing is sent and WhatsApp stays the only channel.
export function sendEmailCopy(templateId, form)
{
    const serviceId = process.env.REACT_APP_service_id
    const publicKey = process.env.REACT_APP_public_key
    if (!serviceId || !publicKey || !templateId || !form) return Promise.resolve(false)
    return emailjs.sendForm(serviceId, templateId, form, publicKey).then(
        () => true,
        (error) =>
        {
            console.error('EmailJS could not send the form', error)
            return false
        }
    )
}

// Keeps a number or an email address left to right inside an Arabic line, so the
// + of +20 stays in front of the digits.
function leftToRight(text)
{
    return `⁦${text}⁩`
}

// The booking forms' choices as they read in an Arabic message.
const DAYS_AR = { 'Any day': 'أي يوم', Sunday: 'الأحد', Monday: 'الاثنين', Tuesday: 'الثلاثاء', Wednesday: 'الأربعاء', Thursday: 'الخميس', Friday: 'الجمعة', Saturday: 'السبت' }
const REACH_AR = { WhatsApp: 'واتساب', Email: 'البريد الإلكتروني', Call: 'مكالمة هاتفية' }

// Someone who types their name in Arabic gets the whole message in Arabic.
export function bookingMessage({ firstName, lastName, number, email, location, day, reach, therapist, foundUs })
{
    const name = `${firstName || ''} ${lastName || ''}`.trim()
    if (writesArabic([firstName, lastName], browserArabic()))
    {
        const lines = ['مرحبًا، أود طلب حجز جلسة.', '']
        lines.push(`الاسم: ${name}`)
        if (number) lines.push(`رقم الموبايل: ${leftToRight(phoneForMessage(number))}`)
        if (email) lines.push(`البريد الإلكتروني: ${leftToRight(email)}`)
        lines.push(`الجلسة: ${location === 'Online' ? 'أونلاين' : 'في المركز بالقاهرة الجديدة'}`)
        if (therapist) lines.push(`الحجز مع: ${therapist}`)
        if (day) lines.push(`اليوم المفضل: ${DAYS_AR[day] || day}`)
        if (reach) lines.push(`التواصل معي عبر: ${REACH_AR[reach] || reach}`)
        if (foundUs) lines.push(`عرفتكم عن طريق: ${foundUsLabel(foundUs, true)}`)
        return lines.join('\n')
    }
    const lines = [`Hello ${SITE.name}, I would like to request a session.`, '']
    lines.push(`Name: ${name}`)
    if (number) lines.push(`Phone: ${phoneForMessage(number)}`)
    if (email) lines.push(`Email: ${email}`)
    lines.push(`Session: ${location === 'Online' ? 'Online' : 'At the center in New Cairo'}`)
    if (therapist) lines.push(`Therapist: ${therapist}`)
    if (day) lines.push(`Preferred day: ${day}`)
    if (reach) lines.push(`Contact me by: ${reach}`)
    if (foundUs) lines.push(`Found you through: ${foundUsLabel(foundUs)}`)
    return lines.join('\n')
}

// Arabic when the message, subject or name is written in Arabic.
export function contactMessage({ name, number, email, subject, message })
{
    if (writesArabic([message, subject, name], browserArabic()))
    {
        const lines = ['مرحبًا،', '']
        if (subject) lines.push(`الموضوع: ${subject}`)
        lines.push(`الاسم: ${String(name || '').trim()}`)
        if (number) lines.push(`رقم الموبايل: ${leftToRight(phoneForMessage(number))}`)
        if (email) lines.push(`البريد الإلكتروني: ${leftToRight(email)}`)
        lines.push('', String(message || '').trim())
        return lines.join('\n')
    }
    const lines = [`Hello ${SITE.name},`, '']
    if (subject) lines.push(`Subject: ${subject}`)
    lines.push(`Name: ${String(name || '').trim()}`)
    if (number) lines.push(`Phone: ${phoneForMessage(number)}`)
    if (email) lines.push(`Email: ${email}`)
    lines.push('', String(message || '').trim())
    return lines.join('\n')
}
