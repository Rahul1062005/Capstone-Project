import React, { useState } from 'react';
import {
  ArrowUpRight,
  Mic,
  MoreVertical,
  Send,
  Sparkles,
} from 'lucide-react';

export interface TimelineWindowLite {
  window_index: number;
  start_time_seconds: number;
  end_time_seconds: number;
  speech_ratio: number;
  baseline_spoof_probability: number;
  bafv_anomaly_score: number;
  instantaneous_risk: number;
  smoothed_risk: number;
  recommendation: 'ALLOW' | 'VERIFY' | 'HOLD_FOR_REVIEW';
}

interface LollipopCardProps {
  timelineData: TimelineWindowLite[];
  spoofProb?: number;
  onOpenTimeline: () => void;
}

/**
 * Vertical lollipop stem chart modeled after the reference dashboard's overview card.
 */
export const WindowLollipopCard: React.FC<LollipopCardProps> = ({
  timelineData,
  spoofProb,
  onOpenTimeline,
}) => {
  const windows = timelineData.slice(0, 7);
  const hasData = windows.length > 0;

  const points = hasData
    ? windows.map((w, idx) => ({
        label: `W${idx + 1}`,
        value: Math.round(w.smoothed_risk * 100),
      }))
    : [
        { label: 'W1', value: 18 },
        { label: 'W2', value: 26 },
        { label: 'W3', value: 42 },
        { label: 'W4', value: 30 },
        { label: 'W5', value: 22 },
        { label: 'W6', value: 35 },
        { label: 'W7', value: 20 },
      ];

  let peakIdx = 0;
  points.forEach((p, i) => {
    if (p.value > points[peakIdx].value) peakIdx = i;
  });

  const headlineValue =
    typeof spoofProb === 'number'
      ? `${(spoofProb * 100).toFixed(1)}%`
      : hasData
      ? `${points[peakIdx].value}%`
      : '—';

  return (
    <div className="surface-card" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '14px' }}>
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
            Window Risk Overview
          </span>
          <button
            onClick={onOpenTimeline}
            className="btn-icon-circle"
            style={{ width: '30px', height: '30px' }}
            title="Open full risk timeline"
            aria-label="Open full risk timeline"
          >
            <ArrowUpRight size={14} />
          </button>
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginTop: '4px' }}>
          <span className="tabular" style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.03em' }}>
            {headlineValue}
          </span>
          <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            {hasData ? `Peak in ${points[peakIdx].label}` : 'Awaiting audio scan'}
          </span>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${points.length}, minmax(0, 1fr))`,
          gap: '6px',
          alignItems: 'end',
          height: '146px',
          paddingTop: '24px',
          opacity: hasData ? 1 : 0.45,
        }}
      >
        {points.map((pt, idx) => {
          const isPeak = idx === peakIdx;
          const heightPct = Math.max(18, Math.min(96, pt.value));
          return (
            <div
              key={pt.label}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                height: '100%',
                justifyContent: 'flex-end',
                position: 'relative',
              }}
            >
              {isPeak && (
                <div
                  style={{
                    position: 'absolute',
                    top: '-4px',
                    background: 'var(--brand-primary)',
                    color: '#ffffff',
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '9999px',
                    boxShadow: '0 4px 10px rgba(99, 56, 245, 0.35)',
                    zIndex: 2,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {hasData ? `${pt.value}%` : 'Idle'}
                </div>
              )}

              <div
                style={{
                  width: '100%',
                  maxWidth: '34px',
                  height: '92px',
                  borderRadius: '10px',
                  background: isPeak
                    ? 'linear-gradient(180deg, rgba(99, 56, 245, 0.18) 0%, rgba(99, 56, 245, 0.03) 100%)'
                    : 'transparent',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  paddingBottom: '6px',
                  position: 'relative',
                }}
              >
                <div
                  style={{
                    height: `${heightPct}%`,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'flex-start',
                  }}
                >
                  <div
                    style={{
                      width: isPeak ? '9px' : '6px',
                      height: isPeak ? '9px' : '6px',
                      borderRadius: '50%',
                      background: isPeak ? 'var(--brand-primary)' : '#4c3ca7',
                      boxShadow: isPeak ? '0 0 0 3px rgba(99, 56, 245, 0.2)' : 'none',
                      flexShrink: 0,
                    }}
                  />
                  <div
                    style={{
                      width: '2px',
                      flex: 1,
                      background: isPeak ? 'rgba(99, 56, 245, 0.45)' : 'var(--border-strong)',
                      borderRadius: '2px',
                      marginTop: '2px',
                    }}
                  />
                </div>
              </div>

              <span
                style={{
                  marginTop: '6px',
                  width: '22px',
                  height: '22px',
                  borderRadius: '50%',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  background: isPeak ? 'var(--brand-primary)' : 'var(--bg-muted)',
                  color: isPeak ? '#ffffff' : 'var(--text-muted)',
                }}
              >
                {pt.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface DonutCardProps {
  humanProb?: number;
  spoofProb?: number;
  anomalyScore?: number;
  onInspectDetails: () => void;
}

/**
 * Multi-segment Donut chart modeled after the reference dashboard's Conversion Rate card.
 */
export const SignalDonutCard: React.FC<DonutCardProps> = ({
  humanProb,
  spoofProb,
  anomalyScore,
  onInspectDetails,
}) => {
  const hasData = typeof humanProb === 'number' && typeof spoofProb === 'number';
  const rawHuman = hasData ? Math.max(0.05, humanProb!) : 0.65;
  const rawSpoof = hasData ? Math.max(0.05, spoofProb!) : 0.13;
  const rawAnomaly = hasData ? Math.max(0.05, anomalyScore ?? 0.1) : 0.22;

  const total = rawHuman + rawSpoof + rawAnomaly;
  const pctHuman = Math.round((rawHuman / total) * 100);
  const pctSpoof = Math.round((rawSpoof / total) * 100);
  const pctAnomaly = Math.max(0, 100 - pctHuman - pctSpoof);

  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const seg1 = (pctHuman / 100) * circumference;
  const seg2 = (pctAnomaly / 100) * circumference;
  const seg3 = (pctSpoof / 100) * circumference;

  return (
    <div className="surface-card" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '12px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
          Acoustic Signal Split
        </span>
        <button
          onClick={onInspectDetails}
          className="btn-icon-circle"
          style={{ width: '30px', height: '30px' }}
          title="View methodology"
          aria-label="View methodology"
        >
          <ArrowUpRight size={14} />
        </button>
      </div>

      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', height: '148px', opacity: hasData ? 1 : 0.5 }}>
        <svg width="140" height="140" viewBox="0 0 140 140" style={{ transform: 'rotate(-90deg)' }}>
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="var(--bg-muted)"
            strokeWidth="22"
          />
          {/* Human Voice (Purple primary) */}
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="#6338f5"
            strokeWidth="22"
            strokeDasharray={`${seg1} ${circumference}`}
            strokeDashoffset={0}
          />
          {/* Anomaly / Coupling (Charcoal) */}
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="#4b5563"
            strokeWidth="22"
            strokeDasharray={`${seg2} ${circumference}`}
            strokeDashoffset={-seg1}
          />
          {/* Spoof / Synthetic (Emerald Green when low or Red/Green mix) */}
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="#22c55e"
            strokeWidth="22"
            strokeDasharray={`${seg3} ${circumference}`}
            strokeDashoffset={-(seg1 + seg2)}
          />
        </svg>

        {/* Floating label pills matching the reference */}
        <div
          style={{
            position: 'absolute',
            top: '8px',
            left: '16px',
            background: 'rgba(38, 41, 52, 0.88)',
            color: '#ffffff',
            fontSize: '0.68rem',
            fontWeight: 600,
            padding: '4px 9px',
            borderRadius: '8px',
            backdropFilter: 'blur(6px)',
            boxShadow: '0 4px 10px rgba(0,0,0,0.16)',
          }}
        >
          {hasData ? `${pctAnomaly}% Coupling` : 'Coupling'}
        </div>

        <div
          style={{
            position: 'absolute',
            bottom: '18px',
            left: '10px',
            background: 'rgba(55, 65, 81, 0.88)',
            color: '#ffffff',
            fontSize: '0.68rem',
            fontWeight: 600,
            padding: '4px 9px',
            borderRadius: '8px',
            backdropFilter: 'blur(6px)',
            boxShadow: '0 4px 10px rgba(0,0,0,0.14)',
          }}
        >
          {hasData ? `${pctSpoof}% Spoof` : 'Spoof'}
        </div>

        <div
          style={{
            position: 'absolute',
            right: '6px',
            top: '56px',
            background: 'rgba(99, 56, 245, 0.9)',
            color: '#ffffff',
            fontSize: '0.68rem',
            fontWeight: 600,
            padding: '4px 9px',
            borderRadius: '8px',
            backdropFilter: 'blur(6px)',
            boxShadow: '0 4px 12px rgba(99, 56, 245, 0.28)',
          }}
        >
          {hasData ? `${pctHuman}% Human` : 'Human'}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '14px', fontSize: '0.72rem', color: 'var(--text-secondary)', flexWrap: 'wrap' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
          <span className="dot" style={{ background: '#6338f5' }} /> Human
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
          <span className="dot" style={{ background: '#4b5563' }} /> Coupling
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
          <span className="dot" style={{ background: '#22c55e' }} /> Spoof Share
        </span>
      </div>
    </div>
  );
};

interface SegmentedBarsProps {
  timelineData: TimelineWindowLite[];
  amountInr: number;
  onOpenTimeline: () => void;
}

/**
 * Segmented dashed stacked-bar chart modeled after the reference's Pipeline Value card.
 */
export const SegmentedBarsCard: React.FC<SegmentedBarsProps> = ({
  timelineData,
  amountInr,
  onOpenTimeline,
}) => {
  const windows = timelineData.slice(0, 7);
  const hasData = windows.length > 0;
  const maxSegments = 10;

  const bars = hasData
    ? windows.map((w, i) => ({
        label: `W${i + 1}`,
        filled: Math.max(1, Math.min(maxSegments, Math.round(w.speech_ratio * maxSegments))),
        highlighted: w.smoothed_risk >= 0.35 || w.recommendation !== 'ALLOW',
      }))
    : [
        { label: 'W1', filled: 4, highlighted: false },
        { label: 'W2', filled: 6, highlighted: false },
        { label: 'W3', filled: 5, highlighted: false },
        { label: 'W4', filled: 7, highlighted: false },
        { label: 'W5', filled: 6, highlighted: false },
        { label: 'W6', filled: 8, highlighted: true },
        { label: 'W7', filled: 9, highlighted: true },
      ];

  return (
    <div className="surface-card" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '12px' }}>
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
            Speech Activity & Exposure
          </span>
          <button
            onClick={onOpenTimeline}
            className="btn-icon-circle"
            style={{ width: '30px', height: '30px' }}
            title="Inspect speech windows"
            aria-label="Inspect speech windows"
          >
            <ArrowUpRight size={14} />
          </button>
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginTop: '4px' }}>
          <span className="tabular" style={{ fontSize: '1.65rem', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.03em' }}>
            ₹{amountInr.toLocaleString('en-IN')}
          </span>
          <span style={{ fontSize: '0.76rem', fontWeight: 600, color: '#16a34a' }}>
            {hasData ? `${windows.length} windows` : 'Pending'}
          </span>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${bars.length}, minmax(0, 1fr))`,
          gap: '8px',
          alignItems: 'end',
          height: '146px',
          paddingTop: '10px',
          opacity: hasData ? 1 : 0.45,
        }}
      >
        {bars.map((bar) => (
          <div key={bar.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
            <div style={{ display: 'flex', flexDirection: 'column-reverse', gap: '4px', width: '100%', maxWidth: '28px' }}>
              {Array.from({ length: bar.filled }).map((_, segIdx) => (
                <div
                  key={segIdx}
                  style={{
                    height: '7px',
                    width: '100%',
                    borderRadius: '3px',
                    background: bar.highlighted ? 'var(--brand-primary)' : 'var(--border-strong)',
                    opacity: bar.highlighted ? 0.8 + (segIdx / maxSegments) * 0.2 : 0.65,
                  }}
                />
              ))}
            </div>
            <span style={{ fontSize: '0.68rem', fontWeight: 600, color: 'var(--text-muted)' }}>
              {bar.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

interface AiInsightCardProps {
  recommendation?: string;
  explanation?: string;
  callerName?: string;
  isAnalyzing: boolean;
  onQuickPreset: (preset: 'genuine_clean' | 'genuine_phone' | 'ai_clone') => void;
  onOpenChallenge: () => void;
  onSubmitTxnOrCommand: (text: string) => void;
}

/**
 * AI Insight panel modeled after the reference dashboard's bottom-right assistant card.
 */
export const AiInsightCard: React.FC<AiInsightCardProps> = ({
  recommendation,
  explanation,
  callerName,
  isAnalyzing,
  onQuickPreset,
  onOpenChallenge,
  onSubmitTxnOrCommand,
}) => {
  const [quickPrompt, setQuickPrompt] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickPrompt.trim()) return;
    onSubmitTxnOrCommand(quickPrompt.trim());
    setQuickPrompt('');
  };

  const headline = isAnalyzing
    ? 'Analyzing Vocal Physics…'
    : recommendation === 'ALLOW'
    ? 'Voice Verified · Safe to Proceed'
    : recommendation === 'HOLD_FOR_REVIEW'
    ? 'Synthetic Risk · Hold Recommended'
    : recommendation === 'VERIFY'
    ? 'Step-Up Challenge Advised'
    : 'VoiceShield AI Ready';

  const summary = explanation
    ? explanation.length > 120
      ? `${explanation.slice(0, 118)}…`
      : explanation
    : callerName
    ? `Evaluating ${callerName} across glottal pitch, formants, and transaction context.`
    : 'Select a caller audio sample or upload a recording to inspect vocal-tract physics.';

  return (
    <div
      className="surface-card"
      style={{
        padding: '18px 20px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '16px',
        background: 'linear-gradient(180deg, var(--bg-surface) 0%, var(--bg-subtle) 100%)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Sparkles size={16} color="var(--brand-primary)" />
          <span style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            AI Insight
          </span>
        </div>
        <button
          onClick={onOpenChallenge}
          className="btn-ghost"
          style={{ padding: '4px 6px' }}
          title="Issue Spoken Challenge"
          aria-label="Issue Spoken Challenge"
        >
          <MoreVertical size={15} />
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '10px', padding: '4px 6px' }}>
        <div className="ai-orb" />
        <div style={{ marginTop: '4px' }}>
          <div style={{ fontSize: '0.98rem', fontWeight: 700, color: 'var(--text-primary)' }}>
            {headline}
          </div>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '4px', lineHeight: 1.45 }}>
            {summary}
          </p>
        </div>

        {/* Quick action prompt chips */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '6px', marginTop: '4px' }}>
          <button
            type="button"
            onClick={() => onQuickPreset('genuine_clean')}
            className="btn-secondary"
            style={{ fontSize: '0.72rem', padding: '5px 10px' }}
          >
            Test Clear Human Call
          </button>
          <button
            type="button"
            onClick={() => onQuickPreset('genuine_phone')}
            className="btn-secondary"
            style={{ fontSize: '0.72rem', padding: '5px 10px' }}
          >
            Test 8 kHz Landline
          </button>
          <button
            type="button"
            onClick={() => onQuickPreset('ai_clone')}
            className="btn-secondary"
            style={{ fontSize: '0.72rem', padding: '5px 10px' }}
          >
            Simulate Voice Clone
          </button>
        </div>
      </div>

      {/* Bottom pill bar */}
      <form
        onSubmit={handleSubmit}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-hairline)',
          borderRadius: '9999px',
          padding: '5px 6px 5px 14px',
          boxShadow: 'var(--shadow-xs)',
        }}
      >
        <input
          type="text"
          value={quickPrompt}
          onChange={(e) => setQuickPrompt(e.target.value)}
          placeholder="Set TXN ID or type 'clone'..."
          style={{
            border: 'none',
            background: 'transparent',
            outline: 'none',
            fontSize: '0.78rem',
            color: 'var(--text-primary)',
            flex: 1,
            minWidth: 0,
            fontFamily: 'inherit',
          }}
        />
        <button
          type="button"
          onClick={onOpenChallenge}
          className="btn-ghost"
          style={{ padding: '6px', borderRadius: '9999px' }}
          title="Open Live Voice Challenge"
          aria-label="Open Live Voice Challenge"
        >
          <Mic size={15} />
        </button>
        <button
          type="submit"
          style={{
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            background: 'var(--brand-primary)',
            color: '#ffffff',
            boxShadow: '0 4px 10px rgba(99, 56, 245, 0.3)',
            flexShrink: 0,
          }}
          title="Apply & Run"
          aria-label="Apply and run"
        >
          <Send size={14} />
        </button>
      </form>
    </div>
  );
};
