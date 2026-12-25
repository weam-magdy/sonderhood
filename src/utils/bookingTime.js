// Days and hours for the booking calendar. Days are 'YYYY-MM-DD' strings and hours are
// Cairo hours, so a visitor abroad picks the practice's time, not their own.

// Open 10 am to 10 pm: the last session starts at 9 pm.
export const BOOKING_HOURS = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]

// Hours the practice needs to see a same-day request and confirm it.
const NOTICE_HOURS = 3

export function cairoNow(now = new Date())
{
    const parts = {}
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' })
        .formatToParts(now)
        .forEach(part => { parts[part.type] = part.value })
    return { date: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) }
}

const utcDate = (date) => new Date(`${date}T00:00:00Z`)

export function addDays(date, days)
{
    const next = utcDate(date)
    next.setUTCDate(next.getUTCDate() + days)
    return next.toISOString().slice(0, 10)
}

export function weekdayOf(date)
{
    return utcDate(date).getUTCDay()
}

// The first hour that can still be asked for on a day (above 21 when none is left).
export function firstFreeHour(date, now = cairoNow())
{
    return date === now.date ? Math.max(BOOKING_HOURS[0], now.hour + 1 + NOTICE_HOURS) : BOOKING_HOURS[0]
}

export function formatDay(date, arabic = false)
{
    return new Intl.DateTimeFormat(arabic ? 'ar-EG' : 'en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }).format(utcDate(date))
}

export function formatHour(hour, arabic = false)
{
    const twelve = hour % 12 || 12
    if (arabic) return `${new Intl.NumberFormat('ar-EG').format(twelve)} ${hour < 12 ? 'صباحًا' : hour === 12 ? 'ظهرًا' : 'مساءً'}`
    return `${twelve} ${hour < 12 ? 'am' : 'pm'}`
}

// The chosen day and time as one line of the WhatsApp message.
export function formatSlot({ date, hour } = {}, arabic = false)
{
    if (!date) return arabic ? 'أي وقت مناسب لكم' : 'Any day, I am flexible'
    if (!hour) return `${formatDay(date, arabic)}${arabic ? '، أي وقت' : ', any time'}`
    return `${formatDay(date, arabic)}${arabic ? '، الساعة ' : ' at '}${formatHour(hour, arabic)}${arabic ? ' (بتوقيت القاهرة)' : ' (Cairo time)'}`
}
