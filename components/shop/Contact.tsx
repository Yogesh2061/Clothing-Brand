'use client'
import { useActionState, useEffect, useRef, useState } from 'react'
import { sendMessage } from '@/app/(shop)/contact/actions'
import { brand } from '@/data/brand'
import { LONGEST } from '@/lib/message'
import { makeWater, type Mirror } from '@/lib/water'

export function Contact() {
  const [round, setRound] = useState(0)
  return <Wall key={round} first={round === 0} onAgain={() => setRound(round + 1)} />
}

/** A wall you write on in neon. The message lights the room as it is typed, and the wet floor reflects it. */
function Wall({ first, onAgain }: { first: boolean; onAgain: () => void }) {
  const [result, action, busy] = useActionState(sendMessage, null)
  const [message, setMessage] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const sent = result?.ok === true
  const who = name.trim().split(/\s+/)[0].slice(0, 16)
  const words = sent ? `Got it, ${who}` : message
  const twin = useRef<HTMLSpanElement>(null)
  const pen = useRef<HTMLTextAreaElement>(null)
  const again = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (sent) {
      again.current?.focus({ preventScroll: true })
      twin.current?.scrollIntoView({ block: 'center' })
    } else if (!first) pen.current?.focus()
  }, [sent, first])

  const size = words.length <= 26 ? 'xl' : words.length <= 80 ? 'l' : words.length <= 220 ? 'm' : 's'
  return (
    <form action={action} className="contact" data-sent={sent || undefined} style={{ '--bright': sent ? 1 : Math.min(1, message.trim().length / 30) } as React.CSSProperties}>
      <div className="contact-wall">
        <div className="contact-head">
          <h1>Write to us</h1>
          <p>Ask about an order, a size or a piece. We’ll reply by email.</p>
          <Elsewhere />
        </div>
        <div className="write" data-size={size}>
          {/* Holds the space the words need, and is what the floor reflects. Once sent, it is the sign itself. */}
          <span ref={twin} key={sent ? 'sign' : 'twin'} className="write-twin" aria-hidden>{words || 'Write your message here'}{'​'}</span>
          {!sent && (
            <textarea
              ref={pen}
              name="message"
              rows={1}
              aria-label="Your message"
              placeholder="Write your message here"
              required
              readOnly={busy}
              maxLength={LONGEST}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          )}
        </div>
      </div>

      <div className="contact-floor">
        <Reflection words={words} warm={sent} twin={twin} />
        {sent ? (
          <div className="contact-done">
            <p role="status">Your message is with us. We’ll reply to {email.trim()}.</p>
            <button type="button" className="solid" ref={again} onClick={onAgain}>Write another message</button>
          </div>
        ) : (
          <div className="contact-fields">
            <label>
              <span>Your name</span>
              <input name="name" autoComplete="name" required maxLength={80} readOnly={busy} value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label>
              <span>Your email</span>
              <input name="email" type="email" autoComplete="email" inputMode="email" required maxLength={200} readOnly={busy} value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <input name="extra" className="contact-extra" tabIndex={-1} autoComplete="off" aria-hidden />
            <button className="solid" disabled={busy}>{busy ? 'Sending' : 'Send message'}</button>
            <p role="alert" className="contact-wrong">{result?.ok === false && !busy && result.error}</p>
          </div>
        )}
      </div>
    </form>
  )
}

function Elsewhere() {
  const { email, instagram } = brand.contact
  if (!email && !instagram) return null
  return (
    <p className="contact-links">
      {email && <a href={`mailto:${email}`}>{email}</a>}
      {instagram && <a href={`https://instagram.com/${instagram}`}>Instagram</a>}
    </p>
  )
}

type ReflectionProps = { words: string; warm: boolean; twin: React.RefObject<HTMLSpanElement | null> }

/** Rippling water under the wall. Every letter typed sends out a ring. */
function Reflection({ words, warm, twin }: ReflectionProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const water = useRef<ReturnType<typeof makeWater>>(null)
  const now = useRef({ words, warm })

  useEffect(() => {
    const canvas = ref.current!
    const floor = canvas.parentElement!
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const read = (): Mirror => {
      const list = now.current.words && twin.current ? linesOf(twin.current, floor) : []
      return { sign: now.current.warm ? list : [], tag: now.current.warm ? [] : list, tagTop: 0 }
    }
    const w = makeWater(canvas, read, still)
    if (!w) return
    let live = true
    let last = { x: 0, y: 0 }
    const io = new IntersectionObserver(([e]) => w.run(e.isIntersecting))
    const ro = new ResizeObserver(() => w.fit())
    document.fonts.ready.then(() => {
      if (!live) return
      water.current = w
      ro.observe(canvas)
      io.observe(canvas)
    })
    const touch = (e: PointerEvent) => {
      if (e.type === 'pointermove' && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 60) return
      last = { x: e.clientX, y: e.clientY }
      const r = canvas.getBoundingClientRect()
      w.drop(e.clientX - r.left, e.clientY - r.top, e.type === 'pointermove' ? 0.8 : 1.7)
    }
    floor.addEventListener('pointermove', touch)
    floor.addEventListener('pointerdown', touch)
    return () => {
      live = false
      water.current = null
      io.disconnect()
      ro.disconnect()
      floor.removeEventListener('pointermove', touch)
      floor.removeEventListener('pointerdown', touch)
      w.end()
    }
  }, [twin])

  useEffect(() => {
    now.current = { words, warm }
    const raf = requestAnimationFrame(() => {
      const w = water.current
      const canvas = ref.current
      if (!w || !canvas) return
      w.fit()
      if (!words) return
      // The ring starts below the end of the last line.
      const end = twin.current ? linesOf(twin.current, canvas).at(-1) : undefined
      w.drop(end?.right ?? canvas.clientWidth / 2, canvas.clientHeight * 0.2, warm ? 2 : 0.9)
    })
    return () => cancelAnimationFrame(raf)
  }, [words, warm, twin])

  return <canvas ref={ref} className="contact-water" aria-hidden />
}

/** Each line of writing as it is wrapped on the wall, measured from the floor's top left corner. */
function linesOf(el: HTMLElement, floor: HTMLElement) {
  const text = el.firstChild
  if (!text) return []
  const style = getComputedStyle(el)
  const font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
  const px = parseFloat(style.fontSize)
  const at = floor.getBoundingClientRect()
  const range = document.createRange()
  const lines: { text: string; x: number; base: number; font: string; right: number; top: number }[] = []
  for (const m of (text.textContent ?? '').matchAll(/\S+/g)) {
    range.setStart(text, m.index)
    range.setEnd(text, m.index + m[0].length)
    const r = range.getBoundingClientRect()
    const line = lines[lines.length - 1]
    if (line && Math.abs(line.top - r.top) < px * 0.4) {
      line.text += ` ${m[0]}`
      line.right = r.right - at.left
    } else lines.push({ text: m[0], x: r.left - at.left, right: r.right - at.left, base: at.top - r.bottom + px * 0.3, font, top: r.top })
  }
  return lines
}
