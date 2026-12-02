// Adaptador de persistencia local (compatible con futura migración a Supabase)
// Compatible con <script defer> y Node.js (UMD)
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.RumboStorage = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  const STORAGE_KEY = "rumbo_state_v1";
  const MAX_CHAT_MESSAGES = 40;

  function safeStorage() {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        return window.localStorage;
      }
    } catch (_err) {
      return null;
    }
    return null;
  }

  function trimChatMap(chatByProfile) {
    const out = {};
    if (!chatByProfile || typeof chatByProfile !== "object") return out;
    Object.keys(chatByProfile).forEach((k) => {
      const list = chatByProfile[k];
      if (Array.isArray(list)) {
        out[k] = list.slice(-MAX_CHAT_MESSAGES);
      }
    });
    return out;
  }

  function loadState() {
    const store = safeStorage();
    if (!store) return null;
    try {
      const raw = store.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== 1) return null;
      return parsed;
    } catch (_err) {
      return null;
    }
  }

  function saveState(snapshot) {
    const store = safeStorage();
    if (!store || !snapshot) return false;
    try {
      const payload = {
        version: 1,
        updatedAt: new Date().toISOString(),
        activeProfile: snapshot.activeProfile || null,
        customProfile: snapshot.customProfile || null,
        view: snapshot.view || "explore",
        deckIndex: Number.isFinite(snapshot.deckIndex) ? snapshot.deckIndex : 0,
        likedIds: Array.isArray(snapshot.likedIds) ? snapshot.likedIds : [],
        activeFilterOptions: snapshot.activeFilterOptions || {},
        chatByProfile: trimChatMap(snapshot.chatByProfile),
      };
      store.setItem(STORAGE_KEY, JSON.stringify(payload));
      return true;
    } catch (_err) {
      return false;
    }
  }

  function clearState() {
    const store = safeStorage();
    if (!store) return false;
    try {
      store.removeItem(STORAGE_KEY);
      return true;
    } catch (_err) {
      return false;
    }
  }

  return {
    STORAGE_KEY,
    loadState,
    saveState,
    clearState,
  };
});
