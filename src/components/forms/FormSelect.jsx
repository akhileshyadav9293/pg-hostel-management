import { FormField } from '@/components/forms/FormField';
import { Select } from '@/components/ui/Select';

export function FormSelect({ options = [], ...props }) {
  return (
    <FormField as={Select} {...props}>
      {options.map((option) => {
        const value = typeof option === 'string' ? option : option.value;
        const label = typeof option === 'string' ? option : option.label;
        return (
          <option key={value} value={value}>
            {label}
          </option>
        );
      })}
    </FormField>
  );
}
