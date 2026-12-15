import { useId, useState } from 'react';

interface SeriesInputProps {
  label: string;
  hint: string;
  value: string;
  onChange: (value: string) => void;
}

const MAX_FILE_BYTES = 2_000_000;

/** Pasted data or a CSV file. The file is read by the browser and never uploaded. */
export function SeriesInput({ label, hint, value, onChange }: SeriesInputProps) {
  const id = useId();
  const [fileError, setFileError] = useState<string | null>(null);

  const readFile = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      setFileError('This file is larger than 2 MB. Use a smaller one.');
      return;
    }
    setFileError(null);
    onChange(await file.text());
  };

  return (
    <div>
      <label htmlFor={id} className="block font-semibold">
        {label}
      </label>
      <p id={`${id}-hint`} className="text-sm text-muted">
        {hint}
      </p>
      <textarea
        id={id}
        rows={9}
        spellCheck={false}
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-describedby={`${id}-hint`}
        className="mt-1 w-full rounded-lg border border-field bg-surface p-3 font-mono text-sm"
      />
      <label className="mt-2 block text-sm">
        Or open a CSV file. It stays on your device.
        <input
          type="file"
          accept=".csv,.txt,text/csv,text/plain"
          onChange={(event) => {
            void readFile(event.target.files?.[0]);
            event.target.value = '';
          }}
          className="mt-1 block w-full text-sm file:mr-3 file:min-h-11 file:rounded-full file:border file:border-solid file:border-field file:bg-transparent file:px-4"
        />
      </label>
      {fileError && (
        <p role="alert" className="mt-1 text-sm font-semibold text-error">
          {fileError}
        </p>
      )}
    </div>
  );
}
