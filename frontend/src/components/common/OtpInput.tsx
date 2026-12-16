import React, { useEffect, useRef } from 'react';

interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (code: string) => void;
  disabled?: boolean;
  autoFocus?: boolean;
  error?: boolean;
  length?: number;
}

export const OtpInput: React.FC<OtpInputProps> = ({
  value,
  onChange,
  onComplete,
  disabled = false,
  autoFocus = true,
  error = false,
  length = 6,
}) => {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const lastCompletedRef = useRef<string | null>(null);

  const normalized = value.replace(/\D/g, '').slice(0, length);
  const digits = Array.from({ length }, (_, idx) => normalized[idx] || '');

  useEffect(() => {
    if (autoFocus && !disabled) {
      inputRefs.current[0]?.focus();
    }
  }, [autoFocus, disabled]);

  useEffect(() => {
    if (normalized.length < length) {
      lastCompletedRef.current = null;
    } else if (
      normalized.length === length &&
      onComplete &&
      lastCompletedRef.current !== normalized
    ) {
      lastCompletedRef.current = normalized;
      onComplete(normalized);
    }
  }, [normalized, length, onComplete]);

  const updateAt = (index: number, char: string) => {
    const arr = [...digits];
    arr[index] = char;
    const nextValue = arr.join('');
    onChange(nextValue);
  };

  const handleChange = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '');
    if (!raw) {
      updateAt(index, '');
      return;
    }

    if (raw.length > 1) {
      const merged = raw.slice(0, length);
      onChange(merged);
      const focusIdx = Math.min(merged.length, length - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    updateAt(index, raw);
    if (index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (digits[index]) {
        e.preventDefault();
        updateAt(index, '');
      } else if (index > 0) {
        e.preventDefault();
        updateAt(index - 1, '');
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!pasted) return;
    onChange(pasted);
    const focusIdx = Math.min(pasted.length, length - 1);
    inputRefs.current[focusIdx]?.focus();
  };

  return (
    <div className="flex items-center justify-center gap-2 sm:gap-2.5" role="group" aria-label="Código OTP">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            inputRefs.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          maxLength={length}
          value={digit}
          disabled={disabled}
          onChange={(e) => handleChange(index, e)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.currentTarget.select()}
          aria-label={`Dígito ${index + 1} do código OTP`}
          className={`w-10 h-12 sm:w-12 sm:h-14 text-center text-lg sm:text-xl font-bold font-mono rounded-xl border transition focus:outline-none focus:ring-2 ${
            error
              ? 'border-red-300 bg-red-50/70 text-red-700 focus:ring-red-500/20 focus:border-red-500'
              : digit
              ? 'border-blue-500 bg-blue-50/40 text-slate-900 focus:ring-blue-500/20'
              : 'border-slate-200 bg-slate-50 text-slate-900 focus:ring-blue-500/20 focus:border-blue-500'
          } disabled:opacity-60 disabled:cursor-not-allowed`}
        />
      ))}
    </div>
  );
};
