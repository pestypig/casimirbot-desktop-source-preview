import { reviewedConnectorImportStateSchema } from '../../../shared/reviewed-connector-import';
import { unavailableReviewedConnectorImport, type NativeReviewedConnectorImport } from './reviewed-connector-import';

type Frame = { url: string };
type Sender<S> = { session: S; mainFrame: Frame; isDestroyed: () => boolean };
type Event<S> = { sender: Sender<S>; senderFrame?: Frame | null };
export function createReviewedConnectorImportIpc<S extends object>(input: {
  mainSender: () => Sender<S> | undefined; isTrustedUrl: (url: string) => boolean;
  owner: Pick<NativeReviewedConnectorImport<S>, 'inspect' | 'import' | 'remove' | 'invalidate'>;
}) {
  const valid = (event: Event<S>) => {
    try { return Boolean(event.sender === input.mainSender() && !event.sender.isDestroyed() &&
      event.senderFrame && event.senderFrame === event.sender.mainFrame && input.isTrustedUrl(event.senderFrame.url)); }
    catch { return false; }
  };
  const handle = async (event: Event<S>, args: unknown[], operation: 'inspect' | 'import' | 'remove') => {
    if (args.length || !valid(event)) return unavailableReviewedConnectorImport('reviewed_import_invalid_sender');
    const originalFrame = event.senderFrame;
    const current = () => valid(event) && event.sender.mainFrame === originalFrame;
    try {
      const result = await input.owner[operation](event.sender.session, current);
      return current() ? reviewedConnectorImportStateSchema.parse(result) : unavailableReviewedConnectorImport('reviewed_import_cancelled');
    } catch { return unavailableReviewedConnectorImport(); }
  };
  return {
    inspect: (event: Event<S>, ...args: unknown[]) => handle(event, args, 'inspect'),
    import: (event: Event<S>, ...args: unknown[]) => handle(event, args, 'import'),
    remove: (event: Event<S>, ...args: unknown[]) => handle(event, args, 'remove'),
    invalidate: (event: Event<S>, ...args: unknown[]) => {
      if (args.length || !valid(event)) return { invalidated: false };
      input.owner.invalidate(); return { invalidated: true };
    },
  };
}
