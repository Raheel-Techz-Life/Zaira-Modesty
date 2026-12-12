'use client';

import { useState, type FormEvent } from 'react';
import type { SavedAddress } from '@/lib/account';
import { saveAddress } from '@/app/(shop)/account/actions';
import { unwrap } from '@/lib/action-result';

export const INDIAN_STATES = ['Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'];

export default function AddressForm({ address, defaultName = '', defaultPhone = '', onDone, onCancel }: {
  address?: SavedAddress; defaultName?: string; defaultPhone?: string; onDone: () => void; onCancel?: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    try {
      unwrap(await saveAddress({
        id: address?.id,
        label: String(f.get('label') || 'Home'),
        recipientName: String(f.get('recipientName') ?? ''),
        phone: String(f.get('phone') ?? ''),
        line1: String(f.get('line1') ?? ''),
        line2: String(f.get('line2') ?? ''),
        landmark: String(f.get('landmark') ?? ''),
        city: String(f.get('city') ?? ''),
        state: String(f.get('state') ?? ''),
        pincode: String(f.get('pincode') ?? ''),
        isDefault: f.get('isDefault') === 'on',
      }));
      onDone();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save this address.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid animate-fade-in gap-4 sm:grid-cols-2">
      <div className="flex gap-2 sm:col-span-2">
        {['Home', 'Work', 'Other'].map((l) => (
          <label key={l} className="cursor-pointer">
            <input type="radio" name="label" value={l} defaultChecked={(address?.label ?? 'Home') === l} className="peer sr-only" />
            <span className="chip peer-checked:border-cocoa peer-checked:bg-cocoa peer-checked:text-ivory">{l}</span>
          </label>
        ))}
      </div>
      <label className="label">Full name<input required name="recipientName" defaultValue={address?.recipientName ?? defaultName} autoComplete="name" className="field" /></label>
      <label className="label">Phone<input required name="phone" type="tel" inputMode="tel" pattern="[+]?[0-9]{10,15}" defaultValue={address?.phone ?? defaultPhone} autoComplete="tel" className="field" /></label>
      <label className="label sm:col-span-2">House / flat, street<input required name="line1" defaultValue={address?.line1} autoComplete="address-line1" className="field" /></label>
      <label className="label">Area / locality <span className="text-muted">(optional)</span><input name="line2" defaultValue={address?.line2} autoComplete="address-line2" className="field" /></label>
      <label className="label">Landmark <span className="text-muted">(optional)</span><input name="landmark" defaultValue={address?.landmark} className="field" /></label>
      <label className="label">City<input required name="city" defaultValue={address?.city} autoComplete="address-level2" className="field" /></label>
      <label className="label">State
        <select required name="state" defaultValue={address?.state ?? ''} autoComplete="address-level1" className="field">
          <option value="" disabled>Select state</option>
          {INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </label>
      <label className="label">PIN code<input required name="pincode" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} defaultValue={address?.pincode} autoComplete="postal-code" className="field" /></label>
      <label className="flex items-center gap-2 self-end pb-3 text-[13.5px] text-cocoa-soft">
        <input type="checkbox" name="isDefault" defaultChecked={address?.isDefault} className="h-4 w-4 accent-clay" /> Make this my default address
      </label>
      {error && <p role="alert" className="rounded-xl bg-clay/5 p-3 text-[13px] text-clay sm:col-span-2">{error}</p>}
      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" disabled={busy} className="btn-primary">{busy ? 'Saving…' : 'Save address'}</button>
        {onCancel && <button type="button" onClick={onCancel} className="btn-outline">Cancel</button>}
      </div>
    </form>
  );
}
