import { DeleteMessage } from '@/components/admin/DeleteMessage'
import { brand } from '@/data/brand'
import { requireAdmin } from '@/lib/admin'
import { allMessages } from '@/lib/store'

const replyTo = (email: string) =>
  `mailto:${encodeURIComponent(email).replace('%40', '@')}?subject=${encodeURIComponent(`Your message to ${brand.name}`)}`

export default async function Messages() {
  await requireAdmin()
  const list = allMessages()
  const when = new Intl.DateTimeFormat(brand.locale, { dateStyle: 'medium', timeStyle: 'short' })
  return (
    <>
      <div className="head"><h1>Messages</h1></div>
      {list.length === 0 && <p className="none">No messages yet. Anything sent from the contact page shows up here.</p>}
      <ul className="rows">
        {list.map((m) => (
          <li key={m.id} className="msg">
            <p className="msg-head"><strong>{m.name}</strong> <time dateTime={new Date(m.sent).toISOString()}>{when.format(m.sent)}</time></p>
            <p className="msg-body">{m.body}</p>
            <div className="msg-foot">
              <a className="quiet" href={replyTo(m.email)}>Reply to {m.email}</a>
              <DeleteMessage id={m.id} name={m.name} />
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
