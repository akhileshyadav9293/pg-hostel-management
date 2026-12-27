import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { FormSection } from '@/features/properties/components/FormSection';

import { usePaymentDomain } from '../hooks/usePaymentDomain';

export function DepositForm() {
  const domain = usePaymentDomain();
  const navigate = useNavigate();
  const [residentId, setResidentId] = useState('');
  const resident = domain.residentMap[residentId];
  const allocation = domain.roomDomain.allocations.find((item) => item.residentId === residentId && item.status === 'Active') ?? domain.roomDomain.allocations.find((item) => item.residentId === residentId);
  const [values, setValues] = useState({
    depositType: 'Standard Security Deposit',
    amount: 0,
    collectionDate: new Date().toISOString().slice(0, 10),
    paymentMethod: 'UPI',
    reference: '',
    collectedBy: 'Property Manager',
    notes: '',
  });
  const submit = (event) => {
    event.preventDefault();
    if (!resident || Number(values.amount) <= 0) return toast.error('Select a resident and enter a positive deposit amount.');
    const result = domain.collectSecurityDeposit({
      ...values,
      residentId,
      residentName: resident.fullName,
      residentCode: resident.residentId,
      mobile: resident.mobile,
      propertyId: allocation?.propertyId ?? resident.propertyId,
      buildingId: allocation?.buildingId ?? resident.buildingId ?? '',
      floorId: allocation?.floorId ?? resident.floorId ?? '',
      roomId: allocation?.roomId ?? resident.roomId ?? '',
      bedId: allocation?.bedId ?? resident.bedId ?? '',
      allocationId: allocation?.id ?? '',
      depositDate: values.collectionDate,
      expectedAmount: Number(values.amount),
      status: 'Active',
      collectionDate: values.collectionDate,
      depositType: values.depositType,
      paymentDate: values.collectionDate,
      collectedBy: values.collectedBy,
      transactionReference: values.reference,
      reference: values.reference,
    });
    if (!result.ok) return toast.error(result.error);
    toast.success('Security deposit collected and receipt generated');
    navigate(`/payments/security-deposits/${result.data.deposit.id}`);
  };
  return <form className="space-y-6" onSubmit={submit}><FormSection number="A" title="Resident & Deposit"><label className="space-y-2 text-sm font-medium sm:col-span-2">Resident<Select onChange={(event) => { setResidentId(event.target.value); const found = domain.residentMap[event.target.value]; setValues({ ...values, amount: found?.securityDeposit ?? 0 }); }} value={residentId}><option value="">Select resident</option>{domain.residents.map((item) => <option key={item.id} value={item.id}>{item.fullName} · {item.residentId}</option>)}</Select></label><Field label="Deposit Type"><Select onChange={(event) => setValues({ ...values, depositType: event.target.value })} value={values.depositType}>{['Standard Security Deposit', 'Additional Security Deposit', 'Key Deposit', 'Other Refundable Deposit'].map((item) => <option key={item}>{item}</option>)}</Select></Field><Field label="Deposit Amount"><Input min="0.01" onChange={(event) => setValues({ ...values, amount: Number(event.target.value) })} required type="number" value={values.amount} /></Field><Field label="Collection Date"><Input onChange={(event) => setValues({ ...values, collectionDate: event.target.value })} required type="date" value={values.collectionDate} /></Field><Field label="Payment Method"><Select onChange={(event) => setValues({ ...values, paymentMethod: event.target.value })} value={values.paymentMethod}>{domain.settings.paymentMethods.map((item) => <option key={item}>{item}</option>)}</Select></Field><Field label="Transaction Reference"><Input onChange={(event) => setValues({ ...values, reference: event.target.value })} value={values.reference} /></Field><Field label="Collected By"><Input onChange={(event) => setValues({ ...values, collectedBy: event.target.value })} value={values.collectedBy} /></Field><Field className="sm:col-span-2" label="Notes"><Textarea onChange={(event) => setValues({ ...values, notes: event.target.value })} value={values.notes} /></Field></FormSection><Card className="flex justify-end gap-2 p-4"><Button onClick={() => navigate('/payments/security-deposits')} type="button" variant="ghost">Cancel</Button><Button type="submit">Collect Deposit</Button></Card></form>;
}

function Field({ label, className, children }) {
  return <label className={`space-y-2 text-sm font-medium ${className ?? ''}`}>{label}{children}</label>;
}
