import { FormField } from '@/components/forms/FormField';
import { Input } from '@/components/ui/Input';

export function FormInput(props) {
  return <FormField as={Input} {...props} />;
}
