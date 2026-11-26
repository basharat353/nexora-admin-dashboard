import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Send, MessageSquare, Phone, Info } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { Avatar, EmptyState, SampleTag, SearchInput } from '../components/ui'
import { formatDate, formatTime, timeAgo } from '../utils/format'

const AUTO_REPLIES = [
  'Thanks for the update! I will take a look shortly.',
  'Sounds good — appreciate the quick response.',
  'Perfect, that answers my question.',
  'Great, I will share this with the team.',
]

export default function Messages() {
  const { conversations, sendMessage, markConversationRead } = useData()
  const toast = useToast()
  const [activeId, setActiveId] = useState(null)
  const [query, setQuery] = useState('')
  const [draft, setDraft] = useState('')
  const [typing, setTyping] = useState(false)
  const endRef = useRef(null)
  const timers = useRef([])

  const sortedConversations = useMemo(() => {
    const q = query.trim().toLowerCase()
    return [...conversations]
      .filter((c) => !q || c.name.toLowerCase().includes(q) || c.messages.some((m) => m.text.toLowerCase().includes(q)))
      .sort((a, b) => new Date(b.messages.at(-1)?.time || 0) - new Date(a.messages.at(-1)?.time || 0))
  }, [conversations, query])

  const active = conversations.find((c) => c.id === activeId)

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' })
  }, [active?.messages.length, activeId, typing])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const open = (id) => {
    setActiveId(id)
    markConversationRead(id)
  }

  const send = (e) => {
    e.preventDefault()
    const text = draft.trim()
    if (!text || !active) return
    sendMessage(active.id, text)
    setDraft('')
    const convId = active.id
    // Simulated demo reply so the conversation feels alive
    timers.current.push(setTimeout(() => setTyping(true), 600))
    timers.current.push(
      setTimeout(() => {
        setTyping(false)
        sendMessage(convId, AUTO_REPLIES[Math.floor(Math.random() * AUTO_REPLIES.length)], 'them')
        markConversationRead(convId)
      }, 2200),
    )
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Messages</h1>
          <p>Conversations with customers and teammates <SampleTag /></p>
        </div>
      </div>

      <div className={`messages-shell${active ? ' has-active' : ''}`}>
        <aside className="conv-list">
          <div className="conv-search">
            <SearchInput value={query} onChange={setQuery} placeholder="Search messages…" label="Search conversations" />
          </div>
          <ul>
            {sortedConversations.map((c) => {
              const last = c.messages.at(-1)
              return (
                <li key={c.id}>
                  <button className={`conv-item${c.id === activeId ? ' is-active' : ''}`} onClick={() => open(c.id)}>
                    <span className="conv-avatar">
                      <Avatar name={c.name} size={42} />
                      {c.online && <span className="online-dot" />}
                    </span>
                    <span className="conv-text">
                      <span className="conv-top">
                        <strong>{c.name}</strong>
                        <small>{last ? timeAgo(last.time) : ''}</small>
                      </span>
                      <span className="conv-bottom">
                        <span className="conv-preview">{last ? `${last.from === 'me' ? 'You: ' : ''}${last.text}` : 'No messages yet'}</span>
                        {c.unread > 0 && <span className="nav-badge">{c.unread}</span>}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
            {sortedConversations.length === 0 && <li className="muted conv-empty">No conversations match “{query}”.</li>}
          </ul>
        </aside>

        <section className="chat">
          {!active ? (
            <EmptyState icon={MessageSquare} title="Select a conversation" message="Choose a conversation from the list to read and reply." />
          ) : (
            <>
              <header className="chat-head">
                <button className="icon-btn chat-back" onClick={() => setActiveId(null)} aria-label="Back to conversations">
                  <ArrowLeft size={18} />
                </button>
                <Avatar name={active.name} size={40} />
                <div className="chat-head-info">
                  <strong>{active.name}</strong>
                  <small>{active.role}</small>
                </div>
                <button className="icon-btn" onClick={() => toast.info('Calling is a demo feature', 'Voice calls are not part of this version.')} aria-label="Call"><Phone size={17} /></button>
                <button className="icon-btn" onClick={() => toast.info(active.name, active.role)} aria-label="Contact info"><Info size={17} /></button>
              </header>
              <div className="chat-body">
                {active.messages.map((m, i) => {
                  const prev = active.messages[i - 1]
                  const newDay = !prev || new Date(prev.time).toDateString() !== new Date(m.time).toDateString()
                  return (
                    <div key={m.id} className="chat-row-wrap">
                      {newDay && <div className="chat-day">{formatDate(m.time, { weekday: 'short', month: 'short', day: 'numeric' })}</div>}
                      <div className={`chat-row ${m.from === 'me' ? 'is-me' : ''}`}>
                        <div className="bubble">
                          <p>{m.text}</p>
                          <time>{formatTime(m.time)}</time>
                        </div>
                      </div>
                    </div>
                  )
                })}
                {typing && (
                  <div className="chat-row">
                    <div className="bubble typing" aria-label={`${active.name} is typing`}>
                      <span /><span /><span />
                    </div>
                  </div>
                )}
                <div ref={endRef} />
              </div>
              <form className="chat-input" onSubmit={send}>
                <input className="input" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={`Message ${active.name.split(' ')[0]}…`} aria-label="Type a message" maxLength={1000} />
                <button className="btn btn-primary" type="submit" disabled={!draft.trim()} aria-label="Send message">
                  <Send size={16} />
                  <span className="hide-sm">Send</span>
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
