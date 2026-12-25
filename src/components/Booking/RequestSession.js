import React, { useState, useRef } from 'react'
import { useSelector } from 'react-redux'
import { useLocation } from 'react-router-dom'
import { selectedTherapists } from '../../app/therapists/therapistsSlice'
import PagesHeader from '../PagesHeader/PagesHeader'
import useSeo from '../../seo/useSeo';
import { INTROS, PAGES, SITE, pageLd } from '../../seo/meta.mjs';
import { bookingMessage, chatUrl, isValidName, isValidPhone, normalizePhone, openWhatsApp, sendEmailCopy } from '../../utils/contact';
import PhoneField from '../PhoneField';
import FormNotice from '../FormNotice';
import FoundUsField from './FoundUsField';
import DateTimePicker from './DateTimePicker';
import { formatSlot } from '../../utils/bookingTime';
import SafetyNote from '../SafetyNote';


export default function BookSession()
{
    useSeo({ ...PAGES.book, jsonLd: pageLd({ name: 'Book a Session', path: PAGES.book.path }) })

    const [firstName, setFirstName] = useState('')
    const [lastName, setLastName] = useState('')
    const [email, setEmail] = useState('')
    const [slot, setSlot] = useState({ date: '', hour: '' })
    const [prefWay, setPrefWay] = useState('WhatsApp')
    const [number, setNumber] = useState('')
    const [foundUs, setFoundUs] = useState('')
    // A therapist's "Request a booking" button hands their name over.
    const [therapist, setTherapist] = useState(useLocation().state?.therapist || '')
    const therapists = useSelector(selectedTherapists)

    const [location, setLocation] = useState('At The Center')

    const [err, setErr] = useState(false)
    const [succ, setSucc] = useState(false)

    const changed = (setter) => (e) =>
    {
        setter(e.target.value)
        setErr(false)
        setSucc(false)
    }

    const form = useRef();

    const canRequest = isValidName(firstName) && isValidName(lastName) && isValidPhone(number)

    // Opens WhatsApp with the request filled in; the visitor only has to tap Send.
    const sendRequest = (e) => {
        e.preventDefault();
        if(canRequest)
        {
            openWhatsApp(bookingMessage({ firstName, lastName, number, email, location, slot, reach: prefWay, therapist, foundUs }), 'booking_form')
            sendEmailCopy(process.env.REACT_APP_templateBook_id, form.current)
            setSucc(true)
            setFirstName('')
            setLastName('')
            setEmail('')
            setNumber('')
            setSlot({ date: '', hour: '' })
        }
        else
        {
            setErr(true)
        }
    };


    const error = (
        <FormNotice>
            <p> Please enter your first and last name and a valid mobile number.</p>
        </FormNotice>
    )

    const success = (
        <FormNotice>
            <p style={{ color: 'green' }}> Your request is ready in WhatsApp. Tap Send to reach us.</p>
        </FormNotice>
    )

    return (
        <>
        <div className='BookSessionContainer'>
            <PagesHeader />
            <div className='BookSession'>
                <h1 className='BookSessionTitle'>
                    REQUEST TO BOOK A SESSION
                </h1>
                <p className='BookSessionNote'>
                    {INTROS.book} <a href={chatUrl()} target='_blank' rel='noopener noreferrer'>{SITE.phoneDisplay}</a>.
                </p>
                {err && error}
                {succ && success}
                <div className='BookSessionLocation'>
                    <div className='BookSessionLocationTitle'>
                        Location
                    </div>
                    <div className='BookSessionLocationButtons'>
                        <button type='button' className={location === 'Online' ? 'BookSessionLocationSelectedButton' : 'BookSessionLocationNotSelectedButton'} onClick={() => setLocation('Online')}>Online</button>
                        <button type='button' className={location === 'At The Center' ? 'BookSessionLocationSelectedButton' : 'BookSessionLocationNotSelectedButton'} onClick={() => setLocation('At The Center')}>At The Center</button>
                    </div>
                </div>
                <div className='BookingCalendarTitle'>Day and Time</div>
                <DateTimePicker value={slot} onChange={(next) => { setSlot(next); setErr(false); setSucc(false) }} />
                {/*//@ts-ignore*/}
                <form ref={form} onSubmit={sendRequest} style={{ height: '40vh', gridTemplateRows: '1fr 1fr 1fr' }} className='BookSessionInfo'>
                    <input hidden={true} readOnly value={number} name='number' />
                    <input hidden={true} readOnly value={location} name='location' />
                    <input hidden={true} readOnly value={formatSlot(slot)} name='day' />
                    <div className='BookSessionInfoCredentials BookSessionInfoFirstName'>
                        <label htmlFor='FirstName'>First Name</label>
                        <input onChange={changed(setFirstName)} value={firstName} placeholder='First Name...' id='FirstName' type='text' name='firstname' autoComplete='given-name' />
                    </div>
                    <div className='BookSessionInfoCredentials BookSessionInfoLastName'>
                        <label htmlFor='LastName'>Last Name</label>
                        <input onChange={changed(setLastName)} value={lastName} placeholder='Last Name...' id='LastName' type='text' name='lastname' autoComplete='family-name' />
                    </div>
                    <div className='BookSessionInfoCredentials BookSessionInfoEmail'>
                        <label htmlFor='Email'>Email</label>
                        <input onChange={changed(setEmail)} value={email} placeholder='Email...' id='Email' type='email' name='email' autoComplete='email' />
                    </div>
                    <div className='ContactUsContactMessageCredentials ContactUsContactMessageNumber'>
                        <label htmlFor='Phone'>Mobile Number</label>
                        <PhoneField
                            country={"eg"}
                            inputProps={{ id: 'Phone', name: 'phone', autoComplete: 'tel' }}
                            enableSearch={true}
                            value={number}
                            onChange={(phone, country) => { setNumber(normalizePhone(phone, country)); setErr(false); setSucc(false) }}
                            specialLabel='Number: '
                            inputStyle={{
                                width: "100%",
                                height: "100%",
                                padding: '0%',
                                background: "transparent",
                                border: "1px solid #90946B",
                                boxSizing: "border-box",
                                boxShadow: "none",
                                color: "var(--Text, #90946B)",
                                fontFamily: "Arial",
                                fontStyle: "normal",
                                fontWeight: "400",
                                lineHeight: "100%",
                                textIndent: "7%",
                                borderRadius: '0',
                                marginLeft: '15%'
                            }}
                        />
                        {/* <input onChange={(e) => setNumber(e.target.value)} placeholder='Number...' id='Number' type='tel' /> */}
                    </div>
                    <div className='BookSessionInfoCredentials BookSessionInfoEmail'>
                        <label htmlFor='Therapist'>Therapist</label>
                        <select onChange={changed(setTherapist)} value={therapist} id='Therapist' name='therapist'>
                            <option value=''>Help me choose</option>
                            {therapists.map(({ id, name }) => <option value={name} key={id}>{name}</option>)}
                        </select>
                    </div>
                    <div className='BookSessionInfoCredentials BookSessionInfoReach'>
                        <label htmlFor='Reach'>How Do We Reach You?</label>
                        <select onChange={changed(setPrefWay)} value={prefWay} id='Reach' name='Reach'>
                            <option value='WhatsApp'>WhatsApp</option>
                            <option value='Email'>Email</option>
                            <option value='Call'>Call</option>
                        </select>
                    </div>
                </form>
                <FoundUsField value={foundUs} onChange={changed(setFoundUs)} />
                <div className='BookSessionButton'>
                    <button onClick={sendRequest}>SEND ON WHATSAPP</button>
                </div>
            </div>
            <SafetyNote />
        </div>
        </>
    )
}
