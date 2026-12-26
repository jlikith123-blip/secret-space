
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

  <button id="logout">LOG OUT</button>
</header>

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
  const form = document.querySelector('#message-form')
  const input = document.querySelector('#message-input')
  const attachBtn = document.querySelector('#attach-btn')
  const mediaInput = document.querySelector('#media-input')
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
  let typingTimer

  // OTHER USER ID
  const otherUserId =
    user.id === '8f42f091-bfcc-4c68-b29b-dcf9b5d2e512'
      ? 'f570f034-a171-4880-9a4f-790590b67d1d'
      : '8f42f091-bfcc-4c68-b29b-dcf9b5d2e512'

  // ONLINE PRESENCE
  const onlineDot = document.querySelector('#online-dot')
  const onlineStatus = document.querySelector('#online-status')
  let lastSeenTime = null

  const presenceChannel = supabase.channel('secret-space-presence', {
    config: {
      presence: {
        key: user.id
      }
    }
  })
  // REAL-TIME PRESENCE UPDATES
presenceChannel
  .on('presence', { event: 'sync' }, () => {
    updateOnlineStatus()
  })
  .on('presence', { event: 'join' }, () => {
    updateOnlineStatus()
  })
  .on('presence', { event: 'leave' }, () => {
    updateOnlineStatus()
  })

 async function updateOnlineStatus() {
  const state = presenceChannel.presenceState()
  const otherUser = state[otherUserId]?.[0]

  const isOnline = Boolean(otherUser)

  onlineDot.classList.remove('online', 'offline')
  onlineDot.classList.add(isOnline ? 'online' : 'offline')

  if (isOnline) {
    onlineStatus.textContent = 'Online'
    return
  }

  const { data, error } = await supabase
    .from('members')
    .select('last_seen')
    .eq('user_id', otherUserId)
    .maybeSingle()

  if (error) {
    console.error('Last seen error:', error)
    onlineStatus.textContent = 'Offline'
    return
  }

  if (data?.last_seen) {
    const date = new Date(data.last_seen)

    onlineStatus.textContent = 'Last seen ' +
      date.toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      })
  } else {
    onlineStatus.textContent = 'Offline'
  }
}
// SAVE LAST SEEN
async function saveLastSeen() {
  const { error } = await supabase
    .from('user_status')
    .upsert({
      user_id: user.id,
      last_seen: new Date().toISOString()
    })

  if (error) {
    console.error('Last seen update error:', error)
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
  // DISPLAY ATTACHMENTS
 
      
async function displayAttachment(message, container) {
  try {
    const filePath = message.media_path

if (!filePath) {
  console.error('Missing attachment path:', message)
  return
}

const { data, error } = await supabase.storage
  .from('secret-media')
  .createSignedUrl(filePath, 3600)

if (error) throw error

    const url = data.signedUrl

    const fileName = message.media_path.split('/').pop()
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
  const time = document.createElement('small')
  time.className = 'message-time'

  time.textContent = message.created_at
    ? new Date(message.created_at).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit'
      })
    : ''

  const footer = document.createElement('div')
  footer.className = 'message-footer'
  footer.appendChild(time)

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

  // REPLY BUTTON
  const replyBtn = document.createElement('button')
  replyBtn.textContent = '↩ Reply'
  replyBtn.className = 'reply-button'

  replyBtn.onclick = () => {
    replyToMessage(message)
  }

  bubble.appendChild(replyBtn)

  messagesBox.appendChild(bubble)
  messagesBox.scrollTop = messagesBox.scrollHeight
}



// LOAD OLD MESSAGES
async function loadMessages() {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .order('created_at', { ascending: true })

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

  // CREATE MESSAGE LOOKUP
  const messageLookup = new Map(
    data.map(message => [message.id, message])
  )

  // ATTACH ORIGINAL MESSAGE TO REPLIES
  data.forEach(message => {
    if (message.reply_to) {
      message.repliedMessage =
        messageLookup.get(message.reply_to) || null
    }
  })

  // DISPLAY MESSAGES
  data.forEach(showMessage)

  // MARK INCOMING MESSAGES AS READ
  const incomingMessages = data.filter(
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

const formData = new FormData()
formData.append('file', file)

const response = await fetch('YOUR_BACKEND_URL/upload', {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${token}`
  },
  body: formData
})

const uploadedFile = await response.json()

if (!response.ok) {
  throw new Error(uploadedFile.error || 'Cloudinary upload failed')
}


      // SAVE MESSAGE
      const { data, error } = await supabase
        .from('messages')
        .insert({
  sender_id: user.id,
  content: caption,
  message_type: messageType,
  media_path: uploadedFile.path,
  media_group_id: mediaGroupId,
  reply_to: replyingTo?.id || null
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

    // RECEIPT UPDATES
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

    .subscribe((status) => {
      if (status === 'CHANNEL_ERROR') {
        console.error('Message realtime channel error')
      }
    })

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