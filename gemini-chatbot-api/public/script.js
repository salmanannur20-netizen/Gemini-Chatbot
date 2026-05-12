const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');

// Stores the full conversation history for multi-turn context
const conversationHistory = [];

form.addEventListener('submit', async function (e) {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) return;

  // Add user message to UI and history
  appendMessage('user', userMessage);
  conversationHistory.push({ role: 'user', text: userMessage });
  input.value = '';
  input.disabled = true;

  // Show temporary "Thinking..." bot bubble and keep a reference to it
  const thinkingBubble = appendMessage('bot', 'Thinking...', true);

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conversation: conversationHistory }),
    });

    if (!response.ok) {
      throw new Error(`Server error: ${response.status}`);
    }

    const data = await response.json();
    const reply = data.result?.trim();

    if (!reply) {
      // Roll back the user message so history stays valid
      conversationHistory.pop();
      replaceBubble(thinkingBubble, 'Sorry, no response received.');
    } else {
      replaceBubble(thinkingBubble, reply);
      // Add model reply to history for next turn
      conversationHistory.push({ role: 'model', text: reply });
    }
  } catch (err) {
    console.error('Chat error:', err);
    // Roll back the user message so the next request doesn't send two consecutive user turns
    conversationHistory.pop();
    replaceBubble(thinkingBubble, 'Failed to get response from server.');
  } finally {
    input.disabled = false;
    input.focus();
  }
});

/**
 * Creates and appends a message bubble to the chat box.
 * @param {'user'|'bot'} sender
 * @param {string} text
 * @param {boolean} isTemporary - adds a visual "thinking" style if true
 * @returns {HTMLElement} the created bubble element
 */
function appendMessage(sender, text, isTemporary = false) {
  // Wrapper keeps float layout clean
  const wrapper = document.createElement('div');
  wrapper.classList.add('message-wrapper', sender);

  const bubble = document.createElement('div');
  bubble.classList.add('message', sender);
  if (isTemporary) bubble.classList.add('thinking');
  bubble.textContent = text;

  wrapper.appendChild(bubble);
  chatBox.appendChild(wrapper);
  chatBox.scrollTop = chatBox.scrollHeight;

  return wrapper; // return wrapper so we can replace it
}

/**
 * Replaces the content of a temporary bubble with the final reply.
 * @param {HTMLElement} wrapper - the wrapper element returned by appendMessage
 * @param {string} text
 */
function replaceBubble(wrapper, text) {
  const bubble = wrapper.querySelector('.message');
  if (bubble) {
    bubble.textContent = text;
    bubble.classList.remove('thinking');
  }
  chatBox.scrollTop = chatBox.scrollHeight;
}
