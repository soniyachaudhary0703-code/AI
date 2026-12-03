import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../services/api";

const pickPreferredMic = (inputs, preferredId = "") => {
  if (!inputs || inputs.length === 0) return null;

  if (preferredId) {
    const exactMatch = inputs.find((d) => d.deviceId === preferredId);
    if (exactMatch) return exactMatch;
  }

  const realtekMic = inputs.find((d) => /realtek/i.test(d.label || ""));
  if (realtekMic) return realtekMic;

  const internalMic = inputs.find(
    (d) =>
      !/iriun/i.test(d.label || "") &&
      /(integrated|array|internal)/i.test(d.label || "")
  );
  if (internalMic) return internalMic;

  const nonIriumMic = inputs.find((d) => !/iriun/i.test(d.label || ""));
  if (nonIriumMic) return nonIriumMic;

  return inputs[0];
};

function VoiceInterview() {
  const location = useLocation();
  const navigate = useNavigate();

  const initialConfig = location.state || {
    topics: ["JavaScript"],
    difficulty: "All",
    count: 5,
    topicLabel: "JavaScript"
  };

  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [answersList, setAnswersList] = useState([]);
  const [loadingQuestions, setLoadingQuestions] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [agentState, setAgentState] = useState("Idle");
  const [micStatus, setMicStatus] = useState("Ready");
  const [micDeviceName, setMicDeviceName] = useState("Microphone Array (Realtek(R) Audio)");
  const [micLevel, setMicLevel] = useState(0);
  const [audioDevices, setAudioDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState("");

  const streamRef = useRef(null);
  const audioCtxRef = useRef(null);
  const meterRafRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recognitionRef = useRef(null);
  const keepListeningRef = useRef(false);
  const committedTextRef = useRef("");
  const gotSpeechResultRef = useRef(false);
  const restartCountRef = useRef(0);
  const selectedDeviceIdRef = useRef("");

  const currentQuestion = questions[currentIndex] || null;

  const loadAudioDevices = async (preferredId = "") => {
    if (!navigator.mediaDevices?.enumerateDevices) return [];

    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const inputs = devices.filter((d) => d.kind === "audioinput");
      setAudioDevices(inputs);

      const chosen = pickPreferredMic(
        inputs,
        preferredId || selectedDeviceIdRef.current
      );

      if (chosen) {
        selectedDeviceIdRef.current = chosen.deviceId;
        setSelectedDeviceId(chosen.deviceId);
        if (chosen.label) {
          setMicDeviceName(chosen.label);
        }
      }

      return inputs;
    } catch {
      return [];
    }
  };

  const stopMeter = () => {
    if (meterRafRef.current) {
      cancelAnimationFrame(meterRafRef.current);
      meterRafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setMicLevel(0);
  };

  const stopSpeechRecognition = () => {
    keepListeningRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onstart = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // ignore stop errors
      }
      recognitionRef.current = null;
    }
  };

  const transcribeRecordedAudio = async (blob) => {
    if (!blob || blob.size === 0) return;
    try {
      setMicStatus("Transcribing...");
      const formData = new FormData();
      formData.append("audio", blob, "answer.webm");

      const res = await api.post("/interviews/transcribe", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      const transcript = res?.data?.transcript?.trim();
      if (transcript) {
        committedTextRef.current = committedTextRef.current
          ? `${committedTextRef.current} ${transcript}`
          : transcript;
        setAnswer(committedTextRef.current);
        setMicStatus("Transcribed");
      } else {
        setMicStatus("Stopped");
      }
    } catch (err) {
      setMicStatus("Stopped");
      if (err?.response?.status === 404) {
        setError(
          "Live speech did not capture text and /interviews/transcribe route was not found on backend. You can type your answer directly."
        );
      }
    }
  };

  const stopMediaRecorder = () => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      try {
        recorder.stop();
      } catch {
        // ignore
      }
    }
    mediaRecorderRef.current = null;
  };

  const stopAllCapture = () => {
    stopSpeechRecognition();
    stopMediaRecorder();
    stopMeter();

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  const startMeter = async (stream) => {
    try {
      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;

      const ctx = new AudioContextClass();
      audioCtxRef.current = ctx;
      if (ctx.state === "suspended") {
        await ctx.resume();
      }

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      const source = ctx.createMediaStreamSource(stream);
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.fftSize);

      const tick = () => {
        if (!audioCtxRef.current) return;
        analyser.getByteTimeDomainData(dataArray);

        let maxDiff = 0;
        for (let i = 0; i < dataArray.length; i++) {
          const diff = Math.abs(dataArray[i] - 128);
          if (diff > maxDiff) maxDiff = diff;
        }

        const pct = Math.min(100, Math.round((maxDiff / 24) * 100));
        setMicLevel(pct);
        meterRafRef.current = requestAnimationFrame(tick);
      };

      meterRafRef.current = requestAnimationFrame(tick);
    } catch {
      // ignore audio meter errors
    }
  };

  const startMediaRecorder = (stream) => {
    if (typeof MediaRecorder === "undefined") return;
    audioChunksRef.current = [];

    try {
      const recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };
      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || "audio/webm"
        });
        audioChunksRef.current = [];
        if (!gotSpeechResultRef.current && blob.size > 0) {
          transcribeRecordedAudio(blob);
        }
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
    } catch {
      // ignore recorder unsupported mime errors
    }
  };

  const startSpeechRecognition = () => {
    const SpeechRecognitionClass =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognitionClass) {
      return;
    }

    try {
      const recognition = new SpeechRecognitionClass();
      recognition.lang = "en-US";
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onresult = (event) => {
        gotSpeechResultRef.current = true;
        let finalChunk = "";
        let interimChunk = "";

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0]?.transcript || "";
          if (event.results[i].isFinal) {
            finalChunk += transcript + " ";
          } else {
            interimChunk += transcript;
          }
        }

        if (finalChunk.trim()) {
          committedTextRef.current = `${committedTextRef.current} ${finalChunk.trim()}`.trim();
        }

        const combined = `${committedTextRef.current} ${interimChunk}`.trim();
        setAnswer(combined);
      };

      recognition.onerror = (event) => {
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          setError("Microphone speech permission blocked by browser.");
          keepListeningRef.current = false;
        }
      };

      recognition.onend = () => {
        if (keepListeningRef.current && restartCountRef.current < 5) {
          restartCountRef.current += 1;
          try {
            recognition.start();
          } catch {
            // ignore restart error
          }
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      // ignore speech recognition start errors
    }
  };

  const startListening = async (overrideDeviceId = "") => {
    window.speechSynthesis?.cancel();
    setError("");
    stopAllCapture();

    committedTextRef.current = answer.trim();
    gotSpeechResultRef.current = false;
    restartCountRef.current = 0;
    keepListeningRef.current = true;

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      keepListeningRef.current = false;
      setMicStatus("Mic Unavailable");
      setError("Use http://localhost or https:// to allow microphone access.");
      return;
    }

    try {
      const initialStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });
      initialStream.getTracks().forEach((t) => t.stop());

      const inputs = await loadAudioDevices(overrideDeviceId);
      const preferredMic = pickPreferredMic(
        inputs,
        overrideDeviceId || selectedDeviceIdRef.current
      );
      const targetId = preferredMic?.deviceId || "";

      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: targetId
            ? {
                deviceId: { exact: targetId },
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true
              }
            : {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true
              }
        });
      } catch {
        const fallbackMic = pickPreferredMic(inputs);
        stream = await navigator.mediaDevices.getUserMedia({
          audio: fallbackMic?.deviceId
            ? {
                deviceId: { exact: fallbackMic.deviceId },
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true
              }
            : {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true
              }
        });
      }

      const activeTrack = stream.getAudioTracks()[0];
      const activeDeviceId = activeTrack?.getSettings?.().deviceId || targetId;

      if (activeDeviceId) {
        selectedDeviceIdRef.current = activeDeviceId;
        setSelectedDeviceId(activeDeviceId);
      }

      streamRef.current = stream;
      setMicDeviceName(
        activeTrack?.label || "Microphone Array (Realtek(R) Audio)"
      );
      setMicStatus("Mic Active");
      setAgentState("Listening");

      await startMeter(stream);
      startMediaRecorder(stream);

      setTimeout(() => {
        if (keepListeningRef.current) {
          startSpeechRecognition();
        }
      }, 200);
    } catch (err) {
      keepListeningRef.current = false;
      setMicStatus("Mic Error");
      setAgentState("Idle");
      setError(err?.message || "Unable to access microphone.");
    }
  };

  const stopListening = () => {
    stopAllCapture();
    setMicStatus("Stopped");
    setAgentState("Idle");
  };

  const speakQuestion = (text) => {
    if (!text || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.onstart = () => setAgentState("Speaking");
    utterance.onend = () => {
      setAgentState((prev) => (prev === "Speaking" ? "Idle" : prev));
    };
    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    let active = true;

    const init = async () => {
      await loadAudioDevices();
      try {
        setLoadingQuestions(true);
        const res = await api.post("/interviews/questions", {
          topics: initialConfig.topics,
          difficulty: initialConfig.difficulty,
          count: initialConfig.count
        });
        if (!active) return;
        const list = res?.data?.questions || [];
        setQuestions(list);
      } catch (err) {
        if (!active) return;
        setError(err?.response?.data?.message || "Failed to load questions.");
      } finally {
        if (active) setLoadingQuestions(false);
      }
    };

    init();

    return () => {
      active = false;
      window.speechSynthesis?.cancel();
      stopAllCapture();
    };
  }, []);

  const recordAndMoveNext = async (skipped = false) => {
    if (!currentQuestion) return;
    stopListening();

    const entry = {
      question: currentQuestion.question || currentQuestion.text || String(currentQuestion),
      category: currentQuestion.category || "Technical",
      difficulty: currentQuestion.difficulty || initialConfig.difficulty || "Medium",
      answer: skipped ? "" : answer.trim(),
      skipped
    };

    const updatedAnswers = [...answersList, entry];
    setAnswersList(updatedAnswers);
    setAnswer("");
    committedTextRef.current = "";

    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      return;
    }

    try {
      setSubmitting(true);
      setAgentState("Processing");
      const res = await api.post("/interviews", {
        topic: initialConfig.topicLabel || initialConfig.topics.join(", ") || "General",
        config: initialConfig,
        answers: updatedAnswers
      });
      const createdId = res?.data?.interview?._id;
      navigate(createdId ? `/report/${createdId}` : "/history");
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to submit interview.");
      setAgentState("Idle");
    } finally {
      setSubmitting(false);
    }
  };

  const questionText =
    currentQuestion?.question || currentQuestion?.text || currentQuestion || "";

  const progressPct =
    questions.length > 0 ? Math.round(((currentIndex + 1) / questions.length) * 100) : 0;

  const badgeClass =
    agentState === "Listening"
      ? "state-badge state-listening"
      : agentState === "Speaking"
        ? "state-badge state-speaking"
        : agentState === "Processing"
          ? "state-badge state-processing"
          : "state-badge state-ready";

  return (
    <div className="interview-container">
      <div className="interview-topbar">
        <div>
          <span className="eyebrow">VOICE INTERVIEW SESSION</span>
          <h1>{initialConfig.topicLabel || initialConfig.topics.join(", ") || "Technical Interview"}</h1>
        </div>

        <div className="status-controls">
          <span className={badgeClass}>
            <span className="pulse-dot" />
            {agentState} · {micStatus} ({micLevel}%)
          </span>

          {audioDevices.length > 0 && (
            <select
              value={selectedDeviceId}
              disabled={agentState === "Listening" || submitting}
              onChange={(e) => {
                const nextId = e.target.value;
                setSelectedDeviceId(nextId);
                selectedDeviceIdRef.current = nextId;
                const found = audioDevices.find((d) => d.deviceId === nextId);
                if (found?.label) setMicDeviceName(found.label);
              }}
              aria-label="Select Microphone"
            >
              {audioDevices.map((device, idx) => (
                <option key={device.deviceId || idx} value={device.deviceId}>
                  {device.label || `Microphone ${idx + 1}`}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {questions.length > 0 && (
        <>
          <div className="progress-meta">
            <span>
              Question {Math.min(currentIndex + 1, questions.length)} of {questions.length} · {micDeviceName}
            </span>
            <span className="difficulty-pill">
              {currentQuestion?.difficulty || initialConfig.difficulty || "Medium"}
            </span>
          </div>
          <div className="progress-track">
            <div style={{ width: `${progressPct}%` }} />
          </div>
        </>
      )}

      {error && (
        <div className="error-box">
          <div className="error-title">{error}</div>
          <div className="recovery-tip">
            Check browser microphone permission and verify Microphone Array (Realtek(R) Audio) is active.
          </div>
        </div>
      )}

      {loadingQuestions ? (
        <div className="loader-wrapper">
          <div className="loader" />
          <p>Loading interview questions...</p>
        </div>
      ) : currentQuestion ? (
        <>
          <div className="question-card">
            <span className="topic-tag">
              {currentQuestion?.category || initialConfig.topicLabel || "Technical"}
            </span>
            <h2>{questionText}</h2>
            <button
              type="button"
              className="secondary-btn"
              onClick={() => speakQuestion(questionText)}
              disabled={submitting || agentState === "Listening"}
            >
              Read Question
            </button>
          </div>

          <div className="answer-card">
            <div className="answer-header">
              <h2>Your Response</h2>
              <span>{micDeviceName}</span>
            </div>

            <textarea
              rows={6}
              value={answer}
              onChange={(e) => {
                setAnswer(e.target.value);
                committedTextRef.current = e.target.value;
              }}
              placeholder="Your spoken answer will appear here, or you can type directly..."
              disabled={submitting}
            />

            <div className="answer-actions">
              {agentState === "Listening" ? (
                <button
                  type="button"
                  className="recording-btn"
                  onClick={stopListening}
                >
                  Stop Recording
                </button>
              ) : (
                <button
                  type="button"
                  className="primary-btn"
                  onClick={() => startListening(selectedDeviceId)}
                  disabled={submitting}
                >
                  Start Recording
                </button>
              )}

              <div className="nav-group">
                <button
                  type="button"
                  className="ghost-btn"
                  onClick={() => recordAndMoveNext(true)}
                  disabled={submitting}
                >
                  Skip
                </button>
                <button
                  type="button"
                  className="primary-btn"
                  onClick={() => recordAndMoveNext(false)}
                  disabled={submitting}
                >
                  {currentIndex + 1 < questions.length
                    ? "Save & Next"
                    : submitting
                      ? "Submitting..."
                      : "Finish & Evaluate"}
                </button>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="empty-state">
          <p>No questions available.</p>
        </div>
      )}
    </div>
  );
}

export default VoiceInterview;