const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://ayur-backend-production.up.railway.app' || 'http://localhost:8080';

export const api = {
  async getStatus() {
    const res = await fetch(`${API_BASE_URL}/api/status`);
    return res.json();
  },

  async getHistory() {
    // Backend uses /api/sessions
    const res = await fetch(`${API_BASE_URL}/api/sessions`);
    return res.json();
  },

  async getMessages(sessionId) {
    // Backend uses /api/sessions/<sid>
    const res = await fetch(`${API_BASE_URL}/api/sessions/${sessionId}`);
    const data = await res.json();
    return data.messages || [];
  },

  async deleteSession(sessionId) {
    const res = await fetch(`${API_BASE_URL}/api/sessions/${sessionId}`, {
      method: 'DELETE',
    });
    return res.json();
  },

  async getHerbs(search = '') {
    const res = await fetch(`${API_BASE_URL}/api/herbs?q=${search}`);
    return res.json();
  },

  async getSettings() {
    const res = await fetch(`${API_BASE_URL}/api/settings`);
    return res.json();
  },

  async updateSettings(settings) {
    // Backend uses PUT
    const res = await fetch(`${API_BASE_URL}/api/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    });
    return res.json();
  },

  async chat(payload, onChunk) {
    const response = await fetch(`${API_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    
    let buffer = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop(); // Keep the partial line for the next chunk

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const dataString = line.slice(6).trim();
            if (dataString) {
              const data = JSON.parse(dataString);
              onChunk(data);
            }
          } catch (e) {
            console.error('Error parsing SSE line:', line, e);
          }
        }
      }
    }
  },

  async stopChat() {
    const res = await fetch(`${API_BASE_URL}/api/chat/stop`, {
      method: 'POST',
    });
    return res.json();
  }
};
