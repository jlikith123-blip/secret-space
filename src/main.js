
import './style.css'
import { supabase } from './supabase.js'

const app = document.querySelector('#app')

// ESCAPE HTML
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char])
}

// =====================================
// SECRET SPACE - CUSTOM CHAT WALLPAPER
// =====================================

const WALLPAPER_DB = 'secret-space-settings';

function openWallpaperDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(WALLPAPER_DB, 1);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings');
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// SAVE WALLPAPER
async function saveWallpaper(file) {
  const db = await openWallpaperDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction('settings', 'readwrite');

    transaction.objectStore('settings').put(file, 'chatWallpaper');

    transaction.oncomplete = () => {
      db.close();
      resolve();
    };

    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };
  });
}

// LOAD WALLPAPER
async function getWallpaper() {
  const db = await openWallpaperDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction('settings', 'readonly');
    const request = transaction
      .objectStore('settings')
      .get('chatWallpaper');

    request.onsuccess = () => {
      db.close();
      resolve(request.result || null);
    };

    request.onerror = () => {
      db.close();
      reject(request.error);
    };
  });
}

// APPLY WALLPAPER
let currentWallpaperURL = null;

function applyWallpaper(file) {
  const messages = document.querySelector('.messages');

  if (!messages || !file) return;

  if (currentWallpaperURL) {
    URL.revokeObjectURL(currentWallpaperURL);
  }

  currentWallpaperURL = URL.createObjectURL(file);

  messages.style.backgroundImage =
    `url("${currentWallpaperURL}")`;

  messages.style.backgroundSize = 'cover';
  messages.style.backgroundPosition = 'center';
  messages.style.backgroundRepeat = 'no-repeat';
}

async function setupWallpaper() {
  const button = document.getElementById('wallpaper-btn');
  const input = document.getElementById('wallpaper-input');

  if (!button || !input) return;

  button.addEventListener('click', () => {
    input.click();
  });

  input.addEventListener('change', async () => {
    const file = input.files[0];

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image.');
      return;
    }

    try {
      await saveWallpaper(file);
      applyWallpaper(file);
    } catch (error) {
      console.error('Wallpaper saving error:', error);
      alert('Could not save wallpaper. Please try another image.');
    }

    input.value = '';
  });

  // RESTORE PREVIOUS WALLPAPER
  try {
    const savedWallpaper = await getWallpaper();

    if (savedWallpaper) {
      applyWallpaper(savedWallpaper);
    }
  } catch (error) {
    console.error('Wallpaper loading error:', error);
  }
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
  const { data, error } = await supabase
  .from('members')
  .update({
    last_seen: new Date().toISOString()
  })
  .eq('user_id', user.id)
  .select()

console.log('LAST SEEN TEST:', data)
console.log('LAST SEEN ERROR:', JSON.stringify(error, null, 2))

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

  if (memberError) {
    console.error('Name loading error:', memberError)
  } else if (otherMember?.display_name) {
    otherName = otherMember.display_name
  }

  // CHAT HTML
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

    <div class="user-status">
      <span id="online-dot" class="offline"></span>
      <span id="online-status">Offline</span>
    </div>
  </div>

  
<div class="header-actions">
  <div class="options-wrapper">
    <button id="options-btn">
      OPTIONS <span>⌄</span>
    </button>

    <div id="options-menu" class="options-menu">
      <button id="wallpaper-btn">🖼 Wallpaper</button>
      <button id="settings-btn">⚙ Settings</button>
      <button id="clear-chat">🗑 Clear Chat</button>
      <button id="logout">↪ Log Out</button>
    </div>
  </div>
</div>

<input
  type="file"
  id="wallpaper-input"
  accept="image/*"
  hidden
/>

</header>

<div id="pinned-bar" style="
  display:none;
  padding:12px 16px;
  background:#252116;
  border-bottom:1px solid #8f713d;
  cursor:pointer;
">
  <div style="color:#d6ad62;font-size:12px;">
    📌 PINNED MESSAGE
  </div>
  <div id="pinned-text" style="color:white;margin-top:4px;"></div>
</div>
<!-- SETTINGS PANEL -->
<div id="settings-panel" style="
  display:none;
  position:absolute;
  right:20px;
  top:80px;
  z-index:1000;
  width:280px;
  padding:20px;
  background:#211e18;
  border:1px solid #c49a52;
  border-radius:12px;
  color:white;
  box-shadow:0 8px 25px rgba(0,0,0,0.5);
">

  <div style="display:flex;justify-content:space-between;">
    <h3 style="color:#d6ad62;">SETTINGS</h3>
    <button id="close-settings">✕</button>
  </div>

  <label>CHAT THEME</label>
  <select id="theme-select" style="width:100%;padding:10px;margin:10px 0;">
    <option value="gold">Luxury Gold</option>
    <option value="blue">Midnight Blue</option>
    <option value="green">Emerald</option>
    <option value="rose">Rose</option>
  </select>

  <label>FONT SIZE</label>
  <select id="font-select" style="width:100%;padding:10px;margin:10px 0;">
    <option value="small">Small</option>
    <option value="medium">Medium</option>
    <option value="large">Large</option>
  </select>

  <label>
    <input type="checkbox" id="sound-toggle">
    Message sounds
  </label>

</div>
<div id="messages" class="messages">
          <p>Loading messages...</p>
        </div>

        <div id="typing-indicator" class="typing-indicator hidden">
  <div class="typing-bubble">
    <span></span>
    <span></span>
    <span></span>
  </div>
  <small id="typing-text">Someone is typing...</small>
</div>
        <div id="media-preview" style="display:none; padding:12px;">
  <div id="preview-content"></div>

  <input
    id="media-caption"
    type="text"
    placeholder="Add a caption (optional)..."
    style="width:100%;padding:12px;margin-top:10px;"
  />

  <button type="button" id="send-media">
    SEND MEDIA
  </button>

  <button type="button" id="cancel-media">
    CANCEL
  </button>
</div>

        <form id="message-form" class="message-form">

          <button type="button" id="attach-btn" title="Attach media">
            +
          </button>
          <button type="button" id="voice-record-btn" title="Record voice">
  🎙️
</button>
<div id="reply-preview" style="
  display:none;
  padding:10px;
  margin-bottom:8px;
  background:#252525;
  border-left:4px solid #c49a52;
  border-radius:6px;
  color:white;
">
  <div style="display:flex;justify-content:space-between;align-items:center;">
    <div>
      <strong style="color:#c49a52;">Replying to</strong>
      <div id="reply-preview-text" style="font-size:13px;margin-top:4px;"></div>
    </div>

    <button id="cancel-reply" type="button"
      style="background:none;border:none;color:white;font-size:20px;cursor:pointer;">
      ×
    </button>
  </div>
</div>
          <input
            id="message-input"
            type="text"
            placeholder="Write something special..."
            autocomplete="off"
          />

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

  // ELEMENTS
  const messagesBox = document.querySelector('#messages')
  // OPTIONS DROPDOWN
const optionsBtn = document.getElementById('options-btn')
const optionsMenu = document.getElementById('options-menu')

optionsBtn.addEventListener('click', (e) => {
  e.stopPropagation()
  optionsMenu.classList.toggle('show')
})

document.addEventListener('click', (e) => {
  if (!e.target.closest('.options-wrapper')) {
    optionsMenu.classList.remove('show')
  }
})
  // LOGOUT BUTTON
const logoutBtn = document.querySelector('#logout')

logoutBtn.addEventListener('click', async () => {
  const confirmed = confirm('Are you sure you want to log out?')

  if (!confirmed) return

  logoutBtn.disabled = true
  logoutBtn.textContent = 'LOGGING OUT...'

  try {
    const { error } = await supabase.auth.signOut()

    if (error) throw error

    app.innerHTML = ''
    renderLogin()

  } catch (error) {
    console.error('Logout error:', error)
    alert('Logout failed: ' + error.message)

    logoutBtn.disabled = false
    logoutBtn.textContent = 'LOG OUT'
  }
})
  // SETTINGS ELEMENTS
const settingsBtn = document.querySelector('#settings-btn')
const settingsPanel = document.querySelector('#settings-panel')
const closeSettings = document.querySelector('#close-settings')
const themeSelect = document.querySelector('#theme-select')
const fontSelect = document.querySelector('#font-select')
const soundToggle = document.querySelector('#sound-toggle')

// OPEN SETTINGS
settingsBtn.addEventListener('click', () => {
  settingsPanel.style.display =
    settingsPanel.style.display === 'none' ? 'block' : 'none'
})

// CLOSE SETTINGS
closeSettings.addEventListener('click', () => {
  settingsPanel.style.display = 'none'
})

// LOAD SAVED SETTINGS
const savedTheme = localStorage.getItem('ss-theme') || 'gold'
const savedFont = localStorage.getItem('ss-font') || 'medium'
const savedSound = localStorage.getItem('ss-sound') !== 'false'

themeSelect.value = savedTheme
fontSelect.value = savedFont
soundToggle.checked = savedSound

// APPLY THEME
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme
  localStorage.setItem('ss-theme', theme)
}

applyTheme(savedTheme)

// APPLY FONT SIZE
function applyFontSize(size) {
  messagesBox.dataset.fontSize = size
  localStorage.setItem('ss-font', size)
}

applyFontSize(savedFont)

// THEME CHANGE
themeSelect.addEventListener('change', () => {
  applyTheme(themeSelect.value)
})

// FONT CHANGE
fontSelect.addEventListener('change', () => {
  applyFontSize(fontSelect.value)
})

// SOUND CHANGE
soundToggle.addEventListener('change', () => {
  localStorage.setItem('ss-sound', soundToggle.checked)
})
  // PINNED MESSAGE ELEMENTS
const pinnedBar = document.querySelector('#pinned-bar')
const pinnedText = document.querySelector('#pinned-text')

let currentPinnedId = null

async function loadPinnedMessage() {
  const { data, error } = await supabase
    .from('messages')
    .select('id, content, message_type, sender_id')
    .eq('is_pinned', true)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) {
    console.error('Pinned message error:', error)
    return
  }

  if (!data) {
    currentPinnedId = null
    pinnedBar.style.display = 'none'
    return
  }

  currentPinnedId = data.id

  pinnedText.textContent =
    data.content || '📎 Attachment'

  pinnedBar.style.display = 'block'
}

pinnedBar.addEventListener('click', () => {
  if (!currentPinnedId) return

  const messageElement = messagesBox.querySelector(
    `[data-message-id="${CSS.escape(String(currentPinnedId))}"]`
  )

  messageElement?.scrollIntoView({
    behavior: 'smooth',
    block: 'center'
  })
})
  const form = document.querySelector('#message-form')
  const input = document.querySelector('#message-input')
  const attachBtn = document.querySelector('#attach-btn')
  const mediaInput = document.querySelector('#media-input')
  // VOICE RECORDING
const voiceRecordBtn = document.querySelector('#voice-record-btn')

let mediaRecorder = null
let audioChunks = []
let isRecording = false
// START / STOP VOICE RECORDING
voiceRecordBtn.addEventListener('click', async () => {

  if (!isRecording) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true
      })

      audioChunks = []

      mediaRecorder = new MediaRecorder(stream)

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunks.push(event.data)
        }
      }

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunks, {
          type: mediaRecorder.mimeType || 'audio/webm'
        })

        stream.getTracks().forEach(track => track.stop())

        voiceRecordBtn.disabled = true
        voiceRecordBtn.textContent = 'UPLOADING...'

        try {
          const audioFile = new File(
            [audioBlob],
            `voice-${Date.now()}.webm`,
            { type: audioBlob.type }
          )

          const uploaded = await uploadToCloudinary(audioFile)

          const { error } = await supabase
            .from('messages')
            .insert({
              sender_id: user.id,
              content: '',
              message_type: 'audio',
              media_path: uploaded.url
            })

          if (error) throw error

        } catch (error) {
          console.error('Voice upload error:', error)
          alert('Could not send voice message: ' + error.message)

        } finally {
          voiceRecordBtn.disabled = false
          voiceRecordBtn.textContent = '🎙️'
        }
      }

      mediaRecorder.start()

      isRecording = true
      voiceRecordBtn.textContent = '⏹️'

    } catch (error) {
      console.error('Microphone error:', error)
      alert('Could not access microphone: ' + error.message)
    }

  } else {
    mediaRecorder.stop()
    isRecording = false
    voiceRecordBtn.textContent = '🎙️'
  }

})
 // MESSAGE REPLY SYSTEM
let replyingTo = null

const replyPreview = document.querySelector('#reply-preview')
const replyPreviewText = document.querySelector('#reply-preview-text')
const cancelReplyBtn = document.querySelector('#cancel-reply')

// CANCEL REPLY
cancelReplyBtn.addEventListener('click', () => {
  replyingTo = null
  replyPreview.style.display = 'none'
  replyPreviewText.textContent = ''
})
// DETECT TYPING
input.addEventListener('input', () => {
  clearTimeout(typingTimer)

  if (input.value.trim().length > 0) {
    sendTypingStatus(true)

    typingTimer = setTimeout(() => {
      sendTypingStatus(false)
    }, 2000)
  } else {
    sendTypingStatus(false)
  }
})


  const renderedIds = new Set()
  let hiddenMessageIds = new Set()
  // LOAD HIDDEN MESSAGES FROM SUPABASE
async function loadHiddenMessages() {
  const { data, error } = await supabase
    .from('hidden_messages')
    .select('message_id')
    .eq('user_id', user.id)

  if (error) {
    console.error('Load hidden messages error:', error)
    return false
  }

  hiddenMessageIds = new Set(
    (data || []).map(row => row.message_id)
  )

  return true
}

const clearChatBtn = document.querySelector('#clear-chat')
clearChatBtn.addEventListener('click', async () => {
  const confirmed = confirm(
    'Clear your chat history? This will only affect your account. The other person will keep their messages.'
  )

  if (!confirmed) return

  clearChatBtn.disabled = true
  clearChatBtn.textContent = 'CLEARING...'

  try {
    const { data: messages, error: fetchError } = await supabase
      .from('messages')
      .select('id')

    if (fetchError) throw fetchError

    const rows = (messages || [])
      .filter(message => !hiddenMessageIds.has(message.id))
      .map(message => ({
        user_id: user.id,
        message_id: message.id
      }))

    if (rows.length > 0) {
      const { error } = await supabase
        .from('hidden_messages')
        .upsert(rows, {
          onConflict: 'user_id,message_id',
          ignoreDuplicates: true
        })

      if (error) throw error
    }

    messages.forEach(message => hiddenMessageIds.add(message.id))

    messagesBox.innerHTML = `
      <div class="empty-state">
        <div>✦</div>
        <h2>Your private world begins here.</h2>
        <p>Send your first message.</p>
      </div>
    `

    renderedIds.clear()

    alert('Your chat has been cleared for you!')

  } catch (error) {
    console.error('Clear chat error:', error)
    alert('Could not clear chat: ' + error.message)

  } finally {
    clearChatBtn.disabled = false
    clearChatBtn.textContent = 'CLEAR CHAT'
  }
})
  let typingTimer

  // OTHER USER ID
  const otherUserId =
    user.id === '8f42f091-bfcc-4c68-b29b-dcf9b5d2e512'
      ? 'f570f034-a171-4880-9a4f-790590b67d1d'
      : '8f42f091-bfcc-4c68-b29b-dcf9b5d2e512'

  // ONLINE PRESENCE
  const onlineDots = document.querySelectorAll('#online-dot')
const onlineStatuses = document.querySelectorAll('#online-status')
  let lastSeenTime = null

  const presenceChannel = supabase.channel('secret-space-presence', {
    config: {
      presence: {
        key: user.id
      }
    }
  })

  


async function updateOnlineStatus() {
  const state = presenceChannel.presenceState()

  const otherUser = Object.values(state)
    .flat()
    .find(member => member.user_id === otherUserId)

  const isOnline = Boolean(otherUser)

  onlineDots.forEach(dot => {
    dot.classList.remove('online', 'offline')
    dot.classList.add(isOnline ? 'online' : 'offline')
  })

  if (isOnline) {
    onlineStatuses.forEach(status => {
      status.textContent = 'Online'
    })
    return
  }

const { data, error } = await supabase
  .from('members')
  .select('last_seen')
  .eq('user_id', otherUserId)
  .maybeSingle()

if (error) {
  console.error('Last seen error:', error)
  onlineStatuses.forEach(s => s.textContent = 'Offline')
  return
}

const lastSeen = data?.last_seen

const text = lastSeen
  ? 'Last seen ' + new Date(lastSeen).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    })
  : 'Offline'

onlineStatuses.forEach(status => {
  status.textContent = text
})
}
// SAVE LAST SEEN
async function saveLastSeen() {
  const { error } = await supabase
    .from('members')
    .update({
      last_seen: new Date().toISOString()
    })
    .eq('user_id', user.id)

  if (error) {
    console.error('Last seen save failed:', error)
  } else {
    console.log('Last seen updated in members!')
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    saveLastSeen()
  }
})

window.addEventListener('pagehide', () => {
  saveLastSeen()
})
// SAVE LAST SEEN WHEN TAB GOES INTO BACKGROUND
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    saveLastSeen()
  }
})

// SAVE LAST SEEN WHEN PAGE CLOSES
window.addEventListener('pagehide', () => {
  saveLastSeen()
})
  // TYPING STATUS
  async function sendTypingStatus(isTyping) {
    const { error } = await presenceChannel.send({
      type: 'broadcast',
      event: 'typing',
      payload: {
        user_id: user.id,
        is_typing: isTyping
      }
    })

    if (error) console.error('Typing status error:', error)
  }
// RECEIVE TYPING STATUS
const typingIndicator = document.querySelector('#typing-indicator')
const typingText = document.querySelector('#typing-text')

presenceChannel.on(
  'broadcast',
  { event: 'typing' },
  ({ payload }) => {

    if (payload.user_id !== otherUserId) return

    if (payload.is_typing) {
      typingText.textContent = 'Typing...'
      typingIndicator.classList.remove('hidden')
    } else {
      typingIndicator.classList.add('hidden')
    }
  }
)

  // DELIVERY RECEIPT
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

  // READ RECEIPT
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

  // UPDATE RECEIPTS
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
// DOWNLOAD ATTACHMENT
async function downloadAttachment(url, filename) {
  try {
    const response = await fetch(url)

    if (!response.ok) {
      throw new Error('Download failed')
    }

    const blob = await response.blob()
    const blobUrl = URL.createObjectURL(blob)

    const a = document.createElement('a')
    a.href = blobUrl
    a.download = filename

    document.body.appendChild(a)
    a.click()
    a.remove()

    setTimeout(() => {
      URL.revokeObjectURL(blobUrl)
    }, 1000)

  } catch (error) {
    console.error('Download error:', error)
    alert('Unable to download file.')
  }
}

async function uploadToCloudinary(file) {
  const formData = new FormData()

  formData.append('file', file)
  formData.append('upload_preset', 'chat_media')

  const response = await fetch(
    'https://api.cloudinary.com/v1_1/tdvad5ls/auto/upload',
    {
      method: 'POST',
      body: formData
    }
  )

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.error?.message || 'Cloudinary upload failed')
  }

  return {
    url: data.secure_url,
    publicId: data.public_id,
    resourceType: data.resource_type
  }
}

function openImagePopup(url) {
  const popup = document.createElement('div')

  popup.style.position = 'fixed'
  popup.style.inset = '0'
  popup.style.background = 'rgba(0,0,0,0.95)'
  popup.style.zIndex = '999999'
  popup.style.display = 'flex'
  popup.style.alignItems = 'center'
  popup.style.justifyContent = 'center'
  popup.style.padding = '20px'

  const closeBtn = document.createElement('button')
  closeBtn.textContent = '✕'
  closeBtn.style.position = 'absolute'
  closeBtn.style.top = '20px'
  closeBtn.style.right = '20px'
  closeBtn.style.padding = '12px 18px'
  closeBtn.style.fontSize = '22px'
  closeBtn.style.cursor = 'pointer'
  closeBtn.style.zIndex = '2'

  const largeImage = document.createElement('img')
  largeImage.src = url
  largeImage.style.maxWidth = '95%'
  largeImage.style.maxHeight = '90vh'
  largeImage.style.objectFit = 'contain'
  largeImage.style.borderRadius = '10px'

  closeBtn.onclick = () => popup.remove()

  popup.addEventListener('click', (e) => {
    if (e.target === popup) {
      popup.remove()
    }
  })

  popup.appendChild(closeBtn)
  popup.appendChild(largeImage)

  document.body.appendChild(popup)
}

  // DISPLAY ATTACHMENTS
 
      
async function displayAttachment(message, container) {
  try {
    const filePath = message.media_path

if (!filePath) {
  console.error('Missing attachment path:', message)
  return
}


let url

if (message.media_path.startsWith('http')) {
  // New Cloudinary attachments
  url = message.media_path
} else {
  // Old Supabase attachments
  const { data, error } = await supabase.storage
    .from('secret-media')
    .createSignedUrl(message.media_path, 3600)

  if (error) throw error

  url = data.signedUrl
}

const fileName = decodeURIComponent(
  new URL(url).pathname.split('/').pop() || 'attachment'
)

const extension = fileName.split('.').pop().toLowerCase()

    if (message.message_type === 'image') {
      const img = document.createElement('img')
      img.src = url
      img.alt = fileName
      img.style.width = '150px'
      img.style.height = '150px'
      img.style.objectFit = 'cover'
      img.style.cursor = 'pointer'
      img.style.borderRadius = '10px'
      img.style.display = 'block'
      img.style.margin = '8px 0'

      img.addEventListener('click', () => {
  openImagePopup(url)
})

      container.appendChild(img)
      if (message.content) {
  const captionText = document.createElement('p')
  captionText.textContent = message.content
  captionText.style.margin = '5px 0'
  captionText.style.fontSize = '14px'

  container.appendChild(captionText)
}

    } else if (message.message_type === 'video') {

      
const video = document.createElement('video')
video.src = url
video.controls = true
video.preload = 'metadata'
video.style.maxWidth = '260px'
video.style.maxHeight = '180px'
video.style.borderRadius = '10px'
video.style.cursor = 'pointer'

container.appendChild(video)

// DOWNLOAD BUTTON
const downloadBtn = document.createElement('button')
downloadBtn.textContent = '↓ Download Video'

downloadBtn.onclick = () => {
  downloadAttachment(url, fileName)
}

container.appendChild(downloadBtn)

// VIDEO POPUP
video.addEventListener('click', () => {
  const popup = document.createElement('div')

  popup.style.position = 'fixed'
  popup.style.inset = '0'
  popup.style.background = 'rgba(0,0,0,0.9)'
  popup.style.zIndex = '99999'
  popup.style.display = 'flex'
  popup.style.flexDirection = 'column'
  popup.style.alignItems = 'center'
  popup.style.justifyContent = 'center'
  popup.style.padding = '20px'

  const closeBtn = document.createElement('button')
  closeBtn.textContent = '✕'
  closeBtn.style.position = 'absolute'
  closeBtn.style.top = '20px'
  closeBtn.style.right = '20px'
  closeBtn.style.padding = '12px'
  closeBtn.style.zIndex = '2'

  const largeVideo = document.createElement('video')
  largeVideo.src = url
  largeVideo.controls = true
  largeVideo.autoplay = true
  largeVideo.style.maxWidth = '90%'
  largeVideo.style.maxHeight = '75vh'
  largeVideo.style.borderRadius = '12px'

  const popupDownload = document.createElement('button')
  popupDownload.textContent = '↓ Download Video'
  popupDownload.style.marginTop = '15px'

  popupDownload.onclick = () => {
    downloadAttachment(url, fileName)
  }

  closeBtn.onclick = () => {
    largeVideo.pause()
    popup.remove()
  }

  popup.addEventListener('click', (e) => {
    if (e.target === popup) {
      largeVideo.pause()
      popup.remove()
    }
  })

  popup.appendChild(closeBtn)
  popup.appendChild(largeVideo)
  popup.appendChild(popupDownload)

  document.body.appendChild(popup)
})

    
} else if (message.message_type === 'audio') {

  // AUDIO PLAYER CARD
  const audioBox = document.createElement('div')
  audioBox.style.display = 'flex'
  audioBox.style.alignItems = 'center'
  audioBox.style.gap = '12px'
  audioBox.style.padding = '12px'
  audioBox.style.borderRadius = '12px'
  audioBox.style.background = 'rgba(128,128,128,0.15)'
  audioBox.style.maxWidth = '280px'

  const audio = document.createElement('audio')
  audio.src = url
  audio.preload = 'metadata'

  const playBtn = document.createElement('button')
  playBtn.textContent = '▶'
  playBtn.style.fontSize = '20px'

  const controls = document.createElement('div')
  controls.style.flex = '1'
  controls.style.minWidth = '0'

  const progress = document.createElement('input')
  progress.type = 'range'
  progress.min = '0'
  progress.max = '100'
  progress.value = '0'
  progress.style.width = '100%'

  const time = document.createElement('small')
  time.textContent = '0:00 / 0:00'

  playBtn.onclick = async () => {
    if (audio.paused) {
      try {
        await audio.play()
      } catch (error) {
        console.error('Audio playback error:', error)
      }
    } else {
      audio.pause()
    }
  }

  audio.addEventListener('play', () => {
    playBtn.textContent = '⏸'
  })

  audio.addEventListener('pause', () => {
    playBtn.textContent = '▶'
  })

  audio.addEventListener('timeupdate', () => {
    if (!audio.duration) return

    progress.value = (audio.currentTime / audio.duration) * 100

    const formatTime = seconds => {
      const m = Math.floor(seconds / 60)
      const s = Math.floor(seconds % 60)
      return `${m}:${String(s).padStart(2, '0')}`
    }

    time.textContent =
      `${formatTime(audio.currentTime)} / ${formatTime(audio.duration)}`
  })

  audio.addEventListener('loadedmetadata', () => {
    const formatTime = seconds => {
      const m = Math.floor(seconds / 60)
      const s = Math.floor(seconds % 60)
      return `${m}:${String(s).padStart(2, '0')}`
    }

    time.textContent = `0:00 / ${formatTime(audio.duration)}`
  })

  progress.addEventListener('input', () => {
    if (audio.duration) {
      audio.currentTime = (Number(progress.value) / 100) * audio.duration
    }
  })

  audio.addEventListener('ended', () => {
    playBtn.textContent = '▶'
    progress.value = 0
  })

  controls.appendChild(progress)
  controls.appendChild(time)

  const downloadBtn = document.createElement('button')
  downloadBtn.textContent = '↓'
  downloadBtn.title = 'Download audio'

  downloadBtn.onclick = () => {
    downloadAttachment(url, fileName)
  }

  audioBox.appendChild(playBtn)
  audioBox.appendChild(controls)
  audioBox.appendChild(downloadBtn)

  container.appendChild(audioBox)
  container.appendChild(audio)
  audio.style.display = 'none'

} else {

  

      // DOCUMENT PREVIEW
      const documentBox = document.createElement('div')
      documentBox.style.display = 'flex'
      documentBox.style.alignItems = 'center'
      documentBox.style.gap = '12px'
      documentBox.style.padding = '12px'
      documentBox.style.margin = '8px 0'
      documentBox.style.borderRadius = '10px'
      documentBox.style.background = 'rgba(128,128,128,0.12)'
      documentBox.style.maxWidth = '280px'

      const fileIcon = document.createElement('div')
      fileIcon.textContent = '📄'
      fileIcon.style.fontSize = '30px'

      const details = document.createElement('div')
      details.style.flex = '1'
      details.style.minWidth = '0'

      const name = document.createElement('div')
      name.textContent = fileName
      name.style.fontWeight = 'bold'
      name.style.fontSize = '13px'
      name.style.overflowWrap = 'anywhere'

      const type = document.createElement('div')
      type.textContent = extension.toUpperCase() + ' Document'
      type.style.fontSize = '11px'
      type.style.opacity = '0.7'
      type.style.marginTop = '4px'

      details.appendChild(name)
      details.appendChild(type)

      const downloadBtn = document.createElement('button')
      downloadBtn.textContent = '↓'
      downloadBtn.title = 'Download document'

      downloadBtn.onclick = () => {
        downloadAttachment(url, fileName)
      }

      documentBox.appendChild(fileIcon)
      documentBox.appendChild(details)
      documentBox.appendChild(downloadBtn)

      container.appendChild(documentBox)
      // OPEN DOCUMENT PREVIEW POPUP
documentBox.style.cursor = 'pointer'

documentBox.addEventListener('click', (e) => {
  if (e.target === downloadBtn) return

  const popup = document.createElement('div')

  popup.style.position = 'fixed'
  popup.style.inset = '0'
  popup.style.background = 'rgba(0,0,0,0.85)'
  popup.style.zIndex = '99999'
  popup.style.display = 'flex'
  popup.style.alignItems = 'center'
  popup.style.justifyContent = 'center'
  popup.style.padding = '20px'

  const frame = document.createElement('iframe')
  frame.src = url
  frame.style.width = '90%'
  frame.style.height = '85%'
  frame.style.background = 'white'
  frame.style.border = 'none'
  frame.style.borderRadius = '12px'

  const closeBtn = document.createElement('button')
  closeBtn.textContent = '✕'
  closeBtn.style.position = 'absolute'
  closeBtn.style.top = '15px'
  closeBtn.style.right = '20px'
  closeBtn.style.padding = '12px'

  closeBtn.onclick = () => popup.remove()

  popup.appendChild(frame)
  popup.appendChild(closeBtn)

  document.body.appendChild(popup)
})
    }

  } catch (error) {

    if (
      error.message?.includes('Object not found') ||
      error.statusCode === '404' ||
      error.statusCode === '400'
    ) {
      console.warn('Attachment no longer exists:', message.media_path)

      const errorText = document.createElement('p')
      errorText.textContent = 'Attachment no longer available.'
      container.appendChild(errorText)
    
  
      return
    }
    }

    console.error('Attachment display error:', error)

    const errorText = document.createElement('p')
    errorText.textContent = 'Unable to load attachment.'
    container.appendChild(errorText)
}


let replyingToMessage = null

function replyToMessage(message) {
  replyingToMessage = message
console.log('Selected message for reply:', replyingToMessage)
console.log('Selected message ID:', replyingToMessage?.id)
  // Create reply preview
  let preview = document.getElementById('reply-preview')

  if (!preview) {
    preview = document.createElement('div')
    preview.id = 'reply-preview'

    const messageInput = document.getElementById('message-input')

    messageInput.parentElement.insertBefore(
      preview,
      messageInput
    )
  }

  preview.innerHTML = ''

  const previewText = document.createElement('span')

  previewText.textContent =
    'Replying to: ' +
    (message.content || 'Attachment')

  const closeBtn = document.createElement('button')
  closeBtn.textContent = '✕'

  closeBtn.onclick = () => {
    replyingToMessage = null
    preview.remove()
  }

  preview.appendChild(previewText)
  preview.appendChild(closeBtn)
  preview.style.display = 'flex'
}
// MESSAGE REACTIONS
const reactionEmojis = ['❤️', '😂', '😍', '😮', '😢', '👍', '🔥', '🥰']

async function refreshMessageReactions(messageId, reactionArea) {
  const { data, error } = await supabase
    .from('message_reactions')
    .select('user_id, emoji')
    .eq('message_id', messageId)

  if (error) {
    console.error('Reaction loading error:', error)
    return
  }

  const counts = {}

  data.forEach(reaction => {
    if (!counts[reaction.emoji]) {
      counts[reaction.emoji] = {
        count: 0,
        mine: false
      }
    }

    counts[reaction.emoji].count++

    if (reaction.user_id === user.id) {
      counts[reaction.emoji].mine = true
    }
  })

  const reactionBar = reactionArea.querySelector('.reaction-counts')
  reactionBar.innerHTML = ''

  Object.entries(counts).forEach(([emoji, info]) => {
    const chip = document.createElement('button')
    chip.type = 'button'
    chip.textContent = `${emoji} ${info.count}`

    chip.style.border = info.mine
      ? '1px solid #e8c77e'
      : '1px solid #555'

    chip.style.borderRadius = '15px'
    chip.style.padding = '4px 8px'
    chip.style.background = info.mine ? '#443b2b' : 'transparent'
    chip.style.color = 'white'
    chip.style.cursor = 'pointer'

    chip.onclick = () => toggleMessageReaction(messageId, emoji, reactionArea)

    reactionBar.appendChild(chip)
  })
}

async function toggleMessageReaction(messageId, emoji, reactionArea) {
  try {
    const { data: existing, error: findError } = await supabase
      .from('message_reactions')
      .select('emoji')
      .eq('message_id', messageId)
      .eq('user_id', user.id)
      .maybeSingle()

    if (findError) throw findError

    if (existing?.emoji === emoji) {
      const { error } = await supabase
        .from('message_reactions')
        .delete()
        .eq('message_id', messageId)
        .eq('user_id', user.id)

      if (error) throw error

    } else {
      const { error } = await supabase
        .from('message_reactions')
        .upsert(
          {
            message_id: messageId,
            user_id: user.id,
            emoji
          },
          { onConflict: 'message_id,user_id' }
        )

      if (error) throw error
    }

    await refreshMessageReactions(messageId, reactionArea)

  } catch (error) {
    console.error('Reaction error:', error)
    alert('Could not add reaction: ' + error.message)
  }
}

function setupMessageReactions(message, bubble) {
  const reactionArea = document.createElement('div')
  reactionArea.className = 'message-reactions'
  reactionArea.style.marginTop = '7px'

  const reactionBar = document.createElement('div')
  reactionBar.className = 'reaction-counts'
  reactionBar.style.display = 'flex'
  reactionBar.style.flexWrap = 'wrap'
  reactionBar.style.gap = '5px'

  const picker = document.createElement('div')
  picker.style.display = 'none'
  picker.style.flexWrap = 'wrap'
  picker.style.gap = '5px'
  picker.style.marginTop = '6px'

  const addButton = document.createElement('button')
  addButton.type = 'button'
  addButton.textContent = '＋'
  addButton.title = 'Add reaction'
  addButton.style.border = 'none'
  addButton.style.background = 'transparent'
  addButton.style.color = 'white'
  addButton.style.cursor = 'pointer'
  addButton.style.fontSize = '18px'

  addButton.onclick = () => {
    picker.style.display =
      picker.style.display === 'none' ? 'flex' : 'none'
  }

  reactionEmojis.forEach(emoji => {
    const emojiButton = document.createElement('button')
    emojiButton.type = 'button'
    emojiButton.textContent = emoji
    emojiButton.style.border = 'none'
    emojiButton.style.background = 'transparent'
    emojiButton.style.cursor = 'pointer'
    emojiButton.style.fontSize = '18px'

    emojiButton.onclick = async () => {
      await toggleMessageReaction(message.id, emoji, reactionArea)
      picker.style.display = 'none'
    }

    picker.appendChild(emojiButton)
  })

  reactionArea.appendChild(reactionBar)
  reactionArea.appendChild(addButton)
  reactionArea.appendChild(picker)

  bubble.appendChild(reactionArea)

  refreshMessageReactions(message.id, reactionArea)
}
// DISPLAY MESSAGE
function showMessage(message) {
  if (!message) return
  if (hiddenMessageIds.has(message.id)) return
  if (message.id && renderedIds.has(message.id)) return

  if (message.id) renderedIds.add(message.id)

  const empty = messagesBox.querySelector('.empty-state')
  if (empty) empty.remove()

  const isMine = message.sender_id === user.id

  const bubble = document.createElement('div')
bubble.dataset.messageId = message.id
  bubble.className = isMine
    ? 'message-bubble my-message'
    : 'message-bubble other-message'

  const content = document.createElement('div')

// DISPLAY REPLIED MESSAGE
if (message.repliedMessage) {
  const replyBox = document.createElement('div')
  replyBox.className = 'replied-message'

  const replyName = document.createElement('small')
  replyName.textContent =
    message.repliedMessage.sender_id === user.id
      ? 'You'
      : 'Other person'

  const replyText = document.createElement('p')
  replyText.textContent =
    message.repliedMessage.content || '📎 Attachment'

  replyBox.appendChild(replyName)
  replyBox.appendChild(replyText)

  content.appendChild(replyBox)
}

  if (!message.message_type || message.message_type === 'text') {
    const paragraph = document.createElement('p')
    paragraph.textContent = message.content || ''
    content.appendChild(paragraph)
  } else {
    displayAttachment(message, content).then(() => {
      if (message.content) {
        const caption = document.createElement('p')
        caption.textContent = message.content
        caption.style.margin = '6px 0'
        caption.style.color = 'white'
        content.appendChild(caption)
      }
    })
  }

  bubble.appendChild(content)

  // MESSAGE FOOTER
const footer = document.createElement('div')
footer.className = 'message-footer'

// TIME COLUMN
const timeColumn = document.createElement('div')
timeColumn.className = 'message-time-column'

const time = document.createElement('small')
time.className = 'message-time'

time.textContent = message.created_at
  ? new Date(message.created_at).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    })
  : ''

timeColumn.appendChild(time)

// EDITED LABEL UNDER TIME
if (message.edited_at) {
  const editedLabel = document.createElement('small')
  editedLabel.className = 'edited-label'
  editedLabel.textContent = 'Edited'
  timeColumn.appendChild(editedLabel)
}

footer.appendChild(timeColumn)

// READ RECEIPTS
if (isMine) {
  const receipt = document.createElement('small')

  receipt.className = 'message-receipt'
  receipt.dataset.messageId = message.id

  if (message.read_at) {
    receipt.textContent = '✓✓'
    receipt.classList.add('read')
  } else if (message.delivered_at) {
    receipt.textContent = '✓✓'
  } else {
    receipt.textContent = '✓'
  }

  footer.appendChild(receipt)
}

bubble.appendChild(footer)
// PIN MESSAGE BUTTON
// PIN MESSAGE BUTTON
const pinBtn = document.createElement('button')
pinBtn.type = 'button'
pinBtn.className = 'pin-button'
pinBtn.textContent = '📌'
pinBtn.title = message.is_pinned ? 'Unpin message' : 'Pin message'

if (message.is_pinned) {
  pinBtn.classList.add('active')
}

pinBtn.onclick = async () => {
  pinBtn.disabled = true

  try {
    const newPinnedState = !message.is_pinned

    let data
let error

if (newPinnedState) {
  const { error: unpinError } = await supabase
    .from('messages')
    .update({ is_pinned: false })
    .eq('is_pinned', true)

  if (unpinError) throw unpinError
}

const result = await supabase
  .from('messages')
  .update({ is_pinned: newPinnedState })
  .eq('id', message.id)
  .select('id, is_pinned')
  .single()

data = result.data
error = result.error

if (error) throw error

    if (error) throw error

    message.is_pinned = data.is_pinned

    pinBtn.classList.toggle('active', data.is_pinned)
    pinBtn.title = data.is_pinned ? 'Unpin message' : 'Pin message'

    bubble.classList.toggle('pinned-message', data.is_pinned)

  } catch (error) {
    console.error('Pin error:', error)
    alert('Could not update pin: ' + error.message)
  } finally {
    pinBtn.disabled = false
  }
}

bubble.appendChild(pinBtn)

bubble.classList.toggle('pinned-message', Boolean(message.is_pinned))

  // EDIT BUTTON - OWN TEXT MESSAGES ONLY
if (isMine && (!message.message_type || message.message_type === 'text')) {
  const editBtn = document.createElement('button')
  editBtn.textContent = '✏️ Edit'
  editBtn.className = 'edit-button'
  editBtn.type = 'button'

  editBtn.onclick = async () => {
    const newText = prompt('Edit your message:', message.content || '')

    if (newText === null) return

    const updatedText = newText.trim()

    if (!updatedText || updatedText === message.content) return

    editBtn.disabled = true

    try {
      const { error } = await supabase
        .from('messages')
        .update({
          content: updatedText,
          edited_at: new Date().toISOString()
        })
        .eq('id', message.id)
        .eq('sender_id', user.id)

      if (error) throw error

    } catch (error) {
      alert('Could not edit message: ' + error.message)
    } finally {
      editBtn.disabled = false
    }
  }

  bubble.appendChild(editBtn)
}

  // DELETE BUTTON - OWN MESSAGES ONLY
if (isMine) {
  const deleteBtn = document.createElement('button')
  deleteBtn.textContent = '🗑 Delete'
  deleteBtn.className = 'delete-button'
  deleteBtn.type = 'button'

  deleteBtn.onclick = async () => {
    if (!confirm('Delete this message?')) return

    deleteBtn.disabled = true

    try {
      const { error } = await supabase
        .from('messages')
        .delete()
        .eq('id', message.id)
        .eq('sender_id', user.id)

      if (error) throw error

      bubble.remove()
      renderedIds.delete(message.id)

    } catch (error) {
      console.error('Delete message error:', error)
      alert('Could not delete message: ' + error.message)
      deleteBtn.disabled = false
    }
  }

  bubble.appendChild(deleteBtn)
}

  // REPLY BUTTON
  const replyBtn = document.createElement('button')
  replyBtn.textContent = '↩ Reply'
  replyBtn.className = 'reply-button'

  replyBtn.onclick = () => {
    replyToMessage(message)
  }

  bubble.appendChild(replyBtn)

// ADD MESSAGE REACTIONS
setupMessageReactions(message, bubble)

messagesBox.appendChild(bubble)
  messagesBox.scrollTop = messagesBox.scrollHeight
}



// LOAD CHAT HISTORY
async function loadMessages() {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .order('created_at', { ascending: true })

  if (error) {
    console.error('Load messages error:', error)
    return
  }

  const visibleMessages = (data || []).filter(
    message => !hiddenMessageIds.has(message.id)
  )
  console.log('TOTAL DATABASE MESSAGES:', data?.length)
console.log('HIDDEN MESSAGE IDS:', hiddenMessageIds.size)
console.log('VISIBLE MESSAGES:', visibleMessages.length)
console.log('MESSAGE BOX:', messagesBox)

  const messageLookup = new Map(
    visibleMessages.map(message => [message.id, message])
  )

  visibleMessages.forEach(message => {
    if (message.reply_to) {
      message.repliedMessage =
        messageLookup.get(message.reply_to) || null
    }
  })

  if (visibleMessages.length === 0) {
  messagesBox.innerHTML = `
    <div class="empty-state">
      <div>✦</div>
      <h2>Your private world begins here.</h2>
      <p>Send your first message.</p>
    </div>
  `

  renderedIds.clear()
  return
}

visibleMessages.forEach(showMessage)

  const incomingMessages = visibleMessages.filter(
    message => message.sender_id !== user.id
  )

  for (const message of incomingMessages) {
    await markRead(message.id)
  }
}
  // TEXT INPUT TYPING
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

  // ATTACH BUTTON
  attachBtn.addEventListener('click', (e) => {
    e.preventDefault()
    e.stopPropagation()
    mediaInput.click()
  })
function renderMediaPreview() {
  previewContent.innerHTML = ''

  selectedFiles.forEach(file => {
    if (file.type.startsWith('image/')) {
      const img = document.createElement('img')
      img.src = URL.createObjectURL(file)
      img.style.width = '120px'
img.style.height = '120px'
img.style.objectFit = 'cover'
      img.style.borderRadius = '10px'
      img.style.display = 'block'
      img.style.marginBottom = '10px'
      previewContent.appendChild(img)
    } else {
      const name = document.createElement('p')
      name.textContent = '📎 ' + file.name
      previewContent.appendChild(name)
    }
  })

  mediaPreview.style.display = 'block'
  mediaCaption.focus()
}
  // PASTE IMAGE DETECTION
input.addEventListener('paste', (e) => {
  const items = e.clipboardData?.items
  if (!items) return

  const pastedFiles = []

  for (const item of items) {
    if (item.type.startsWith('image/')) {
      const file = item.getAsFile()
      if (file) {
        pastedFiles.push(new File(
          [file],
          `screenshot-${Date.now()}.png`,
          { type: file.type }
        ))
      }
    }
  }

  if (!pastedFiles.length) return

  e.preventDefault()

  selectedFiles = [...selectedFiles, ...pastedFiles]

  renderMediaPreview()
mediaCaption.value = ''
})
  
// SEND TEXT MESSAGE
form.addEventListener('submit', async (event) => {
  event.preventDefault()

  const content = input.value.trim()
  if (!content) return

  const sendButton = form.querySelector('button[type="submit"]')
  sendButton.disabled = true

  try {
    console.log('Sending reply to ID:', replyingToMessage?.id)
    const { data, error } = await supabase
      .from('messages')
      .insert({
        sender_id: user.id,
        content,
        message_type: 'text',
        reply_to: replyingToMessage?.id || null
      })
      .select()
      .single()

    if (error) throw error

    showMessage(data)

    input.value = ''

    // CLEAR REPLY
    replyingToMessage = null

    const preview = document.getElementById('reply-preview')
    if (preview) preview.remove()

    clearTimeout(typingTimer)
    sendTypingStatus(false)

  } catch (error) {
    alert('Message error: ' + error.message)

  } finally {
    sendButton.disabled = false
    input.focus()
  }
})



  // SEND FILES
  // MEDIA PREVIEW ELEMENTS
const mediaPreview = document.querySelector('#media-preview')
const previewContent = document.querySelector('#preview-content')
const mediaCaption = document.querySelector('#media-caption')
const sendMediaBtn = document.querySelector('#send-media')
const cancelMediaBtn = document.querySelector('#cancel-media')

let selectedFiles = []

// SELECT FILES - DO NOT UPLOAD YET
mediaInput.addEventListener('change', (e) => {
  const newFiles = Array.from(e.target.files || [])

  if (!newFiles.length) return

  selectedFiles = [...selectedFiles, ...newFiles]

  previewContent.innerHTML = ''

  renderMediaPreview()

  // Allow selecting the same file again
  mediaInput.value = ''
})

// CANCEL MEDIA
cancelMediaBtn.addEventListener('click', () => {
  selectedFiles = []
  mediaInput.value = ''
  mediaCaption.value = ''
  previewContent.innerHTML = ''
  mediaPreview.style.display = 'none'
})

// SEND MEDIA
sendMediaBtn.addEventListener('click', async () => {
  if (!selectedFiles.length) return

  sendMediaBtn.disabled = true
  attachBtn.disabled = true

  try {
    const caption = mediaCaption.value.trim() || null

// Generate ONE ID for this entire upload
const mediaGroupId = crypto.randomUUID()

for (const file of selectedFiles) {
      const extension = file.name.split('.').pop().toLowerCase()
      const filePath = `${user.id}/${crypto.randomUUID()}.${extension}`

      const fileType = file.type || ''

let messageType = 'document'

if (
  fileType.startsWith('image/') ||
  ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg'].includes(extension)
) {
  messageType = 'image'

} else if (
  fileType.startsWith('video/') ||
  ['mp4', 'webm', 'mov', 'mkv', 'avi'].includes(extension)
) {
  messageType = 'video'

} else if (
  fileType.startsWith('audio/') ||
  ['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac'].includes(extension)
) {
  messageType = 'audio'
}

      // UPLOAD TO SUPABASE
      
// UPLOAD TO CLOUDINARY
const { data: sessionData, error: sessionError } =
  await supabase.auth.getSession()

if (sessionError) throw sessionError

const token = sessionData.session?.access_token

if (!token) throw new Error('Please login again')


// UPLOAD TO CLOUDINARY
const formData = new FormData()

formData.append('file', file)
formData.append('upload_preset', 'chat_media')

const response = await fetch(
  'https://api.cloudinary.com/v1_1/tdvad5ls/auto/upload',
  {
    method: 'POST',
    body: formData
  }
)

const uploadedFile = await response.json()

if (!response.ok) {
  throw new Error(
    uploadedFile.error?.message || 'Cloudinary upload failed'
  )
}

const cloudinaryUrl = uploadedFile.secure_url


      // SAVE MESSAGE
      const { data, error } = await supabase
        .from('messages')
        .insert({
  sender_id: user.id,
  content: caption,
  message_type: messageType,
  media_path: cloudinaryUrl,
  media_group_id: mediaGroupId,
  reply_to: replyingToMessage?.id || null
})
        .select()
        .single()

      if (error) throw error

      showMessage(data)
    }

    // CLEAR PREVIEW
    selectedFiles = []
    mediaInput.value = ''
    mediaCaption.value = ''
    previewContent.innerHTML = ''
    mediaPreview.style.display = 'none'

  } catch (error) {
    console.error('Upload error:', error)
    alert('Upload failed: ' + error.message)

  } finally {
    sendMediaBtn.disabled = false
    attachBtn.disabled = false
  }
})

  // REALTIME MESSAGE CHANNEL
  const messageChannel = supabase
    .channel('secret-space-messages')

    // NEW MESSAGES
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
    // REALTIME MESSAGE DELETION
.on(
  'postgres_changes',
  {
    event: 'DELETE',
    schema: 'public',
    table: 'messages'
  },
  (payload) => {
    const deletedId = payload.old?.id
    if (!deletedId) return

    messagesBox.querySelectorAll('.message-bubble').forEach(bubble => {
      if (bubble.dataset.messageId === deletedId) {
        bubble.remove()
      }
    })

    renderedIds.delete(deletedId)
  }
)

// RECEIPT + EDITED MESSAGE UPDATES
.on(
  'postgres_changes',
  {
    event: 'UPDATE',
    schema: 'public',
    table: 'messages'
  },
  (payload) => {
    const message = payload.new
    if (message.is_pinned !== undefined) {
  loadPinnedMessage()
}

    updateReceipt(message)

    if (!message?.id) return

    const bubble = messagesBox.querySelector(
      `[data-message-id="${CSS.escape(String(message.id))}"]`
    )

    if (!bubble) return

    if (!message.message_type || message.message_type === 'text') {
      const paragraph = bubble.querySelector(':scope > div > p')

      if (paragraph) {
        paragraph.textContent = message.content || ''
      }
    }

    if (message.edited_at) {
  const timeColumn = bubble.querySelector('.message-time-column')

  let editedLabel = timeColumn?.querySelector('.edited-label')

  if (!editedLabel && timeColumn) {
    editedLabel = document.createElement('small')
    editedLabel.className = 'edited-label'
    editedLabel.textContent = 'Edited'
    timeColumn.appendChild(editedLabel)
  }
}
  }
)

    .subscribe((status) => {
      if (status === 'CHANNEL_ERROR') {
        console.error('Message realtime channel error')
      }
    })
// REALTIME REACTION UPDATES
supabase
  .channel('secret-space-reactions')
  .on(
    'postgres_changes',
    {
      event: '*',
      schema: 'public',
      table: 'message_reactions'
    },
    (payload) => {
      const messageId =
        payload.new?.message_id || payload.old?.message_id

      if (!messageId) return

      const bubble = messagesBox.querySelector(
        `[data-message-id="${messageId}"]`
      )

      if (!bubble) return

      const reactionArea = bubble.querySelector('.message-reactions')

      if (reactionArea) {
        refreshMessageReactions(messageId, reactionArea)
      }
    }
  )
  
  .subscribe()
// PRESENCE AND TYPING EVENTS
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


// LOAD CHAT HISTORY
console.log('1. Loading hidden messages')

const hiddenLoaded = await loadHiddenMessages()
console.log('2. Hidden messages result:', hiddenLoaded)

console.log('3. Loading chat messages')
await loadMessages()
console.log('4. Chat messages loaded')

await loadPinnedMessage()
console.log('5. Pinned message loaded')

// SETUP CUSTOM WALLPAPER
await setupWallpaper()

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