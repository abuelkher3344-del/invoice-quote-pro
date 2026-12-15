import { useEffect, useState, type ChangeEvent } from 'react';
import { normalizeNumericInput } from '../utils/formatters';

interface NumericInputProps {
  id?: string;
  value: number;
  onChange: (next: number) => void;
  placeholder?: string;
  min?: number;
  max?: number;
  step?: string;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
}

export function NumericInput({
  id,
  value,
  onChange,
  placeholder = '0',
  min = 0,
  max,
  disabled = false,
  ariaLabel,
  className = '',
}: NumericInputProps) {
  const [text, setText] = useState<string>(() => (value === 0 ? '' : String(value)));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setText(value === 0 ? '' : String(value));
    }
  }, [value, focused]);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const normalized = normalizeNumericInput(e.target.value);
    setText(normalized);

    if (!normalized || normalized === '.') {
      onChange(0);
      return;
    }

    let parsed = Number(normalized);
    if (!Number.isFinite(parsed)) return;
    if (parsed < min) parsed = min;
    if (typeof max === 'number' && parsed > max) parsed = max;
    onChange(parsed);
  };

  const handleBlur = () => {
    setFocused(false);
    setText(value === 0 ? '' : String(value));
  };

  return (
    <input
      id={id}
      type="text"
      inputMode="decimal"
      dir="ltr"
      disabled={disabled}
      aria-label={ariaLabel}
      className={`input ltr-input ${className}`.trim()}
      value={text}
      placeholder={placeholder}
      onFocus={() => setFocused(true)}
      onBlur={handleBlur}
      onChange={handleChange}
    />
  );
}
