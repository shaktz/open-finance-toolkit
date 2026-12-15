import type { ComponentType, ReactNode } from 'react';
import type { Source } from '../../data/types';

/** Everything a tool provides. The shared page adds the heading, reset button and disclaimer. */
export interface ToolContent {
  Calculator: ComponentType;
  method: ReactNode;
  assumptions: readonly string[];
  example: ReactNode;
  sources?: readonly Source[];
  sourcesReviewed?: string;
}
