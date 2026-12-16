import type { ComponentType } from 'react';
import { IndiaOnly } from '../../app/region';

/** Wraps a calculator that follows Indian rules, so that it always uses rupees. */
export function indiaTool(Calculator: ComponentType, detail: string) {
  return function IndiaCalculator() {
    return (
      <IndiaOnly>
        <p className="mb-6 border-l-4 border-forest pl-4">
          For <strong>India</strong>, in rupees. {detail}
        </p>
        <Calculator />
      </IndiaOnly>
    );
  };
}
