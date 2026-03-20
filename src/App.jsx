import React, { useState, useEffect, useRef } from 'react'
import { api } from './services/api'
import { Send, Plus, History, Settings, Thermometer, Box, Menu, X, Trash2, StopCircle, RefreshCcw, Loader2, Sparkles } from 'lucide-react'
import './App.css'

export default function App() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [sessions, setSessions] = useState([])
  const [activeSession, setActiveSession] = useState(null)
  const [loading, setLoading] = useState(false)
  const [streaming, setStreaming] = useState(false)
  const [status, setStatus] = useState({ loaded: false, loading: false })
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settings, setSettings] = useState({ temperature: 0.7, top_p: 0.9, max_tokens: 512 })
  const chatEndRef = useRef(null)

  useEffect(() => {
    fetchStatus()
    fetchHistory()
    fetchSettings()

    const interval = setInterval(() => {
      fetchStatus()
    }, 5000)

    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const fetchStatus = async () => {
    try {
      const data = await api.getStatus()
      setStatus(data)
    } catch (e) {
      console.error('Status fetch failed', e)
    }
  }

  const fetchHistory = async () => {
    try {
      const data = await api.getHistory()
      setSessions(data)
    } catch (e) {
      console.error('History fetch failed', e)
    }
  }

  const fetchSettings = async () => {
    try {
      const data = await api.getSettings()
      setSettings(data)
    } catch (e) {
      console.error('Settings fetch failed', e)
    }
  }

  const startNewChat = () => {
    setActiveSession(null)
    setMessages([])
    setSidebarOpen(false)
  }

  const loadSession = async (id) => {
    setActiveSession(id)
    setSidebarOpen(false) // Auto-close on mobile
    try {
      const data = await api.getMessages(id)
      setMessages(data)
    } catch (e) {
      console.error('Load messages failed', e)
    }
  }

  const deleteSession = async (e, id) => {
    e.stopPropagation()
    try {
      await api.deleteSession(id)
      fetchHistory()
      if (activeSession === id) startNewChat()
    } catch (e) {
      console.error('Delete session failed', e)
    }
  }

  const handleSend = async (e) => {
    e?.preventDefault()
    if (!input.trim() || streaming) return

    const userMsg = { role: 'user', content: input }
    const updatedMessages = [...messages, userMsg]
    setMessages(updatedMessages)
    setInput('')
    setStreaming(true)
    setSidebarOpen(false) // Auto-close on mobile

    let assistantContent = ''
    try {
      await api.chat({
        session_id: activeSession,
        history: updatedMessages,
        config: settings
      }, (chunk) => {
        if (chunk.error) {
          setMessages([...updatedMessages, { role: 'assistant', content: `⚠️ Error: ${chunk.error}` }])
          setStreaming(false)
        }
        if (chunk.delta) {
          assistantContent += chunk.delta
          setMessages([...updatedMessages, { role: 'assistant', content: assistantContent }])
        }
        if (chunk.done) {
          setStreaming(false)
          fetchHistory()
          if (chunk.session_id && !activeSession) setActiveSession(chunk.session_id)
        }
      })
    } catch (e) {
      console.error('Chat failed', e)
      setMessages([...updatedMessages, { role: 'assistant', content: 'Connection Error: Is the backend server running?' }])
      setStreaming(false)
    }
  }

  const stopGeneration = async () => {
    await api.stopChat()
    setStreaming(false)
  }

  return (
    <div className="layout">
      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <button className="mobile-close-btn" onClick={() => setSidebarOpen(false)}>
          <X size={24} />
        </button>
        <div className="sidebar-header">
          <div className="logo-wrapper">
            <img src="/logo.png" alt="AyurParam" className="logo-icon" />
            <span className="logo-text">AyurParam</span>
          </div>
          <button className="new-chat-btn" onClick={startNewChat}>
            <Plus size={20} /> New Consultation
          </button>
        </div>
        
        <div className="sessions-list">
          {sessions.map(s => (
            <div 
              key={s.id} 
              className={`session-item ${activeSession === s.id ? 'active' : ''}`}
              onClick={() => loadSession(s.id)}
            >
              <div className="session-info">
                <History size={14} />
                <span>{s.title || (s.created_at ? new Date(s.created_at).toLocaleDateString() : 'Previous Chat')}</span>
              </div>
              <button 
                className="delete-btn" 
                onClick={(e) => deleteSession(e, s.id)}
                title="Delete chat"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>

        <div className="sidebar-footer">
          <button onClick={() => setSettingsOpen(true)} title="Settings">
            <Settings size={20} />
          </button>
          <div className="user-profile">
            <div className="avatar">JD</div>
            <span>Guest User</span>
          </div>
        </div>
      </aside>

      {/* Main Area */}
      <main className="main-content">
        <header className="topbar">
          <button className="menu-btn" onClick={() => setSidebarOpen(true)}>
            <Menu />
          </button>
          <div className="status-indicator">
            <div className={`status-dot ${status.state === 'ready' ? 'online' : 'loading'}`}></div>
            <span>{status.state === 'ready' ? 'AyurParam Ready' : 'Waking up Model...'}</span>
          </div>
          <div className="topbar-actions">
             <button className="icon-btn" title="Refresh Model" onClick={fetchStatus}>
               <RefreshCcw size={18} className={status.loading ? 'rotating' : ''} />
             </button>
          </div>
        </header>

        <section className="chat-area">
          {messages.length === 0 ? (
            <div className="welcome">
              <div className="welcome-icon">
                <Sparkles size={48} className="icon-accent" />
              </div>
              <h2>Namaste! I am AyurParam.</h2>
              <p>Your intelligent companion for Ayurvedic knowledge. How can I assist your wellness journey today?</p>
              <div className="suggestions">
                <button onClick={() => {setInput('What is Ashwagandha used for?'); handleSend();}}>
                  <span>What is Ashwagandha used for?</span>
                </button>
                <button onClick={() => {setInput('Describe Triphala benefits.'); handleSend();}}>
                  <span>Describe Triphala benefits.</span>
                </button>
                <button onClick={() => {setInput('Ayurvedic tips for better sleep?'); handleSend();}}>
                  <span>Ayurvedic tips for better sleep?</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="messages-container">
              {messages.map((m, i) => (
                <div key={i} className={`message ${m.role}`}>
                  <div className="message-avatar">
                    {m.role === 'user' ? 'U' : <img src="/logo.png" alt="AI" className="logo-icon" style={{width: '24px', height: '24px'}} />}
                  </div>
                  <div className="message-bubble">
                    <div className="message-content">{m.content}</div>
                  </div>
                </div>
              ))}
              {streaming && (
                <div className="message assistant">
                  <div className="message-avatar"><img src="/logo.png" alt="AI" className="logo-icon" style={{width: '24px', height: '24px'}} /></div>
                  <div className="message-bubble streaming">
                     <div className="typing"><Loader2 className="rotating" size={18} /> AyurParam is thinking...</div>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
          )}
        </section>

        <footer className="input-area">
          <form className="input-row" onSubmit={handleSend}>
            <textarea
              placeholder="Ask anything about Ayurveda..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              rows={1}
            />
            {streaming ? (
              <button type="button" className="stop-btn" onClick={stopGeneration}>
                <StopCircle />
              </button>
            ) : (
              <button type="submit" className="send-btn" disabled={!input.trim()}>
                <Send size={18} />
              </button>
            )}
          </form>
          <p className="disclaimer">AyurParam provides informational content and does not substitute medical advice.</p>
        </footer>
      </main>

      {/* Settings Modal - Simple for now */}
      {settingsOpen && (
        <div className="modal-overlay" onClick={() => setSettingsOpen(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Model Settings</h2>
              <button onClick={() => setSettingsOpen(false)}><X /></button>
            </div>
            <div className="modal-body">
              <div className="setting-item">
                <label>Creativity (Temperature)</label>
                <input 
                  type="range" min="0" max="1" step="0.1" 
                  value={settings.temperature} 
                  onChange={e => setSettings({...settings, temperature: parseFloat(e.target.value)})} 
                />
                <span className="val-badge">{settings.temperature}</span>
              </div>
              <p className="hint">Higher values make response more creative, lower more precise.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
