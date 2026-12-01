import { useStore } from '@nanostores/preact';
import { announcement } from '~/lib/stores';

export default function LiveRegion() {
  const message = useStore(announcement);
  return (
    <div class="visually-hidden" role="status" aria-live="polite" aria-atomic="true">
      {message}
    </div>
  );
}
