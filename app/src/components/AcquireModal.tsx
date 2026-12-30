import { useEffect, useRef } from "react";
import type { ResolvedEntity } from "@dotbook/core";
import { PixelIcon } from "./PixelIcon";
import { SpecimenView } from "./SpecimenView";

interface AcquireModalProps {
  resolved: ResolvedEntity | null;
  isNewDiscovery: boolean;
  isNewAlias?: boolean;
  discoveredSurface?: string | null;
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
  isNewAlias = false,
  discoveredSurface = null,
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

  const kickerText = (() => {
    if (!resolved) return "";
    if (isNewDiscovery) {
      return ` LORE「${resolved.entity.name}」を みつけた！`;
    }
    if (isNewAlias && discoveredSurface) {
      return ` べつの呼び名「${discoveredSurface}」を コレクション！`;
    }
    return ` LORE メモ：${resolved.entity.name}`;
  })();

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
            <PixelIcon
              name={isNewDiscovery || isNewAlias ? "star" : "diamond"}
              size={14}
            />
            <span>{kickerText}</span>
          </p>

          <div className="dialog-head">
            <div className="dialog-avatar is-specimen" aria-hidden="true">
              <SpecimenView
                entityId={resolved.entity.id}
                roles={resolved.entity.roles}
                scale={3}
                animated
                celebrate={isNewDiscovery || isNewAlias}
              />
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

          {(resolved.aliasCollection.length > 1 ||
            resolved.extraAliases.length > 0) && (
            <section
              className="dialog-alias-section"
              aria-label="呼び名コレクション"
            >
              {resolved.aliasCollection.length > 1 && (
                <>
                  <div className="dialog-section-head">
                    <p className="dialog-section-label">
                      <PixelIcon name="alias" size={12} />
                      <span>
                        呼び名コレクション（{resolved.discoveredAliasCount}/
                        {resolved.totalAliasCount}）
                      </span>
                    </p>
                    <span className="dialog-alias-hint">
                      本文・メモの別表記をタップして集めよう
                    </span>
                  </div>
                  <div className="dialog-aliases">
                    {resolved.aliasCollection.map((entry) => {
                      const isJustFound =
                        (isNewDiscovery || isNewAlias) &&
                        discoveredSurface === entry.label;
                      return (
                        <span
                          key={entry.label}
                          className={`alias-tag${entry.discovered ? " is-collected" : " is-uncollected"}${isJustFound ? " is-new" : ""}`}
                        >
                          {entry.discovered && (
                            <span className="alias-check" aria-hidden="true">
                              ★
                            </span>
                          )}
                          <span>{entry.label}</span>
                          {isJustFound && (
                            <span className="alias-new-badge">NEW</span>
                          )}
                        </span>
                      );
                    })}
                  </div>
                </>
              )}
              {resolved.extraAliases.length > 0 && (
                <p className="dialog-extra-aliases">
                  その他の表記：{resolved.extraAliases.join("・")}
                </p>
              )}
            </section>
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
