import './style.css'
import { supabase } from './supabase.js'

const app = document.querySelector('#app')

// Escape HTML before inserting user-controlled text into HTML.
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char])
}

// LOGIN PAGE
function renderLogin(errorMessage = '') {
  app.innerHTML = `
    <div style="
      min-height:100vh;
      display:grid;
      place-items:center;
      background:#090909;
      color:#e8c77e;
      font-family:Arial,sans-serif;
    ">
      <form id="login-form" style="
        width:min(360px,85%);
        padding:35px;
        background:#151515;
        border:1px solid #40331e;
        border-radius:12px;
      ">
        <h1 style="text-align:center">S ✦ S</h1>
        <h2 style="text-align:center">Secret Space</h2>
        <p style="text-align:center;color:#999">
          Your private world
        </p>

        <input id="email" type="email"
          placeholder="Email address" required
          style="width:100%;box-sizing:border-box;padding:14px;margin:12px 0;background:#222;color:white;border:1px solid #55452a;border-radius:6px">

        <input id="password" type="password"
          placeholder="Password" required
          style="width:100%;box-sizing:border-box;padding:14px;margin:12px 0;background:#222;color:white;border:1px solid #55452a;border-radius:6px">

        <p id="login-error" style="color:#ff7777">
          ${escapeHTML(errorMessage)}
        </p>

        <button id="login-button" type="submit"
          style="width:100%;padding:14px;background:#e8c77e;color:#111;border:0;border-radius:6px;cursor:pointer">
          LOG IN
        </button>
      </form>
    </div>
  `

  document.querySelector('#login-form').addEventListener('submit', async (event) => {
    event.preventDefault()

    const button = document.querySelector('#login-button')
    const errorBox = document.querySelector('#login-error')

    button.disabled = true
    button.textContent = 'LOGGING IN...'
    errorBox.textContent = ''

    const email = document.querySelector('#email').value.trim()
    const password = document.querySelector('#password').value

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (error) throw error
      if (!data.user) throw new Error('Login failed.')

      await renderChat(data.user)
    } catch (error) {
      errorBox.textContent = error.message
      button.disabled = false
      button.textContent = 'LOG IN'
    }
  })
}

// CHAT PAGE
async function renderChat(user) {
  app.innerHTML = `
    <p style="color:#e8c77e;padding:30px">
      Loading Secret Space...
    </p>
  `

  // FETCH OTHER MEMBER NAME
  let otherName = 'Secret Person'

  const { data: otherMember, error: memberError } = await supabase
    .from('members')
    .select('display_name')
    .neq('user_id', user.id)
    .limit(1)
    .maybeSingle()

  console.log('Logged-in user ID:', user.id)
  console.log('Other member data:', otherMember)
  console.log('Member fetch error:', memberError)

  if (memberError) {
    console.error('Name loading error:', memberError)
  } else if (otherMember?.display_name) {
    otherName = otherMember.display_name
  }

  app.innerHTML = `
    <main class="chat-page">
      <aside class="sidebar">
        <div class="brand">S ✦ S</div>
        <p class="eyebrow">YOUR PRIVATE WORLD</p>

        <div class="person">
          <div class="avatar">S</div>
          <div>
            <h3>${escapeHTML(otherName)}</h3>
            <span id="online-status">Offline</span>
          </div>
          <span id="online-dot" class="online-dot offline"></span>
        </div>

        <div class="sidebar-footer">
          PRIVATE · PERSONAL · ONLY TWO
        </div>
      </aside>

      <section class="chat-section">
        <header class="chat-header">
          <div>
            <h2>Secret Space</h2>
            <p>Our little corner of the world.</p>
          </div>
          <button id="logout">LOG OUT</button>
        </header>

        <div id="messages" class="messages">
          <p>Loading messages...</p>
        </div>

        <div id="typing-indicator" class="typing-indicator"></div>

        <form id="message-form" class="message-form">
          <button type="button" id="attach-btn" title="Attach media">
  +
</button>

<input id="message-input" type="text"
  placeholder="Write something special..."
  autocomplete="off" />

<button type="submit">SEND →</button>

<input
  type="file"
  id="media-input"
  accept="image/*,video/*,audio/*,.pdf,.doc,.docx"
  hidden
  multiple
/>
        </form>
      </section>
    </main>
  `

  const messagesBox = document.querySelector('#messages')
  const form = document.querySelector('#message-form')
  const input = document.querySelector('#message-input')
  const attachBtn = document.querySelector('#attach-btn')
const mediaInput = document.querySelector('#media-input')
mediaInput.addEventListener('change', () => {
  console.log('Selected files:', mediaInput.files)
})
input.addEventListener('paste', (e) => {
  const items = e.clipboardData?.items
  if (!items) return

  for (const item of items) {
    if (item.type.startsWith('image/')) {
      const file = item.getAsFile()

      if (file) {
        console.log('Pasted image:', file)

        // We'll connect this to the upload function next.
      }
    }
  }
})

attachBtn.addEventListener('click', (e) => {
  e.preventDefault()
  e.stopPropagation()

  console.log('Attach button clicked')
  mediaInput.click()
})

mediaInput.addEventListener('change', (e) => {
  console.log('Files selected:', e.target.files)

  if (e.target.files.length > 0) {
    alert('File selected: ' + e.target.files[0].name)
  }
})
  const renderedIds = new Set()
  let typingTimer

  // THE OTHER USER'S ID
  const otherUserId =
    user.id === '8f42f091-bfcc-4c68-b29b-dcf9b5d2e512'
      ? 'f570f034-a171-4880-9a4f-790590b67d1d'
      : '8f42f091-bfcc-4c68-b29b-dcf9b5d2e512'

  // ONLINE PRESENCE CHANNEL
  const onlineDot = document.querySelector('#online-dot')
  const onlineStatus = document.querySelector('#online-status')

  const presenceChannel = supabase.channel('secret-space-presence', {
    config: {
      presence: {
        key: user.id
      }
    }
  })

  function updateOnlineStatus() {
    const state = presenceChannel.presenceState()
    const isOnline = Boolean(state[otherUserId]?.length)

    onlineDot.classList.remove('online', 'offline')
    onlineDot.classList.add(isOnline ? 'online' : 'offline')
    onlineStatus.textContent = isOnline ? 'Online' : 'Offline'
  }

  // SEND TYPING STATUS
  async function sendTypingStatus(isTyping) {
    const { error } = await presenceChannel.send({
      type: 'broadcast',
      event: 'typing',
      payload: {
        user_id: user.id,
        is_typing: isTyping
      }
    })

    if (error) {
      console.error('Typing status error:', error)
    }
  }

  // UPDATE MESSAGE DELIVERY STATUS
  async function markDelivered(messageId) {
    const { error } = await supabase
      .from('messages')
      .update({
        delivered_at: new Date().toISOString()
      })
      .eq('id', messageId)
      .neq('sender_id', user.id)
      .is('delivered_at', null)

    if (error) console.error('Delivery error:', error)
  }

  // UPDATE MESSAGE READ STATUS
  async function markRead(messageId) {
    const now = new Date().toISOString()

    const { error } = await supabase
      .from('messages')
      .update({
        delivered_at: now,
        read_at: now
      })
      .eq('id', messageId)
      .neq('sender_id', user.id)
      .is('read_at', null)

    if (error) console.error('Read receipt error:', error)
  }

  // DISPLAY OR UPDATE A MESSAGE'S RECEIPT
  function updateReceipt(message) {
    if (!message?.id || message.sender_id !== user.id) return

    const receipt = messagesBox.querySelector(
      `.message-receipt[data-message-id="${CSS.escape(String(message.id))}"]`
    )

    if (!receipt) return

    if (message.read_at) {
      receipt.textContent = '✓✓'
      receipt.classList.add('read')
    } else if (message.delivered_at) {
      receipt.textContent = '✓✓'
      receipt.classList.remove('read')
    } else {
      receipt.textContent = '✓'
      receipt.classList.remove('read')
    }
  }

  // DISPLAY MESSAGE
  function showMessage(message) {
    if (!message) return
    if (message.id && renderedIds.has(message.id)) return

    if (message.id) renderedIds.add(message.id)

    const empty = messagesBox.querySelector('.empty-state')
    if (empty) empty.remove()

    const isMine = message.sender_id === user.id
    const bubble = document.createElement('div')

    bubble.className = isMine
      ? 'message-bubble my-message'
      : 'message-bubble other-message'

    const content = document.createElement('p')
    content.textContent = message.content || ''

    const time = document.createElement('small')
    time.className = 'message-time'
    time.textContent = message.created_at
      ? new Date(message.created_at).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit'
        })
      : ''

    bubble.appendChild(content)
console.log('MESSAGE RECEIPT DEBUG:', {
    id: message.id,
    sender: message.sender_id,
    read_at: message.read_at,
    delivered_at: message.delivered_at
})
    const footer = document.createElement('div')
    footer.className = 'message-footer'
    footer.appendChild(time)

    if (isMine) {
      const receipt = document.createElement('small')
      receipt.className = 'message-receipt'
      receipt.dataset.messageId = message.id

      if (message.read_at) {
    receipt.textContent = '✓✓'
    receipt.style.color = '#53bdeb'
} else if (message.delivered_at) {
    receipt.textContent = '✓✓'
    receipt.style.color = '#aaaaaa'
} else {
    receipt.textContent = '✓'
    receipt.style.color = '#aaaaaa'
}

      footer.appendChild(receipt)
    }

    bubble.appendChild(footer)
    messagesBox.appendChild(bubble)
    messagesBox.scrollTop = messagesBox.scrollHeight
  }

  // LOAD OLD MESSAGES
  async function loadMessages() {
    console.log('LOAD STARTED');
console.log('Messages box:', messagesBox);
console.log('Logged-in user:', user.id);
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .order('created_at', { ascending: true })
console.log('LOAD MESSAGES RESULT:', {
  count: data?.length,
  error
})
    if (error) {
      console.error('Message loading error:', error)
      messagesBox.textContent = 'Could not load messages: ' + error.message
      return
    }

    messagesBox.innerHTML = ''
    renderedIds.clear()

    if (!data || data.length === 0) {
      messagesBox.innerHTML = `
        <div class="empty-state">
          <div>✦</div>
          <h2>Your private world begins here.</h2>
          <p>Send your first message.</p>
        </div>
      `
      return
    }

    data.forEach(showMessage)
    console.log('MESSAGES RENDERED:', data.length);

// Mark incoming messages as read
const incomingMessages = data.filter(
  message => message.sender_id !== user.id
)

for (const message of incomingMessages) {
  await markRead(message.id)
}
  }

  // INPUT TYPING EVENTS
  input.addEventListener('input', () => {
    if (input.value.trim()) {
      sendTypingStatus(true)
      clearTimeout(typingTimer)

      typingTimer = setTimeout(() => {
        sendTypingStatus(false)
      }, 1200)
    } else {
      clearTimeout(typingTimer)
      sendTypingStatus(false)
    }
  })

  input.addEventListener('blur', () => {
    clearTimeout(typingTimer)
    sendTypingStatus(false)
  })

  // SEND MESSAGE
  form.addEventListener('submit', async (event) => {
    event.preventDefault()

    const content = input.value.trim()
    if (!content) return

    const sendButton = form.querySelector('button')
    sendButton.disabled = true

    try {
      const { data, error } = await supabase
        .from('messages')
        .insert({
          sender_id: user.id,
          content,
          message_type: 'text'
        })
        .select()
        .single()

      if (error) throw error

      showMessage(data)
      input.value = ''
      clearTimeout(typingTimer)
      sendTypingStatus(false)
    } catch (error) {
      alert('Message error: ' + error.message)
    } finally {
      sendButton.disabled = false
      input.focus()
    }
  })

  // LOGOUT
  document.querySelector('#logout').addEventListener('click', async () => {
    const button = document.querySelector('#logout')
    button.disabled = true

    clearTimeout(typingTimer)
    await sendTypingStatus(false)

    const { error } = await supabase.auth.signOut()

    if (error) {
      alert('Logout error: ' + error.message)
      button.disabled = false
      return
    }

    await supabase.removeChannel(presenceChannel)
    renderLogin()
  })

 
  // REAL-TIME MESSAGE INSERTS AND RECEIPT UPDATES
  const messageChannel = supabase
    .channel('secret-space-messages')

    // Listen for new messages
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages'
      },
      async (payload) => {
        showMessage(payload.new)

        if (payload.new.sender_id !== user.id) {
          await markDelivered(payload.new.id)
          await markRead(payload.new.id)
        }
      }
    )

    // Listen for delivery and read receipt updates
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'messages'
      },
      (payload) => {
        updateReceipt(payload.new)
      }
    )

    // Subscribe once, after all listeners
    .subscribe((status) => {
      if (status === 'CHANNEL_ERROR') {
        console.error('Message realtime channel error')
      }
    })

  // RECEIVE ONLINE STATUS AND TYPING EVENTS
  presenceChannel
    .on('presence', { event: 'sync' }, updateOnlineStatus)
    .on('presence', { event: 'join' }, updateOnlineStatus)
    .on('presence', { event: 'leave' }, updateOnlineStatus)
    .on('broadcast', { event: 'typing' }, ({ payload }) => {
      if (payload.user_id !== otherUserId) return

      const indicator = document.querySelector('#typing-indicator')
      if (!indicator) return

      indicator.textContent = payload.is_typing
        ? `${otherName} is typing...`
        : ''
    })
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await presenceChannel.track({
          user_id: user.id,
          online_at: new Date().toISOString()
        })

        updateOnlineStatus()
      } else if (status === 'CHANNEL_ERROR') {
        console.error('Presence channel error')
      }
    })

  await loadMessages()
}

// CHECK EXISTING LOGIN SESSION
async function startApp() {
  app.innerHTML = `
    <p style="color:#e8c77e;padding:30px">
      Connecting to Secret Space...
    </p>
  `

  try {
    const { data, error } = await supabase.auth.getSession()

    if (error) throw error

    if (data.session) {
      await renderChat(data.session.user)
    } else {
      renderLogin()
    }
  } catch (error) {
    console.error('Session error:', error)
    renderLogin('Connection error: ' + error.message)
  }
}

startApp()