"use client";

import React, { useId } from "react";

interface FieldWrapperProps {
  label?: string;
  hint?: string;
  error?: string;
  id: string;
  required?: boolean;
  children: React.ReactNode;
}

function FieldWrapper({
  label,
  hint,
  error,
  id,
  required,
  children,
}: FieldWrapperProps) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-medium text-primary"
        >
          {label}
          {required && <span className="text-accent ml-0.5">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs text-accent font-medium">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

const BASE_CONTROL_CLASS =
  "w-full rounded-xl border bg-surface px-3.5 py-2.5 text-sm text-primary placeholder:text-muted/70 transition-colors focus:outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary disabled:opacity-50";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leftElement?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, hint, error, leftElement, id, required, className = "", ...rest }, ref) => {
    const autoId = useId();
    const fieldId = id ?? autoId;
    const describedBy = error
      ? `${fieldId}-error`
      : hint
      ? `${fieldId}-hint`
      : undefined;

    return (
      <FieldWrapper
        id={fieldId}
        label={label}
        hint={hint}
        error={error}
        required={required}
      >
        <div className="relative flex items-center">
          {leftElement && (
            <span className="absolute left-3.5 text-muted pointer-events-none">
              {leftElement}
            </span>
          )}
          <input
            ref={ref}
            id={fieldId}
            required={required}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={describedBy}
            className={`${BASE_CONTROL_CLASS} ${
              error ? "border-accent focus:border-accent focus:ring-accent/15" : "border-secondary"
            } ${leftElement ? "pl-10" : ""} ${className}`}
            {...rest}
          />
        </div>
      </FieldWrapper>
    );
  }
);
Input.displayName = "Input";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, hint, error, id, required, className = "", ...rest }, ref) => {
    const autoId = useId();
    const fieldId = id ?? autoId;
    const describedBy = error
      ? `${fieldId}-error`
      : hint
      ? `${fieldId}-hint`
      : undefined;

    return (
      <FieldWrapper
        id={fieldId}
        label={label}
        hint={hint}
        error={error}
        required={required}
      >
        <textarea
          ref={ref}
          id={fieldId}
          required={required}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedBy}
          className={`${BASE_CONTROL_CLASS} ${
            error ? "border-accent focus:border-accent focus:ring-accent/15" : "border-secondary"
          } ${className}`}
          {...rest}
        />
      </FieldWrapper>
    );
  }
);
Textarea.displayName = "Textarea";

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, hint, error, id, required, className = "", children, ...rest }, ref) => {
    const autoId = useId();
    const fieldId = id ?? autoId;
    const describedBy = error
      ? `${fieldId}-error`
      : hint
      ? `${fieldId}-hint`
      : undefined;

    return (
      <FieldWrapper
        id={fieldId}
        label={label}
        hint={hint}
        error={error}
        required={required}
      >
        <select
          ref={ref}
          id={fieldId}
          required={required}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={describedBy}
          className={`${BASE_CONTROL_CLASS} cursor-pointer ${
            error ? "border-accent focus:border-accent focus:ring-accent/15" : "border-secondary"
          } ${className}`}
          {...rest}
        >
          {children}
        </select>
      </FieldWrapper>
    );
  }
);
Select.displayName = "Select";
