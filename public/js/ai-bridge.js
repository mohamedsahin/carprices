/* ============================================================
   CarPrices.ae — AI bridge
   Defines window.claude.complete() for the site's client features.
   Posts to the Next.js /api/ai route. If AI is disabled (no API key)
   the call rejects and each feature uses its local fallback.
   ============================================================ */
(function () {
  window.claude = {
    complete: function (arg) {
      var messages = typeof arg === "string"
        ? [{ role: "user", content: arg }]
        : (arg && arg.messages) || [];
      return fetch("/api/ai", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: messages }),
      }).then(function (r) {
        if (!r.ok) throw new Error("ai_unavailable");
        return r.json();
      }).then(function (d) {
        if (!d || typeof d.text !== "string") throw new Error("ai_empty");
        return d.text;
      });
    },
  };

  /* ============================================================
     Lead capture — persists enquiries to the DB (/api/leads) and
     newsletter sign-ups (/api/newsletter). Fire-and-forget.
     ============================================================ */
  window.cpSaveLead = function (payload) {
    try {
      return fetch("/api/leads", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify(payload || {}),
      }).catch(function () {});
    } catch (e) { return Promise.resolve(); }
  };
  window.cpSubscribe = function (email) {
    return fetch("/api/newsletter", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: email }),
    });
  };

  /* ============================================================
     Voice bridge — speech-to-text (Deepgram, /api/stt) and
     text-to-speech (Cartesia, /api/tts). Used by the chatbot.
     Degrades silently when a provider is unavailable.
     ============================================================ */
  var rec = null, stream = null, chunks = [], audioEl = null;

  function pickMime() {
    var c = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"];
    for (var i = 0; i < c.length; i++) {
      if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(c[i])) return c[i];
    }
    return "";
  }

  window.cpVoice = {
    sttSupported: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder),
    recording: false,

    /* Start mic capture. Resolves once recording has actually begun. */
    startRecording: function () {
      var self = this;
      if (!this.sttSupported) return Promise.reject(new Error("unsupported"));
      if (this.recording) return Promise.resolve();
      return navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) {
        stream = s; chunks = [];
        var mime = pickMime();
        rec = mime ? new MediaRecorder(s, { mimeType: mime }) : new MediaRecorder(s);
        rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
        rec.start();
        self.recording = true;
      });
    },

    /* Stop capture and transcribe. Resolves to the recognized text (may be ""). */
    stopRecording: function () {
      var self = this;
      if (!rec) return Promise.resolve("");
      return new Promise(function (resolve, reject) {
        rec.onstop = function () {
          var type = (rec && rec.mimeType) || "audio/webm";
          var blob = new Blob(chunks, { type: type });
          if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }
          rec = null; self.recording = false;
          if (blob.size < 400) { resolve(""); return; }
          fetch("/api/stt", { method: "POST", headers: { "content-type": type }, body: blob })
            .then(function (r) { if (!r.ok) throw new Error("stt_" + r.status); return r.json(); })
            .then(function (d) { resolve((d && d.transcript || "").trim()); })
            .catch(reject);
        };
        try { rec.stop(); } catch (e) { self.recording = false; reject(e); }
      });
    },

    cancelRecording: function () {
      if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }
      if (rec) { try { rec.ondataavailable = null; rec.onstop = null; rec.stop(); } catch (e) {} rec = null; }
      this.recording = false;
    },

    /* Best-supported recording mime type (for callers that manage their own
       MediaRecorder, e.g. the full-screen voice mode). */
    pickMime: pickMime,

    /* Transcribe an already-recorded audio blob via Deepgram. */
    transcribe: function (blob, type) {
      type = type || (blob && blob.type) || "audio/webm";
      if (!blob || blob.size < 400) return Promise.resolve("");
      return fetch("/api/stt", { method: "POST", headers: { "content-type": type }, body: blob })
        .then(function (r) { if (!r.ok) throw new Error("stt_" + r.status); return r.json(); })
        .then(function (d) { return (d && d.transcript || "").trim(); });
    },

    /* Speak text via Cartesia. Resolves when playback ends; rejects on error
       (e.g. out of credits) so callers can quietly skip audio. */
    speak: function (text) {
      this.stopSpeaking();
      text = String(text || "").trim();
      if (!text) return Promise.resolve();
      return fetch("/api/tts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: text }),
      }).then(function (r) {
        if (!r.ok) throw new Error("tts_" + r.status);
        return r.blob();
      }).then(function (blob) {
        return new Promise(function (resolve, reject) {
          var url = URL.createObjectURL(blob);
          audioEl = new Audio(url);
          audioEl.onended = function () { URL.revokeObjectURL(url); resolve(); };
          audioEl.onerror = function () { URL.revokeObjectURL(url); reject(new Error("audio")); };
          audioEl.play().catch(reject);
        });
      });
    },

    stopSpeaking: function () {
      if (audioEl) { try { audioEl.pause(); } catch (e) {} audioEl = null; }
    },
  };
})();
