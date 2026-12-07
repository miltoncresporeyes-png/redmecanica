import React, { useId } from 'react';
import { extraerOchoDigitosChile, formatearOchoDigitos, construirTelefonoChile } from '../../utils/phoneValidator';

export const ChileFlag: React.FC<{ className?: string }> = ({ className = 'w-5 h-3.5' }) => (
  <svg
    viewBox="0 0 600 400"
    className={`${className} rounded-[2px] shadow-xs select-none`}
    aria-hidden="true"
  >
    {/* Franja superior blanca e inferior roja */}
    <rect width="600" height="200" fill="#FFFFFF" />
    <rect y="200" width="600" height="200" fill="#D52B1E" />
    {/* Cantón azul */}
    <rect width="200" height="200" fill="#0039A6" />
    {/* Estrella solitaria blanca */}
    <polygon
      fill="#FFFFFF"
      points="100,50 115.45,97.55 165.11,97.55 124.83,126.9 140.28,174.45 100,145.1 59.72,174.45 75.17,126.9 34.89,97.55 84.55,97.55"
    />
  </svg>
);

export interface ChilePhoneInputProps {
  id?: string;
  name?: string;
  value?: string;
  onChange: (fullValue: string, eightDigits: string) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  hasError?: boolean;
  className?: string;
  autoFocus?: boolean;
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
  ariaLabel?: string;
}

export const ChilePhoneInput: React.FC<ChilePhoneInputProps> = ({
  id,
  name = 'phone',
  value = '',
  onChange,
  placeholder = '1234 5678',
  required = false,
  disabled = false,
  hasError = false,
  className = '',
  autoFocus = false,
  onBlur,
  ariaLabel = 'Teléfono de contacto (8 dígitos)',
}) => {
  const generatedId = useId();
  const inputId = id || generatedId;

  // Extraer los 8 dígitos locales del valor actual
  const rawDigits = extraerOchoDigitosChile(value);
  const displayDigits = formatearOchoDigitos(rawDigits);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextRaw = extraerOchoDigitosChile(e.target.value);
    const fullPhone = nextRaw ? construirTelefonoChile(nextRaw) : '';
    onChange(fullPhone, nextRaw);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedText = e.clipboardData.getData('text');
    const nextRaw = extraerOchoDigitosChile(pastedText);
    const fullPhone = nextRaw ? construirTelefonoChile(nextRaw) : '';
    onChange(fullPhone, nextRaw);
  };

  return (
    <div
      className={`group relative flex items-center min-h-[48px] w-full rounded-control border bg-white transition-all focus-within:ring-2 focus-within:ring-primary/20 ${
        hasError
          ? 'border-rose-400 focus-within:border-rose-500 bg-rose-50/10'
          : 'border-slate-300 focus-within:border-primary hover:border-slate-400'
      } ${disabled ? 'opacity-60 bg-slate-50 cursor-not-allowed' : ''} ${className}`}
    >
      {/* Prefijo Fijo con Bandera y +56 9 */}
      <div
        className="flex items-center gap-1.5 pl-3.5 pr-3 py-2 select-none border-r border-slate-200 shrink-0 bg-slate-50/90 rounded-l-control self-stretch text-slate-700"
        aria-hidden="true"
      >
        <ChileFlag className="w-5 h-3.5" />
        <span className="text-sm font-heading font-extrabold text-slate-800 tracking-tight">
          +56 9
        </span>
      </div>

      {/* Input editable de solo 8 dígitos */}
      <input
        id={inputId}
        name={name}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        pattern="[0-9 ]*"
        maxLength={9} // 8 dígitos + 1 espacio
        value={displayDigits}
        onChange={handleInputChange}
        onPaste={handlePaste}
        onBlur={onBlur}
        disabled={disabled}
        required={required}
        autoFocus={autoFocus}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="w-full h-full px-3.5 py-2.5 bg-transparent border-0 focus:outline-none focus:ring-0 text-slate-900 font-medium placeholder-slate-400 text-sm sm:text-base tracking-wide"
      />

      {/* Contador de dígitos sutil (visible si el usuario ha empezado a escribir pero no ha completado los 8) */}
      {rawDigits.length > 0 && rawDigits.length < 8 && (
        <span className="pr-3 text-[11px] font-semibold text-amber-600 select-none shrink-0" aria-live="polite">
          {rawDigits.length}/8
        </span>
      )}
      {rawDigits.length === 8 && (
        <span className="pr-3 text-xs font-bold text-emerald-600 select-none shrink-0" title="8 dígitos completos">
          ✓
        </span>
      )}
    </div>
  );
};

export default ChilePhoneInput;
