'use client';

import { type ApiError, Button, Field } from '@choviet/ui';

interface Props {
  hint: string;
  pending: boolean;
  error: ApiError | null;
  onReject: (reason: string) => void;
}

export function RejectForm({ hint, pending, error, onReject }: Props) {
  return (
    <form
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        onReject(String(new FormData(event.currentTarget).get('reason')));
      }}
    >
      <Field
        label="Lý do từ chối"
        name="reason"
        required
        maxLength={500}
        hint={hint}
        error={error?.fields.reason}
      />
      <Button type="submit" variant="danger" disabled={pending} className="justify-self-start">
        Xác nhận từ chối
      </Button>
    </form>
  );
}
