import { useCallback, useEffect, useRef, useState } from 'react';
import { Calculator } from 'lucide-react';
import NextShiftCashModal from '../components/shiftClosure/NextShiftCashModal.jsx';
import ShiftClosureResult from '../components/shiftClosure/ShiftClosureResult.jsx';
import ShiftSummaryModal from '../components/shiftClosure/ShiftSummaryModal.jsx';
import { closeShiftRequest, fetchShiftPreviewRequest } from '../services/shiftClosures.service.js';

const getApiMessage = (err, fallback) => err?.response?.data?.error?.message || fallback;

export default function CortePage() {
  // step: 'idle' | 'summary' | 'cash'
  const [step, setStep] = useState('idle');
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [result, setResult] = useState(null);
  const previewControllerRef = useRef(null);

  const loadPreview = useCallback(async () => {
    previewControllerRef.current?.abort();
    const controller = new AbortController();
    previewControllerRef.current = controller;

    setPreview(null);
    setPreviewError('');
    setPreviewLoading(true);
    try {
      const data = await fetchShiftPreviewRequest({ signal: controller.signal });
      if (controller.signal.aborted) return;
      setPreview(data);
    } catch (err) {
      if (controller.signal.aborted) return;
      setPreviewError(getApiMessage(err, 'No se pudieron consolidar las ventas del turno.'));
    } finally {
      if (!controller.signal.aborted) setPreviewLoading(false);
    }
  }, []);

  useEffect(() => () => previewControllerRef.current?.abort(), []);

  const handleStart = () => {
    setSaveError('');
    setStep('summary');
    loadPreview();
  };

  const handleClose = useCallback(() => {
    previewControllerRef.current?.abort();
    setStep('idle');
  }, []);

  const handleConfirm = async (nextShiftCash) => {
    setSaving(true);
    setSaveError('');
    try {
      const data = await closeShiftRequest({ nextShiftCash, periodStart: preview?.periodStart });
      setResult(data);
      setStep('idle');
    } catch (err) {
      if (err?.response?.status === 409) {
        setStep('summary');
        loadPreview();
      }
      setSaveError(getApiMessage(err, 'No se pudo guardar el corte de turno.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Corte de turno</h2>
          <p className="text-sm text-slate-500">
            Consolida las ventas desde el último corte (o desde las 00:00 si es el primero del día).
          </p>
        </div>
        <button
          type="button"
          onClick={handleStart}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-700"
        >
          <Calculator className="h-4 w-4" />
          <span>Finalizar turno</span>
        </button>
      </div>

      {step === 'summary' && saveError && (
        <div
          role="alert"
          className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm font-medium text-amber-800"
        >
          {saveError}
        </div>
      )}

      {result ? (
        <ShiftClosureResult closure={result.closure} prediction={result.prediction} />
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          Presiona <strong>Finalizar turno</strong> para revisar el resumen del turno y registrar el
          corte.
        </div>
      )}

      <ShiftSummaryModal
        open={step === 'summary'}
        preview={preview}
        loading={previewLoading}
        error={previewError}
        onClose={handleClose}
        onNext={() => {
          setSaveError('');
          setStep('cash');
        }}
      />

      <NextShiftCashModal
        open={step === 'cash'}
        onBack={() => setStep('summary')}
        onClose={handleClose}
        onConfirm={handleConfirm}
        loading={saving}
        error={saveError}
      />
    </section>
  );
}
