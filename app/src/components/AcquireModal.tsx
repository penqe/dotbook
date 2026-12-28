import { useEffect, useRef } from "react";
import type { ResolvedEntity } from "@dotbook/core";
import { PixelIcon } from "./PixelIcon";

interface AcquireModalProps {
  resolved: ResolvedEntity | null;
  isNewDiscovery: boolean;
  onClose: () => void;
}

const ROLE_LABELS: Record<string, string> = {
  deity: "神",
  person: "人",
  place: "地名・島",
  item: "アイテム",
  concept: "ことば",
  creature: "生き物",
};

export function AcquireModal({
  resolved,
  isNewDiscovery,
  onClose,
}: AcquireModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (resolved) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [resolved]);

  // Fallback light-dismiss for browsers without native <dialog closedby="any">
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      );
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  const handleClose = () => {
    if (dialogRef.current) {
      dialogRef.current.returnValue = "";
    }
    onClose();
  };

  const allAliases = resolved
    ? Array.from(
        new Set([...resolved.entity.aliases, ...resolved.discoveredAliases]),
      )
    : [];

  return (
    <dialog
      ref={dialogRef}
      className="acquire-dialog"
      aria-labelledby="acquire-dialog-title"
      onClose={handleClose}
      {...({ closedby: "any" } as Record<string, string>)}
    >
      {resolved && (
        <div className="dialog-body">
          <p className="dialog-kicker">
            <PixelIcon name={isNewDiscovery ? "star" : "diamond"} size={14} />
            <span>
              {isNewDiscovery
                ? ` LORE「${resolved.entity.name}」を みつけた！`
                : ` LORE メモ：${resolved.entity.name}`}
            </span>
          </p>

          <div className="dialog-head">
            <div className="dialog-avatar" aria-hidden="true">
              <PixelIcon name={resolved.entity.id} size={36} />
            </div>
            <div>
              <h1 id="acquire-dialog-title" className="dialog-title">
                {resolved.entity.name}
              </h1>
              {resolved.entity.reading && (
                <p className="dialog-reading">{resolved.entity.reading}</p>
              )}
              <div className="dex-roles">
                {resolved.entity.roles.map((role) => (
                  <span
                    key={role}
                    className="role-chip"
                    style={{
                      background: "rgba(255,255,255,0.12)",
                      color: "#fbf8ef",
                      borderColor: "rgba(255,255,255,0.45)",
                    }}
                  >
                    {ROLE_LABELS[role] ?? role}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <p className="dialog-stage-title">{resolved.activeStage.title}</p>
          <p className="dialog-quip">「{resolved.activeStage.quip}」</p>
          <p className="dialog-desc">{resolved.activeStage.description}</p>

          {allAliases.length > 0 && (
            <>
              <p className="dialog-section-label">べつめい・ひょうき</p>
              <div className="dialog-aliases">
                {allAliases.map((alias) => (
                  <span key={alias} className="alias-tag">
                    {alias}
                  </span>
                ))}
              </div>
            </>
          )}

          {resolved.entity.aspects.length > 0 && (
            <>
              <p className="dialog-section-label">
                もっている顔（{resolved.entity.aspects.length}面）
              </p>
              <ul className="aspects-list">
                {resolved.entity.aspects.map((aspect) => (
                  <li key={aspect.name} className="aspect-item">
                    <strong>{aspect.name}</strong>
                    {aspect.reading ? `（${aspect.reading}）` : ""} —{" "}
                    {aspect.note}
                  </li>
                ))}
              </ul>
            </>
          )}

          <form method="dialog" className="dialog-actions">
            <button
              type="submit"
              value="ok"
              className="dialog-close-btn"
              autoFocus
            >
              OK
            </button>
          </form>
        </div>
      )}
    </dialog>
  );
}
