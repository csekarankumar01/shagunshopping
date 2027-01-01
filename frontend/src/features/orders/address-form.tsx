import { Field } from '../../components/ui';

export function AddressFields() {
  return (
    <>
      <Field label="Full name" name="fullName" autoComplete="name" />
      <Field label="Mobile number" name="phone" inputMode="numeric" pattern="[6-9]\d{9}" autoComplete="tel-national" />
      <Field label="Address" name="line1" autoComplete="address-line1" />
      <Field label="Landmark (optional)" name="line2" required={false} autoComplete="address-line2" />
      <Field label="City" name="city" defaultValue="Meerut" autoComplete="address-level2" />
      <Field label="State" name="state" defaultValue="Uttar Pradesh" autoComplete="address-level1" />
      <Field label="PIN code" name="pincode" inputMode="numeric" pattern="\d{6}" autoComplete="postal-code" />
    </>
  );
}
