import { useState, type ReactNode } from 'react';
import { useRegion } from '../../app/region';
import { attempt } from './attempt';
import { ChoiceField, NumberField, SelectField } from './fields';
import { ResultNote, Split } from './results';
import { useFields, type FieldDefinition } from './useFields';

interface Choice {
  label: string;
  hint?: string;
  options: readonly { value: string; label: string }[];
  initial: string;
  /** Use a drop-down instead of buttons. */
  select?: boolean;
}

export interface Output {
  label: string;
  value: string;
  rows?: { label: string; value: string }[];
  /** Extra text inside the result note. */
  note?: ReactNode;
  /** Charts and tables under the inputs. */
  below?: ReactNode;
}

interface Config<K extends string, C extends string> {
  fields: Record<K, FieldDefinition>;
  choices?: Record<C, Choice>;
  /** What to show, in order. Only fields shown here are checked; the rest read as zero. */
  show: (choice: Record<C, string>) => readonly NoInfer<K | C>[];
  calculate: (
    values: Record<K, number>,
    choice: Record<C, string>,
    format: ReturnType<typeof useRegion>,
  ) => Output;
}

/** Builds a calculator from a description, for tools that need only fields, choices and results. */
export function createCalculator<K extends string, C extends string = never>(config: Config<K, C>) {
  const choices = (config.choices ?? {}) as Record<C, Choice>;
  const choiceKeys = Object.keys(choices) as C[];
  const isChoice = (key: K | C): key is C => key in choices;

  return function Calculator() {
    const format = useRegion();
    const fields = useFields(config.fields);
    const [choice, setChoice] = useState(
      () =>
        Object.fromEntries(choiceKeys.map((key) => [key, choices[key].initial])) as Record<
          C,
          string
        >,
    );
    const shown = config.show(choice);
    const shownFields = shown.filter((key): key is K => !isChoice(key));
    const zeros = Object.fromEntries(Object.keys(config.fields).map((key) => [key, 0]));
    const { result, error } = attempt(fields.read(...shownFields), (values) =>
      config.calculate({ ...zeros, ...values } as Record<K, number>, choice, format),
    );

    return (
      <>
        <Split
          inputs={shown.map((key) => {
            if (!isChoice(key)) return <NumberField key={key} {...fields.field(key)} />;
            const Field = choices[key].select ? SelectField : ChoiceField;
            return (
              <Field
                key={key}
                {...choices[key]}
                value={choice[key]}
                onChange={(value) => setChoice((current) => ({ ...current, [key]: value }))}
              />
            );
          })}
          results={
            <ResultNote
              label={result?.label ?? ''}
              value={result?.value ?? null}
              error={error}
              rows={result?.rows ?? []}
            >
              {result?.note && <div className="mt-4 text-sm">{result.note}</div>}
            </ResultNote>
          }
        />
        {result?.below}
      </>
    );
  };
}
