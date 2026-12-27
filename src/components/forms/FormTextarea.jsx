import { FormField } from '@/components/forms/FormField';
import { Textarea } from '@/components/ui/Textarea';

export function FormTextarea(props) {
  return <FormField as={Textarea} {...props} />;
}
