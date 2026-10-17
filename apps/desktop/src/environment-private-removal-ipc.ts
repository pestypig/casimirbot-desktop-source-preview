import { privateRemovalResultSchema } from "../../../shared/desktop-environment-removal";
import type { PrivateEnvironmentDesktopOwner } from "./environment-private-desktop-owner";
type Frame = { url: string };
type Sender<S> = { session: S; mainFrame: Frame; isDestroyed: () => boolean };
type Event<S> = { sender: Sender<S>; senderFrame?: Frame | null };
/** Cleanup is authenticated by the native owner, independently of runtime flags. */
export function createPrivateRemovalIpcHandlers<S extends object>(input: {
  mainSender: () => Sender<S> | undefined; isTrustedUrl: (url: string) => boolean;
  owner: () => Pick<PrivateEnvironmentDesktopOwner<S>, "inspectRemoval" | "removePackage">;
}) {
  const handle = async (event: Event<S>, args: unknown[], remove: boolean) => {
    try {
      if (event.sender !== input.mainSender() || event.sender.isDestroyed() || !event.senderFrame ||
          event.senderFrame !== event.sender.mainFrame || !input.isTrustedUrl(event.senderFrame.url) || args.length)
        throw Error("invalid_request");
      const owner = input.owner();
      return privateRemovalResultSchema.parse(await (remove ? owner.removePackage(event.sender.session) : owner.inspectRemoval(event.sender.session)));
    } catch { return { status: "unavailable" as const, error: "private_removal_unavailable" }; }
  };
  return { inspect: (event: Event<S>, ...args: unknown[]) => handle(event, args, false),
    remove: (event: Event<S>, ...args: unknown[]) => handle(event, args, true) };
}
