import { useState, useCallback, useRef, useEffect, type ChangeEvent, type RefObject } from 'react';
import { params, paramBounds, randomizeParams, type NumericParam } from '../simulation/params';
import { presets } from './presets';
import { PALETTES } from '../render/palettes';
import { saveFrameBlob, VideoRecorder, type FrameFormat } from '../io/exporter';
import './panel.css';

const LABELS: Record<NumericParam, string> = {
  SA: 'Sensor Angle',
  SO: 'Sensor Distance',
  RA: 'Rotation Angle',
  SS: 'Step Size',
  SA_amp: 'SA Amplitude',
  SA_exp: 'SA Exponent',
  SO_amp: 'SO Amplitude',
  SO_exp: 'SO Exponent',
  RA_amp: 'RA Amplitude',
  RA_exp: 'RA Exponent',
  SS_amp: 'SS Amplitude',
  SS_exp: 'SS Exponent',
  biasForward: 'Bias Forward',
  biasLateral: 'Bias Lateral',
  phenotypeJitter: 'Phenotype Jitter',
  inertia: 'Inertia',
  simStepsPerFrame: 'Sim Steps',
  depositAmount: 'Deposit Amount',
  decayFactor: 'Decay Factor',
  diffuseStrength: 'Diffusion',
  pointSize: 'Point Size',
  haloSize: 'Halo Size',
  haloOpacity: 'Halo Opacity',
  diffuseSteps: 'Diffuse Steps',
  brightness: 'Brightness',
  lowCompression: 'Low Compression',
  softness: 'Softness',
  highSharpening: 'High Sharpening',
  bloomStrength: 'Bloom Strength',
  bloomThreshold: 'Bloom Threshold',
  bloomRadius: 'Bloom Radius',
  temporalLag: 'Temporal Lag (α)',
  temporalGain: 'Temporal Gain',
  temporalHighlight: 'Temporal Highlight',
  brushX: 'Brush X',
  brushY: 'Brush Y',
  brushRadius: 'Brush Radius',
  brushStrength: 'Brush Strength',
  brushChannel: 'Brush Channel',
  brushTarget: 'Brush Target',
  substrateDecay: 'Substrate Decay',
  maskMode: 'Mask Mode',
  maskThreshold: 'Threshold',
  maskStrength: 'Strength',
  rdF: 'Feed (F)',
  rdK: 'Kill (k)',
  rdDu: 'Diffuse U',
  rdDv: 'Diffuse V',
  rdDt: 'Time Step',
  rdSubsteps: 'Substeps',
  rdVSeed: 'V Seed (on reset)',
  rdVDeposit: 'V Deposit (agents seed V)',
  rdPresenceDecay: 'Presence Decay',
};

const RD_PRESETS: Record<string, { rdF: number; rdK: number }> = {
  'Cellular (U-skate)': { rdF: 0.054, rdK: 0.062 },
  'Mitosis (spots)':    { rdF: 0.029, rdK: 0.057 },
};

function formatValue(key: NumericParam, v: number): string {
  const step = paramBounds[key].step;
  if (step >= 1) return String(Math.round(v));
  const decimals = Math.max(0, -Math.floor(Math.log10(step)));
  return v.toFixed(decimals);
}

function Slider({ param, syncKey }: { param: NumericParam; syncKey: number }) {
  const b = paramBounds[param];
  const [val, setVal] = useState(() => params[param]);
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const expected = params[param];
  if (Math.abs(val - expected) > b.step * 0.01 && syncKey > 0) {
    setVal(expected);
  }

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.select();
    }
  }, [editing]);

  const commitEdit = () => {
    const parsed = parseFloat(editText);
    if (!isNaN(parsed)) {
      const clamped = Math.min(b.max, Math.max(b.min, parsed));
      const snapped = Math.round(clamped / b.step) * b.step;
      params[param] = snapped;
      setVal(snapped);
    }
    setEditing(false);
  };

  return (
    <div className="slider-row">
      <div className="slider-header">
        <span className="slider-label">{LABELS[param]}</span>
        {editing ? (
          <input
            ref={inputRef}
            className="slider-value-input"
            type="text"
            value={editText}
            onChange={e => setEditText(e.target.value)}
            onBlur={commitEdit}
            onKeyDown={e => {
              if (e.key === 'Enter') commitEdit();
              if (e.key === 'Escape') setEditing(false);
            }}
          />
        ) : (
          <span
            className="slider-value"
            onClick={() => {
              setEditText(formatValue(param, val));
              setEditing(true);
            }}
          >
            {formatValue(param, val)}
          </span>
        )}
      </div>
      <input
        type="range"
        min={b.min}
        max={b.max}
        step={b.step}
        value={val}
        onChange={e => {
          const v = +e.target.value;
          params[param] = v;
          setVal(v);
        }}
      />
    </div>
  );
}

function Toggle({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="slider-row">
      <div className="slider-header">
        <span className="slider-label">{label}</span>
        <span
          className="slider-value"
          style={{ cursor: 'pointer' }}
          onClick={() => onChange(!value)}
        >
          {value ? '[on]' : '[off]'}
        </span>
      </div>
    </div>
  );
}

function Section({
  title,
  defaultOpen = false,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="section">
      <div className="section-header" onClick={() => setOpen(!open)}>
        <span className="section-toggle">{open ? '[-]' : '[+]'}</span>
        <span>{title}</span>
      </div>
      {open && <div className="section-body">{children}</div>}
    </div>
  );
}

interface PanelProps {
  onReset: () => void;
  onClearSubstrate: () => void;
  onSetMaskImage: (file: File) => Promise<void>;
  onApplyMask: () => void;
  onClearMask: () => void;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  onCaptureFrame: (scale: number, format: FrameFormat) => Promise<Blob>;
  onSetRenderHook: (cb: (() => void) | null) => void;
}

const MASK_MODES = ['Source', 'Gate', 'Source + Gate', 'Attractor'];

export default function Panel({
  onReset,
  onClearSubstrate,
  onSetMaskImage,
  onApplyMask,
  onClearMask,
  canvasRef,
  onCaptureFrame,
  onSetRenderHook,
}: PanelProps) {
  const [syncKey, setSyncKey] = useState(0);
  const [preset, setPreset] = useState('Default');
  const [visible, setVisible] = useState(true);
  const [bloomEnabled, setBloomEnabled] = useState(params.bloomEnabled);
  const [rdEnabled, setRdEnabled] = useState(params.useRD);
  const [rdShowDiff, setRdShowDiff] = useState(params.rdShowDiff);
  const [palette, setPaletteName] = useState(params.paletteName);
  const [brushBehaviour, setBrushBehaviour] = useState(params.brushBehaviour);
  const [brushChannel, setBrushChannel] = useState(params.brushChannel);
  const [showSubstrate, setShowSubstrate] = useState(params.showSubstrate);
  const [maskMode, setMaskMode] = useState(params.maskMode);
  const [maskInvert, setMaskInvert] = useState(params.maskInvert);
  const [maskHasImage, setMaskHasImage] = useState(params.maskHasImage);
  const [maskFileName, setMaskFileName] = useState<string | null>(null);
  const [maskError, setMaskError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [exportFormat, setExportFormat] = useState<FrameFormat>('png');
  const [exportScale, setExportScale] = useState(2);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [recording, setRecording] = useState(false);
  const [stoppingRec, setStoppingRec] = useState(false);
  const [recordElapsed, setRecordElapsed] = useState(0);
  const recorderRef = useRef<VideoRecorder | null>(null);

  useEffect(() => {
    if (!recording) return;
    const id = setInterval(() => {
      const ms = recorderRef.current?.elapsedMs ?? 0;
      setRecordElapsed(ms);
    }, 250);
    return () => clearInterval(id);
  }, [recording]);

  const handleSaveFrame = useCallback(async () => {
    setExportError(null);
    setExporting(true);
    try {
      const blob = await onCaptureFrame(exportScale, exportFormat);
      saveFrameBlob(blob, exportFormat);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : String(err));
    } finally {
      setExporting(false);
    }
  }, [onCaptureFrame, exportFormat, exportScale]);

  const handleToggleRecord = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setExportError(null);
    if (recording) {

      setStoppingRec(true);
      void recorderRef.current?.stop();
      return;
    }
    try {
      const rec = new VideoRecorder();
      rec.start(canvas, {
        setRenderHook: onSetRenderHook,
        onStop: () => {
          setRecording(false);
          setStoppingRec(false);
          setRecordElapsed(0);
        },
        onError: (err) => {
          setExportError(err.message);
          setRecording(false);
          setStoppingRec(false);
        },
      });
      recorderRef.current = rec;
      setRecording(true);
      setRecordElapsed(0);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : String(err));
    }
  }, [canvasRef, recording, onSetRenderHook]);

  useEffect(() => {
    return () => {
      void recorderRef.current?.stop();
    };
  }, []);

  const BRUSH_CHANNELS = ['SS (speed)', 'SO (sense dist)', 'RA (rotation)', 'Gate (deposit)'];

  const applyPreset = useCallback((name: string) => {
    const p = presets[name];
    if (p) {
      Object.assign(params, p);
      setPreset(name);
      setSyncKey(k => k + 1);
      onReset();
    }
  }, [onReset]);

  const randomize = useCallback(() => {
    randomizeParams();
    setSyncKey(k => k + 1);
    onReset();
  }, [onReset]);

  const handleFileChange = useCallback(async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMaskError(null);
    try {
      await onSetMaskImage(file);
      setMaskFileName(file.name);
      setMaskHasImage(true);

      setMaskInvert(params.maskInvert);
    } catch (err) {
      setMaskError(err instanceof Error ? err.message : String(err));
      setMaskHasImage(false);
    }

    e.target.value = '';
  }, [onSetMaskImage]);

  const handleClearMaskClick = useCallback(() => {
    onClearMask();
    setMaskHasImage(false);
    setMaskFileName(null);
    setMaskError(null);
  }, [onClearMask]);

  if (!visible) {
    return (
      <button className="panel-toggle-show" onClick={() => setVisible(true)}>
        [&gt;]
      </button>
    );
  }

  return (
    <div className="panel">
      <div className="panel-header">
        <span className="panel-title">polycephala</span>
        <span className="panel-close" onClick={() => setVisible(false)}>[x]</span>
      </div>

      <div className="ascii-rule">{'─'.repeat(30)}</div>

      <div className="preset-row">
        <div className="slider-header">
          <span className="slider-label">Preset</span>
          <select
            className="preset-select"
            value={preset}
            onChange={e => applyPreset(e.target.value)}
          >
            {Object.keys(presets).map(name => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
        </div>
      </div>

      <Section title="Agent" defaultOpen>
        <Slider param="SA" syncKey={syncKey} />
        <Slider param="SO" syncKey={syncKey} />
        <Slider param="RA" syncKey={syncKey} />
        <Slider param="SS" syncKey={syncKey} />
      </Section>

      <Section title="Modulation">
        <Slider param="SA_amp" syncKey={syncKey} />
        <Slider param="SA_exp" syncKey={syncKey} />
        <Slider param="SO_amp" syncKey={syncKey} />
        <Slider param="SO_exp" syncKey={syncKey} />
        <Slider param="RA_amp" syncKey={syncKey} />
        <Slider param="RA_exp" syncKey={syncKey} />
        <Slider param="SS_amp" syncKey={syncKey} />
        <Slider param="SS_exp" syncKey={syncKey} />
        <Slider param="biasForward" syncKey={syncKey} />
        <Slider param="biasLateral" syncKey={syncKey} />
        <Slider param="phenotypeJitter" syncKey={syncKey} />
        <Slider param="inertia" syncKey={syncKey} />
      </Section>

      <Section title="Environment">
        <Slider param="depositAmount" syncKey={syncKey} />
        <Slider param="decayFactor" syncKey={syncKey} />
        <Slider param="diffuseStrength" syncKey={syncKey} />
        <Slider param="simStepsPerFrame" syncKey={syncKey} />
      </Section>

      <Section title="Rendering">
        <div className="preset-row">
          <div className="slider-header">
            <span className="slider-label">Palette</span>
            <select
              className="preset-select"
              value={palette}
              onChange={e => {
                params.paletteName = e.target.value;
                setPaletteName(e.target.value);
              }}
            >
              {PALETTES.map(p => (
                <option key={p.name} value={p.name}>{p.name}</option>
              ))}
            </select>
          </div>
        </div>
        <Slider param="pointSize" syncKey={syncKey} />
        <Slider param="diffuseSteps" syncKey={syncKey} />
        <Slider param="brightness" syncKey={syncKey} />
        <Slider param="lowCompression" syncKey={syncKey} />
        <Slider param="softness" syncKey={syncKey} />
        <Slider param="highSharpening" syncKey={syncKey} />
        <Slider param="temporalHighlight" syncKey={syncKey} />
        <Slider param="temporalGain" syncKey={syncKey} />
        <Slider param="temporalLag" syncKey={syncKey} />
      </Section>

      <Section title="Substrate (RD)">
        <Toggle
          label="Enabled"
          value={rdEnabled}
          onChange={(next) => {
            params.useRD = next;
            setRdEnabled(next);
          }}
        />
        <Toggle
          label="Show U − V"
          value={rdShowDiff}
          onChange={(next) => {
            params.rdShowDiff = next;
            setRdShowDiff(next);
          }}
        />
        <div className="preset-row">
          {Object.keys(RD_PRESETS).map(name => (
            <button
              key={name}
              className="panel-button"
              onClick={() => {
                const p = RD_PRESETS[name];
                params.rdF = p.rdF;
                params.rdK = p.rdK;
                setSyncKey(k => k + 1);
              }}
            >
              [ {name} ]
            </button>
          ))}
        </div>
        <Slider param="rdF" syncKey={syncKey} />
        <Slider param="rdK" syncKey={syncKey} />
        <Slider param="rdDu" syncKey={syncKey} />
        <Slider param="rdDv" syncKey={syncKey} />
        <Slider param="rdDt" syncKey={syncKey} />
        <Slider param="rdSubsteps" syncKey={syncKey} />
        <Slider param="rdVSeed" syncKey={syncKey} />
        <Slider param="rdVDeposit" syncKey={syncKey} />
        <Slider param="rdPresenceDecay" syncKey={syncKey} />
      </Section>

      <Section title="Bloom">
        <Toggle
          label="Enabled"
          value={bloomEnabled}
          onChange={(next) => {
            params.bloomEnabled = next;
            setBloomEnabled(next);
          }}
        />
        <Slider param="bloomStrength" syncKey={syncKey} />
        <Slider param="bloomThreshold" syncKey={syncKey} />
        <Slider param="bloomRadius" syncKey={syncKey} />
      </Section>

      <Section title="Brush">
        <Toggle
          label="Behaviour mode"
          value={brushBehaviour}
          onChange={(next) => {
            params.brushBehaviour = next;
            setBrushBehaviour(next);
          }}
        />
        <Slider param="brushRadius" syncKey={syncKey} />
        {!brushBehaviour && <Slider param="brushStrength" syncKey={syncKey} />}
        {brushBehaviour && (
          <>
            <Slider param="brushTarget" syncKey={syncKey} />
            <div className="preset-row">
              {BRUSH_CHANNELS.map((label, i) => (
                <button
                  key={label}
                  className="panel-button"
                  style={{ opacity: brushChannel === i ? 1.0 : 0.5 }}
                  onClick={() => {
                    params.brushChannel = i;
                    setBrushChannel(i);
                  }}
                >
                  [ {label} ]
                </button>
              ))}
            </div>
            <Slider param="substrateDecay" syncKey={syncKey} />
            <Toggle
              label="Show substrate"
              value={showSubstrate}
              onChange={(next) => {
                params.showSubstrate = next;
                setShowSubstrate(next);
              }}
            />
            <button className="panel-button" onClick={onClearSubstrate}>[ clear substrate ]</button>
          </>
        )}
      </Section>

      <Section title="Mask">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={handleFileChange}
        />
        <button className="panel-button" onClick={() => fileInputRef.current?.click()}>
          [ upload image ]
        </button>
        {maskFileName && (
          <div className="slider-row">
            <div className="slider-header">
              <span className="slider-label">File</span>
              <span className="slider-value">{maskFileName}</span>
            </div>
          </div>
        )}
        {maskError && (
          <div className="slider-row">
            <div className="slider-header">
              <span className="slider-label" style={{ color: '#f66' }}>Error</span>
              <span className="slider-value" style={{ color: '#f66' }}>{maskError}</span>
            </div>
          </div>
        )}
        <div className="preset-row">
          <div className="slider-header">
            <span className="slider-label">Mode</span>
            <select
              className="preset-select"
              value={maskMode}
              onChange={e => {
                const v = +e.target.value;
                params.maskMode = v;
                setMaskMode(v);
              }}
            >
              {MASK_MODES.map((name, i) => (
                <option key={name} value={i}>{name}</option>
              ))}
            </select>
          </div>
        </div>
        {(maskMode === 1 || maskMode === 2 || maskMode === 3) && (
          <Slider param="maskThreshold" syncKey={syncKey} />
        )}
        <Slider param="maskStrength" syncKey={syncKey} />
        <Toggle
          label="Invert"
          value={maskInvert}
          onChange={(next) => {
            params.maskInvert = next;
            setMaskInvert(next);
          }}
        />
        <button
          className="panel-button"
          style={{ opacity: maskHasImage ? 1.0 : 0.4 }}
          disabled={!maskHasImage}
          onClick={onApplyMask}
        >
          [ apply mask ]
        </button>
        <button className="panel-button" onClick={handleClearMaskClick}>
          [ clear mask ]
        </button>
      </Section>

      <Section title="Export">
        <div className="preset-row">
          <div className="slider-header">
            <span className="slider-label">Format</span>
            <select
              className="preset-select"
              value={exportFormat}
              onChange={e => setExportFormat(e.target.value as FrameFormat)}
              disabled={exporting}
            >
              <option value="png">PNG (lossless)</option>
              <option value="jpeg">JPEG (smaller)</option>
            </select>
          </div>
        </div>
        <div className="preset-row">
          <div className="slider-header">
            <span className="slider-label">Resolution</span>
            <select
              className="preset-select"
              value={exportScale}
              onChange={e => setExportScale(+e.target.value)}
              disabled={exporting}
            >
              <option value={1}>1× (canvas)</option>
              <option value={2}>2× (high-DPI)</option>
              <option value={4}>4× (print)</option>
            </select>
          </div>
        </div>
        <button
          className="panel-button"
          onClick={handleSaveFrame}
          disabled={exporting}
          style={{ opacity: exporting ? 0.4 : 1.0 }}
        >
          {exporting ? '[ ... rendering ... ]' : '[ save frame ]'}
        </button>
        <button
          className="panel-button"
          onClick={handleToggleRecord}
          disabled={stoppingRec}
          style={{ opacity: stoppingRec ? 0.4 : 1.0 }}
        >
          {stoppingRec
            ? '[ ... saving mp4 ... ]'
            : recording
              ? `[ ■ stop recording (${(recordElapsed / 1000).toFixed(1)}s) ]`
              : '[ ● record video (mp4) ]'}
        </button>
        {exportError && (
          <div className="slider-row">
            <div className="slider-header">
              <span className="slider-label" style={{ color: '#f66' }}>Error</span>
              <span className="slider-value" style={{ color: '#f66' }}>{exportError}</span>
            </div>
          </div>
        )}
      </Section>

      <div className="ascii-rule">{'─'.repeat(30)}</div>

      <button className="panel-button" onClick={randomize}>[ randomize ]</button>
      <button className="panel-button" onClick={onReset}>[ reset ]</button>
    </div>
  );
}
