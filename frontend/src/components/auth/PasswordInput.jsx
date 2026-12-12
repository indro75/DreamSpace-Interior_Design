import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { evaluatePasswordStrength } from '../../utils/validation';

export default function PasswordInput({
  id,
  label,
  value,
  onChange,
  placeholder = 'Enter password',
  error,
  showStrength = false,
  autoComplete = 'current-password',
}) {
  const [visible, setVisible] = useState(false);
  const strength = showStrength ? evaluatePasswordStrength(value) : null;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-semibold text-[#30352F]">
        {label}
      </label>

      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          className={`w-full pr-11 pl-3.5 py-2.5 rounded-lg border bg-[#F7F5F0] text-sm text-[#30352F] placeholder:text-[#5E6158]/70 transition-colors ${
            error ? 'border-[#C86B56]' : 'border-[#E2DDD4] focus:border-[#B78362]'
          }`}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-[#5E6158] hover:text-[#30352F] hover:bg-[#EDEAE2] transition-colors"
        >
          {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>

      {error && <p className="text-xs text-[#B3503C]">{error}</p>}

      {showStrength && value && strength && (
        <div className="pt-1 space-y-1.5">
          <div className="grid grid-cols-4 gap-1.5">
            {[1, 2, 3, 4].map((step) => (
              <div
                key={step}
                className="h-1.5 rounded-full transition-colors"
                style={{
                  backgroundColor: strength.score >= step ? strength.color : '#E2DDD4',
                }}
              />
            ))}
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[#5E6158]">Password strength</span>
            <span className="font-semibold" style={{ color: strength.color }}>
              {strength.label}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
