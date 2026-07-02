import { Button } from "./ui/button";

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  variant?: "default" | "destructive";
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmText = "Confirmar",
  cancelText = "Cancelar",
  onConfirm,
  variant = "default",
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={() => onOpenChange(false)}
      />

      {/* Dialog */}
      <div className="relative bg-slate-900/95 backdrop-blur-sm border border-emerald-400/30 rounded-lg p-6 max-w-md w-full mx-4 shadow-xl">
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-emerald-100">
              {title}
            </h2>
            <p className="text-sm text-emerald-300/80 mt-2">
              {description}
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              onClick={() => onOpenChange(false)}
              variant="outline"
              className="bg-slate-700 hover:bg-slate-600 text-white border-slate-600"
            >
              {cancelText}
            </Button>
            <Button
              onClick={() => {
                onConfirm();
                onOpenChange(false);
              }}
              className={
                variant === "destructive"
                  ? "bg-red-600 hover:bg-red-700 text-white"
                  : "bg-emerald-600 hover:bg-emerald-700 text-white"
              }
            >
              {confirmText}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
