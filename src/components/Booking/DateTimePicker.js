import React, { useState } from 'react'
import { BOOKING_HOURS, addDays, cairoNow, firstFreeHour, formatDay, formatHour, weekdayOf } from '../../utils/bookingTime'

// How far ahead a request can go.
const DAYS_AHEAD = 60
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

const monthOf = (date) => date.slice(0, 7)

function shiftMonth(month, by)
{
    const [year, number] = month.split('-').map(Number)
    return new Date(Date.UTC(year, number - 1 + by, 1)).toISOString().slice(0, 7)
}

// A month calendar and the hours of the chosen day. It shows the practice's opening hours,
// not who is free, so the note says that the time is confirmed on WhatsApp.
// `value` is { date: 'YYYY-MM-DD', hour: 10-21 }, both empty until chosen.
export default function DateTimePicker({ value, onChange })
{
    const now = cairoNow()
    // Too late for today: the first day offered is tomorrow.
    const first = firstFreeHour(now.date, now) > BOOKING_HOURS[BOOKING_HOURS.length - 1] ? addDays(now.date, 1) : now.date
    const last = addDays(now.date, DAYS_AHEAD)

    const [month, setMonth] = useState(monthOf(value.date || first))

    const [year, monthNumber] = month.split('-').map(Number)
    const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()
    const blanks = weekdayOf(`${month}-01`)

    const pickDate = (date) =>
    {
        const keepHour = value.hour && value.hour >= firstFreeHour(date, now)
        onChange({ date, hour: keepHour ? value.hour : '' })
    }

    const dayButtons = Array.from({ length: daysInMonth }, (_, index) =>
    {
        const date = `${month}-${String(index + 1).padStart(2, '0')}`
        const selected = date === value.date
        return (
            <button
                type='button'
                key={date}
                className={selected ? 'BookingCalendarDay BookingCalendarSelected' : 'BookingCalendarDay'}
                style={index === 0 ? { gridColumnStart: blanks + 1 } : undefined}
                disabled={date < first || date > last}
                aria-pressed={selected}
                aria-label={formatDay(date)}
                onClick={() => pickDate(date)}
            >
                {index + 1}
            </button>
        )
    })

    const hours = value.date ? BOOKING_HOURS.filter(hour => hour >= firstFreeHour(value.date, now)) : []

    return (
        <div className='BookingCalendar'>
            <div className='BookingCalendarMonth' role='group' aria-label='Choose a day'>
                <div className='BookingCalendarHeader'>
                    <button type='button' aria-label='Previous month' disabled={month <= monthOf(first)} onClick={() => setMonth(shiftMonth(month, -1))}>&#8249;</button>
                    <span aria-live='polite'>{MONTHS[monthNumber - 1]} {year}</span>
                    <button type='button' aria-label='Next month' disabled={month >= monthOf(last)} onClick={() => setMonth(shiftMonth(month, 1))}>&#8250;</button>
                </div>
                <div className='BookingCalendarGrid'>
                    {WEEKDAYS.map(day => <span className='BookingCalendarWeekday' aria-hidden='true' key={day}>{day}</span>)}
                    {dayButtons}
                </div>
            </div>
            <div className='BookingCalendarTimes' role='group' aria-label='Choose a time'>
                <div className='BookingCalendarTimesTitle'>
                    {value.date ? `${formatDay(value.date)}, Cairo time` : 'Pick a day to see the times'}
                </div>
                <div className='BookingCalendarHours'>
                    {hours.map(hour => (
                        <button
                            type='button'
                            key={hour}
                            className={hour === value.hour ? 'BookingCalendarHour BookingCalendarSelected' : 'BookingCalendarHour'}
                            aria-pressed={hour === value.hour}
                            onClick={() => onChange({ date: value.date, hour: hour === value.hour ? '' : hour })}
                        >
                            {formatHour(hour)}
                        </button>
                    ))}
                </div>
                <p className='BookingCalendarNote'>
                    This is a request, not a confirmed booking. We will confirm your time on WhatsApp, or suggest the nearest one.
                </p>
            </div>
        </div>
    )
}
