import { createValueSignal } from '../utils/create-value-signal';

type InputChangeEvent = Event & {
  currentTarget: { type?: string; value?: any; checked?: boolean };
};

export function getInputOnChange<T>(
  setValue: (value: null | undefined | T | ((current: T) => T)) => void,
) {
  return (val: null | undefined | T | InputChangeEvent | ((current: T) => T)) => {
    if (!val) {
      setValue(val as T);
    } else if (typeof val === 'function') {
      setValue(val as (current: T) => T);
    } else if (typeof val === 'object' && 'currentTarget' in val) {
      const { currentTarget } = val as InputChangeEvent;

      if (currentTarget.type === 'checkbox') {
        setValue((currentTarget as any).checked as any);
      } else {
        setValue(currentTarget.value as any);
      }
    } else {
      setValue(val as T);
    }
  };
}

export function useInputState<T>(initialState: T) {
  const [value, setValue] = createValueSignal(initialState);

  const handleInputChange = getInputOnChange<T>(setValue as any);

  return [value, handleInputChange] as const;
}
